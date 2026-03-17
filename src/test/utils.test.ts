import { describe, it, expect } from 'vitest'
import { formatUsd, formatTokenAmount, formatPrice, cn } from '@/lib/utils'

// ── formatUsd ─────────────────────────────────────────────────────────────────
describe('formatUsd', () => {
  it('formats whole dollar amount', () => {
    expect(formatUsd(1000)).toBe('$1,000.00')
  })

  it('formats with cents', () => {
    expect(formatUsd(99.5)).toBe('$99.50')
  })

  it('formats zero', () => {
    expect(formatUsd(0)).toBe('$0.00')
  })

  it('compact: formats millions', () => {
    expect(formatUsd(2_500_000, true)).toBe('$2.50M')
  })

  it('compact: formats thousands', () => {
    expect(formatUsd(1500, true)).toBe('$1.5K')
  })

  it('compact: leaves small values uncompressed', () => {
    expect(formatUsd(500, true)).toBe('$500.00')
  })

  it('formats large value', () => {
    expect(formatUsd(67890.12)).toBe('$67,890.12')
  })
})

// ── formatTokenAmount ─────────────────────────────────────────────────────────
describe('formatTokenAmount', () => {
  it('formats USDC as 2 decimals', () => {
    expect(formatTokenAmount(1234.5678, 'USDC')).toBe('1,234.57')
  })

  it('formats USDT as 2 decimals', () => {
    expect(formatTokenAmount(500.1, 'USDT')).toBe('500.10')
  })

  it('formats WBTC with up to 6 decimals', () => {
    const result = formatTokenAmount(0.012345, 'WBTC')
    expect(result).toContain('0.01234')
  })

  it('formats ETH with up to 4 decimals', () => {
    const result = formatTokenAmount(0.3333, 'ETH')
    expect(result).toMatch(/0\.333/)
  })

  it('returns em dash for NaN', () => {
    expect(formatTokenAmount(NaN, 'ETH')).toBe('—')
  })

  it('returns em dash for Infinity', () => {
    expect(formatTokenAmount(Infinity, 'ETH')).toBe('—')
  })

  it('returns 0 for zero', () => {
    expect(formatTokenAmount(0, 'ETH')).toBe('0')
  })

  it('uses exponential for very small amounts', () => {
    const result = formatTokenAmount(0.000000001, 'ETH')
    expect(result).toContain('e')
  })

  it('formats amounts >= 1 with 2-4 decimals', () => {
    const result = formatTokenAmount(1.5, 'ETH')
    expect(result).toBe('1.50')
  })
})

// ── formatPrice ───────────────────────────────────────────────────────────────
describe('formatPrice', () => {
  it('formats large price with commas', () => {
    const result = formatPrice(67890)
    expect(result).toContain('67,890')
  })

  it('formats sub-1 price with 4+ decimals', () => {
    const result = formatPrice(0.0001)
    expect(result.length).toBeGreaterThan(4)
  })

  it('formats price between 1 and 1000 with decimals', () => {
    const result = formatPrice(99.5)
    expect(result).toBe('99.50')
  })
})

// ── cn ────────────────────────────────────────────────────────────────────────
describe('cn (class merge)', () => {
  it('merges class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar')
  })

  it('handles conditional classes', () => {
    expect(cn('base', false && 'excluded', 'included')).toBe('base included')
  })

  it('deduplicates conflicting tailwind classes', () => {
    // tailwind-merge should keep the last conflicting class
    const result = cn('text-red-500', 'text-blue-500')
    expect(result).toBe('text-blue-500')
  })

  it('handles empty input', () => {
    expect(cn()).toBe('')
  })
})
