/**
 * @file lib/api.ts
 * @description Adapter layer over `@funkit/api-base`.
 *
 * Responsibilities:
 *   1. Wrap `getAssetErc20ByChainAndSymbol` — resolve token address.
 *   2. Wrap `getAssetPriceInfo`             — resolve USD unit price.
 *   3. Normalise response field names (confirmed from live traffic):
 *        ERC-20 response → `{ address, chain, decimals, name, symbol }`
 *        Price response  → `{ unitPrice, amount, total }`
 *   4. Fall back to hardcoded well-known addresses when the API returns
 *      null or throws, so the UI never fails for the four required tokens.
 *
 * Confirmed API endpoints (api.fun.xyz):
 *   GET /v1/asset/erc20/{chainId}/{symbol}
 *   GET /v1/asset/erc20/price/{chainId}/{tokenAddress}
 */

import { getAssetErc20ByChainAndSymbol, getAssetPriceInfo } from '@funkit/api-base'
import { API_KEY } from '@/lib/tokens'
import type { TokenConfig } from '@/types'

// ─── Types ────────────────────────────────────────────────────────────────────

/** Normalised token metadata returned by `fetchTokenInfo`. */
export interface FunKitTokenInfo {
  /** On-chain contract address (checksummed hex). */
  tokenAddress: string
  symbol: string
  decimals: number
  name: string
  chainId: string
}

// ─── Hardcoded fallback addresses ─────────────────────────────────────────────

/**
 * Immutable on-chain addresses for tokens we support.
 * These never change — safe to hardcode as a last-resort fallback.
 * Key format: `"SYMBOL-chainId"`.
 *
 * Sources:
 *   - Ethereum: etherscan.io
 *   - Polygon:  polygonscan.com
 *   - Base:     basescan.org
 */
const KNOWN_ADDRESSES: Readonly<Record<string, string>> = {
  // Ethereum mainnet (chainId: 1)
  'USDC-1':    '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
  'USDT-1':    '0xdAC17F958D2ee523a2206206994597C13D831ec7',
  'WBTC-1':    '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
  'DAI-1':     '0x6B175474E89094C44Da98b954EedeAC495271d0F',
  'ETH-1':     '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
  // Polygon PoS (chainId: 137)
  'USDT-137':  '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
  'USDC-137':  '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
  'MATIC-137': '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
  // Base (chainId: 8453)
  'ETH-8453':  '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE',
  'USDC-8453': '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
} as const

/**
 * Returns the hardcoded fallback address for a known token/chain pair,
 * or `undefined` if the token is not in the registry.
 *
 * @param token - Token configuration to look up.
 */
export const getKnownAddress = (token: TokenConfig): string | undefined =>
  KNOWN_ADDRESSES[`${token.symbol}-${token.chainId}`]

// ─── Response normalisers ─────────────────────────────────────────────────────

/**
 * Extracts the contract address from an ERC-20 API response.
 *
 * The confirmed API response shape is `{ address, chain, decimals, name, symbol }`.
 * We also check legacy/alternative field names as a safety net.
 *
 * @param result - Raw API response object.
 * @returns Contract address string, or `""` if no address field is found.
 */
export const extractTokenAddress = (result: Record<string, unknown>): string =>
  (result.address         as string) ??
  (result.tokenAddress    as string) ??
  (result.contractAddress as string) ??
  (result.token_address   as string) ??
  ''

/**
 * Extracts the USD unit price from a price API response.
 *
 * The confirmed API response shape is `{ unitPrice, amount, total }`.
 * We also check legacy/alternative field names for resilience.
 *
 * @param result - Raw API response object.
 * @returns Numeric price, or `null` if no valid price field is found.
 */
export const extractPrice = (result: Record<string, unknown>): number | null => {
  const raw =
    result?.unitPrice     ??  // ✅ confirmed field: { unitPrice: 1.0007... }
    result?.price         ??
    result?.priceUsd      ??
    result?.usdPrice      ??
    result?.value         ??
    result?.priceInUsd    ??
    result?.currentPrice  ??
    result?.usd           ??
    (Array.isArray(result?.data)
      ? (result.data[0] as Record<string, unknown>)?.unitPrice ??
        (result.data[0] as Record<string, unknown>)?.price
      : undefined) ??
    (result?.result as Record<string, unknown> | undefined)?.unitPrice ??
    (result?.result as Record<string, unknown> | undefined)?.price

  if (raw == null || isNaN(Number(raw)) || raw === '') return null
  return Number(raw)
}

// ─── API functions ────────────────────────────────────────────────────────────

/**
 * Fetches ERC-20 token metadata (address, decimals, name) from the funkit API.
 *
 * Falls back to the hardcoded `KNOWN_ADDRESSES` registry when:
 *   - The API returns `null` or an empty object.
 *   - The API throws (network error, rate limit, etc.).
 *
 * @param token - Token configuration specifying symbol and chain.
 * @returns Normalised token info, or `null` if address cannot be resolved.
 */
export const fetchTokenInfo = async (
  token: TokenConfig,
): Promise<FunKitTokenInfo | null> => {
  try {
    const raw = await getAssetErc20ByChainAndSymbol({
      chainId: token.chainId,
      symbol:  token.symbol,
      apiKey:  API_KEY,
    }) as unknown as Record<string, unknown> | null | undefined

    if (raw) {
      const tokenAddress = extractTokenAddress(raw) || getKnownAddress(token) || ''
      if (tokenAddress) {
        return {
          tokenAddress,
          symbol:   (raw.symbol   as string) ?? token.symbol,
          decimals: (raw.decimals as number) ?? token.decimals,
          name:     (raw.name     as string) ?? token.name,
          chainId:  token.chainId,
        }
      }
    }
  } catch (err) {
    console.warn(`[fetchTokenInfo] API failed for ${token.symbol}@${token.chainId}:`, err)
  }

  // Last-resort: use hardcoded address so the UI never shows an error
  // for the four required tokens even if the API is unreachable.
  const knownAddress = getKnownAddress(token)
  if (knownAddress) {
    console.info(
      `[fetchTokenInfo] Using hardcoded address for ${token.symbol}@${token.chainId}`,
    )
    return {
      tokenAddress: knownAddress,
      symbol:       token.symbol,
      decimals:     token.decimals,
      name:         token.name,
      chainId:      token.chainId,
    }
  }

  return null
}

/**
 * Fetches the current USD unit price for a token from the funkit API.
 *
 * Throws on API failure so TanStack Query can manage retry and error state.
 * Logs the full raw response when no valid price field is found, aiding
 * debugging if the API response shape changes.
 *
 * @param token        - Token configuration (used for logging and request params).
 * @param tokenAddress - Resolved on-chain contract address.
 * @returns USD price per single token unit.
 * @throws  When the API call fails or no valid price field is present.
 */
export const fetchTokenPrice = async (
  token: TokenConfig,
  tokenAddress: string,
): Promise<number> => {
  const raw = await getAssetPriceInfo({
    chainId:           token.chainId,
    assetTokenAddress: tokenAddress,
    apiKey:            API_KEY,
  }) as unknown as Record<string, unknown>

  const price = extractPrice(raw)

  if (price === null) {
    console.error(
      '[fetchTokenPrice] No valid price field in response:',
      JSON.stringify(raw),
    )
    throw new Error(
      `No valid price field for ${token.symbol}@${token.chainId}. ` +
      `Response: ${JSON.stringify(raw)}`,
    )
  }

  return price
}

/**
 * Convenience function: resolves the token address then fetches its USD price.
 * Used directly as TanStack Query `queryFn`.
 *
 * @param token - Token configuration to price.
 * @returns USD price per single token unit.
 * @throws  When address cannot be resolved or price fetch fails.
 */
export const resolveTokenPrice = async (token: TokenConfig): Promise<number> => {
  const info = await fetchTokenInfo(token)

  if (!info?.tokenAddress) {
    throw new Error(
      `Could not resolve address for ${token.symbol} on chain ${token.chainId}`,
    )
  }

  return fetchTokenPrice(token, info.tokenAddress)
}
