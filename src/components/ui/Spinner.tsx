/**
 * @file components/ui/Spinner.tsx
 * @description Accessible inline loading spinner rendered as an SVG arc.
 * Uses the `.animate-spin` CSS keyframe from globals.css.
 */

import { cn } from '@/lib/utils'

interface SpinnerProps {
  /** Diameter in pixels (default: 16). */
  size?:      number
  className?: string
  /** SVG stroke colour (default: `"currentColor"`). */
  color?:     string
}

/**
 * Lightweight SVG spinner with `role="status"` for screen-reader accessibility.
 * Does not use Tailwind's `animate-spin` utility to avoid Tailwind v4 conflicts;
 * instead applies the `.animate-spin` CSS class defined in globals.css.
 */
export const Spinner: React.FC<SpinnerProps> = ({
  size  = 16,
  className,
  color = 'currentColor',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    className={cn('animate-spin', className)}
    aria-label="Loading"
    role="status"
  >
    {/* Background track */}
    <circle
      cx="8" cy="8" r="6"
      stroke={color}
      strokeOpacity="0.2"
      strokeWidth="2"
    />
    {/* Rotating arc */}
    <path
      d="M8 2a6 6 0 0 1 6 6"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
)
