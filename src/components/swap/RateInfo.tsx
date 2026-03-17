/**
 * @file components/swap/RateInfo.tsx
 * @description Exchange rate summary row with copy-to-clipboard.
 *
 * UX pattern (CoinMarketCap): the exchange rate is the most shareable
 * data point. Making the row clickable with a hover-revealed copy icon
 * adds utility without cluttering the layout.
 */

import { useState } from 'react'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatTokenAmount } from '@/lib/utils'
import type { SwapQuote } from '@/types'

interface RateInfoProps {
  /** Populated quote to display, or `null` when not yet available. */
  quote:     SwapQuote | null
  /** Shows a skeleton placeholder when `true`. */
  isLoading: boolean
}

/**
 * Clickable row that shows the current exchange rate and copies it to clipboard.
 * Renders a skeleton while the first price fetch is in-flight.
 */
export const RateInfo: React.FC<RateInfoProps> = ({ quote, isLoading }) => {
  const [copied, setCopied] = useState<boolean>(false)

  /** Copies the formatted rate string to the system clipboard. */
  const handleCopy = (): void => {
    if (!quote) return
    const text =
      `1 ${quote.fromToken.symbol} ≈ ` +
      `${formatTokenAmount(quote.exchangeRate, quote.toToken.symbol)} ` +
      `${quote.toToken.symbol}`

    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1_800)
    })
  }

  if (isLoading) {
    return (
      <div
        className="rounded-xl px-4 py-3 flex items-center justify-between"
        style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}
      >
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-3.5 w-36" />
      </div>
    )
  }

  if (!quote) return null

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Copy exchange rate"
      className="w-full rounded-xl px-4 py-3 flex items-center justify-between
                 gap-4 animate-fade-in group text-left focus-visible:outline-none
                 focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
      style={{
        background: 'var(--color-surface-2)',
        border:     '1px solid var(--color-border)',
        transition: 'border-color 0.15s, background 0.15s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'var(--color-border-hover)'
        e.currentTarget.style.background  = 'var(--color-surface-3)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'var(--color-border)'
        e.currentTarget.style.background  = 'var(--color-surface-2)'
      }}
    >
      <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
        Exchange rate
      </span>

      <div className="flex items-center gap-2">
        {/* Rate text */}
        <span
          className="text-xs font-medium tabular-nums"
          style={{ color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)' }}
        >
          1 {quote.fromToken.symbol} ≈{' '}
          {formatTokenAmount(quote.exchangeRate, quote.toToken.symbol)}{' '}
          {quote.toToken.symbol}
        </span>

        {/* Copy / checkmark icon — visible on hover */}
        <span
          className="opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ color: copied ? 'var(--color-success)' : 'var(--color-text-muted)' }}
          aria-hidden="true"
        >
          {copied ? (
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <path d="M3 8l4 4 6-7" stroke="currentColor"
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <rect x="6" y="6" width="8" height="8" rx="1.5"
                    stroke="currentColor" strokeWidth="1.5" />
              <path d="M4 10H3a1 1 0 01-1-1V3a1 1 0 011-1h6a1 1 0 011 1v1"
                    stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          )}
        </span>
      </div>
    </button>
  )
}
