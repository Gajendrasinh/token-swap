/**
 * @file components/swap/PriceDisplay.tsx
 * @description Shows the token amount equivalent for a given USD input.
 *
 * Layout is fixed-height in every state (loading / loaded / error) to
 * prevent Cumulative Layout Shift (CLS) as data arrives.
 *
 * The amount span uses `key={String(amount)}` so React re-mounts it on
 * every price change, re-triggering the CSS entrance animation and giving
 * the user a visual cue that the value has updated.
 */

import { Skeleton } from '@/components/ui/Skeleton'
import { Spinner }  from '@/components/ui/Spinner'
import { TokenLogo } from '@/components/ui/TokenLogo'
import { ChainBadge } from '@/components/ui/ChainBadge'
import { formatTokenAmount, formatPrice } from '@/lib/utils'
import type { TokenConfig } from '@/types'

interface PriceDisplayProps {
  token:      TokenConfig
  /** Calculated token amount, or `null` while loading / on error. */
  amount:     number | null
  /** Current USD price per token unit (from TanStack Query). */
  tokenPrice: number | null | undefined
  isLoading:  boolean
  isError:    boolean
  /** Short label shown above the amount, e.g. `"Amount"`. */
  label:      string
}

/**
 * Fixed-height card row that pairs a token identity (logo + symbol + chain)
 * with its equivalent token amount for the current USD input.
 */
export const PriceDisplay: React.FC<PriceDisplayProps> = ({
  token,
  amount,
  tokenPrice,
  isLoading,
  isError,
  label,
}) => (
  <div
    className="rounded-xl p-4 flex items-center gap-4"
    style={{
      background: 'var(--color-surface-2)',
      border:     '1px solid var(--color-border)',
      minHeight:  76,   // Fixed height — prevents layout shift across all states
    }}
  >
    {/* ── Token identity ── */}
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <TokenLogo token={token} size="md" />
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-sm" style={{ color: 'var(--color-text-primary)' }}>
            {token.symbol}
          </span>
          <ChainBadge chainId={token.chainId} chainName={token.chainName} />
        </div>

        {/* Fixed 16 px sub-line so the row height never collapses */}
        <div className="h-4 mt-0.5 flex items-center">
          {isLoading ? (
            <Skeleton className="h-2.5 w-20" />
          ) : isError ? (
            <span className="text-[11px]" style={{ color: 'var(--color-error)' }}>
              Price unavailable
            </span>
          ) : tokenPrice != null ? (
            <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
              1 {token.symbol} = ${formatPrice(tokenPrice)}
            </span>
          ) : (
            /* Invisible placeholder keeps row height consistent */
            <span className="text-[11px] opacity-0" aria-hidden="true">–</span>
          )}
        </div>
      </div>
    </div>

    {/* ── Amount slot (fixed 104 px wide, 28 px tall) ── */}
    <div className="text-right flex-shrink-0" style={{ minWidth: 104 }}>
      <p
        className="text-[10px] font-medium tracking-widest uppercase mb-1.5"
        style={{ color: 'var(--color-text-muted)' }}
      >
        {label}
      </p>

      <div className="h-7 flex items-center justify-end">
        {isLoading ? (
          <div className="flex items-center gap-1.5">
            <Spinner size={11} color="var(--color-text-muted)" />
            <Skeleton className="h-5 w-20" />
          </div>
        ) : isError ? (
          <span className="text-base" style={{ color: 'var(--color-text-muted)' }}>—</span>
        ) : amount != null ? (
          /* Re-mount on value change to replay entrance animation */
          <span
            key={String(amount)}
            className="text-xl font-semibold tabular-nums animate-count-up"
            style={{ color: 'var(--color-text-primary)', fontFamily: 'var(--font-mono)' }}
          >
            {formatTokenAmount(amount, token.symbol)}
          </span>
        ) : (
          <span
            className="text-xl"
            style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}
          >
            —
          </span>
        )}
      </div>
    </div>
  </div>
)
