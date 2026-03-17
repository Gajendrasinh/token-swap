import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  extractPrice,
  extractTokenAddress,
  getKnownAddress,
  fetchTokenInfo,
  fetchTokenPrice,
  resolveTokenPrice,
} from '@/lib/api'
import { REQUIRED_TOKENS } from '@/lib/tokens'

// ── Mock @funkit/api-base ─────────────────────────────────────────────────────
vi.mock('@funkit/api-base', () => ({
  getAssetErc20ByChainAndSymbol: vi.fn(),
  getAssetPriceInfo: vi.fn(),
}))

import { getAssetErc20ByChainAndSymbol, getAssetPriceInfo } from '@funkit/api-base'

const mockGetErc20 = vi.mocked(getAssetErc20ByChainAndSymbol)
const mockGetPrice = vi.mocked(getAssetPriceInfo)

const USDC = REQUIRED_TOKENS.find((t) => t.symbol === 'USDC' && t.chainId === '1')!
const ETH_BASE = REQUIRED_TOKENS.find((t) => t.symbol === 'ETH' && t.chainId === '8453')!
const USDT = REQUIRED_TOKENS.find((t) => t.symbol === 'USDT' && t.chainId === '137')!
const WBTC = REQUIRED_TOKENS.find((t) => t.symbol === 'WBTC' && t.chainId === '1')!

// ── extractPrice ──────────────────────────────────────────────────────────────
describe('extractPrice', () => {
  it('reads unitPrice (confirmed API field)', () => {
    expect(extractPrice({ unitPrice: 1.0007, amount: 1, total: 1.0007 })).toBe(1.0007)
  })

  it('falls back to price field', () => {
    expect(extractPrice({ price: 3000 })).toBe(3000)
  })

  it('falls back to priceUsd', () => {
    expect(extractPrice({ priceUsd: 2500.5 })).toBe(2500.5)
  })

  it('falls back to usdPrice', () => {
    expect(extractPrice({ usdPrice: 42000 })).toBe(42000)
  })

  it('falls back to value', () => {
    expect(extractPrice({ value: 99.9 })).toBe(99.9)
  })

  it('returns null for empty object', () => {
    expect(extractPrice({})).toBeNull()
  })

  it('returns null for NaN value', () => {
    expect(extractPrice({ unitPrice: 'not-a-number' })).toBeNull()
  })

  it('handles string number (coerces correctly)', () => {
    expect(extractPrice({ unitPrice: '1.5' })).toBe(1.5)
  })

  it('reads price nested in data array', () => {
    expect(extractPrice({ data: [{ unitPrice: 55.5 }] })).toBe(55.5)
  })
})

// ── extractTokenAddress ───────────────────────────────────────────────────────
describe('extractTokenAddress', () => {
  it('reads address field (confirmed API response shape)', () => {
    expect(extractTokenAddress({ address: '0xABC', chain: '1' })).toBe('0xABC')
  })

  it('falls back to tokenAddress', () => {
    expect(extractTokenAddress({ tokenAddress: '0xDEF' })).toBe('0xDEF')
  })

  it('falls back to contractAddress', () => {
    expect(extractTokenAddress({ contractAddress: '0x123' })).toBe('0x123')
  })

  it('falls back to token_address', () => {
    expect(extractTokenAddress({ token_address: '0x456' })).toBe('0x456')
  })

  it('returns empty string if no address field found', () => {
    expect(extractTokenAddress({ symbol: 'ETH' })).toBe('')
  })
})

// ── getKnownAddress ───────────────────────────────────────────────────────────
describe('getKnownAddress', () => {
  it('returns USDC/1 address', () => {
    expect(getKnownAddress(USDC)).toBe('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
  })

  it('returns WBTC/1 address', () => {
    expect(getKnownAddress(WBTC)).toBe('0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599')
  })

  it('returns USDT/137 address', () => {
    expect(getKnownAddress(USDT)).toBe('0xc2132D05D31c914a87C6611C10748AEb04B58e8F')
  })

  it('returns ETH/8453 canonical placeholder address', () => {
    expect(getKnownAddress(ETH_BASE)).toBe('0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE')
  })

  it('returns undefined for unknown token', () => {
    const unknown = { ...USDC, symbol: 'UNKNOWN', chainId: '999' as const }
    expect(getKnownAddress(unknown as never)).toBeUndefined()
  })
})

// ── fetchTokenInfo ────────────────────────────────────────────────────────────
describe('fetchTokenInfo', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns token info from API response (address field)', async () => {
    mockGetErc20.mockResolvedValue({
      address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      chain: '1',
      decimals: 6,
      name: 'USDCoin',
      symbol: 'USDC',
    } as never)

    const result = await fetchTokenInfo(USDC)
    expect(result).not.toBeNull()
    expect(result!.tokenAddress).toBe('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
    expect(result!.symbol).toBe('USDC')
    expect(result!.decimals).toBe(6)
  })

  it('falls back to hardcoded address when API returns null', async () => {
    mockGetErc20.mockResolvedValue(null as never)

    const result = await fetchTokenInfo(USDC)
    expect(result).not.toBeNull()
    expect(result!.tokenAddress).toBe('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
  })

  it('falls back to hardcoded address when API throws', async () => {
    mockGetErc20.mockRejectedValue(new Error('Network error'))

    const result = await fetchTokenInfo(USDC)
    expect(result).not.toBeNull()
    expect(result!.tokenAddress).toBe('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
  })

  it('falls back to hardcoded address when API returns object with no address', async () => {
    mockGetErc20.mockResolvedValue({ symbol: 'USDC' } as never)

    const result = await fetchTokenInfo(USDC)
    expect(result!.tokenAddress).toBe('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
  })

  it('returns null for unknown token with no hardcoded address', async () => {
    mockGetErc20.mockResolvedValue(null as never)
    const unknown = { ...USDC, symbol: 'UNKNOWN', chainId: '999' as const }
    const result = await fetchTokenInfo(unknown as never)
    expect(result).toBeNull()
  })

  it('works for all 4 required tokens via fallback', async () => {
    mockGetErc20.mockResolvedValue(null as never)
    for (const token of REQUIRED_TOKENS) {
      const result = await fetchTokenInfo(token)
      expect(result).not.toBeNull()
      expect(result!.tokenAddress).toBeTruthy()
    }
  })
})

// ── fetchTokenPrice ───────────────────────────────────────────────────────────
describe('fetchTokenPrice', () => {
  beforeEach(() => vi.clearAllMocks())

  it('reads unitPrice from confirmed API response shape', async () => {
    mockGetPrice.mockResolvedValue({
      unitPrice: 1.0007722161166652,
      amount: 1,
      total: 1.0007722161166652,
    } as never)

    const price = await fetchTokenPrice(USDC, '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48')
    expect(price).toBeCloseTo(1.0007722161166652)
  })

  it('reads ETH price (large value)', async () => {
    mockGetPrice.mockResolvedValue({ unitPrice: 3245.67 } as never)
    const price = await fetchTokenPrice(ETH_BASE, '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE')
    expect(price).toBeCloseTo(3245.67)
  })

  it('reads WBTC price (very large value)', async () => {
    mockGetPrice.mockResolvedValue({ unitPrice: 67890.12 } as never)
    const price = await fetchTokenPrice(WBTC, '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599')
    expect(price).toBeCloseTo(67890.12)
  })

  it('also works with price field as fallback', async () => {
    mockGetPrice.mockResolvedValue({ price: 2999.99 } as never)
    const price = await fetchTokenPrice(ETH_BASE, '0xEeee')
    expect(price).toBeCloseTo(2999.99)
  })

  it('throws when no valid price field in response', async () => {
    mockGetPrice.mockResolvedValue({ unknownField: 'foo' } as never)
    await expect(fetchTokenPrice(USDC, '0xABC')).rejects.toThrow('No valid price field')
  })

  it('throws when API call fails', async () => {
    mockGetPrice.mockRejectedValue(new Error('500 Server Error'))
    await expect(fetchTokenPrice(USDC, '0xABC')).rejects.toThrow()
  })
})

// ── resolveTokenPrice ─────────────────────────────────────────────────────────
describe('resolveTokenPrice', () => {
  beforeEach(() => vi.clearAllMocks())

  it('resolves USDC price end-to-end', async () => {
    mockGetErc20.mockResolvedValue({
      address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      symbol: 'USDC',
      decimals: 6,
    } as never)
    mockGetPrice.mockResolvedValue({ unitPrice: 1.0008 } as never)

    const price = await resolveTokenPrice(USDC)
    expect(price).toBeCloseTo(1.0008)
  })

  it('resolves price using hardcoded fallback address', async () => {
    mockGetErc20.mockResolvedValue(null as never)
    mockGetPrice.mockResolvedValue({ unitPrice: 3000 } as never)

    const price = await resolveTokenPrice(ETH_BASE)
    expect(price).toBe(3000)
    // Confirm it called getAssetPriceInfo with the known address
    expect(mockGetPrice).toHaveBeenCalledWith(
      expect.objectContaining({
        assetTokenAddress: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
        chainId: '8453',
      })
    )
  })

  it('throws when token address cannot be resolved', async () => {
    mockGetErc20.mockResolvedValue(null as never)
    const unknown = { ...USDC, symbol: 'UNKNOWN', chainId: '999' as const }
    await expect(resolveTokenPrice(unknown as never)).rejects.toThrow('Could not resolve address')
  })

  it('resolves all 4 required tokens without API token lookup', async () => {
    mockGetErc20.mockResolvedValue(null as never)
    mockGetPrice.mockResolvedValue({ unitPrice: 1.0 } as never)

    for (const token of REQUIRED_TOKENS) {
      await expect(resolveTokenPrice(token)).resolves.toBe(1.0)
    }
  })
})
