/**
 * @file hooks/useTokenPrice.ts
 * @description TanStack Query hooks for fetching live token USD prices.
 *
 * Caching strategy:
 *   - staleTime: 30 s  — serve cached data immediately; refetch in background.
 *   - gcTime:    60 s  — keep unused queries in memory for fast re-mount.
 *   - refetchInterval: 30 s — auto-refresh while the tab is visible.
 *   - retry: 2 attempts with exponential back-off (max 8 s).
 */

import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { resolveTokenPrice } from '@/lib/api'
import {
  getTokenKey,
  PRICE_STALE_TIME,
  PRICE_GC_TIME,
  PRICE_REFETCH_INTERVAL,
} from '@/lib/tokens'
import type { TokenConfig } from '@/types'

/**
 * Fetches and caches the USD price for a single token.
 *
 * @param token - Token to price, or `null` to skip fetching (query stays idle).
 * @returns TanStack Query result containing `data: number` (USD price) when resolved.
 */
export const useTokenPrice = (
  token: TokenConfig | null,
): UseQueryResult<number, Error> =>
  useQuery({
    queryKey: ['tokenPrice', token ? getTokenKey(token) : null],
    queryFn:  async (): Promise<number> => {
      if (!token) throw new Error('No token provided')
      console.debug(`[useTokenPrice] Fetching ${token.symbol}@${token.chainId}`)
      const price = await resolveTokenPrice(token)
      console.debug(`[useTokenPrice] ${token.symbol} = $${price}`)
      return price
    },
    enabled:         token !== null,
    staleTime:       PRICE_STALE_TIME,
    gcTime:          PRICE_GC_TIME,
    refetchInterval: PRICE_REFETCH_INTERVAL,
    refetchOnWindowFocus: true,
    retry:           2,
    retryDelay:      (attempt) => Math.min(1_000 * 2 ** attempt, 8_000),
  })

/** Shape returned by `useSwapPrices`. */
export interface SwapPrices {
  from: UseQueryResult<number, Error>
  to:   UseQueryResult<number, Error>
}

/**
 * Fetches prices for both the source and target token simultaneously.
 * The two queries run in parallel; each has independent loading/error state.
 *
 * @param fromToken - Source token, or `null` to skip.
 * @param toToken   - Target token, or `null` to skip.
 */
export const useSwapPrices = (
  fromToken: TokenConfig | null,
  toToken:   TokenConfig | null,
): SwapPrices => ({
  from: useTokenPrice(fromToken),
  to:   useTokenPrice(toToken),
})
