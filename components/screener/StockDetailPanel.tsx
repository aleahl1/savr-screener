'use client'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { AreaChart, Area, ResponsiveContainer } from 'recharts'
import { X } from 'lucide-react'
import { Stock } from '@/lib/types'
import { cn } from '@/lib/utils'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function djb2(s: string): number {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i)
  return h >>> 0
}

function mockPrice(ticker: string): number {
  return (djb2(ticker) % 48000) / 100 + 20
}

function mockChange(ticker: string): number {
  const raw = djb2(ticker + 'chg') % 600
  return (raw - 300) / 100
}

/** 30 data points with per-stock volatility (beta) and trend (revenueGrowth1Y) */
function mockChartData(stock: Stock, basePrice: number): { v: number }[] {
  const seed = djb2(stock.ticker)
  const beta = typeof stock.beta === 'number' ? Math.max(0.2, stock.beta) : 1.0
  const growth = typeof stock.revenueGrowth1Y === 'number' ? stock.revenueGrowth1Y : 0
  const N = 30
  let current = basePrice
  const data: { v: number }[] = []
  for (let i = 0; i < N; i++) {
    const volatility = Math.sin(i + seed) * beta * 0.02
    const trend = growth * 0.003
    current = current * (1 + volatility + trend)
    data.push({ v: Math.round(current * 100) / 100 })
  }
  return data
}

const MARKET_FLAG: Record<string, string> = {
  OMXS: '🇸🇪',
  'Nasdaq 100': '🇺🇸',
}

// suffix='currency': value in billions → displayed as MSEK/MUSD
// suffix='percent':  value already a percentage (e.g. 3.1 = 3.1%) → append %
const ALLMANT_METRICS: { key: keyof Stock; label: string; suffix?: 'currency' | 'percent' }[] = [
  { key: 'utdelning',       label: 'Utdelning',         suffix: 'currency' },
  { key: 'dividendYield',   label: 'Direktavkastning',  suffix: 'percent' },
  { key: 'utdelningsandel', label: 'Utdelningsandel',   suffix: 'percent' },
  { key: 'omsattning',      label: 'Omsättning',        suffix: 'currency' },
  { key: 'vinst',           label: 'Vinst',             suffix: 'currency' },
  { key: 'marketCap',       label: 'Börsvärde',         suffix: 'currency' },
  { key: 'enterpriseValue', label: 'Enterprise Value',  suffix: 'currency' },
]

// ─── Sparkline (Recharts) ────────────────────────────────────────────────────

const GRAD_ID = 'spk-fill'

function Sparkline({ data, color }: { data: { v: number }[]; color: string }) {
  return (
    <div className="w-full h-[120px] overflow-hidden">
      <ResponsiveContainer width="100%" height={120}>
        <AreaChart data={data} margin={{ top: 5, right: 0, bottom: 5, left: 0 }}>
          <defs>
            <linearGradient id={GRAD_ID} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor={color} stopOpacity={0.20} />
              <stop offset="100%" stopColor={color} stopOpacity={0}    />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${GRAD_ID})`}
            dot={false}
            activeDot={false}
            isAnimationActive={true}
            animationDuration={600}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

// ─── Confirm modal ────────────────────────────────────────────────────────────

function ConfirmModal({
  stock,
  action,
  price,
  currency,
  onClose,
}: {
  stock: Stock
  action: 'köp' | 'sälj'
  price: number
  currency: string
  onClose: () => void
}) {
  const [count, setCount] = useState('')
  const numCount = parseFloat(count)
  const total = !isNaN(numCount) && numCount > 0 ? numCount * price : null

  return (
    <div className="fixed inset-0 z-[62] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ duration: 0.18 }}
        className="w-full max-w-xs rounded-2xl border border-[#27272a] p-5"
        style={{ background: '#1d1d1f' }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-[#d5d5db]">
            {action === 'köp' ? 'Köp' : 'Sälj'} {stock.name}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/[0.08] text-white/30 hover:text-white/70 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mb-3">
          <label className="block text-xs text-white/40 mb-1.5">Antal aktier</label>
          <input
            autoFocus
            type="number"
            min="1"
            placeholder="0"
            value={count}
            onChange={(e) => setCount(e.target.value)}
            className="w-full bg-white/[0.05] border border-[#27272a] rounded-lg px-3 py-2.5 text-sm text-[#d5d5db] placeholder:text-white/20 focus:outline-none focus:border-[#8f93ff]/50 transition-colors"
          />
        </div>

        <div
          className={cn(
            'flex items-center justify-between px-3 py-2 rounded-lg mb-4 transition-opacity',
            total !== null ? 'bg-white/[0.04] opacity-100' : 'opacity-0 pointer-events-none'
          )}
        >
          <span className="text-xs text-white/40">Totalt</span>
          <span className="text-sm font-semibold text-[#d5d5db]">
            {total !== null
              ? `${total.toLocaleString('sv-SE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`
              : '—'}
          </span>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-[#27272a] text-xs text-white/50 hover:text-[#d5d5db] transition-colors"
          >
            Avbryt
          </button>
          <button
            disabled={total === null}
            onClick={onClose}
            className={cn(
              'flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-35 disabled:cursor-not-allowed',
              action === 'köp'
                ? 'bg-[#8f93ff] hover:bg-[#7b7ff0] text-white'
                : 'bg-[#f04040]/80 hover:bg-[#d03030] text-white'
            )}
          >
            Bekräfta {action}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// ─── Main panel ───────────────────────────────────────────────────────────────

interface Props {
  stock: Stock
  onClose: () => void
}

export default function StockDetailPanel({ stock, onClose }: Props) {
  const [confirmAction, setConfirmAction] = useState<'köp' | 'sälj' | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && confirmAction === null) onClose()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose, confirmAction])

  const price = mockPrice(stock.ticker)
  const change = mockChange(stock.ticker)
  const positive = change >= 0
  const currency = stock.market === 'OMXS' ? 'SEK' : 'USD'
  const chartData = mockChartData(stock, price)
  const lineColor = chartData[chartData.length - 1].v >= chartData[0].v ? '#8f93ff' : '#f04040'
  const flag = MARKET_FLAG[stock.market] ?? '🏳️'

  if (!mounted) return null

  return createPortal(
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={() => confirmAction === null && onClose()}
        className="fixed inset-0 z-[60] bg-black/40"
      />

      {/* Panel */}
      <motion.div
        initial={isMobile ? { y: '100%' } : { x: '100%' }}
        animate={isMobile ? { y: 0 } : { x: 0 }}
        exit={isMobile ? { y: '100%' } : { x: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 280 }}
        className={cn(
          'fixed z-[61] flex flex-col overflow-hidden',
          isMobile
            ? 'bottom-0 left-0 right-0 h-[88dvh] rounded-t-2xl border-t border-[#27272a]'
            : 'top-0 right-0 h-full w-[400px] border-l border-[#27272a]'
        )}
        style={{ background: '#1d1d1f' }}
      >
        {/* Header */}
        <div className="flex items-start gap-3 px-5 pt-5 pb-4 border-b border-[#27272a] shrink-0">
          <span className="text-3xl leading-none mt-0.5 shrink-0">{flag}</span>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-[#d5d5db] leading-tight">{stock.name}</h2>
            <p className="text-xs text-white/35 font-mono mt-0.5">{stock.ticker}</p>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 p-1.5 rounded-lg hover:bg-white/[0.08] text-white/40 hover:text-[#d5d5db] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Price + sparkline */}
          <div>
            <div className="flex items-end justify-between mb-1">
              <div>
                <p className="text-[26px] font-bold text-[#d5d5db] leading-none tabular-nums">
                  {price.toLocaleString('sv-SE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currency}
                </p>
                <p className="text-sm font-semibold mt-1.5" style={{ color: lineColor }}>
                  {positive ? '+' : ''}{change.toFixed(2)}% idag
                </p>
              </div>
            </div>
            <div className="mt-3 -mx-5">
              <Sparkline data={chartData} color={lineColor} />
            </div>
          </div>

          {/* Allmänt metrics */}
          <div>
            <p className="text-[10px] font-semibold text-[#d5d5db]/40 uppercase tracking-wider mb-3">
              Allmänt
            </p>
            <div className="grid grid-cols-2 gap-2">
              {ALLMANT_METRICS.map(({ key, label, suffix }) => {
                const raw = stock[key]
                const val = typeof raw === 'number' ? raw : null
                let formatted = '—'
                if (val !== null) {
                  if (suffix === 'percent') {
                    formatted = `${val.toFixed(2).replace('.', ',')} %`
                  } else if (suffix === 'currency') {
                    const millions = Math.abs(val) * 1000
                    const sign = val < 0 ? '-' : ''
                    const unit = currency === 'SEK' ? 'MSEK' : 'MUSD'
                    if (millions >= 1) {
                      formatted = `${sign}${millions.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')} ${unit}`
                    } else {
                      formatted = `${sign}${millions.toFixed(1)} ${unit}`
                    }
                  } else {
                    formatted = val.toLocaleString('sv-SE')
                  }
                }
                return (
                  <div
                    key={key as string}
                    className="rounded-xl border border-[#27272a] px-3 py-2.5"
                    style={{ background: '#141414' }}
                  >
                    <p className="text-xs text-[#d5d5db]/50 mb-1">{label}</p>
                    <p className="text-sm font-medium text-[#d5d5db] tabular-nums">{formatted}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 px-5 py-4 border-t border-[#27272a] shrink-0">
          <button
            onClick={() => setConfirmAction('köp')}
            className="flex-1 py-3 rounded-xl bg-[#8f93ff] hover:bg-[#7b7ff0] text-white font-semibold text-sm transition-colors"
          >
            Köp
          </button>
          <button
            onClick={() => setConfirmAction('sälj')}
            className="flex-1 py-3 rounded-xl border border-[#27272a] text-[#d5d5db] font-semibold text-sm transition-colors hover:bg-white/[0.06]"
            style={{ background: '#1d1d1f' }}
          >
            Sälj
          </button>
        </div>

        {/* Confirm overlay */}
        <AnimatePresence>
          {confirmAction && (
            <ConfirmModal
              stock={stock}
              action={confirmAction}
              price={price}
              currency={currency}
              onClose={() => setConfirmAction(null)}
            />
          )}
        </AnimatePresence>
      </motion.div>
    </>,
    document.body
  )
}
