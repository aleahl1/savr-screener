'use client'
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { ArrowUp, ArrowDown } from 'lucide-react'
import { COLUMNS, sortColumnsByDefinition } from '@/lib/columns'
import { formatValue, getValueColor } from '@/lib/format'
import { useScreenerStore } from '@/lib/stores/screener-store'
import { enrichedOmxsStocks, enrichedNasdaqStocks, enrichedStocks } from '@/lib/data'
import { Stock } from '@/lib/types'
import { cn } from '@/lib/utils'
import StockDetailPanel from './StockDetailPanel'

const COLOR_MAP = {
  positive: 'text-[#8f93ff]',
  negative: 'text-[#f04040]',
  neutral: 'text-white/70',
}

// Format currency values with market-specific formatting (MSEK for OMXS, MUSD for Nasdaq)
// Values are stored in billions, displayed as millions with space thousand separator
function formatCurrency(value: number | null | undefined, market: string, format: string): string {
  if (value === null || value === undefined) return '—'

  const absVal = Math.abs(value)
  const sign = value < 0 ? '-' : ''

  if (format === 'mdr-mkr') {
    // Convert from billions to millions
    const millions = absVal * 1000

    if (market === 'OMXS') {
      // Swedish MSEK format: space as thousand separator, comma as decimal
      if (millions >= 1) {
        const formatted = millions.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
        return `${sign}${formatted} MSEK`
      } else if (millions >= 0.1) {
        const formatted = millions.toFixed(1).replace('.', ',')
        return `${sign}${formatted} MSEK`
      } else {
        return '—'
      }
    } else if (market === 'Nasdaq 100') {
      // English MUSD format: space as thousand separator, period as decimal
      if (millions >= 1) {
        const formatted = millions.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
        return `${sign}${formatted} MUSD`
      } else if (millions >= 0.1) {
        const formatted = millions.toFixed(1)
        return `${sign}${formatted} MUSD`
      } else {
        return '—'
      }
    }
  }

  // Fallback to standard formatValue
  return formatValue(value, format as any)
}

const MARKET_FLAG: Record<string, string> = {
  OMXS: '🇸🇪',
  'Nasdaq 100': '🇺🇸',
}

const INITIAL_LIMIT = 20

export default function StockTable() {
  const { market, activeColumns, filters, sortKey, sortDirection, setSortKey } =
    useScreenerStore()
  const [showAll, setShowAll] = useState(false)
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null)

  // Reset showAll when market changes
  useEffect(() => {
    setShowAll(false)
  }, [market])

  const stocks = useMemo(() => {
    let list: Stock[] =
      market === 'all'
        ? enrichedStocks
        : market === 'OMXS'
        ? enrichedOmxsStocks
        : enrichedNasdaqStocks

    for (const [key, range] of Object.entries(filters)) {
      list = list.filter((s) => {
        const val = s[key as keyof Stock] as number | null | undefined
        if (val === null || val === undefined) return false
        if (range.min !== null && val < range.min) return false
        if (range.max !== null && val > range.max) return false
        return true
      })
    }

    if (sortKey) {
      list = [...list].sort((a, b) => {
        const aVal = a[sortKey as keyof Stock] as number | string | null | undefined
        const bVal = b[sortKey as keyof Stock] as number | string | null | undefined
        if (aVal == null && bVal == null) return 0
        if (aVal == null) return 1
        if (bVal == null) return -1
        if (typeof aVal === 'string' && typeof bVal === 'string') {
          return sortDirection === 'asc'
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal)
        }
        return sortDirection === 'desc'
          ? (bVal as number) - (aVal as number)
          : (aVal as number) - (bVal as number)
      })
    }

    return list
  }, [market, filters, sortKey, sortDirection])

  const hasFilters = Object.keys(filters).length > 0
  const displayedStocks = hasFilters || showAll ? stocks : stocks.slice(0, INITIAL_LIMIT)

  // Columns to render: name always first, then rest of activeColumns in definition order
  const displayColumns = useMemo(() => {
    const nameCol = COLUMNS.find((c) => c.key === 'name')!
    const restKeys = activeColumns.filter((k) => k !== 'name')
    const sortedKeys = sortColumnsByDefinition(restKeys)
    const rest = sortedKeys
      .map((k) => COLUMNS.find((c) => c.key === k))
      .filter(Boolean) as typeof COLUMNS
    return [nameCol, ...rest]
  }, [activeColumns])

  const isSortable = (key: string) => key !== 'name'

  return (
    <div className="flex flex-col h-full">
      {/* Count bar */}
      <div className="flex items-center gap-3 px-4 py-2 border-b border-[#27272a] shrink-0">
        <span className="text-xs text-white/40">
          <span className="text-[#d5d5db] font-semibold">{stocks.length}</span>{' '}
          bolag
          {!hasFilters && !showAll && stocks.length > INITIAL_LIMIT && (
            <span className="text-white/25 ml-1.5">
              (visar {INITIAL_LIMIT} av {stocks.length})
            </span>
          )}
        </span>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-x-auto overflow-y-auto w-full">
        <table className="min-w-[600px] w-full text-xs">
          <thead className="sticky top-0 z-10" style={{ background: '#111111' }}>
            <tr className="border-b border-[#27272a]">
              {displayColumns.map((col, i) => {
                const isSorted = sortKey === col.key
                const isName = col.key === 'name'
                const sortable = isSortable(col.key as string)
                return (
                  <th
                    key={col.key as string}
                    onClick={() => sortable && setSortKey(col.key as string)}
                    className={cn(
                      'px-3 py-2.5 font-medium whitespace-nowrap select-none text-[11px]',
                      col.align === 'right' ? 'text-right' : 'text-left',
                      isName ? 'sticky left-0 z-20 min-w-[120px] max-w-[140px] md:min-w-[200px] md:max-w-none border-r border-[#27272a]' : 'min-w-[90px] text-right',
                      sortable ? 'cursor-pointer hover:text-[#d5d5db]' : '',
                      isSorted ? 'text-[#8f93ff]' : 'text-[#d5d5db]/45',
                      i > 1 ? 'border-l border-[#27272a]/60' : ''
                    )}
                    style={isName ? { background: '#111111', zIndex: 20 } : undefined}
                  >
                    <span className="inline-flex items-center gap-1">
                      {col.shortLabel ?? col.label}
                      {isSorted &&
                        (sortDirection === 'desc' ? (
                          <ArrowDown className="w-3 h-3" />
                        ) : (
                          <ArrowUp className="w-3 h-3" />
                        ))}
                    </span>
                  </th>
                )
              })}
            </tr>
          </thead>

          <tbody>
            {displayedStocks.map((stock, ri) => (
              <tr
                key={stock.id}
                onClick={() => setSelectedStock(stock)}
                className={cn(
                  'border-b border-[#27272a]/60 transition-colors hover:bg-white/[0.025] cursor-pointer',
                  ri % 2 !== 0 ? 'bg-white/[0.008]' : ''
                )}
                style={{ height: 48 }}
              >
                {displayColumns.map((col, i) => {
                  const key = col.key as keyof Stock
                  const raw = stock[key]
                  const isName = col.key === 'name'

                  if (isName) {
                    return (
                      <td
                        key="name"
                        className="sticky left-0 z-10 px-2 md:px-3 min-w-[120px] max-w-[140px] md:min-w-[200px] md:max-w-none border-r border-[#27272a]"
                        style={{
                          background: ri % 2 !== 0 ? '#0c0c0c' : '#080808',
                          height: 48,
                        }}
                      >
                        <div className="flex items-center gap-1.5 md:gap-2.5">
                          <span className="text-base leading-none shrink-0">
                            {MARKET_FLAG[stock.market] ?? '🏳️'}
                          </span>
                          {/* Mobile: ticker primary */}
                          <div className="flex flex-col leading-none gap-0.5 md:hidden min-w-0">
                            <span className="text-xs font-semibold text-[#d5d5db] tracking-tight truncate">
                              {stock.ticker}
                            </span>
                            <span className="text-[10px] text-[#d5d5db]/50 font-mono truncate">
                              {stock.name}
                            </span>
                          </div>
                          {/* Desktop: company name primary */}
                          <div className="hidden md:flex flex-col leading-none gap-0.5 min-w-0">
                            <span className="font-semibold text-[#d5d5db] text-[13px] tracking-tight">
                              {stock.name}
                            </span>
                            <span className="text-[10px] text-white/35 font-mono">
                              {stock.ticker}
                            </span>
                          </div>
                        </div>
                      </td>
                    )
                  }

                  const numVal = typeof raw === 'number' ? raw : null
                  const strVal = typeof raw === 'string' ? raw : null
                  const color =
                    numVal !== null
                      ? getValueColor(col.key as string, numVal)
                      : 'neutral'
                  const formatted =
                    numVal !== null
                      ? col.format === 'mdr-mkr'
                        ? formatCurrency(numVal, stock.market, col.format)
                        : formatValue(numVal, col.format)
                      : strVal !== null
                      ? strVal
                      : '—'

                  return (
                    <td
                      key={col.key as string}
                      className={cn(
                        'px-3 font-mono whitespace-nowrap text-[12px]',
                        col.align === 'right' ? 'text-right' : 'text-left',
                        numVal !== null ? COLOR_MAP[color] : 'text-white/30',
                        i > 1 ? 'border-l border-[#27272a]/60' : ''
                      )}
                      style={{ height: 48 }}
                    >
                      {formatted}
                    </td>
                  )
                })}
              </tr>
            ))}

            {/* Show all button */}
            {!hasFilters && !showAll && stocks.length > INITIAL_LIMIT && (
              <tr>
                <td
                  colSpan={displayColumns.length}
                  className="px-4 py-3 text-center"
                >
                  <button
                    onClick={() => setShowAll(true)}
                    className="text-xs text-white/40 hover:text-[#8f93ff] transition-colors"
                  >
                    Visa alla {stocks.length} bolag
                  </button>
                </td>
              </tr>
            )}

            {stocks.length === 0 && (
              <tr>
                <td
                  colSpan={displayColumns.length}
                  className="px-4 py-16 text-center text-white/25 text-xs"
                >
                  Inga bolag matchar de valda filtren.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {selectedStock && (
          <StockDetailPanel
            stock={selectedStock}
            onClose={() => setSelectedStock(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
