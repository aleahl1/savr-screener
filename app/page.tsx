'use client'
import { useState } from 'react'
import { cn } from '@/lib/utils'

// ─── Sparkline ───────────────────────────────────────────────────────────────

const OMXS_POINTS = [
  [0, 10], [6, 8], [12, 14], [18, 12], [24, 18], [30, 14], [36, 20],
  [42, 16], [48, 22], [54, 15], [60, 24], [66, 20], [72, 28], [78, 22],
  [84, 26], [90, 18], [96, 30], [100, 36],
]

const NASDAQ_POINTS = [
  [0, 8], [6, 12], [12, 9], [18, 16], [24, 12], [30, 18], [36, 14],
  [42, 20], [48, 16], [54, 24], [60, 18], [66, 26], [72, 22], [78, 30],
  [84, 25], [90, 32], [96, 28], [100, 38],
]

function toPath(pts: number[][]): string {
  return pts
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`)
    .join(' ')
}

function Sparkline({ points, color = '#f87171' }: { points: number[][]; color?: string }) {
  const path = toPath(points)
  const last = points[points.length - 1]
  const fillPath = path + ` L ${last[0]} 50 L ${points[0][0]} 50 Z`
  const id = `grad-${color.replace('#', '')}`

  return (
    <svg viewBox="0 0 100 50" preserveAspectRatio="none" className="w-full h-full">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={fillPath} fill={`url(#${id})`} />
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// ─── Market card ─────────────────────────────────────────────────────────────

interface MarketCardProps {
  name: string
  value: string
  change: string
  changeAbs: string
  points: number[][]
}

function MarketCard({ name, value, change, changeAbs, points }: MarketCardProps) {
  return (
    <div
      className="flex-1 rounded-2xl border border-[#27272a] p-4 overflow-hidden relative"
      style={{ background: '#1d1d1f' }}
    >
      <div className="flex items-start justify-between mb-1">
        <div>
          <p className="text-[11px] text-white/40 font-medium tracking-wide uppercase">{name}</p>
          <p className="text-[18px] font-bold text-[#d5d5db] mt-0.5 leading-tight">{value}</p>
        </div>
        <div className="text-right">
          <p className="text-[13px] font-semibold text-[#f04040]">{change}</p>
          <p className="text-[11px] text-[#f04040]/70 mt-0.5">{changeAbs}</p>
        </div>
      </div>
      <div className="h-14 mt-2 -mx-1">
        <Sparkline points={points} color="#f87171" />
      </div>
    </div>
  )
}

// ─── Mini ticker ─────────────────────────────────────────────────────────────

const MINI_TICKERS = [
  { name: 'NASDAQ', value: '17 842', change: '-1.24%', up: false },
  { name: 'OMXS30', value: '2 318', change: '-0.87%', up: false },
  { name: 'OMXSPI', value: '1 042', change: '-0.53%', up: false },
  { name: 'Bitcoin', value: '98 421 kr', change: '+2.14%', up: true },
  { name: 'Guld', value: '2 685 $', change: '+0.38%', up: true },
  { name: 'EUR/SEK', value: '11.42', change: '-0.12%', up: false },
]

function MiniTicker({ name, value, change, up }: (typeof MINI_TICKERS)[0]) {
  return (
    <div className="flex flex-col gap-0.5 shrink-0 min-w-[80px] px-3 py-2 rounded-lg border border-[#27272a] bg-white/[0.02]">
      <span className="text-[10px] text-white/35 font-medium">{name}</span>
      <span className="text-[13px] font-semibold text-[#d5d5db]">{value}</span>
      <span className={cn('text-[10px] font-semibold', up ? 'text-[#8f93ff]' : 'text-[#f04040]')}>
        {change}
      </span>
    </div>
  )
}

// ─── News card ───────────────────────────────────────────────────────────────

const NEWS = [
  {
    id: 1,
    source: 'Di.se',
    time: '38 min',
    headline: 'Tekniktunga Nasdaq föll mer än en procent – ränteoron återkommer',
    color: 'from-blue-900/60 to-indigo-900/40',
    tag: 'Marknad',
  },
  {
    id: 2,
    source: 'Realtid',
    time: '1 h',
    headline: 'Ericsson stiger efter rapport – analytiker höjer riktkursen',
    color: 'from-violet-900/60 to-purple-900/40',
    tag: 'Bolag',
  },
  {
    id: 3,
    source: 'Placera',
    time: '2 h',
    headline: 'Fed-protokoll sänkte börserna – investerare oroliga för kommande räntebesked',
    color: 'from-rose-900/50 to-red-900/30',
    tag: 'Makro',
  },
]

function NewsCard({ item }: { item: (typeof NEWS)[0] }) {
  return (
    <div
      className="rounded-2xl border border-[#27272a] overflow-hidden hover:border-[#27272a] transition-colors cursor-pointer"
      style={{ background: '#1d1d1f' }}
    >
      <div className={cn('h-28 bg-gradient-to-br', item.color, 'relative flex items-end p-3')}>
        <span className="text-[10px] font-semibold text-white/50 bg-black/30 px-2 py-0.5 rounded-full backdrop-blur-sm">
          {item.tag}
        </span>
      </div>
      <div className="p-3">
        <div className="flex items-center gap-1.5 mb-1.5">
          <span className="text-[10px] font-semibold text-white/50">{item.source}</span>
          <span className="text-white/20">·</span>
          <span className="text-[10px] text-white/30">{item.time}</span>
        </div>
        <p className="text-[13px] font-medium text-white/85 leading-snug line-clamp-3">
          {item.headline}
        </p>
      </div>
    </div>
  )
}

// ─── Time period selector ─────────────────────────────────────────────────────

const PERIODS = ['1 dag', '1 vecka', '1 mån', '3 mån', '1 år', 'Allt']

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HomePage() {
  const [tab, setTab] = useState<'fördig' | 'favoriter'>('fördig')
  const [period, setPeriod] = useState('1 vecka')

  return (
    <div className="h-full overflow-y-auto" style={{ background: '#050505' }}>
      <div className="max-w-[800px] mx-auto px-4 md:px-6 pb-20 md:pb-16 pt-6">

        {/* Tabs */}
        <div className="flex items-center gap-0 border-b border-[#27272a] mb-6">
          {([['fördig', 'För dig'], ['favoriter', 'Favoriter']] as const).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setTab(val)}
              className={cn(
                'px-4 py-2.5 text-[15px] font-medium border-b-2 -mb-px transition-all',
                tab === val
                  ? 'text-[#d5d5db] border-white'
                  : 'text-white/35 border-transparent hover:text-white/60'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'favoriter' ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-[15px] text-white/30">Inga favoriter tillagda ännu.</p>
            <p className="text-[13px] text-white/20 mt-1">Lägg till aktier i din bevakningslista för att se dem här.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">

            {/* Market index cards */}
            <div className="flex flex-col sm:flex-row gap-3">
              <MarketCard
                name="OMXS30"
                value="2 318,45"
                change="-0,87%"
                changeAbs="-20,38"
                points={OMXS_POINTS}
              />
              <MarketCard
                name="NASDAQ"
                value="17 842,3"
                change="-1,24%"
                changeAbs="-224,12"
                points={NASDAQ_POINTS}
              />
            </div>

            {/* Värdepappersutveckling */}
            <div
              className="rounded-2xl border border-[#27272a] p-5"
              style={{ background: '#1d1d1f' }}
            >
              <div className="flex items-center justify-between mb-4">
                <p className="text-[15px] font-semibold text-[#d5d5db]">Värdepappersutveckling</p>
                {/* Period selector */}
                <div className="flex items-center gap-0.5 bg-white/[0.04] rounded-lg p-0.5">
                  {PERIODS.map((p) => (
                    <button
                      key={p}
                      onClick={() => setPeriod(p)}
                      className={cn(
                        'px-2.5 py-1 rounded text-[11px] font-medium transition-all',
                        period === p
                          ? 'bg-white/[0.12] text-[#d5d5db]'
                          : 'text-white/30 hover:text-white/60'
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center py-10 text-center">
                <p className="text-[28px] font-bold text-[#d5d5db] mb-1">0 kr</p>
                <p className="text-[13px] text-white/30">Inget innehav under tidsperioden</p>
                <button className="mt-4 px-4 py-2 rounded-lg bg-[#8f93ff]/10 hover:bg-[#8f93ff]/20 text-[#8f93ff] text-[13px] font-medium border border-[#8f93ff]/20 transition-colors flex items-center justify-center">
                  Sätt in pengar
                </button>
              </div>
            </div>

            {/* Marknaden card — with gradient orb blobs */}
            <div
              className="rounded-2xl border border-[#27272a] overflow-hidden relative"
              style={{ background: '#1d1d1f' }}
            >
              {/* Gradient orb blobs */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
                <div
                  className="absolute -top-16 -left-16 w-64 h-64 rounded-full opacity-[0.18] blur-3xl animate-blob"
                  style={{ background: 'radial-gradient(circle, #8f93ff, transparent 70%)' }}
                />
                <div
                  className="absolute top-8 right-8 w-48 h-48 rounded-full opacity-[0.12] blur-3xl animate-blob animation-delay-2s"
                  style={{ background: 'radial-gradient(circle, #8b5cf6, transparent 70%)' }}
                />
                <div
                  className="absolute -bottom-8 left-1/2 w-56 h-56 rounded-full opacity-[0.10] blur-3xl animate-blob animation-delay-4s"
                  style={{ background: 'radial-gradient(circle, #3b82f6, transparent 70%)' }}
                />
              </div>

              {/* Header */}
              <div className="relative flex items-center justify-between px-5 py-3.5 border-b border-[#27272a]">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                  <span className="text-[15px] font-semibold text-[#d5d5db]">Marknaden</span>
                  <span className="text-white/20">·</span>
                  <span className="text-[11px] text-white/30">14 min sedan</span>
                </div>
                <button className="text-[11px] text-[#8f93ff] hover:underline">Visa mer</button>
              </div>

              {/* Summary text */}
              <div className="relative px-5 py-4 border-b border-[#27272a]">
                <p className="text-[15px] font-bold text-[#d5d5db] leading-snug">
                  Börserna föll på bred front under onsdagen – tekniktunga Nasdaq ledde nedgången
                  med oro kring räntor och Fed:s signaler om en stramare penningpolitik under 2025.
                </p>
                <p className="text-[13px] text-white/40 mt-2 leading-relaxed">
                  OMXS30 stängde ned 0,87% och S&P 500 backade 1,1%. Energi- och
                  råvarusektorn klarade sig bäst medan tech och fastigheter tappade mest.
                  Dollarn stärktes mot kronan till 10,84.
                </p>
              </div>

              {/* Horizontal scrollable tickers */}
              <div className="relative px-5 py-3.5 overflow-x-auto">
                <div className="flex gap-2 w-max">
                  {MINI_TICKERS.map((t) => (
                    <MiniTicker key={t.name} {...t} />
                  ))}
                </div>
              </div>
            </div>

            {/* Nyheter för dig */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[18px] font-semibold text-[#d5d5db]">Nyheter för dig</h2>
                <button className="text-[11px] text-[#8f93ff] hover:underline">Visa alla</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {NEWS.map((item) => (
                  <NewsCard key={item.id} item={item} />
                ))}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  )
}
