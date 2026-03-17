/**
 * @file components/ui/TokenLogo.tsx
 * @description Circular token avatar that displays the token's brand colour
 * and a single-character symbol. Used in chips, selectors, and price rows.
 */

import { cn } from '@/lib/utils'
import type { TokenConfig } from '@/types'

/** Available avatar sizes. */
type LogoSize = 'sm' | 'md' | 'lg'

interface TokenLogoProps {
  token:      TokenConfig
  size?:      LogoSize
  className?: string
}

/** Pixel dimensions keyed by `LogoSize`. */
const SIZE_MAP: Record<LogoSize, { outer: number; font: number }> = {
  sm: { outer: 28, font: 11 },
  md: { outer: 40, font: 15 },
  lg: { outer: 52, font: 20 },
}

/**
 * Circular brand-coloured avatar for a token.
 * Background and border are derived from `token.logoColor` with opacity.
 */
export const TokenLogo: React.FC<TokenLogoProps> = ({
  token,
  size  = 'md',
  className,
}) => {
  const { outer, font } = SIZE_MAP[size]

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full flex-shrink-0',
        className,
      )}
      style={{
        width:      outer,
        height:     outer,
        background: `${token.logoColor}22`,
        border:     `1.5px solid ${token.logoColor}44`,
        color:      token.logoColor,
        fontSize:   font,
        fontWeight: 600,
        fontFamily: 'var(--font-mono)',
        lineHeight: 1,
      }}
      aria-label={`${token.name} logo`}
    >
      {token.logoSymbol}
    </span>
  )
}
