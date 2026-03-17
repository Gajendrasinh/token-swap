/**
 * @file lib/tokens.ts
 * @description Static token registry and application-wide constants.
 *
 * Tokens are split into two tiers:
 *   - REQUIRED_TOKENS  — the four pairs specified in the brief; shown as chips.
 *   - ADDITIONAL_TOKENS — extras available in the dropdown only.
 *
 * Chain IDs follow EIP-155 conventions:
 *   1     = Ethereum mainnet
 *   137   = Polygon PoS
 *   8453  = Base (Coinbase L2)
 *   42161 = Arbitrum One
 */

import type { TokenConfig } from '@/types'

/** Dev API key provided in the assessment brief. Replace via env var in production. */
export const API_KEY = 'Z9SZaOwpmE40KX61mUKWm5hrpGh7WHVkaTvQJpQk'

/**
 * The four token/chain pairs explicitly required by the assessment brief.
 * These are rendered as quick-select chips matching the wireframe.
 */
export const REQUIRED_TOKENS: readonly TokenConfig[] = [
  {
    symbol:    'USDC',
    name:      'USD Coin',
    chainId:   '1',
    chainName: 'Ethereum',
    decimals:  6,
    logoColor: '#2775CA',
    logoSymbol: '$',
  },
  {
    symbol:    'USDT',
    name:      'Tether',
    chainId:   '137',
    chainName: 'Polygon',
    decimals:  6,
    logoColor: '#26A17B',
    logoSymbol: '₮',
  },
  {
    symbol:    'ETH',
    name:      'Ethereum',
    chainId:   '8453',
    chainName: 'Base',
    decimals:  18,
    logoColor: '#0052FF',
    logoSymbol: 'Ξ',
  },
  {
    symbol:    'WBTC',
    name:      'Wrapped Bitcoin',
    chainId:   '1',
    chainName: 'Ethereum',
    decimals:  8,
    logoColor: '#F7931A',
    logoSymbol: '₿',
  },
] as const

/**
 * Extra tokens shown in the full dropdown selector but not in the chip bar.
 */
export const ADDITIONAL_TOKENS: readonly TokenConfig[] = [
  {
    symbol:    'ETH',
    name:      'Ethereum',
    chainId:   '1',
    chainName: 'Ethereum',
    decimals:  18,
    logoColor: '#627EEA',
    logoSymbol: 'Ξ',
  },
  {
    symbol:    'MATIC',
    name:      'Polygon',
    chainId:   '137',
    chainName: 'Polygon',
    decimals:  18,
    logoColor: '#8247E5',
    logoSymbol: '⬡',
  },
] as const

/** All tokens available in the dropdown (required + additional). */
export const TOKENS: readonly TokenConfig[] = [
  ...REQUIRED_TOKENS,
  ...ADDITIONAL_TOKENS,
] as const

/** Human-readable chain name keyed by EIP-155 chain ID string. */
export const CHAIN_NAMES: Readonly<Record<string, string>> = {
  '1':     'Ethereum',
  '137':   'Polygon',
  '8453':  'Base',
  '42161': 'Arbitrum',
} as const

/** Brand colour for each supported chain, used for badges and accents. */
export const CHAIN_COLORS: Readonly<Record<string, string>> = {
  '1':     '#627EEA',
  '137':   '#8247E5',
  '8453':  '#0052FF',
  '42161': '#28A0F0',
} as const

/**
 * Returns a stable, unique string key for a token/chain pair.
 * Used as React `key` props and TanStack Query cache keys.
 *
 * @param token - Token configuration object.
 * @returns `"SYMBOL-chainId"` e.g. `"USDC-1"`.
 */
export const getTokenKey = (token: TokenConfig): string =>
  `${token.symbol}-${token.chainId}`

/** USD amount presets shown as quick-tap buttons below the input. */
export const USD_PRESETS = [100, 500, 1_000, 5_000] as const

/** How long (ms) a cached price is considered fresh before background refetch. */
export const PRICE_STALE_TIME = 30_000

/** How long (ms) an unused query stays in the TanStack Query cache. */
export const PRICE_GC_TIME = 60_000

/** Interval (ms) at which prices are automatically re-fetched. */
export const PRICE_REFETCH_INTERVAL = 30_000
