import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { useTokenPrice, useSwapPrices } from '@/hooks/useTokenPrice'
import { useSwapCalculation } from '@/hooks/useSwapCalculation'
import { REQUIRED_TOKENS } from '@/lib/tokens'

vi.mock('@/lib/api', () => ({
  resolveTokenPrice: vi.fn(),
}))

import { resolveTokenPrice } from '@/lib/api'
const mockResolvePrice = vi.mocked(resolveTokenPrice)

const USDC = REQUIRED_TOKENS[0]
const ETH = REQUIRED_TOKENS[2]
const WBTC = REQUIRED_TOKENS[3]

function makeWrapper() {
  const qc = new QueryClient({
    defaultOptions: { 
      queries: { 
        retry: false, 
        gcTime: 0,
        refetchOnWindowFocus: false,
        retryDelay: 0,
      } 
    },
  })
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: qc }, children)
}

// ── useTokenPrice ─────────────────────────────────────────────────────────────
describe('useTokenPrice', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it('returns price when API succeeds', async () => {
    mockResolvePrice.mockResolvedValue(1.0008)
    const { result } = renderHook(() => useTokenPrice(USDC), { wrapper: makeWrapper() })
    await act(async () => {
      await waitFor(() => expect(result.current.isSuccess).toBe(true))
    })
    expect(result.current.data).toBeCloseTo(1.0008)
  })

  it('returns isError when API fails', async () => {
    mockResolvePrice.mockRejectedValue(new Error('API error'))
    const { result } = renderHook(() => useTokenPrice(USDC), { wrapper: makeWrapper() })
    await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 10000 })
  })

  it('does not fetch when token is null', async () => {
    const { result } = renderHook(() => useTokenPrice(null), { wrapper: makeWrapper() })
    expect(result.current.fetchStatus).toBe('idle')
    expect(mockResolvePrice).not.toHaveBeenCalled()
  })

  it('is initially loading when token provided', () => {
    mockResolvePrice.mockResolvedValue(3000)
    const { result } = renderHook(() => useTokenPrice(ETH), { wrapper: makeWrapper() })
    expect(result.current.isLoading).toBe(true)
  })
})

// ── useSwapPrices ─────────────────────────────────────────────────────────────
describe('useSwapPrices', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it('fetches both token prices simultaneously', async () => {
    mockResolvePrice
      .mockResolvedValueOnce(1.0)
      .mockResolvedValueOnce(3000)

    const { result } = renderHook(
      () => useSwapPrices(USDC, ETH),
      { wrapper: makeWrapper() }
    )

    await act(async () => {
      await waitFor(() => {
        expect(result.current.from.isSuccess).toBe(true)
        expect(result.current.to.isSuccess).toBe(true)
      })
    })

    expect(result.current.from.data).toBe(1.0)
    expect(result.current.to.data).toBe(3000)
  })

  it('handles partial failure gracefully', async () => {
    vi.useRealTimers()
    mockResolvePrice
      .mockResolvedValueOnce(1.0)
      .mockRejectedValue(new Error('failed'))

    const { result } = renderHook(
      () => useSwapPrices(USDC, ETH),
      { wrapper: makeWrapper() }
    )

    // hook has retry:2 with retryDelay up to 8s, but defaultOptions retry:false
    // should override per react-query v5 docs. Wait generously just in case.
    await waitFor(() => {
      expect(result.current.from.isSuccess).toBe(true)
      expect(result.current.to.isError).toBe(true)
    }, { timeout: 15000 })
  }, 20000)
})

// ── useSwapCalculation ────────────────────────────────────────────────────────
describe('useSwapCalculation', () => {
  it('calculates correct from/to amounts', () => {
    const { result } = renderHook(() =>
      useSwapCalculation({
        fromToken: USDC,
        toToken: ETH,
        fromPrice: 1.0,
        toPrice: 2000,
        usdAmount: 1000,
      })
    )
    expect(result.current.quote).not.toBeNull()
    expect(result.current.quote!.fromAmount).toBeCloseTo(1000)   // 1000 / 1.0
    expect(result.current.quote!.toAmount).toBeCloseTo(0.5)      // 1000 / 2000
    expect(result.current.isReady).toBe(true)
  })

  it('calculates correct exchange rate', () => {
    const { result } = renderHook(() =>
      useSwapCalculation({
        fromToken: ETH,
        toToken: WBTC,
        fromPrice: 3000,
        toPrice: 60000,
        usdAmount: 3000,
      })
    )
    // 1 ETH = 3000/60000 = 0.05 WBTC
    expect(result.current.quote!.exchangeRate).toBeCloseTo(0.05)
  })

  it('returns null quote when usdAmount is 0', () => {
    const { result } = renderHook(() =>
      useSwapCalculation({
        fromToken: USDC,
        toToken: ETH,
        fromPrice: 1.0,
        toPrice: 2000,
        usdAmount: 0,
      })
    )
    expect(result.current.quote).toBeNull()
    expect(result.current.isReady).toBe(false)
  })

  it('returns null quote when fromPrice is null', () => {
    const { result } = renderHook(() =>
      useSwapCalculation({
        fromToken: USDC,
        toToken: ETH,
        fromPrice: null,
        toPrice: 2000,
        usdAmount: 500,
      })
    )
    expect(result.current.quote).toBeNull()
  })

  it('returns null quote when toPrice is null', () => {
    const { result } = renderHook(() =>
      useSwapCalculation({
        fromToken: USDC,
        toToken: ETH,
        fromPrice: 1.0,
        toPrice: null,
        usdAmount: 500,
      })
    )
    expect(result.current.quote).toBeNull()
  })

  it('returns null quote when either token is null', () => {
    const { result } = renderHook(() =>
      useSwapCalculation({
        fromToken: null,
        toToken: ETH,
        fromPrice: 1.0,
        toPrice: 2000,
        usdAmount: 500,
      })
    )
    expect(result.current.quote).toBeNull()
  })

  it('handles very small USD amounts correctly', () => {
    const { result } = renderHook(() =>
      useSwapCalculation({
        fromToken: USDC,
        toToken: ETH,
        fromPrice: 1.0,
        toPrice: 3000,
        usdAmount: 0.01,
      })
    )
    expect(result.current.quote!.toAmount).toBeCloseTo(0.0000033333)
  })
})
