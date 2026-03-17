/**
 * @file components/ui/ChainBadge.tsx
 * @description Small pill badge that identifies a blockchain network.
 * Colour is derived from the global CHAIN_COLORS map.
 */

import { CHAIN_COLORS } from '@/lib/tokens'

interface ChainBadgeProps {
  /** EIP-155 chain ID string, e.g. `"1"` for Ethereum. */
  chainId:   string
  /** Human-readable chain name, e.g. `"Ethereum"`. */
  chainName: string
}

/**
 * Coloured pill that displays a chain name with a matching dot indicator.
 * Renders inline and is purely decorative — no interactive behaviour.
 */
export const ChainBadge: React.FC<ChainBadgeProps> = ({ chainId, chainName }) => {
  const color = CHAIN_COLORS[chainId] ?? '#888888'

  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full
                 text-[10px] font-medium tracking-wide uppercase"
      style={{
        background: `${color}18`,
        color:      `${color}cc`,
        border:     `1px solid ${color}30`,
      }}
    >
      <span
        className="inline-block w-1.5 h-1.5 rounded-full"
        style={{ background: color }}
      />
      {chainName}
    </span>
  )
}
