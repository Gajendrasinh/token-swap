/**
 * @file components/swap/UsdInput.tsx
 * @description Controlled USD amount input with quick-tap preset chips.
 *
 * UX pattern (Revolut / Coinbase Buy): preset amount buttons reduce friction
 * for common round-number conversions and serve as implicit input examples.
 */

import { useId, useRef } from 'react'
import { cn } from '@/lib/utils'
import { USD_PRESETS } from '@/lib/tokens'

interface UsdInputProps {
  /** Current string value of the input (empty string = cleared). */
  value:     string
  /** Called with the new raw string on every change. */
  onChange:  (value: string) => void
  disabled?: boolean
}

/**
 * Dollar-prefixed numeric input with four preset chips below it.
 * Only digits and a single decimal point are accepted; letters are silently rejected.
 */
export const UsdInput: React.FC<UsdInputProps> = ({ value, onChange, disabled }) => {
  const inputId  = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  /** Accept only valid partial decimal strings; reject everything else silently. */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const raw = e.target.value
    if (raw === '' || /^\d*\.?\d*$/.test(raw)) onChange(raw)
  }

  return (
    <div>
      <label
        htmlFor={inputId}
        className="block text-[11px] font-medium tracking-widest uppercase mb-2"
        style={{ color: 'var(--color-text-muted)' }}
      >
        USD Amount
      </label>

      {/* Input row */}
      <div
        className={cn(
          'flex items-center gap-3 px-4 py-3.5 rounded-xl border cursor-text',
          'focus-within:border-[var(--color-accent)]',
          'focus-within:shadow-[0_0_0_3px_var(--color-accent-dim)]',
          disabled && 'opacity-50 cursor-not-allowed',
        )}
        style={{
          background:   'var(--color-surface-2)',
          borderColor:  'var(--color-border)',
          transition:   'border-color 0.15s, box-shadow 0.15s',
        }}
        onClick={() => inputRef.current?.focus()}
      >
        {/* Dollar prefix */}
        <span
          className="text-lg font-semibold select-none"
          style={{ color: 'var(--color-text-secondary)' }}
          aria-hidden="true"
        >
          $
        </span>

        <input
          ref={inputRef}
          id={inputId}
          type="number"
          inputMode="decimal"
          placeholder="0.00"
          value={value}
          onChange={handleChange}
          disabled={disabled}
          className="flex-1 bg-transparent text-lg font-semibold
                     focus:outline-none placeholder:font-normal"
          style={{ color: 'var(--color-text-primary)' }}
          aria-label="USD amount to convert"
        />

        {/* Clear button — shown only when a value is present */}
        {value && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onChange('') }}
            className="flex-shrink-0 rounded-full w-5 h-5 flex items-center
                       justify-center focus-visible:outline-none
                       focus-visible:ring-1 focus-visible:ring-[var(--color-accent)]"
            style={{
              color:      'var(--color-text-muted)',
              transition: 'background 0.1s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-surface-3)' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
            aria-label="Clear amount"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
              <path d="M2 2l6 6M8 2l-6 6" stroke="currentColor"
                    strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      {/* Preset chips */}
      <div
        className="flex gap-2 mt-2.5"
        role="group"
        aria-label="Quick amount presets"
      >
        {USD_PRESETS.map((preset) => {
          const label   = preset >= 1_000 ? `$${preset / 1_000}K` : `$${preset}`
          const active  = value === String(preset)

          return (
            <button
              key={preset}
              type="button"
              onClick={() => onChange(String(preset))}
              disabled={disabled}
              className={cn(
                'flex-1 py-1.5 rounded-lg text-xs font-medium border',
                'focus-visible:outline-none focus-visible:ring-2',
                'focus-visible:ring-[var(--color-accent)]',
                active
                  ? 'border-[var(--color-accent)] bg-[var(--color-accent-dim)]'
                  : 'border-[var(--color-border)] hover:border-[var(--color-border-hover)]' +
                    ' hover:bg-[var(--color-surface-3)]',
              )}
              style={{ color: active ? 'var(--color-accent)' : 'var(--color-text-secondary)' }}
              aria-pressed={active}
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
