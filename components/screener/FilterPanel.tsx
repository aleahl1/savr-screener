'use client'
import { useState } from 'react'
import { ChevronDown, ChevronRight, X, SlidersHorizontal } from 'lucide-react'
import { COLUMNS, CATEGORY_LABELS, FILTER_CATEGORIES } from '@/lib/columns'
import { useScreenerStore } from '@/lib/stores/screener-store'
import { FilterRange } from '@/lib/types'
import { cn } from '@/lib/utils'

// Get unit label for a column
function getColumnUnit(colKey: string): string | null {
  const unitMap: Record<string, string> = {
    // Currency in millions
    marketCap: 'MSEK/MUSD',
    enterpriseValue: 'MSEK/MUSD',
    omsattning: 'MSEK/MUSD',
    vinst: 'MSEK/MUSD',
    utdelning: 'SEK/USD',
    // Percentages
    dividendYield: '%',
    utdelningsandel: '%',
    netProfitMargin: '%',
    operatingMargin: '%',
    grossMargin: '%',
    roe: '%',
    roa: '%',
    roic: '%',
    soliditet: '%',
    // Ratios (multiplier)
    peRatio: 'x',
    priceToSales: 'x',
    priceToBook: 'x',
    pegRatio: 'x',
    evEbitda: 'x',
    forwardPE: 'x',
    debtToEbitda: 'x',
    beta: 'x',
    // Growth percentages
    revenueGrowth1Y: '%',
    revenueGrowthTTM: '%',
    revenueGrowth5Y: '%',
    earningsGrowth1Y: '%',
    epsGrowth1Y: '%',
    freeCashFlowGrowth1Y: '%',
    week52HighPct: '%',
    week52LowPct: '%',
    priceVs50MA: '%',
    priceVs200MA: '%',
    // Ownership
    insiderOwnership: '%',
    institutionalOwnership: '%',
  }
  return unitMap[colKey] || null
}

function FilterRow({ colKey }: { colKey: string }) {
  const { filters, setFilter, clearFilter } = useScreenerStore()
  const col = COLUMNS.find((c) => c.key === colKey)
  const unit = getColumnUnit(colKey)
  if (!col || col.filterMin === undefined) return null

  const active = filters[colKey]
  const minVal = active?.min ?? ''
  const maxVal = active?.max ?? ''

  function handleMin(val: string) {
    const parsed = val === '' ? null : parseFloat(val)
    const existing = filters[colKey] ?? { min: null, max: null }
    const next: FilterRange = { ...existing, min: parsed }
    if (next.min === null && next.max === null) clearFilter(colKey)
    else setFilter(colKey, next)
  }

  function handleMax(val: string) {
    const parsed = val === '' ? null : parseFloat(val)
    const existing = filters[colKey] ?? { min: null, max: null }
    const next: FilterRange = { ...existing, max: parsed }
    if (next.min === null && next.max === null) clearFilter(colKey)
    else setFilter(colKey, next)
  }

  return (
    <div className={cn(
      'group px-3 py-2.5 rounded-md transition-colors',
      active ? 'bg-[#8f93ff]/[0.07]' : 'hover:bg-white/[0.03]'
    )}>
      <div className="flex items-center justify-between mb-1.5">
        <span className={cn(
          'text-[11px] font-medium',
          active ? 'text-[#8f93ff]' : 'text-white/60'
        )}>
          {active && <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#8f93ff] mr-1.5 mb-0.5" />}
          {col.shortLabel ?? col.label}
        </span>
        <div className="flex items-center gap-2">
          {unit && <span className="text-[10px] text-[#d5d5db]/40">{unit}</span>}
          {active && (
            <button onClick={() => clearFilter(colKey)}>
              <X className="w-3 h-3 text-white/30 hover:text-white/70" />
            </button>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        {/* Min input */}
        <div className="flex items-center flex-1 border border-[#27272a] rounded bg-white/[0.03] px-2 py-1 focus-within:border-[#8f93ff]/50 focus-within:bg-[#8f93ff]/5 transition-colors">
          <input
            type="number"
            placeholder={`${col.filterMin}`}
            value={minVal}
            onChange={(e) => handleMin(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                e.currentTarget.blur()
              }
            }}
            step={col.filterStep}
            className="bg-transparent outline-none w-full text-xs text-[#d5d5db] placeholder:text-white/20 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          {unit && <span className="text-[10px] text-[#d5d5db]/40 shrink-0 ml-1">{unit}</span>}
        </div>

        <span className="text-white/20 text-xs shrink-0">–</span>

        {/* Max input */}
        <div className="flex items-center flex-1 border border-[#27272a] rounded bg-white/[0.03] px-2 py-1 focus-within:border-[#8f93ff]/50 focus-within:bg-[#8f93ff]/5 transition-colors">
          <input
            type="number"
            placeholder={`${col.filterMax}`}
            value={maxVal}
            onChange={(e) => handleMax(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                e.currentTarget.blur()
              }
            }}
            step={col.filterStep}
            className="bg-transparent outline-none w-full text-xs text-[#d5d5db] placeholder:text-white/20 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          {unit && <span className="text-[10px] text-[#d5d5db]/40 shrink-0 ml-1">{unit}</span>}
        </div>
      </div>
    </div>
  )
}

function CategorySection({ category }: { category: string }) {
  const [expanded, setExpanded] = useState(true)
  const { filters } = useScreenerStore()
  const cols = COLUMNS.filter(
    (c) => c.category === category && c.filterMin !== undefined
  )
  const activeCount = cols.filter((c) => filters[c.key as string]).length

  return (
    <div className="mb-1">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2 hover:bg-white/[0.03] rounded-md transition-colors"
      >
        <div className="flex items-center gap-2">
          {expanded
            ? <ChevronDown className="w-3 h-3 text-white/30" />
            : <ChevronRight className="w-3 h-3 text-white/30" />
          }
          <span className="text-[11px] font-semibold text-white/50 uppercase tracking-wider">
            {CATEGORY_LABELS[category]}
          </span>
        </div>
        {activeCount > 0 && (
          <span className="text-[10px] bg-[#8f93ff]/20 text-[#8f93ff] px-1.5 py-0.5 rounded-full">
            {activeCount}
          </span>
        )}
      </button>

      {expanded && (
        <div className="space-y-0.5 mt-0.5">
          {cols.map((col) => (
            <FilterRow key={col.key as string} colKey={col.key as string} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function FilterPanel() {
  const { filters, clearAllFilters } = useScreenerStore()
  const activeCount = Object.keys(filters).length

  return (
    <aside className="flex flex-col h-full border-r border-[#27272a]"
      style={{ background: '#050505', width: 256 }}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-[#27272a] shrink-0">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#8f93ff]" />
          <span className="text-xs font-semibold text-white/80">Filters</span>
          {activeCount > 0 && (
            <span className="text-[10px] bg-[#8f93ff] text-[#d5d5db] px-1.5 py-0.5 rounded-full font-medium">
              {activeCount}
            </span>
          )}
        </div>
        {activeCount > 0 && (
          <button
            onClick={clearAllFilters}
            className="text-[10px] text-white/30 hover:text-white/70 transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Filter sections */}
      <div className="flex-1 overflow-y-auto px-1 py-2">
        {FILTER_CATEGORIES.map((cat) => (
          <CategorySection key={cat} category={cat} />
        ))}
      </div>
    </aside>
  )
}
