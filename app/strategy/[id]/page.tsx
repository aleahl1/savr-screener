'use client'
import { use, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence } from 'framer-motion'
import {
  ArrowLeft, ExternalLink, Pencil, Check, X, Trash2,
  SlidersHorizontal, Columns3, Calendar, Bell, BellOff, ArrowUp, ArrowDown, ArrowUpDown,
} from 'lucide-react'
import { useStrategyStore } from '@/lib/stores/strategy-store'
import { useScreenerStore } from '@/lib/stores/screener-store'
import { COLUMNS, CATEGORY_LABELS } from '@/lib/columns'
import { formatValue, getValueColor } from '@/lib/format'
import { omxsStocks } from '@/lib/data/omxs-data'
import { nasdaqStocks } from '@/lib/data/nasdaq-data'
import { Stock } from '@/lib/types'
import { cn } from '@/lib/utils'
import StockDetailPanel from '@/components/screener/StockDetailPanel'

const allStocks: Stock[] = [...omxsStocks, ...nasdaqStocks]

const MARKET_LABEL: Record<string, string> = {
  all: 'All Markets',
  OMXS: 'OMXS',
  'Nasdaq 100': 'Nasdaq 100',
}

const MARKET_BADGE: Record<string, string> = {
  OMXS: 'bg-sky-500/15 text-sky-400',
  'Nasdaq 100': 'bg-violet-500/15 text-violet-400',
}

const COLOR_MAP = {
  positive: 'text-[#8f93ff]',
  negative: 'text-[#f04040]',
  neutral: 'text-white/80',
}

function getFulfillmentColor(pct: number): string {
  if (pct >= 80) return 'bg-purple-500/20 text-purple-400 border-purple-500/30'
  if (pct >= 60) return 'bg-indigo-500/20 text-[#8f93ff] border-indigo-500/30'
  if (pct >= 40) return 'bg-[#8f93ff]/20 text-[#8f93ff] border-[#8f93ff]/30'
  return 'bg-white/[0.06] text-white/35 border-[#27272a]'
}

export default function StrategyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const { strategies, updateStrategy, deleteStrategy, toggleNotification } = useStrategyStore()
  const { loadFromStrategy } = useScreenerStore()

  const strategy = strategies.find((s) => s.id === id)
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState(strategy?.name ?? '')
  const [sortKey, setSortKey] = useState<'fulfillmentPct' | string>('fulfillmentPct')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null)
  const isPreset = strategy?.isPreset ?? false

  if (!strategy) {
    return (
      <div className="flex flex-col items-center justify-center min-h-full gap-4"
        style={{ background: '#050505' }}>
        <p className="text-sm text-white/40">Strategy not found.</p>
        <Link href="/strategy" className="text-xs text-[#8f93ff] hover:underline">
          Back to Strategies
        </Link>
      </div>
    )
  }

  function handleSaveName() {
    if (editName.trim()) updateStrategy(id, { name: editName.trim() })
    setEditing(false)
  }

  function handleLoad() {
    loadFromStrategy(strategy!.filters, strategy!.activeColumns, strategy!.market)
    router.push('/screener')
  }

  function handleDelete() {
    deleteStrategy(id)
    router.push('/strategy')
  }

  function handleSort(key: string) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortKey(key)
      setSortDir('desc')
    }
  }

  const filterEntries = Object.entries(strategy.filters)
  const filterCount = filterEntries.length
  const date = new Date(strategy.createdAt).toLocaleDateString('en-SE', {
    year: 'numeric', month: 'long', day: 'numeric',
  })

  // Compute stocks with criteria fulfillment
  const stocksWithScores = useMemo(() => {
    const source =
      strategy.market === 'OMXS'
        ? omxsStocks
        : strategy.market === 'Nasdaq 100'
        ? nasdaqStocks
        : allStocks

    return source.map((stock) => {
      let met = 0
      for (const [key, range] of filterEntries) {
        const val = stock[key as keyof Stock] as number | null
        if (val === null) continue
        if (range.min !== null && val < range.min) continue
        if (range.max !== null && val > range.max) continue
        met++
      }
      const pct = filterCount > 0 ? Math.round((met / filterCount) * 100) : 0
      return { stock, met, pct }
    })
  }, [strategy, filterEntries, filterCount])

  const sorted = useMemo(() => {
    return [...stocksWithScores].sort((a, b) => {
      if (sortKey === 'fulfillmentPct') {
        return sortDir === 'desc' ? b.pct - a.pct : a.pct - b.pct
      }
      if (sortKey === 'fulfillmentMet') {
        return sortDir === 'desc' ? b.met - a.met : a.met - b.met
      }
      const aVal = a.stock[sortKey as keyof Stock] as number | null
      const bVal = b.stock[sortKey as keyof Stock] as number | null
      if (aVal === null && bVal === null) return 0
      if (aVal === null) return 1
      if (bVal === null) return -1
      return sortDir === 'desc'
        ? (bVal as number) - (aVal as number)
        : (aVal as number) - (bVal as number)
    })
  }, [stocksWithScores, sortKey, sortDir])

  // Columns to display in results table (use strategy's active columns)
  const displayCols = useMemo(() => {
    const nameCol = COLUMNS.find((c) => c.key === 'name')!
    const rest = strategy.activeColumns
      .filter((k) => k !== 'name')
      .map((k) => COLUMNS.find((c) => c.key === k))
      .filter(Boolean) as typeof COLUMNS
    return [nameCol, ...rest]
  }, [strategy.activeColumns])

  // Group filters by category for the criteria table
  const filtersByCategory = COLUMNS.reduce<Record<string, typeof COLUMNS>>((acc, col) => {
    if (strategy.filters[col.key as string]) {
      const cat = col.category
      if (!acc[cat]) acc[cat] = []
      acc[cat].push(col)
    }
    return acc
  }, {})

  const SortIcon = ({ k }: { k: string }) => {
    if (sortKey !== k) return <ArrowUpDown className="w-2.5 h-2.5 opacity-20" />
    return sortDir === 'desc'
      ? <ArrowDown className="w-3 h-3 text-[#8f93ff]" />
      : <ArrowUp className="w-3 h-3 text-[#8f93ff]" />
  }

  return (
    <div className="min-h-full px-4 md:px-6 py-6 pb-20 md:pb-6" style={{ background: '#050505' }}>
      <div className="max-w-5xl mx-auto">
        {/* Back */}
        <Link
          href="/strategy"
          className="inline-flex items-center gap-1.5 text-xs text-white/30 hover:text-white/70 mb-5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Strategies
        </Link>

        {/* Header card */}
        <div className="rounded-xl border border-[#27272a] p-5 mb-4" style={{ background: '#1d1d1f' }}>
          <div className="flex items-start justify-between gap-4 mb-3">
            <div className="flex-1 min-w-0">
              {editing ? (
                <div className="flex items-center gap-2">
                  <input
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveName()
                      if (e.key === 'Escape') setEditing(false)
                    }}
                    className="flex-1 bg-white/[0.06] border border-[#8f93ff]/40 rounded-lg px-3 py-1.5 text-sm text-[#d5d5db] focus:outline-none"
                  />
                  <button onClick={handleSaveName} className="p-1.5 rounded bg-[#8f93ff]/10 text-[#8f93ff] hover:bg-[#8f93ff]/20">
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setEditing(false)} className="p-1.5 rounded hover:bg-white/[0.06] text-white/30">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 group">
                  <h1 className="text-base font-semibold text-[#d5d5db]">{strategy.name}</h1>
                  {!isPreset && (
                    <button
                      onClick={() => { setEditName(strategy.name); setEditing(true) }}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/[0.06] text-white/30 hover:text-white/70 transition-all"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
              {strategy.description && (
                <p className="text-xs text-white/40 mt-1">{strategy.description}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleNotification(id)}
                className={cn(
                  'p-2 rounded-lg border transition-colors',
                  strategy.notificationEnabled
                    ? 'bg-[#8f93ff]/10 border-[#8f93ff]/30 text-[#8f93ff]'
                    : 'border-[#27272a] text-white/20 hover:text-white/60'
                )}
                title={strategy.notificationEnabled ? 'Avaktivera notiser' : 'Aktivera notiser'}
              >
                {strategy.notificationEnabled
                  ? <Bell className="w-4 h-4" />
                  : <BellOff className="w-4 h-4" />}
              </button>
              {!isPreset && (
                <button
                  onClick={handleDelete}
                  className="p-2 rounded-lg hover:bg-red-500/10 text-white/20 hover:text-red-400 transition-colors border border-[#27272a]"
                  title="Delete strategy"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-white/35 mb-4">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              {date}
            </span>
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {filterCount} filter{filterCount !== 1 ? 's' : ''}
            </span>
            <span className="flex items-center gap-1.5">
              <Columns3 className="w-3.5 h-3.5" />
              {strategy.activeColumns.length} columns
            </span>
            <span className={cn(
              'px-2 py-0.5 rounded-md font-medium',
              strategy.market === 'OMXS'
                ? 'bg-sky-500/15 text-sky-400'
                : strategy.market === 'Nasdaq 100'
                ? 'bg-violet-500/15 text-violet-400'
                : 'bg-white/10 text-white/50'
            )}>
              {MARKET_LABEL[strategy.market]}
            </span>
          </div>

          <button
            onClick={handleLoad}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#8f93ff] hover:bg-[#5558e8] text-[#d5d5db] text-sm font-medium transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Load in Screener
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 mb-6">
          {/* Results table */}
          <div className="rounded-xl border border-[#27272a] overflow-hidden" style={{ background: '#1d1d1f' }}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#27272a]">
              <h2 className="text-xs font-semibold text-white/60 uppercase tracking-wider">
                Resultat
              </h2>
              <span className="text-xs text-white/30">
                <span className="text-[#d5d5db] font-semibold">
                  {sorted.filter((s) => s.pct >= 40).length}
                </span>
                {' '}of {sorted.length} stocks ≥ 40% fulfilled
              </span>
            </div>
            <div className="overflow-auto max-h-[480px]">
              <table className="w-full min-w-max text-xs">
                <thead className="sticky top-0 z-10" style={{ background: '#1d1d1f' }}>
                  <tr className="border-b border-[#27272a]">
                    <th className="px-3 py-2.5 text-left text-white/40 font-medium sticky left-0 z-20 min-w-[140px] md:min-w-[180px]" style={{ background: '#1d1d1f' }}>
                      Bolag
                    </th>
                    <th
                      className="px-3 py-2.5 text-right text-white/40 font-medium cursor-pointer hover:text-[#d5d5db] whitespace-nowrap border-l border-[#27272a] select-none"
                      onClick={() => handleSort('fulfillmentMet')}
                    >
                      <span className="inline-flex items-center gap-1 justify-end">
                        Kriterier <SortIcon k="fulfillmentMet" />
                      </span>
                    </th>
                    <th
                      className="px-3 py-2.5 text-right font-medium cursor-pointer hover:text-[#d5d5db] whitespace-nowrap border-l border-[#27272a] select-none"
                      onClick={() => handleSort('fulfillmentPct')}
                      style={{ color: sortKey === 'fulfillmentPct' ? '#8f93ff' : 'rgba(255,255,255,0.4)' }}
                    >
                      <span className="inline-flex items-center gap-1 justify-end">
                        % Uppfyllt <SortIcon k="fulfillmentPct" />
                      </span>
                    </th>
                    {displayCols.slice(1).map((col) => (
                      <th
                        key={col.key as string}
                        onClick={() => handleSort(col.key as string)}
                        className="px-3 py-2.5 text-right font-medium cursor-pointer hover:text-[#d5d5db] whitespace-nowrap border-l border-[#27272a] select-none"
                        style={{ color: sortKey === col.key ? '#8f93ff' : 'rgba(255,255,255,0.4)' }}
                      >
                        <span className="inline-flex items-center gap-1 justify-end">
                          {col.shortLabel ?? col.label}
                          <SortIcon k={col.key as string} />
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sorted.map(({ stock, met, pct }, ri) => (
                    <tr
                      key={stock.id}
                      onClick={() => setSelectedStock(stock)}
                      className={cn(
                        'border-b border-[#27272a] hover:bg-white/[0.03] transition-colors cursor-pointer',
                        ri % 2 !== 0 ? 'bg-white/[0.01]' : ''
                      )}
                    >
                      {/* Name */}
                      <td
                        className="sticky left-0 z-10 px-3 py-2.5 min-w-[180px]"
                        style={{ background: ri % 2 === 0 ? '#1d1d1f' : '#131313' }}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm leading-none">
                            {stock.market === 'OMXS' ? '🇸🇪' : '🇺🇸'}
                          </span>
                          <div className="flex flex-col leading-none gap-0.5">
                            <span className="font-semibold text-[#d5d5db]">{stock.name}</span>
                            <span className="text-[10px] text-white/35 font-mono">{stock.ticker}</span>
                          </div>
                        </div>
                      </td>

                      {/* Criteria met */}
                      <td className="px-3 py-2.5 text-right font-mono border-l border-[#27272a]">
                        <span className="text-white/70">
                          {met}/{filterCount}
                        </span>
                      </td>

                      {/* % Uppfyllt */}
                      <td className="px-3 py-2.5 text-right border-l border-[#27272a]">
                        <span className={cn(
                          'inline-block px-2 py-0.5 rounded text-[10px] font-semibold border',
                          getFulfillmentColor(pct)
                        )}>
                          {pct}%
                        </span>
                      </td>

                      {/* Other columns */}
                      {displayCols.slice(1).map((col) => {
                        const key = col.key as keyof Stock
                        const raw = stock[key]
                        const isMarket = col.key === 'market'
                        if (isMarket) {
                          return (
                            <td key="market" className="px-3 py-2.5 border-l border-[#27272a]">
                              <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-medium', MARKET_BADGE[stock.market] ?? 'text-white/50')}>
                                {stock.market}
                              </span>
                            </td>
                          )
                        }
                        const numVal = typeof raw === 'number' ? raw : null
                        const strVal = typeof raw === 'string' ? raw : null
                        const color = numVal !== null ? getValueColor(col.key as string, numVal) : 'neutral'
                        const formatted = numVal !== null
                          ? formatValue(numVal, col.format)
                          : strVal !== null ? strVal : '—'
                        return (
                          <td
                            key={col.key as string}
                            className={cn(
                              'px-3 py-2.5 font-mono whitespace-nowrap text-right border-l border-[#27272a]',
                              numVal !== null ? COLOR_MAP[color] : 'text-white/40'
                            )}
                          >
                            {formatted}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Criteria panel */}
          {filterCount > 0 && (
            <div className="rounded-xl border border-[#27272a] overflow-hidden h-fit" style={{ background: '#1d1d1f' }}>
              <div className="px-4 py-3 border-b border-[#27272a]">
                <h2 className="text-xs font-semibold text-white/60 uppercase tracking-wider">
                  Kriterier
                </h2>
              </div>
              {Object.entries(filtersByCategory).map(([cat, cols]) => (
                <div key={cat} className="border-b border-[#27272a] last:border-0">
                  <div className="px-4 py-1.5 bg-white/[0.02]">
                    <span className="text-[9px] text-white/25 uppercase tracking-wider font-semibold">
                      {CATEGORY_LABELS[cat]}
                    </span>
                  </div>
                  <div className="divide-y divide-white/[0.04]">
                    {cols.map((col) => {
                      const range = strategy.filters[col.key as string]
                      return (
                        <div key={col.key as string} className="flex items-center justify-between px-4 py-2">
                          <span className="text-[11px] text-white/60">{col.shortLabel ?? col.label}</span>
                          <div className="flex items-center gap-1 text-[10px] font-mono">
                            {range.min !== null && (
                              <span className="bg-[#8f93ff]/10 text-[#8f93ff] px-1.5 py-0.5 rounded">
                                ≥ {range.min}
                              </span>
                            )}
                            {range.max !== null && (
                              <span className="bg-[#8f93ff]/10 text-[#8f93ff] px-1.5 py-0.5 rounded">
                                ≤ {range.max}
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedStock && (
          <StockDetailPanel stock={selectedStock} onClose={() => setSelectedStock(null)} />
        )}
      </AnimatePresence>
    </div>
  )
}
