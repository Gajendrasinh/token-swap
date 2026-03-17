/**
 * @file components/swap/RefreshIndicator.tsx
 * @description Shows data freshness state in the card header.
 *
 * Three visual states:
 *   - Fetching:  pulsing accent dot + "Updating…" label.
 *   - Fresh:     green dot + "Updated Xs ago" label.
 *   - Not yet loaded: renders nothing.
 *
 * Uses `aria-live="polite"` so screen readers announce updates
 * without interrupting the user.
 */

import { useState, useEffect } from 'react'

interface RefreshIndicatorProps {
  /** Whether a background refetch is currently in-flight. */
  isFetching:    boolean
  /** Unix timestamp (ms) of the last successful data update. `0` = never. */
  dataUpdatedAt: number
}

/**
 * Live data-freshness badge rendered in the card header.
 * Elapsed time increments every second using a local interval.
 */
export const RefreshIndicator: React.FC<RefreshIndicatorProps> = ({
  isFetching,
  dataUpdatedAt,
}) => {
  const [elapsed, setElapsed] = useState<number>(0)

  useEffect(() => {
    if (!dataUpdatedAt) return
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - dataUpdatedAt) / 1_000))
    }, 1_000)
    return () => clearInterval(id)
  }, [dataUpdatedAt])

  /** Human-readable relative time label. */
  const label: string =
    elapsed < 5    ? 'just now' :
    elapsed < 60   ? `${elapsed}s ago` :
    `${Math.floor(elapsed / 60)}m ago`

  if (!isFetching && !dataUpdatedAt) return null

  return (
    <div
      className="flex items-center gap-1.5"
      aria-live="polite"
      aria-atomic="true"
    >
      {isFetching ? (
        <>
          <span
            className="inline-block w-1.5 h-1.5 rounded-full animate-pulse-subtle"
            style={{ background: 'var(--color-accent)' }}
          />
          <span className="text-[10px] tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
            Updating…
          </span>
        </>
      ) : (
        <>
          <span
            className="inline-block w-1.5 h-1.5 rounded-full"
            style={{ background: 'var(--color-success)' }}
          />
          <span className="text-[10px] tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
            Updated {label}
          </span>
        </>
      )}
    </div>
  )
}
