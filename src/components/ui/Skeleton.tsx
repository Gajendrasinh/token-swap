/**
 * @file components/ui/Skeleton.tsx
 * @description Shimmer placeholder shown while content is loading.
 * Uses a CSS-only background-position animation — no JS, no layout thrash.
 */

import { cn } from '@/lib/utils'

interface SkeletonProps {
  /** Additional Tailwind classes for sizing (e.g. `"h-4 w-24"`). */
  className?: string
  width?:     string | number
  height?:    string | number
}

/**
 * Inline shimmer block that occupies space while data loads.
 * Renders as `aria-hidden` so screen readers skip it.
 */
export const Skeleton: React.FC<SkeletonProps> = ({ className, width, height }) => (
  <span
    className={cn('skeleton inline-block', className)}
    style={{ width, height }}
    aria-hidden="true"
    role="presentation"
  />
)
