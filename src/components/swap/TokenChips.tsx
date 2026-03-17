/**
 * @file components/swap/TokenChips.tsx
 * @description Quick-select chip bar for the four required tokens.
 *
 * Matches the brief wireframe: USDC | USDT | ETH | WBTC displayed as
 * tappable chips at the top of the card.
 *
 * Interaction model:
 *   - If an active slot is selected (from/to), tapping a chip assigns
 *     that token to the slot, swapping with the other side if needed.
 *   - If no slot is active, tapping highlights the slot that owns the chip.
 */

import { cn } from '@/lib/utils'
import { REQUIRED_TOKENS, getTokenKey } from '@/lib/tokens'
import { TokenLogo } from '@/components/ui/TokenLogo'
import type { TokenConfig } from '@/types'

interface TokenChipsProps {
  fromToken:    TokenConfig
  toToken:      TokenConfig
  onFromChange: (token: TokenConfig) => void
  onToChange:   (token: TokenConfig) => void
  /** The slot currently being configured (`null` = none active). */
  activeSlot:   'from' | 'to' | null
  /** Called when the user activates a slot via chip interaction. */
  onSlotSelect: (slot: 'from' | 'to') => void
}

/**
 * Horizontal row of tappable token chips.
 * Each chip shows a FROM or TO badge when the token is currently selected
 * in that slot. A contextual hint appears when a slot is active.
 */
export const TokenChips: React.FC<TokenChipsProps> = ({
  fromToken,
  toToken,
  onFromChange,
  onToChange,
  activeSlot,
  onSlotSelect,
}) => {
  /**
   * Routes a chip tap to the correct action based on `activeSlot`.
   * Prevents duplicate tokens in both slots by swapping when necessary.
   */
  const handleChipClick = (token: TokenConfig): void => {
    const key = getTokenKey(token)

    if (activeSlot === 'from') {
      if (getTokenKey(toToken) === key) onToChange(fromToken) // swap
      onFromChange(token)
      return
    }

    if (activeSlot === 'to') {
      if (getTokenKey(fromToken) === key) onFromChange(toToken) // swap
      onToChange(token)
      return
    }

    // No active slot — highlight whichever slot already holds this token.
    if (getTokenKey(fromToken) === key) { onSlotSelect('from'); return }
    if (getTokenKey(toToken)   === key) { onSlotSelect('to');   return }

    // Token not in either slot — assign to FROM by default.
    onFromChange(token)
  }

  return (
    <div role="group" aria-label="Quick token selection">
      <p
        className="text-[11px] font-medium tracking-widest uppercase mb-2.5"
        style={{ color: 'var(--color-text-muted)' }}
      >
        Quick select
      </p>

      <div className="flex gap-2 flex-wrap">
        {REQUIRED_TOKENS.map((token) => {
          const key      = getTokenKey(token)
          const isFrom   = getTokenKey(fromToken) === key
          const isTo     = getTokenKey(toToken)   === key
          const isActive = isFrom || isTo

          return (
            <button
              key={key}
              type="button"
              onClick={() => handleChipClick(token)}
              aria-pressed={isActive}
              aria-label={
                `${token.symbol} on ${token.chainName}` +
                (isFrom ? ' (source)' : isTo ? ' (target)' : '')
              }
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-xl border',
                'text-sm font-medium active:scale-95',
                'focus-visible:outline-none focus-visible:ring-2',
                'focus-visible:ring-[var(--color-accent)]',
                'focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--color-background)]',
                isActive
                  ? 'border-[var(--color-accent)] bg-[var(--color-accent-dim)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface-2)]' +
                    ' hover:border-[var(--color-border-hover)] hover:bg-[var(--color-surface-3)]',
              )}
              style={{ transition: 'all 0.15s' }}
            >
              <TokenLogo token={token} size="sm" />

              <span style={{ color: isActive ? 'var(--color-accent)' : 'var(--color-text-primary)' }}>
                {token.symbol}
              </span>

              {/* Slot badge */}
              {isFrom && (
                <span
                  className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full
                             tracking-wider uppercase"
                  style={{ background: 'rgba(232,255,71,0.2)', color: 'var(--color-accent)' }}
                >
                  FROM
                </span>
              )}
              {isTo && (
                <span
                  className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full
                             tracking-wider uppercase"
                  style={{ background: 'rgba(232,255,71,0.12)', color: 'rgba(232,255,71,0.6)' }}
                >
                  TO
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Contextual hint when a slot is being configured */}
      {activeSlot && (
        <p className="text-[11px] mt-2 animate-fade-in" style={{ color: 'var(--color-accent)' }}>
          ↑ Tap a token to set as {activeSlot === 'from' ? 'source' : 'target'}
        </p>
      )}
    </div>
  )
}
