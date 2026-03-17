/**
 * @file components/swap/SwapCard.tsx
 * @description Root feature component — orchestrates all swap UI sub-components.
 *
 * Hierarchy:
 *   SwapCard
 *   ├── TokenChips         Quick-select chip bar (wireframe requirement)
 *   ├── UsdInput           Amount entry with preset chips
 *   ├── TokenSelector × 2  Full dropdown selectors (FROM / TO)
 *   ├── PriceDisplay × 2   Token amount results
 *   ├── SwapArrow          Toggle button between the two slots
 *   ├── RateInfo           Exchange rate row
 *   ├── ErrorBanner        Non-destructive error overlay
 *   └── RefreshIndicator   Data-freshness badge in the card header
 *
 * Default pair: USDC (from) → ETH/Base (to), amount $1,000.
 * These defaults match the four required brief tokens and give the user
 * instant live prices on first render without any interaction.
 */

import { useState, useCallback } from 'react'
import { TokenSelector }    from './TokenSelector'
import { TokenChips }       from './TokenChips'
import { UsdInput }         from './UsdInput'
import { PriceDisplay }     from './PriceDisplay'
import { SwapArrow }        from './SwapArrow'
import { RateInfo }         from './RateInfo'
import { ErrorBanner }      from './ErrorBanner'
import { RefreshIndicator } from './RefreshIndicator'
import { useSwapPrices }       from '@/hooks/useTokenPrice'
import { useSwapCalculation }  from '@/hooks/useSwapCalculation'
import { REQUIRED_TOKENS }     from '@/lib/tokens'
import { formatTokenAmount }   from '@/lib/utils'
import type { TokenConfig }    from '@/types'

/** Default FROM token: USDC on Ethereum (index 0 of REQUIRED_TOKENS). */
const DEFAULT_FROM: TokenConfig = REQUIRED_TOKENS[0]
/** Default TO token: ETH on Base (index 2 of REQUIRED_TOKENS). */
const DEFAULT_TO:   TokenConfig = REQUIRED_TOKENS[2]

/**
 * Main card component rendered on the page.
 * Owns the token selection state, delegates data-fetching to `useSwapPrices`,
 * and passes calculated values down to presentational children.
 */
export const SwapCard: React.FC = () => {
  const [fromToken, setFromToken] = useState<TokenConfig>(DEFAULT_FROM)
  const [toToken,   setToToken]   = useState<TokenConfig>(DEFAULT_TO)
  const [usdInput,  setUsdInput]  = useState<string>('1000')
  /** Which slot is being configured via the chip bar (null = none). */
  const [activeSlot, setActiveSlot] = useState<'from' | 'to' | null>(null)

  const usdAmount: number = parseFloat(usdInput) || 0

  const { from: fromQuery, to: toQuery } = useSwapPrices(fromToken, toToken)

  const { quote } = useSwapCalculation({
    fromToken,
    toToken,
    fromPrice: fromQuery.data,
    toPrice:   toQuery.data,
    usdAmount,
  })

  /** Swap the FROM and TO slots, preserving both token selections. */
  const handleSwapTokens = useCallback((): void => {
    setFromToken(toToken)
    setToToken(fromToken)
  }, [fromToken, toToken])

  const hasError:    boolean = fromQuery.isError || toQuery.isError
  const isLoading:   boolean = (fromQuery.isLoading || toQuery.isLoading) && usdAmount > 0
  const isFetching:  boolean = fromQuery.isFetching || toQuery.isFetching
  const lastUpdated: number  = Math.max(
    fromQuery.dataUpdatedAt ?? 0,
    toQuery.dataUpdatedAt   ?? 0,
  )

  const handleRetry = (): void => {
    void fromQuery.refetch()
    void toQuery.refetch()
  }

  return (
    <div
      className="w-full rounded-2xl"
      style={{
        background:  'var(--color-surface)',
        border:      '1px solid var(--color-border)',
        boxShadow:   'var(--shadow-glow), var(--shadow-lg)',
      }}
    >
      {/* ── Header ── */}
      <div
        className="flex items-center justify-between px-6 pt-5 pb-4"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <div>
          <h2 className="font-semibold text-base"
              style={{ color: 'var(--color-text-primary)' }}>
            Token Price Explorer
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            Real-time USD equivalent
          </p>
        </div>
        <RefreshIndicator isFetching={isFetching} dataUpdatedAt={lastUpdated} />
      </div>

      {/* ── Body ── */}
      <div className="px-6 py-5 flex flex-col gap-5">

        {/* Quick-select chips — matches the brief wireframe */}
        <TokenChips
          fromToken={fromToken}
          toToken={toToken}
          onFromChange={setFromToken}
          onToChange={setToToken}
          activeSlot={activeSlot}
          onSlotSelect={setActiveSlot}
        />

        <div className="h-px w-full" style={{ background: 'var(--color-border)' }}
             role="separator" />

        {/* USD amount input */}
        <UsdInput value={usdInput} onChange={setUsdInput} />

        <div className="h-px w-full" style={{ background: 'var(--color-border)' }}
             role="separator" />

        {/* FROM token */}
        <div className="flex flex-col gap-3">
          <TokenSelector
            value={fromToken}
            onChange={(t) => { setFromToken(t); setActiveSlot(null) }}
            excludeToken={toToken}
            label="You pay with"
            onFocus={() => setActiveSlot('from')}
          />
          {usdAmount > 0 && (
            <PriceDisplay
              token={fromToken}
              amount={quote?.fromAmount ?? null}
              tokenPrice={fromQuery.data}
              isLoading={fromQuery.isLoading}
              isError={fromQuery.isError}
              label="Amount"
            />
          )}
        </div>

        {/* Swap direction toggle */}
        <SwapArrow onClick={handleSwapTokens} />

        {/* TO token */}
        <div className="flex flex-col gap-3">
          <TokenSelector
            value={toToken}
            onChange={(t) => { setToToken(t); setActiveSlot(null) }}
            excludeToken={fromToken}
            label="You receive"
            onFocus={() => setActiveSlot('to')}
          />
          {usdAmount > 0 && (
            <PriceDisplay
              token={toToken}
              amount={quote?.toAmount ?? null}
              tokenPrice={toQuery.data}
              isLoading={toQuery.isLoading}
              isError={toQuery.isError}
              label="Amount"
            />
          )}
        </div>

        {/* Exchange rate — shown when quote is available or loading */}
        {(quote || isLoading) && (
          <RateInfo quote={quote} isLoading={isLoading && !quote} />
        )}

        {/* Error overlay */}
        {hasError && <ErrorBanner onRetry={handleRetry} />}

        {/* Empty state — user hasn't entered an amount yet */}
        {usdAmount <= 0 && !hasError && (
          <p className="text-xs text-center py-1"
             style={{ color: 'var(--color-text-muted)' }}>
            Enter a USD amount above to see token equivalents
          </p>
        )}

        {/* Conversion summary — shown when a complete quote is available */}
        {quote && usdAmount > 0 && (
          <div
            className="rounded-xl px-4 py-3 animate-fade-in"
            style={{
              background: 'var(--color-accent-dim)',
              border:     '1px solid rgba(232,255,71,0.14)',
            }}
          >
            <p className="text-xs text-center leading-relaxed"
               style={{ color: 'rgba(232,255,71,0.8)' }}>
              {formatTokenAmount(quote.fromAmount, fromToken.symbol)}&nbsp;{fromToken.symbol}
              &nbsp;≈&nbsp;
              {formatTokenAmount(quote.toAmount, toToken.symbol)}&nbsp;{toToken.symbol}
              &nbsp;· based on live prices
            </p>
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <div className="px-6 py-4" style={{ borderTop: '1px solid var(--color-border)' }}>
        <p className="text-[10px] text-center leading-relaxed"
           style={{ color: 'var(--color-text-muted)' }}>
          Prices indicative only · Auto-refresh every 30s · Not financial advice
        </p>
      </div>
    </div>
  )
}
