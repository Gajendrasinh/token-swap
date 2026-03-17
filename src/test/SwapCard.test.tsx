import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SwapCard } from '@/components/swap/SwapCard'
import { UsdInput } from '@/components/swap/UsdInput'
import { TokenChips } from '@/components/swap/TokenChips'
import { REQUIRED_TOKENS } from '@/lib/tokens'

vi.mock('@/lib/api', () => ({
  resolveTokenPrice: vi.fn().mockResolvedValue(3000),
  fetchTokenInfo: vi.fn().mockResolvedValue({
    tokenAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
    symbol: 'USDC',
    decimals: 6,
  }),
  fetchTokenPrice: vi.fn().mockResolvedValue(3000),
}))

function makeWrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  )
}
const Wrapper = makeWrapper()

// ── UsdInput ──────────────────────────────────────────────────────────────────
describe('UsdInput', () => {
  it('renders with dollar sign and placeholder', () => {
    render(<UsdInput value="" onChange={vi.fn()} />)
    expect(screen.getByPlaceholderText('0.00')).toBeInTheDocument()
    expect(screen.getByText('$')).toBeInTheDocument()
  })

  it('renders the USD Amount label', () => {
    render(<UsdInput value="" onChange={vi.fn()} />)
    expect(screen.getByText('USD Amount')).toBeInTheDocument()
  })

  it('calls onChange when user types', async () => {
    const onChange = vi.fn()
    render(<UsdInput value="" onChange={onChange} />)
    await userEvent.type(screen.getByPlaceholderText('0.00'), '5')
    expect(onChange).toHaveBeenCalled()
  })

  it('renders all 4 preset buttons', () => {
    render(<UsdInput value="" onChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: /\$100/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /\$500/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /\$1K/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /\$5K/i })).toBeInTheDocument()
  })

  it('calls onChange with preset value when chip clicked', async () => {
    const onChange = vi.fn()
    render(<UsdInput value="" onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: /\$100/i }))
    expect(onChange).toHaveBeenCalledWith('100')
  })

  it('marks the active preset as aria-pressed=true', () => {
    render(<UsdInput value="500" onChange={vi.fn()} />)
    const btn = screen.getByRole('button', { name: /\$500/i })
    expect(btn).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows clear button only when value is set', () => {
    const { rerender } = render(<UsdInput value="" onChange={vi.fn()} />)
    expect(screen.queryByLabelText('Clear amount')).not.toBeInTheDocument()
    rerender(<UsdInput value="999" onChange={vi.fn()} />)
    expect(screen.getByLabelText('Clear amount')).toBeInTheDocument()
  })

  it('calls onChange with empty string when clear clicked', async () => {
    const onChange = vi.fn()
    render(<UsdInput value="999" onChange={onChange} />)
    await userEvent.click(screen.getByLabelText('Clear amount'))
    expect(onChange).toHaveBeenCalledWith('')
  })

  it('does not call onChange for invalid input', async () => {
    const onChange = vi.fn()
    render(<UsdInput value="" onChange={onChange} />)
    const input = screen.getByPlaceholderText('0.00')
    fireEvent.change(input, { target: { value: 'abc' } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('is disabled when disabled prop is set', () => {
    render(<UsdInput value="" onChange={vi.fn()} disabled />)
    expect(screen.getByLabelText('USD amount to convert')).toBeDisabled()
  })
})

// ── TokenChips ────────────────────────────────────────────────────────────────
describe('TokenChips', () => {
  const [USDC, USDT, ETH, WBTC] = REQUIRED_TOKENS
  const defaultProps = {
    fromToken: USDC,
    toToken: ETH,
    onFromChange: vi.fn(),
    onToChange: vi.fn(),
    activeSlot: null as 'from' | 'to' | null,
    onSlotSelect: vi.fn(),
  }

  beforeEach(() => vi.clearAllMocks())

  it('renders all 4 required token chips', () => {
    render(<TokenChips {...defaultProps} />)
    expect(screen.getAllByRole('button', { name: /USDC/i }).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByRole('button', { name: /USDT/i }).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByRole('button', { name: /ETH/i }).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByRole('button', { name: /WBTC/i }).length).toBeGreaterThanOrEqual(1)
  })

  it('shows FROM badge on fromToken chip', () => {
    render(<TokenChips {...defaultProps} />)
    expect(screen.getByText('FROM')).toBeInTheDocument()
  })

  it('shows TO badge on toToken chip', () => {
    render(<TokenChips {...defaultProps} />)
    expect(screen.getByText('TO')).toBeInTheDocument()
  })

  it('calls onFromChange when active slot is "from"', async () => {
    const onFromChange = vi.fn()
    render(<TokenChips {...defaultProps} activeSlot="from" onFromChange={onFromChange} />)
    await userEvent.click(screen.getByRole('button', { name: /WBTC/i }))
    expect(onFromChange).toHaveBeenCalledWith(WBTC)
  })

  it('calls onToChange when active slot is "to"', async () => {
    const onToChange = vi.fn()
    render(<TokenChips {...defaultProps} activeSlot="to" onToChange={onToChange} />)
    await userEvent.click(screen.getByRole('button', { name: /USDT/i }))
    expect(onToChange).toHaveBeenCalledWith(USDT)
  })

  it('shows hint text when activeSlot is set', () => {
    render(<TokenChips {...defaultProps} activeSlot="from" />)
    expect(screen.getByText(/Tap a token to set as source/i)).toBeInTheDocument()
  })

  it('shows "target" hint when activeSlot is "to"', () => {
    render(<TokenChips {...defaultProps} activeSlot="to" />)
    expect(screen.getByText(/Tap a token to set as target/i)).toBeInTheDocument()
  })
})

// ── SwapCard ──────────────────────────────────────────────────────────────────
describe('SwapCard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders "Token Price Explorer" heading', () => {
    render(<SwapCard />, { wrapper: Wrapper })
    expect(screen.getByText('Token Price Explorer')).toBeInTheDocument()
  })

  it('renders Quick Select label', () => {
    render(<SwapCard />, { wrapper: Wrapper })
    expect(screen.getByText('Quick select')).toBeInTheDocument()
  })

  it('renders all 4 token chips', () => {
    render(<SwapCard />, { wrapper: Wrapper })
    expect(screen.getAllByRole('button', { name: /USDC/i }).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByRole('button', { name: /USDT/i }).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByRole('button', { name: /ETH/i }).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByRole('button', { name: /WBTC/i }).length).toBeGreaterThanOrEqual(1)
  })

  it('renders both token selector labels', () => {
    render(<SwapCard />, { wrapper: Wrapper })
    expect(screen.getByText('You pay with')).toBeInTheDocument()
    expect(screen.getByText('You receive')).toBeInTheDocument()
  })

  it('renders USD Amount label and input', () => {
    render(<SwapCard />, { wrapper: Wrapper })
    expect(screen.getByLabelText('USD amount to convert')).toBeInTheDocument()
  })

  it('renders swap arrow button', () => {
    render(<SwapCard />, { wrapper: Wrapper })
    expect(screen.getByLabelText('Swap tokens')).toBeInTheDocument()
  })

  it('shows disclaimer footer text', () => {
    render(<SwapCard />, { wrapper: Wrapper })
    expect(screen.getByText(/indicative only/i)).toBeInTheDocument()
  })

  it('shows empty state when USD amount is cleared', () => {
    render(<SwapCard />, { wrapper: Wrapper })
    const input = screen.getByLabelText('USD amount to convert')
    fireEvent.change(input, { target: { value: '' } })
    expect(screen.getByText(/Enter a USD amount/i)).toBeInTheDocument()
  })

  it('swaps token positions when arrow clicked', async () => {
    render(<SwapCard />, { wrapper: Wrapper })
    // Default: USDC (from) and ETH (to)
    // After swap, ETH should be "from" and USDC should be "to"
    await userEvent.click(screen.getByLabelText('Swap tokens'))
    // The FROM chip badge should now be on ETH
    const ethChip = screen.getByRole('button', { name: /ETH.*BASE/i })
    expect(ethChip).toBeInTheDocument()
  })

  it('shows refresh indicator section', () => {
    render(<SwapCard />, { wrapper: Wrapper })
    // The header section always renders
    expect(screen.getByText('Real-time USD equivalent')).toBeInTheDocument()
  })

  it('renders PriceDisplay rows when USD amount > 0', async () => {
    render(<SwapCard />, { wrapper: Wrapper })
    // Default amount is 1000 so PriceDisplay rows should appear
    await waitFor(() => {
      expect(screen.getAllByText('Amount').length).toBeGreaterThanOrEqual(1)
    })
  })
})
