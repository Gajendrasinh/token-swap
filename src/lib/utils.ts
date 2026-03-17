/**
 * @file lib/utils.ts
 * @description Pure utility functions: class merging, number formatting, debounce.
 * All functions are side-effect free and fully typed.
 */

import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merges Tailwind CSS class names, resolving conflicts via `tailwind-merge`
 * and handling conditional values via `clsx`.
 *
 * @param inputs - Any mix of strings, arrays, or conditional class values.
 * @returns Merged, deduplicated class string.
 *
 * @example
 * cn('px-4', isActive && 'bg-blue-500', 'text-sm') // → "px-4 bg-blue-500 text-sm"
 */
export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs))

/**
 * Formats a number as a USD currency string.
 *
 * @param value   - Numeric USD amount.
 * @param compact - When `true`, abbreviates large values (1500 → "$1.5K").
 * @returns Formatted string, e.g. `"$1,234.56"` or `"$1.2M"`.
 */
export const formatUsd = (value: number, compact = false): string => {
  if (compact && value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`
  }
  if (compact && value >= 1_000) {
    return `$${(value / 1_000).toFixed(1)}K`
  }
  return new Intl.NumberFormat('en-US', {
    style:                 'currency',
    currency:              'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

/**
 * Formats a token amount with symbol-appropriate decimal precision:
 * - Stablecoins (USDC, USDT, DAI): 2 decimal places.
 * - BTC-family (WBTC, BTC): up to 6 decimal places.
 * - ETH and others: 2–4 decimal places; exponential for very small values.
 *
 * @param amount - Raw token quantity.
 * @param symbol - Token ticker used to select formatting rules.
 * @returns Human-readable string or `"—"` for invalid inputs.
 */
export const formatTokenAmount = (amount: number, symbol: string): string => {
  if (!isFinite(amount) || isNaN(amount)) return '—'
  if (amount === 0) return '0'

  const STABLECOINS  = new Set(['USDC', 'USDT', 'DAI', 'BUSD'])
  const BTC_VARIANTS = new Set(['WBTC', 'BTC'])

  if (BTC_VARIANTS.has(symbol)) {
    return amount.toLocaleString('en-US', {
      minimumFractionDigits: 4,
      maximumFractionDigits: 6,
    })
  }

  if (STABLECOINS.has(symbol)) {
    return amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }

  if (amount < 0.0001) return amount.toExponential(4)

  if (amount < 1) {
    return amount.toLocaleString('en-US', {
      minimumFractionDigits: 4,
      maximumFractionDigits: 6,
    })
  }

  return amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })
}

/**
 * Formats a USD price with precision scaled to magnitude:
 * - ≥ 1000: two decimal places with thousands separator.
 * - 1–999:  two to four decimal places.
 * - < 1:    four to six decimal places.
 *
 * @param price - USD price per token.
 * @returns Formatted price string without the `$` prefix.
 */
export const formatPrice = (price: number): string => {
  if (price >= 1_000) {
    return price.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }
  if (price >= 1) {
    return price.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    })
  }
  return price.toLocaleString('en-US', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 6,
  })
}

/**
 * Returns a debounced version of `fn` that delays invocation until
 * `delay` ms have elapsed since the last call.
 *
 * @param fn    - Function to debounce.
 * @param delay - Delay in milliseconds.
 * @returns Debounced function with the same signature as `fn`.
 */
export const debounce = <T extends (...args: Parameters<T>) => void>(
  fn: T,
  delay: number,
): ((...args: Parameters<T>) => void) => {
  let timer: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>): void => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}
