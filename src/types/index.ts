/**
 * @file types/index.ts
 * @description Shared TypeScript interfaces and type aliases used across the application.
 * All domain models are defined here to ensure a single source of truth.
 */

/** Supported blockchain network identifiers. */
export type ChainId = '1' | '137' | '8453' | '42161'

/** Static configuration for a single token/chain pair. */
export interface TokenConfig {
  /** ERC-20 ticker symbol, e.g. "USDC". */
  symbol: string
  /** Human-readable token name, e.g. "USD Coin". */
  name: string
  /** Chain the token lives on. */
  chainId: ChainId
  /** Human-readable chain name, e.g. "Ethereum". */
  chainName: string
  /** On-chain decimal precision. */
  decimals: number
  /** Brand colour used for the token logo avatar. */
  logoColor: string
  /** Single-character symbol shown inside the logo avatar. */
  logoSymbol: string
}

/** Raw price data returned (and normalised) from the price API. */
export interface TokenPrice {
  /** USD price per single token unit. */
  price: number
  /** Alias for price — kept for backward compatibility. */
  priceUsd: number
  symbol: string
  chainId: ChainId
  tokenAddress: string
  /** Unix timestamp (ms) when the price was fetched. */
  fetchedAt: number
}

/** Calculated swap quote derived from two token prices and a USD input. */
export interface SwapQuote {
  fromToken: TokenConfig
  toToken: TokenConfig
  /** USD amount the user entered. */
  usdAmount: number
  /** Equivalent units of the source token for `usdAmount`. */
  fromAmount: number
  /** Equivalent units of the target token for `usdAmount`. */
  toAmount: number
  /** How many target tokens one source token buys (fromPrice / toPrice). */
  exchangeRate: number
  /** Simulated price impact percentage (0–100). */
  priceImpact: number
}

/** Per-token loading/error state surfaced to the UI. */
export interface PriceState {
  price: number | null
  isLoading: boolean
  isError: boolean
  error?: string
}
