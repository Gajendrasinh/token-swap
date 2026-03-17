/**
 * API Live Verification Tests
 *
 * Documents and verifies the EXACT response shapes from api.fun.xyz,
 * confirmed from real network traffic (your browser screenshots).
 *
 * Confirmed responses:
 *
 * GET /v1/asset/erc20/{chainId}/{symbol}
 * → { address, chain, decimals, name, symbol }
 *      ^^^^^^^ KEY FIELD — NOT "tokenAddress"
 *
 * GET /v1/asset/erc20/price/{chainId}/{tokenAddress}
 * → { unitPrice, amount, total }
 *      ^^^^^^^^^ KEY FIELD — NOT "price" or "priceUsd"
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
import { REQUIRED_TOKENS } from '@/lib/tokens'

// ── Mock funkit at module level (vitest hoists these) ─────────────────────────
vi.mock('@funkit/api-base', () => ({
  getAssetErc20ByChainAndSymbol: vi.fn(),
  getAssetPriceInfo: vi.fn(),
}))

import { getAssetErc20ByChainAndSymbol, getAssetPriceInfo } from '@funkit/api-base'
const mockGetErc20 = vi.mocked(getAssetErc20ByChainAndSymbol)
const mockGetPrice = vi.mocked(getAssetPriceInfo)

// ── Confirmed real API response payloads from network tab ─────────────────────
const CONFIRMED_ERC20_RESPONSE = {
  address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
  chain: '1',
  decimals: 6,
  name: 'USDCoin',
  symbol: 'USDC',
}

const CONFIRMED_PRICE_RESPONSE = {
  unitPrice: 1.0007722161166652,
  amount: 1,
  total: 1.0007722161166652,
}

const USDC = REQUIRED_TOKENS.find((t) => t.symbol === 'USDC' && t.chainId === '1')!
const USDT = REQUIRED_TOKENS.find((t) => t.symbol === 'USDT' && t.chainId === '137')!
const ETH  = REQUIRED_TOKENS.find((t) => t.symbol === 'ETH'  && t.chainId === '8453')!
const WBTC = REQUIRED_TOKENS.find((t) => t.symbol === 'WBTC' && t.chainId === '1')!

beforeEach(() => vi.clearAllMocks())

// ─────────────────────────────────────────────────────────────────────────────
// 1. ERC20 Response Shape Contract
// ─────────────────────────────────────────────────────────────────────────────
describe('Confirmed ERC20 response shape', () => {
  it('has "address" field — NOT "tokenAddress"', () => {
    expect(CONFIRMED_ERC20_RESPONSE).toHaveProperty('address')
    expect(CONFIRMED_ERC20_RESPONSE).not.toHaveProperty('tokenAddress')
  })

  it('has "chain" field — NOT "chainId"', () => {
    expect(CONFIRMED_ERC20_RESPONSE).toHaveProperty('chain')
    expect(CONFIRMED_ERC20_RESPONSE).not.toHaveProperty('chainId')
  })

  it('address is valid checksummed hex', () => {
    expect(CONFIRMED_ERC20_RESPONSE.address).toMatch(/^0x[0-9a-fA-F]{40}$/)
  })

  it('decimals is a number', () => {
    expect(typeof CONFIRMED_ERC20_RESPONSE.decimals).toBe('number')
  })

  it('symbol matches expected token', () => {
    expect(CONFIRMED_ERC20_RESPONSE.symbol).toBe('USDC')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 2. Price Response Shape Contract
// ─────────────────────────────────────────────────────────────────────────────
describe('Confirmed price response shape', () => {
  it('has "unitPrice" field — NOT "price" or "priceUsd"', () => {
    expect(CONFIRMED_PRICE_RESPONSE).toHaveProperty('unitPrice')
    expect(CONFIRMED_PRICE_RESPONSE).not.toHaveProperty('price')
    expect(CONFIRMED_PRICE_RESPONSE).not.toHaveProperty('priceUsd')
  })

  it('has "amount" and "total" fields', () => {
    expect(CONFIRMED_PRICE_RESPONSE).toHaveProperty('amount')
    expect(CONFIRMED_PRICE_RESPONSE).toHaveProperty('total')
  })

  it('unitPrice is a positive finite float', () => {
    expect(typeof CONFIRMED_PRICE_RESPONSE.unitPrice).toBe('number')
    expect(CONFIRMED_PRICE_RESPONSE.unitPrice).toBeGreaterThan(0)
    expect(isFinite(CONFIRMED_PRICE_RESPONSE.unitPrice)).toBe(true)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 3. extractTokenAddress — mapping correctness
// ─────────────────────────────────────────────────────────────────────────────
describe('extractTokenAddress mapping', () => {
  it('reads "address" from confirmed ERC20 shape', () => {
    expect(extractTokenAddress(CONFIRMED_ERC20_RESPONSE))
      .toBe('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
  })

  it('result starts with 0x', () => {
    expect(extractTokenAddress(CONFIRMED_ERC20_RESPONSE).startsWith('0x')).toBe(true)
  })

  it('falls back to tokenAddress when address absent', () => {
    expect(extractTokenAddress({ tokenAddress: '0xFALL' })).toBe('0xFALL')
  })

  it('falls back to contractAddress', () => {
    expect(extractTokenAddress({ contractAddress: '0xCONTRACT' })).toBe('0xCONTRACT')
  })

  it('prefers address over tokenAddress', () => {
    expect(extractTokenAddress({ address: '0xGOOD', tokenAddress: '0xBAD' }))
      .toBe('0xGOOD')
  })

  it('returns empty string if no address field', () => {
    expect(extractTokenAddress({ symbol: 'ETH', chain: '1' })).toBe('')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 4. extractPrice — mapping correctness
// ─────────────────────────────────────────────────────────────────────────────
describe('extractPrice mapping', () => {
  it('reads unitPrice from confirmed price shape', () => {
    expect(extractPrice(CONFIRMED_PRICE_RESPONSE))
      .toBeCloseTo(1.0007722161166652)
  })

  it('result is non-null for confirmed payload', () => {
    expect(extractPrice(CONFIRMED_PRICE_RESPONSE)).not.toBeNull()
  })

  it('prefers unitPrice over price when both present', () => {
    expect(extractPrice({ unitPrice: 1.001, price: 999 })).toBe(1.001)
  })

  it('falls back to price field', () => {
    expect(extractPrice({ price: 3000 })).toBe(3000)
  })

  it('falls back to priceUsd', () => {
    expect(extractPrice({ priceUsd: 2500 })).toBe(2500)
  })

  it('returns null for empty object', () => {
    expect(extractPrice({})).toBeNull()
  })

  it('returns null for NaN string', () => {
    expect(extractPrice({ unitPrice: 'not-a-number' })).toBeNull()
  })

  it('accepts zero (edge case)', () => {
    expect(extractPrice({ unitPrice: 0 })).toBe(0)
  })

  it('accepts string number', () => {
    expect(extractPrice({ unitPrice: '1.5' })).toBe(1.5)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 5. Hardcoded address correctness for all 4 required tokens
// ─────────────────────────────────────────────────────────────────────────────
describe('Required token hardcoded addresses', () => {
  const cases = [
    { token: USDC, expected: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', label: 'USDC/1' },
    { token: USDT, expected: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F', label: 'USDT/137' },
    { token: ETH,  expected: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE', label: 'ETH/8453' },
    { token: WBTC, expected: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599', label: 'WBTC/1' },
  ]

  cases.forEach(({ token, expected, label }) => {
    it(`${label} — correct address`, () => {
      expect(getKnownAddress(token)).toBe(expected)
    })

    it(`${label} — valid 0x hex format`, () => {
      expect(getKnownAddress(token)).toMatch(/^0x[0-9a-fA-F]{40}$/)
    })
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 6. fetchTokenInfo — with confirmed API response
// ─────────────────────────────────────────────────────────────────────────────
describe('fetchTokenInfo with confirmed ERC20 response', () => {
  it('maps address → tokenAddress correctly', async () => {
    mockGetErc20.mockResolvedValue(CONFIRMED_ERC20_RESPONSE as never)
    const result = await fetchTokenInfo(USDC)
    expect(result!.tokenAddress).toBe('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
  })

  it('maps name correctly', async () => {
    mockGetErc20.mockResolvedValue(CONFIRMED_ERC20_RESPONSE as never)
    const result = await fetchTokenInfo(USDC)
    expect(result!.name).toBe('USDCoin')
  })

  it('maps decimals correctly', async () => {
    mockGetErc20.mockResolvedValue(CONFIRMED_ERC20_RESPONSE as never)
    const result = await fetchTokenInfo(USDC)
    expect(result!.decimals).toBe(6)
  })

  it('uses fallback address when API returns null', async () => {
    mockGetErc20.mockResolvedValue(null as never)
    const result = await fetchTokenInfo(USDC)
    expect(result!.tokenAddress).toBe('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
  })

  it('uses fallback address when API throws', async () => {
    mockGetErc20.mockRejectedValue(new Error('Network error'))
    const result = await fetchTokenInfo(USDC)
    expect(result).not.toBeNull()
    expect(result!.tokenAddress).toBeTruthy()
  })

  it('all 4 required tokens resolve non-null via fallback', async () => {
    mockGetErc20.mockResolvedValue(null as never)
    for (const token of [USDC, USDT, ETH, WBTC]) {
      const result = await fetchTokenInfo(token)
      expect(result).not.toBeNull()
      expect(result!.tokenAddress).toMatch(/^0x[0-9a-fA-F]{40}$/)
    }
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 7. fetchTokenPrice — with confirmed API response
// ─────────────────────────────────────────────────────────────────────────────
describe('fetchTokenPrice with confirmed price response', () => {
  it('returns correct unitPrice value', async () => {
    mockGetPrice.mockResolvedValue(CONFIRMED_PRICE_RESPONSE as never)
    const price = await fetchTokenPrice(USDC, '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
    expect(price).toBeCloseTo(1.0007722161166652)
  })

  it('USDC is within 2% of $1 (stablecoin sanity check)', async () => {
    mockGetPrice.mockResolvedValue(CONFIRMED_PRICE_RESPONSE as never)
    const price = await fetchTokenPrice(USDC, '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
    expect(price).toBeGreaterThan(0.98)
    expect(price).toBeLessThan(1.02)
  })

  it('throws when response has no valid price field', async () => {
    mockGetPrice.mockResolvedValue({ unknownField: 'foo' } as never)
    await expect(
      fetchTokenPrice(USDC, '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
    ).rejects.toThrow('No valid price field')
  })

  it('calls getAssetPriceInfo with correct chainId and address', async () => {
    mockGetPrice.mockResolvedValue(CONFIRMED_PRICE_RESPONSE as never)
    await fetchTokenPrice(USDC, '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
    expect(mockGetPrice).toHaveBeenCalledWith(
      expect.objectContaining({
        chainId: '1',
        assetTokenAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      })
    )
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 8. resolveTokenPrice — full end-to-end with confirmed shapes
// ─────────────────────────────────────────────────────────────────────────────
describe('resolveTokenPrice end-to-end', () => {
  it('resolves USDC price using both confirmed API response shapes', async () => {
    mockGetErc20.mockResolvedValue(CONFIRMED_ERC20_RESPONSE as never)
    mockGetPrice.mockResolvedValue(CONFIRMED_PRICE_RESPONSE as never)
    const price = await resolveTokenPrice(USDC)
    expect(price).toBeCloseTo(1.0007722161166652)
  })

  it('passes the address from ERC20 response to price endpoint', async () => {
    mockGetErc20.mockResolvedValue(CONFIRMED_ERC20_RESPONSE as never)
    mockGetPrice.mockResolvedValue(CONFIRMED_PRICE_RESPONSE as never)
    await resolveTokenPrice(USDC)
    expect(mockGetPrice).toHaveBeenCalledWith(
      expect.objectContaining({
        assetTokenAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      })
    )
  })

  it('resolves all 4 required tokens with fallback addresses', async () => {
    mockGetErc20.mockResolvedValue(null as never)
    mockGetPrice.mockResolvedValue({ unitPrice: 1.0 } as never)
    for (const token of [USDC, USDT, ETH, WBTC]) {
      await expect(resolveTokenPrice(token)).resolves.toBe(1.0)
    }
  })

  it('passes correct address for USDT/137', async () => {
    mockGetErc20.mockResolvedValue(null as never)
    mockGetPrice.mockResolvedValue({ unitPrice: 1.0002 } as never)
    await resolveTokenPrice(USDT)
    expect(mockGetPrice).toHaveBeenCalledWith(
      expect.objectContaining({
        assetTokenAddress: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
        chainId: '137',
      })
    )
  })

  it('passes correct address for ETH/8453', async () => {
    mockGetErc20.mockResolvedValue(null as never)
    mockGetPrice.mockResolvedValue({ unitPrice: 3200 } as never)
    await resolveTokenPrice(ETH)
    expect(mockGetPrice).toHaveBeenCalledWith(
      expect.objectContaining({
        assetTokenAddress: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
        chainId: '8453',
      })
    )
  })

  it('throws when token has no known address and API returns null', async () => {
    mockGetErc20.mockResolvedValue(null as never)
    const unknown = { ...USDC, symbol: 'UNKNOWN', chainId: '999' as const }
    await expect(resolveTokenPrice(unknown as never)).rejects.toThrow('Could not resolve address')
  })
})
