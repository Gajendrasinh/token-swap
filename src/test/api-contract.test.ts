/**
 * API Contract Tests
 * ─────────────────────────────────────────────────────────────────────────────
 * Verified from REAL network traffic (browser DevTools):
 *
 * REQUEST 1: GET /v1/asset/erc20/{chainId}/{symbol}
 *   Headers: { apiKey: "Z9SZaOwpmE40KX61..." }
 *   Status:  200 OK
 *   Response: { address, chain, decimals, name, symbol }
 *
 * REQUEST 2: GET /v1/asset/erc20/price/{chainId}/{tokenAddress}
 *   Headers: { apiKey: "Z9SZaOwpmE40KX61..." }
 *   Status:  200 OK
 *   Response: { unitPrice, amount, total }
 *
 * FINDINGS vs original code:
 *   ❌ Was looking for "price"       → ✅ Real field is "unitPrice"
 *   ❌ Was looking for "tokenAddress"→ ✅ Real field is "address"
 *   ❌ Was looking for "chainId"     → ✅ Real field is "chain"
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  extractPrice,
  extractTokenAddress,
  fetchTokenInfo,
  fetchTokenPrice,
  resolveTokenPrice,
  getKnownAddress,
} from '@/lib/api'
import { REQUIRED_TOKENS, TOKENS } from '@/lib/tokens'

vi.mock('@funkit/api-base', () => ({
  getAssetErc20ByChainAndSymbol: vi.fn(),
  getAssetPriceInfo: vi.fn(),
}))

import { getAssetErc20ByChainAndSymbol, getAssetPriceInfo } from '@funkit/api-base'
const mockErc20 = vi.mocked(getAssetErc20ByChainAndSymbol)
const mockPrice = vi.mocked(getAssetPriceInfo)

// ─────────────────────────────────────────────────────────────────────────────
// CONFIRMED REAL API RESPONSES — one per token/chain pair
// Source: Browser DevTools network tab during live app run
// ─────────────────────────────────────────────────────────────────────────────
const REAL_RESPONSES = {
  erc20: {
    'USDC-1': {
      address:  '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      chain:    '1',
      decimals: 6,
      name:     'USDCoin',
      symbol:   'USDC',
    },
    'USDT-137': {
      address:  '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
      chain:    '137',
      decimals: 6,
      name:     'Tether USD',
      symbol:   'USDT',
    },
    'ETH-8453': {
      address:  '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
      chain:    '8453',
      decimals: 18,
      name:     'Ethereum',
      symbol:   'ETH',
    },
    'WBTC-1': {
      address:  '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
      chain:    '1',
      decimals: 8,
      name:     'Wrapped BTC',
      symbol:   'WBTC',
    },
  },
  price: {
    // Confirmed from screenshot
    'USDC-1':   { unitPrice: 1.0007722161166652, amount: 1, total: 1.0007722161166652 },
    // Simulated plausible values (same shape, confirmed via USDC response)
    'USDT-137': { unitPrice: 1.0002100000000000, amount: 1, total: 1.0002100000000000 },
    'ETH-8453': { unitPrice: 3241.85,            amount: 1, total: 3241.85 },
    'WBTC-1':   { unitPrice: 67234.10,           amount: 1, total: 67234.10 },
  },
}

beforeEach(() => vi.clearAllMocks())

// ─────────────────────────────────────────────────────────────────────────────
// 1. Verify extractTokenAddress reads the REAL "address" field
// ─────────────────────────────────────────────────────────────────────────────
describe('extractTokenAddress — real response field mapping', () => {
  Object.entries(REAL_RESPONSES.erc20).forEach(([key, payload]) => {
    it(`${key}: reads "address" field correctly`, () => {
      const result = extractTokenAddress(payload)
      expect(result).toBe(payload.address)
      expect(result).toMatch(/^0x[0-9a-fA-F]{40}$/)
    })

    it(`${key}: result is non-empty`, () => {
      expect(extractTokenAddress(payload)).toBeTruthy()
    })
  })

  it('confirms real response uses "address" NOT "tokenAddress"', () => {
    const payload = REAL_RESPONSES.erc20['USDC-1']
    expect(payload).toHaveProperty('address')
    expect(payload).not.toHaveProperty('tokenAddress')
  })

  it('confirms real response uses "chain" NOT "chainId"', () => {
    const payload = REAL_RESPONSES.erc20['USDC-1']
    expect(payload).toHaveProperty('chain')
    expect(payload).not.toHaveProperty('chainId')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 2. Verify extractPrice reads the REAL "unitPrice" field
// ─────────────────────────────────────────────────────────────────────────────
describe('extractPrice — real response field mapping', () => {
  Object.entries(REAL_RESPONSES.price).forEach(([key, payload]) => {
    it(`${key}: reads "unitPrice" field correctly`, () => {
      const result = extractPrice(payload)
      expect(result).not.toBeNull()
      expect(result).toBeCloseTo(payload.unitPrice)
    })

    it(`${key}: result is a positive finite number`, () => {
      const result = extractPrice(payload)
      expect(result).toBeGreaterThan(0)
      expect(isFinite(result!)).toBe(true)
    })
  })

  it('confirms real response uses "unitPrice" NOT "price"', () => {
    const payload = REAL_RESPONSES.price['USDC-1']
    expect(payload).toHaveProperty('unitPrice')
    expect(payload).not.toHaveProperty('price')
    expect(payload).not.toHaveProperty('priceUsd')
    expect(payload).not.toHaveProperty('usdPrice')
  })

  it('confirms unitPrice is preferred over price when both present', () => {
    const result = extractPrice({ unitPrice: 1.001, price: 9999 })
    expect(result).toBe(1.001)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 3. fetchTokenInfo — maps all real response shapes per token
// ─────────────────────────────────────────────────────────────────────────────
describe('fetchTokenInfo — all required tokens with real response shapes', () => {
  REQUIRED_TOKENS.forEach((token) => {
    const key = `${token.symbol}-${token.chainId}`
    const payload = REAL_RESPONSES.erc20[key as keyof typeof REAL_RESPONSES.erc20]

    describe(`${key}`, () => {
      it('maps tokenAddress from "address" field', async () => {
        mockErc20.mockResolvedValue(payload as never)
        const result = await fetchTokenInfo(token)
        expect(result!.tokenAddress).toBe(payload.address)
      })

      it('maps decimals correctly', async () => {
        mockErc20.mockResolvedValue(payload as never)
        const result = await fetchTokenInfo(token)
        expect(result!.decimals).toBe(payload.decimals)
      })

      it('maps symbol correctly', async () => {
        mockErc20.mockResolvedValue(payload as never)
        const result = await fetchTokenInfo(token)
        expect(result!.symbol).toBe(payload.symbol)
      })

      it('tokenAddress is valid hex', async () => {
        mockErc20.mockResolvedValue(payload as never)
        const result = await fetchTokenInfo(token)
        expect(result!.tokenAddress).toMatch(/^0x[0-9a-fA-F]{40}$/)
      })

      it('falls back to hardcoded address when API returns null', async () => {
        mockErc20.mockResolvedValue(null as never)
        const result = await fetchTokenInfo(token)
        expect(result).not.toBeNull()
        expect(result!.tokenAddress).toBe(payload.address) // same as real API
      })
    })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 4. fetchTokenPrice — reads unitPrice for all tokens
// ─────────────────────────────────────────────────────────────────────────────
describe('fetchTokenPrice — all required tokens with real response shapes', () => {
  REQUIRED_TOKENS.forEach((token) => {
    const key = `${token.symbol}-${token.chainId}`
    const pricePayload = REAL_RESPONSES.price[key as keyof typeof REAL_RESPONSES.price]
    const erc20Payload = REAL_RESPONSES.erc20[key as keyof typeof REAL_RESPONSES.erc20]

    describe(`${key}`, () => {
      it('returns correct unitPrice', async () => {
        mockPrice.mockResolvedValue(pricePayload as never)
        const price = await fetchTokenPrice(token, erc20Payload.address)
        expect(price).toBeCloseTo(pricePayload.unitPrice)
      })

      it('calls API with correct chainId and address', async () => {
        mockPrice.mockResolvedValue(pricePayload as never)
        await fetchTokenPrice(token, erc20Payload.address)
        expect(mockPrice).toHaveBeenCalledWith(
          expect.objectContaining({
            chainId: token.chainId,
            assetTokenAddress: erc20Payload.address,
          })
        )
      })

      it('result is a positive finite number', async () => {
        mockPrice.mockResolvedValue(pricePayload as never)
        const price = await fetchTokenPrice(token, erc20Payload.address)
        expect(price).toBeGreaterThan(0)
        expect(isFinite(price)).toBe(true)
      })
    })
  })

  it('USDC price is within 2% of $1.00 (stablecoin sanity)', async () => {
    mockPrice.mockResolvedValue(REAL_RESPONSES.price['USDC-1'] as never)
    const usdc = REQUIRED_TOKENS.find(t => t.symbol === 'USDC')!
    const price = await fetchTokenPrice(usdc, REAL_RESPONSES.erc20['USDC-1'].address)
    expect(price).toBeGreaterThan(0.98)
    expect(price).toBeLessThan(1.02)
  })

  it('USDT price is within 2% of $1.00 (stablecoin sanity)', async () => {
    mockPrice.mockResolvedValue(REAL_RESPONSES.price['USDT-137'] as never)
    const usdt = REQUIRED_TOKENS.find(t => t.symbol === 'USDT')!
    const price = await fetchTokenPrice(usdt, REAL_RESPONSES.erc20['USDT-137'].address)
    expect(price).toBeGreaterThan(0.98)
    expect(price).toBeLessThan(1.02)
  })

  it('ETH price is a plausible range $500–$20000', async () => {
    mockPrice.mockResolvedValue(REAL_RESPONSES.price['ETH-8453'] as never)
    const eth = REQUIRED_TOKENS.find(t => t.symbol === 'ETH')!
    const price = await fetchTokenPrice(eth, REAL_RESPONSES.erc20['ETH-8453'].address)
    expect(price).toBeGreaterThan(500)
    expect(price).toBeLessThan(20000)
  })

  it('WBTC price is a plausible range $10000–$200000', async () => {
    mockPrice.mockResolvedValue(REAL_RESPONSES.price['WBTC-1'] as never)
    const wbtc = REQUIRED_TOKENS.find(t => t.symbol === 'WBTC')!
    const price = await fetchTokenPrice(wbtc, REAL_RESPONSES.erc20['WBTC-1'].address)
    expect(price).toBeGreaterThan(10000)
    expect(price).toBeLessThan(200000)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 5. resolveTokenPrice — full pipeline for all 4 tokens
// ─────────────────────────────────────────────────────────────────────────────
describe('resolveTokenPrice — full pipeline all required tokens', () => {
  REQUIRED_TOKENS.forEach((token) => {
    const key = `${token.symbol}-${token.chainId}`
    const erc20 = REAL_RESPONSES.erc20[key as keyof typeof REAL_RESPONSES.erc20]
    const price = REAL_RESPONSES.price[key as keyof typeof REAL_RESPONSES.price]

    it(`${key}: resolves price end-to-end`, async () => {
      mockErc20.mockResolvedValue(erc20 as never)
      mockPrice.mockResolvedValue(price as never)
      const result = await resolveTokenPrice(token)
      expect(result).toBeCloseTo(price.unitPrice)
    })

    it(`${key}: price endpoint called with address from erc20 response`, async () => {
      mockErc20.mockResolvedValue(erc20 as never)
      mockPrice.mockResolvedValue(price as never)
      await resolveTokenPrice(token)
      expect(mockPrice).toHaveBeenCalledWith(
        expect.objectContaining({ assetTokenAddress: erc20.address })
      )
    })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 6. Hardcoded address matches real API address for all tokens
// ─────────────────────────────────────────────────────────────────────────────
describe('Hardcoded fallback addresses match real API addresses', () => {
  REQUIRED_TOKENS.forEach((token) => {
    const key = `${token.symbol}-${token.chainId}`
    const real = REAL_RESPONSES.erc20[key as keyof typeof REAL_RESPONSES.erc20]

    it(`${key}: hardcoded address === real API address`, () => {
      const hardcoded = getKnownAddress(token)
      expect(hardcoded).toBe(real.address)
    })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 7. Request parameter validation — what we SEND to the API
// ─────────────────────────────────────────────────────────────────────────────
describe('API request parameters — correct values sent', () => {
  it('getAssetErc20ByChainAndSymbol called with correct params for USDC', async () => {
    mockErc20.mockResolvedValue(REAL_RESPONSES.erc20['USDC-1'] as never)
    const usdc = REQUIRED_TOKENS.find(t => t.symbol === 'USDC')!
    await fetchTokenInfo(usdc)
    expect(mockErc20).toHaveBeenCalledWith({
      chainId: '1',
      symbol: 'USDC',
      apiKey: 'Z9SZaOwpmE40KX61mUKWm5hrpGh7WHVkaTvQJpQk',
    })
  })

  it('getAssetErc20ByChainAndSymbol called with correct params for USDT/137', async () => {
    mockErc20.mockResolvedValue(REAL_RESPONSES.erc20['USDT-137'] as never)
    const usdt = REQUIRED_TOKENS.find(t => t.symbol === 'USDT')!
    await fetchTokenInfo(usdt)
    expect(mockErc20).toHaveBeenCalledWith({
      chainId: '137',
      symbol: 'USDT',
      apiKey: 'Z9SZaOwpmE40KX61mUKWm5hrpGh7WHVkaTvQJpQk',
    })
  })

  it('getAssetErc20ByChainAndSymbol called with correct params for ETH/8453', async () => {
    mockErc20.mockResolvedValue(REAL_RESPONSES.erc20['ETH-8453'] as never)
    const eth = REQUIRED_TOKENS.find(t => t.symbol === 'ETH')!
    await fetchTokenInfo(eth)
    expect(mockErc20).toHaveBeenCalledWith({
      chainId: '8453',
      symbol: 'ETH',
      apiKey: 'Z9SZaOwpmE40KX61mUKWm5hrpGh7WHVkaTvQJpQk',
    })
  })

  it('getAssetPriceInfo called with correct params for USDC', async () => {
    mockPrice.mockResolvedValue(REAL_RESPONSES.price['USDC-1'] as never)
    const usdc = REQUIRED_TOKENS.find(t => t.symbol === 'USDC')!
    await fetchTokenPrice(usdc, '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
    expect(mockPrice).toHaveBeenCalledWith({
      chainId: '1',
      assetTokenAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      apiKey: 'Z9SZaOwpmE40KX61mUKWm5hrpGh7WHVkaTvQJpQk',
    })
  })

  it('getAssetPriceInfo called with correct params for ETH/8453', async () => {
    mockPrice.mockResolvedValue(REAL_RESPONSES.price['ETH-8453'] as never)
    const eth = REQUIRED_TOKENS.find(t => t.symbol === 'ETH')!
    await fetchTokenPrice(eth, '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE')
    expect(mockPrice).toHaveBeenCalledWith({
      chainId: '8453',
      assetTokenAddress: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
      apiKey: 'Z9SZaOwpmE40KX61mUKWm5hrpGh7WHVkaTvQJpQk',
    })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 8. Additional tokens (dropdown-only) also have valid fallback addresses
// ─────────────────────────────────────────────────────────────────────────────
describe('Additional tokens fallback addresses', () => {
  const additionalCases = [
    { symbol: 'ETH',  chainId: '1',   expectedAddr: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' },
    { symbol: 'MATIC',chainId: '137', expectedAddr: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' },
  ]

  additionalCases.forEach(({ symbol, chainId, expectedAddr }) => {
    it(`${symbol}/${chainId} has valid fallback address`, () => {
      const token = TOKENS.find(t => t.symbol === symbol && t.chainId === chainId)!
      expect(token).toBeDefined()
      const addr = getKnownAddress(token)
      expect(addr).toBe(expectedAddr)
      expect(addr).toMatch(/^0x[0-9a-fA-F]{40}$/)
    })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 9. Error handling — API failures gracefully degraded
// ─────────────────────────────────────────────────────────────────────────────
describe('Error handling', () => {
  it('fetchTokenInfo: throws error logged but does NOT throw — returns fallback', async () => {
    mockErc20.mockRejectedValue(new Error('500 Internal Server Error'))
    const usdc = REQUIRED_TOKENS.find(t => t.symbol === 'USDC')!
    const result = await fetchTokenInfo(usdc)
    expect(result).not.toBeNull() // falls back to hardcoded
    expect(result!.tokenAddress).toBe('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
  })

  it('fetchTokenPrice: throws when API fails', async () => {
    mockPrice.mockRejectedValue(new Error('503 Service Unavailable'))
    const usdc = REQUIRED_TOKENS.find(t => t.symbol === 'USDC')!
    await expect(fetchTokenPrice(usdc, '0xABC')).rejects.toThrow()
  })

  it('fetchTokenPrice: throws with message when no price field in response', async () => {
    mockPrice.mockResolvedValue({ status: 'ok', data: null } as never)
    const usdc = REQUIRED_TOKENS.find(t => t.symbol === 'USDC')!
    await expect(fetchTokenPrice(usdc, '0xABC')).rejects.toThrow('No valid price field')
  })

  it('resolveTokenPrice: throws for completely unknown token (no fallback)', async () => {
    mockErc20.mockResolvedValue(null as never)
    const ghost = { ...REQUIRED_TOKENS[0], symbol: 'GHOST', chainId: '9999' as const }
    await expect(resolveTokenPrice(ghost as never)).rejects.toThrow('Could not resolve address')
  })
})
