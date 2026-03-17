/**
 * @file components/swap/SwapArrow.tsx
 * @description Icon button that swaps the source and target token positions.
 * The arrow icon rotates 180° on hover to communicate directionality.
 */

interface SwapArrowProps {
  /** Called when the user clicks the swap button. */
  onClick:   () => void
  disabled?: boolean
}

/**
 * Circular toggle button between the FROM and TO token selectors.
 * Rotates its icon on hover to reinforce the swap action semantics.
 */
export const SwapArrow: React.FC<SwapArrowProps> = ({ onClick, disabled }) => (
  <div className="flex items-center justify-center my-1">
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group w-9 h-9 rounded-full flex items-center justify-center
                 focus-visible:outline-none focus-visible:ring-2
                 focus-visible:ring-[var(--color-accent)]
                 disabled:opacity-40 disabled:cursor-not-allowed
                 hover:scale-110 active:scale-95"
      style={{
        background: 'var(--color-surface-3)',
        border:     '1px solid var(--color-border)',
        color:      'var(--color-text-secondary)',
        transition: 'transform 0.15s ease',
      }}
      aria-label="Swap tokens"
      title="Swap tokens"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        className="transition-transform duration-300 group-hover:rotate-180"
        aria-hidden="true"
      >
        <path
          d="M5 3v10M5 13l-2.5-2.5M5 13l2.5-2.5"
          stroke="currentColor" strokeWidth="1.5"
          strokeLinecap="round" strokeLinejoin="round"
        />
        <path
          d="M11 13V3M11 3l-2.5 2.5M11 3l2.5 2.5"
          stroke="currentColor" strokeWidth="1.5"
          strokeLinecap="round" strokeLinejoin="round"
        />
      </svg>
    </button>
  </div>
)
