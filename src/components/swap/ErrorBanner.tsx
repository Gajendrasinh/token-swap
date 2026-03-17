/**
 * @file components/swap/ErrorBanner.tsx
 * @description Non-destructive inline error notification.
 *
 * Design principle (Stripe Dashboard pattern): on partial failure, show
 * an overlay banner rather than replacing the entire view. Any stale data
 * that was previously loaded remains visible alongside the error.
 */

interface ErrorBannerProps {
  /** Error message to display. Falls back to a generic connection message. */
  message?: string
  /** Optional retry callback. Shows a "Retry" button when provided. */
  onRetry?: () => void
}

/**
 * Red-tinted banner rendered below the token rows on price-fetch failure.
 * Uses `role="alert"` so screen readers announce it immediately.
 */
export const ErrorBanner: React.FC<ErrorBannerProps> = ({ message, onRetry }) => (
  <div
    className="rounded-xl px-4 py-3 flex items-center justify-between
               gap-3 animate-fade-in"
    style={{
      background: 'rgba(248, 113, 113, 0.08)',
      border:     '1px solid rgba(248, 113, 113, 0.2)',
    }}
    role="alert"
  >
    <div className="flex items-center gap-2">
      {/* Warning circle icon */}
      <svg
        width="14" height="14" viewBox="0 0 16 16" fill="none"
        style={{ color: 'var(--color-error)', flexShrink: 0 }}
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 5v3.5M8 11v.5" stroke="currentColor"
              strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <span className="text-xs" style={{ color: 'var(--color-error)' }}>
        {message ?? 'Failed to fetch price data. Check your connection.'}
      </span>
    </div>

    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="text-xs font-medium px-2.5 py-1 rounded-lg flex-shrink-0
                   focus-visible:outline-none focus-visible:ring-1
                   focus-visible:ring-[var(--color-error)]"
        style={{
          color:      'var(--color-error)',
          transition: 'background 0.15s',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'rgba(248,113,113,0.15)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'transparent'
        }}
      >
        Retry
      </button>
    )}
  </div>
)
