/**
 * @file components/swap/TokenSelector.tsx
 * @description Accessible dropdown for selecting a token from the full list.
 *
 * Accessibility:
 *   - Trigger: `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls`.
 *   - List:    `role="listbox"`, `role="option"`, `aria-selected`.
 *   - Keyboard: ↑↓ navigate, Enter select, Escape close, Tab dismiss.
 *   - Focus management: search input receives focus on open.
 *
 * UX pattern (Uniswap / 1inch): inline search inside the dropdown keeps
 * the user's context on the main card rather than navigating to a new screen.
 */

import {
  useState,
  useRef,
  useEffect,
  useId,
  useCallback,
  type KeyboardEvent,
} from 'react'
import { cn } from '@/lib/utils'
import { TOKENS, getTokenKey } from '@/lib/tokens'
import { TokenLogo }  from '@/components/ui/TokenLogo'
import { ChainBadge } from '@/components/ui/ChainBadge'
import type { TokenConfig } from '@/types'

interface TokenSelectorProps {
  value:          TokenConfig | null
  onChange:       (token: TokenConfig) => void
  /** Token excluded from the list (the other slot's current selection). */
  excludeToken?:  TokenConfig | null
  /** Accessible label, e.g. `"You pay with"`. */
  label:          string
  disabled?:      boolean
  /** Called when the dropdown opens (used to sync chip bar active slot). */
  onFocus?:       () => void
}

/**
 * Full-list token dropdown with inline search and keyboard navigation.
 * The dropdown is absolutely positioned relative to the trigger button,
 * and on mobile (< 480 px) the `.token-dropdown` class fixes it to the
 * viewport to prevent overflow.
 */
export const TokenSelector: React.FC<TokenSelectorProps> = ({
  value,
  onChange,
  excludeToken,
  label,
  disabled = false,
  onFocus,
}) => {
  const [open, setOpen]                   = useState<boolean>(false)
  const [search, setSearch]               = useState<string>('')
  const [highlightedIndex, setHighlighted] = useState<number>(0)

  const containerRef = useRef<HTMLDivElement>(null)
  const searchRef    = useRef<HTMLInputElement>(null)
  const listRef      = useRef<HTMLUListElement>(null)
  const labelId      = useId()
  const listId       = useId()

  /** Tokens visible in the dropdown after applying search + exclusion filter. */
  const filtered: TokenConfig[] = TOKENS.filter((t) => {
    if (excludeToken && getTokenKey(t) === getTokenKey(excludeToken)) return false
    if (!search) return true
    const q = search.toLowerCase()
    return (
      t.symbol.toLowerCase().includes(q)    ||
      t.name.toLowerCase().includes(q)      ||
      t.chainName.toLowerCase().includes(q)
    )
  })

  const closeDropdown = useCallback((): void => {
    setOpen(false)
    setSearch('')
    setHighlighted(0)
  }, [])

  /** Close when focus moves outside the component. */
  useEffect(() => {
    const handler = (e: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeDropdown()
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [closeDropdown])

  /** Auto-focus the search input whenever the dropdown opens. */
  useEffect(() => {
    if (open) {
      setHighlighted(0)
      requestAnimationFrame(() => searchRef.current?.focus())
    }
  }, [open])

  /** Scroll the highlighted option into view. */
  useEffect(() => {
    const items = listRef.current?.querySelectorAll<HTMLElement>('[role="option"]')
    items?.[highlightedIndex]?.scrollIntoView({ block: 'nearest' })
  }, [highlightedIndex])

  /** Handles keyboard interaction for both the trigger and the open dropdown. */
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (!open) {
      if (['Enter', ' ', 'ArrowDown'].includes(e.key)) {
        e.preventDefault()
        setOpen(true)
      }
      return
    }

    switch (e.key) {
      case 'Escape':
        e.preventDefault()
        closeDropdown()
        break
      case 'ArrowDown':
        e.preventDefault()
        setHighlighted((i) => Math.min(i + 1, filtered.length - 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setHighlighted((i) => Math.max(i - 1, 0))
        break
      case 'Enter':
        e.preventDefault()
        if (filtered[highlightedIndex]) {
          onChange(filtered[highlightedIndex])
          closeDropdown()
        }
        break
      case 'Tab':
        closeDropdown()
        break
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      style={{ isolation: 'isolate' }}
      onKeyDown={handleKeyDown}
    >
      {/* Accessible label */}
      <p
        id={labelId}
        className="text-[11px] font-medium tracking-widest uppercase mb-2"
        style={{ color: 'var(--color-text-muted)' }}
      >
        {label}
      </p>

      {/* Trigger button */}
      <button
        type="button"
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => {
          if (disabled) return
          setOpen((v) => !v)
          onFocus?.()
        }}
        className={cn(
          'w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border',
          'focus-visible:outline-none focus-visible:ring-2',
          'focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-1',
          'focus-visible:ring-offset-[var(--color-background)]',
          disabled
            ? 'opacity-50 cursor-not-allowed'
            : 'cursor-pointer active:scale-[0.99]',
          open
            ? 'border-[var(--color-accent)] shadow-[0_0_0_3px_var(--color-accent-dim)]'
            : 'border-[var(--color-border)] hover:border-[var(--color-border-hover)]' +
              (disabled ? '' : ' hover:bg-[var(--color-surface-3)]'),
        )}
        style={{
          background: open ? 'var(--color-surface-3)' : 'var(--color-surface-2)',
          transition: 'background 0.15s, border-color 0.15s',
        }}
      >
        {value ? (
          <>
            <TokenLogo token={value} size="md" />
            <div className="flex-1 text-left min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-base"
                      style={{ color: 'var(--color-text-primary)' }}>
                  {value.symbol}
                </span>
                <ChainBadge chainId={value.chainId} chainName={value.chainName} />
              </div>
              <p className="text-[12px] truncate mt-0.5"
                 style={{ color: 'var(--color-text-secondary)' }}>
                {value.name}
              </p>
            </div>
          </>
        ) : (
          <span className="flex-1 text-left text-sm"
                style={{ color: 'var(--color-text-muted)' }}>
            Select a token
          </span>
        )}

        {/* Chevron — rotates when open */}
        <svg
          width="16" height="16" viewBox="0 0 16 16" fill="none"
          aria-hidden="true"
          style={{
            flexShrink: 0,
            transition: 'transform 0.2s ease',
            transform:  open ? 'rotate(180deg)' : 'rotate(0deg)',
            color:      'var(--color-text-muted)',
          }}
        >
          <path d="M4 6l4 4 4-4" stroke="currentColor"
                strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Dropdown panel */}
      {open && (
        <div
          className="absolute left-0 right-0 z-50 mt-2 rounded-xl
                     overflow-hidden animate-slide-down token-dropdown"
          style={{
            background:  'var(--color-surface)',
            border:      '1px solid var(--color-border-hover)',
            boxShadow:   'var(--shadow-lg)',
          }}
        >
          {/* Search input */}
          <div className="p-3" style={{ borderBottom: '1px solid var(--color-border)' }}>
            <div className="relative">
              <svg
                width="14" height="14" viewBox="0 0 16 16" fill="none"
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--color-text-muted)' }}
              >
                <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M11 11l3 3" stroke="currentColor"
                      strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                ref={searchRef}
                type="text"
                placeholder="Search tokens…"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setHighlighted(0) }}
                className="w-full pl-8 pr-3 py-2 text-sm rounded-lg
                           focus:outline-none focus:ring-1
                           focus:ring-[var(--color-accent)]"
                style={{
                  background: 'var(--color-surface-2)',
                  border:     '1px solid var(--color-border)',
                  color:      'var(--color-text-primary)',
                }}
                aria-label="Search tokens"
                autoComplete="off"
              />
            </div>
          </div>

          {/* Token list */}
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label="Select token"
            className="max-h-56 overflow-y-auto"
          >
            {filtered.length === 0 ? (
              <li className="px-4 py-6 text-center text-sm"
                  style={{ color: 'var(--color-text-muted)' }}>
                No tokens found
              </li>
            ) : (
              filtered.map((token, index) => {
                const key           = getTokenKey(token)
                const isSelected    = value ? getTokenKey(value) === key : false
                const isHighlighted = index === highlightedIndex

                return (
                  <li key={key} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setHighlighted(index)}
                      onClick={() => { onChange(token); closeDropdown() }}
                      className="w-full flex items-center gap-3 px-4 py-3
                                 text-left focus:outline-none"
                      style={{
                        background: isSelected
                          ? 'var(--color-accent-dim)'
                          : isHighlighted
                          ? 'var(--color-surface-2)'
                          : 'transparent',
                        transition: 'background 0.1s',
                      }}
                    >
                      <TokenLogo token={token} size="sm" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm"
                                style={{ color: 'var(--color-text-primary)' }}>
                            {token.symbol}
                          </span>
                          <ChainBadge chainId={token.chainId} chainName={token.chainName} />
                        </div>
                        <p className="text-[11px] truncate"
                           style={{ color: 'var(--color-text-secondary)' }}>
                          {token.name}
                        </p>
                      </div>

                      {/* Checkmark for selected token */}
                      {isSelected && (
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none"
                             aria-hidden="true"
                             style={{ color: 'var(--color-accent)', flexShrink: 0 }}>
                          <path d="M3 8l4 4 6-7" stroke="currentColor"
                                strokeWidth="2" strokeLinecap="round"
                                strokeLinejoin="round" />
                        </svg>
                      )}
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
