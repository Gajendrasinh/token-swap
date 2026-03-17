/**
 * @file hooks/useSwapCalculation.ts
 * @description Pure memoised hook that derives a `SwapQuote` from two token
 * prices and a USD input amount.
 *
 * Kept separate from data-fetching hooks so it can be unit-tested without
 * mounting components or mocking network calls.
 */

import { useMemo } from 'react'
import type { TokenConfig, SwapQuote } from '@/types'

/** Input parameters for the swap calculation hook. */
export interface UseSwapCalculationParams {
  fromToken:  TokenConfig | null
  toToken:    TokenConfig | null
  /** USD price per unit of the source token. */
  fromPrice:  number | null | undefined
  /** USD price per unit of the target token. */
  toPrice:    number | null | undefined
  /** USD amount the user entered. */
  usdAmount:  number
}

/** Return shape of `useSwapCalculation`. */
export interface UseSwapCalculationResult {
  /** Populated quote when all inputs are valid, otherwise `null`. */
  quote:   SwapQuote | null
  /** `true` when a valid quote is available. */
  isReady: boolean
}

/**
 * Calculates a swap quote from USD amount and current token prices.
 *
 * Returns `{ quote: null, isReady: false }` when:
 *   - Either token is not selected.
 *   - Either price is null / zero / non-finite.
 *   - `usdAmount` is zero or negative.
 *
 * @param params - Tokens, prices, and USD amount.
 * @returns Memoised quote object and readiness flag.
 */
export const useSwapCalculation = (
  params: UseSwapCalculationParams,
): UseSwapCalculationResult =>
  useMemo((): UseSwapCalculationResult => {
    const { fromToken, toToken, fromPrice, toPrice, usdAmount } = params

    const isValid =
      fromToken != null &&
      toToken   != null &&
      fromPrice != null &&
      toPrice   != null &&
      isFinite(fromPrice) &&
      isFinite(toPrice)  &&
      fromPrice > 0      &&
      toPrice   > 0      &&
      usdAmount > 0

    if (!isValid) return { quote: null, isReady: false }

    const fromAmount   = usdAmount / fromPrice!
    const toAmount     = usdAmount / toPrice!
    const exchangeRate = fromPrice! / toPrice!   // 1 fromToken = x toTokens

    return {
      quote: {
        fromToken:    fromToken!,
        toToken:      toToken!,
        usdAmount,
        fromAmount,
        toAmount,
        exchangeRate,
        priceImpact:  0.05, // Simulated — real value requires DEX routing API
      },
      isReady: true,
    }
  }, [
    params.fromToken,
    params.toToken,
    params.fromPrice,
    params.toPrice,
    params.usdAmount,
  ])
