/**
 * @file App.tsx
 * @description Application root. Provides the TanStack Query client context
 * and renders the full-page layout: header → hero → SwapCard → footer.
 *
 * QueryClient config:
 *   - retry: 2 attempts with exponential back-off (max 8 s).
 *   - All other defaults are overridden per-query in the hooks layer.
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SwapCard } from '@/components/swap/SwapCard'

/** Singleton QueryClient — created once outside the component to survive re-renders. */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry:      2,
      retryDelay: (attempt: number) => Math.min(1_000 * 2 ** attempt, 8_000),
    },
  },
})

/** Trust-signal stats shown below the card. */
const STATS: ReadonlyArray<{ label: string; value: string }> = [
  { label: 'Tokens supported', value: '6'   },
  { label: 'Chains',           value: '3'   },
  { label: 'Refresh interval', value: '30s' },
] as const

/**
 * Root application component.
 * Wraps everything in `QueryClientProvider` so all child hooks can
 * access the shared cache.
 */
const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <div
      className="min-h-dvh flex flex-col"
      style={{ background: 'var(--color-background)' }}
    >
      {/* ── Ambient background glows (decorative, aria-hidden) ── */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{ zIndex: 0 }}
      >
        <div
          className="absolute -top-60 left-1/2 -translate-x-1/2 w-[700px] h-[500px]
                     rounded-full opacity-[0.025] blur-[140px]"
          style={{ background: 'var(--color-accent)' }}
        />
        <div
          className="absolute bottom-0 -right-32 w-[400px] h-[400px]
                     rounded-full opacity-[0.015] blur-[100px]"
          style={{ background: '#627EEA' }}
        />
      </div>

      {/* ── Header ── */}
      <header
        className="sticky top-0 z-30 flex items-center justify-between"
        style={{
          borderBottom:       '1px solid var(--color-border)',
          background:         'rgba(10,10,10,0.88)',
          backdropFilter:     'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          padding: 'clamp(12px, 2vw, 16px) clamp(16px, 4vw, 32px)',
        }}
      >
        {/* Wordmark */}
        <div className="flex items-center gap-2.5">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="#E8FF47" fillOpacity="0.1" />
            <path d="M8 12l8-4 8 4-8 4-8-4z" fill="#E8FF47" />
            <path d="M8 20l8 4 8-4" stroke="#E8FF47" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M8 12v8M24 12v8" stroke="#E8FF47" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span
            className="font-semibold text-sm tracking-tight"
            style={{ color: 'var(--color-text-primary)' }}
          >
            token<span style={{ color: 'var(--color-accent)' }}>swap</span>
          </span>
        </div>

        {/* Live status indicator */}
        <div className="flex items-center gap-2">
          {/* Desktop pill */}
          <span
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1
                       rounded-full text-[11px] font-medium"
            style={{
              background: 'rgba(74, 222, 128, 0.08)',
              color:      'var(--color-success)',
              border:     '1px solid rgba(74, 222, 128, 0.18)',
            }}
          >
            <span
              className="inline-block w-1.5 h-1.5 rounded-full animate-pulse-subtle"
              style={{ background: 'var(--color-success)' }}
            />
            Live prices
          </span>
          {/* Mobile dot only */}
          <span
            className="sm:hidden inline-block w-2 h-2 rounded-full animate-pulse-subtle"
            style={{ background: 'var(--color-success)' }}
            title="Live prices"
          />
        </div>
      </header>

      {/* ── Main content ── */}
      <main
        className="flex-1 flex flex-col items-center justify-center relative z-10"
        style={{ padding: 'clamp(32px, 6vw, 80px) clamp(16px, 4vw, 24px)' }}
      >
        {/* Hero copy */}
        <div
          className="w-full text-center animate-fade-in"
          style={{ maxWidth: 448, marginBottom: 'clamp(24px, 4vw, 36px)' }}
        >
          <h1
            className="font-semibold tracking-tight leading-[1.15]"
            style={{
              fontSize:     'clamp(26px, 5vw, 40px)',
              color:        'var(--color-text-primary)',
              marginBottom: 12,
            }}
          >
            Token Price
            <br />
            <span style={{ color: 'var(--color-accent)' }}>Explorer</span>
          </h1>
          <p
            className="text-sm leading-relaxed"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            Select two tokens, enter a USD amount, and instantly see
            the equivalent in each — live prices, refreshed every 30s.
          </p>
        </div>

        {/* Swap card */}
        <div
          className="w-full animate-fade-in"
          style={{ maxWidth: 448, animationDelay: '80ms' }}
        >
          <SwapCard />
        </div>

        {/* Trust signals */}
        <div
          className="flex items-center gap-6 mt-8 animate-fade-in"
          style={{ animationDelay: '160ms' }}
        >
          {STATS.map(({ label, value }) => (
            <div key={label} className="text-center">
              <p
                className="text-base font-semibold"
                style={{
                  color:      'var(--color-text-primary)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {value}
              </p>
              <p
                className="text-[10px] tracking-wide uppercase"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {label}
              </p>
            </div>
          ))}
        </div>
      </main>

      {/* ── Footer ── */}
      <footer
        className="flex flex-col sm:flex-row items-center justify-between
                   gap-2 text-center sm:text-left"
        style={{
          borderTop: '1px solid var(--color-border)',
          padding:   'clamp(12px, 2vw, 16px) clamp(16px, 4vw, 32px)',
        }}
      >
        <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
          Powered by{' '}
          <a
            href="https://fun.xyz"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            fun.xyz
          </a>
        </p>
        <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
          Prices are indicative only · Not financial advice
        </p>
      </footer>
    </div>
  </QueryClientProvider>
)

export default App
