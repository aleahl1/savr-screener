'use client'
import { useEffect, useRef, useState, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Search, SlidersHorizontal, Bookmark, Plus, Check, ChevronDown, ChevronRight, Trash2, Bell, BellOff, ArrowLeft, ArrowUp, ArrowDown, ArrowUpDown, Pencil } from 'lucide-react'
import { formatValue, getValueColor } from '@/lib/format'
import { useScreenerStore } from '@/lib/stores/screener-store'
import { useStrategyStore } from '@/lib/stores/strategy-store'
import { COLUMNS, CATEGORY_LABELS, DEFAULT_COLUMNS, FILTER_CATEGORIES, sortColumnsByDefinition } from '@/lib/columns'
import { Strategy, MarketFilter, Stock, FilterRange } from '@/lib/types'
import { enrichedOmxsStocks, enrichedNasdaqStocks, enrichedStocks } from '@/lib/data'
import StockTable from '@/components/screener/StockTable'
import ColumnPicker from '@/components/screener/ColumnPicker'
import StockDetailPanel from '@/components/screener/StockDetailPanel'
import StrategiesDropdown from '@/components/search/StrategiesDropdown'
import { cn } from '@/lib/utils'

// ─── Mock data ───────────────────────────────────────────────────────────────

const RECENT_ITEMS = [
  {
    name: 'SPDR MSCI ACWI IMI',
    flag: '🇩🇪',
    ticker: 'SPYI',
    price: '10,092 EUR',
    change: '-0,12%',
    positive: false,
    color: '#2563eb',
    initial: 'S',
  },
  {
    name: 'Nvidia',
    flag: '🇺🇸',
    ticker: 'NVDA',
    price: '180.24 USD',
    change: '+2,34%',
    positive: true,
    color: '#16a34a',
    initial: 'N',
  },
  {
    name: 'Investor B',
    flag: '🇸🇪',
    ticker: 'INVE-B',
    price: '312.40 SEK',
    change: '+0,87%',
    positive: true,
    color: '#0369a1',
    initial: 'I',
  },
]

// ─── Kbd ─────────────────────────────────────────────────────────────────────

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex items-center justify-center px-1.5 rounded border border-[#27272a] bg-[#1d1d1f] min-w-[27px] h-[28px] text-xs text-white/30">
      {children}
    </kbd>
  )
}

// ─── Save strategy modal ─────────────────────────────────────────────────────

function SaveStrategyModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const { activeColumns, market } = useScreenerStore()
  const { saveStrategy } = useStrategyStore()

  // Count selected metrics (activeColumns excluding 'bolag')
  const selectedMetricsCount = activeColumns.filter((col) => col !== 'bolag').length

  function handleSave() {
    if (!name.trim()) return
    const { filters, activeColumns: cols, market: mkt } = useScreenerStore.getState()
    const strategy: Strategy = {
      id: `strategy-${Date.now()}`,
      name: name.trim(),
      comment: description.trim() || undefined,
      createdAt: new Date().toISOString(),
      filters,
      market: mkt,
      activeColumns: cols,
      criteria: Object.keys(filters)
        .map((key) => {
          const format = COLUMNS.find((c) => c.key === key)?.format
          const toDecimal = (v: number | null) =>
            format === 'percent' && v !== null ? v / 100 : v
          return {
            key,
            min: toDecimal(filters[key]?.min ?? null),
            max: toDecimal(filters[key]?.max ?? null),
          }
        })
        .filter((c) => c.min !== null || c.max !== null),
      notificationEnabled: false,
    }
    saveStrategy(strategy)
    onClose()
  }

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-2xl">
      <div className="w-full max-w-sm rounded-xl border border-[#27272a] shadow-2xl p-5 mx-4 bg-[#1e1e1e]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[#d5d5db]">Spara strategi</h2>
          <button onClick={onClose}>
            <X className="w-4 h-4 text-white/40 hover:text-[#d5d5db] transition-colors" />
          </button>
        </div>
        <div className="space-y-3 mb-4">
          <div>
            <label className="block text-xs text-white/45 mb-1.5">Namn</label>
            <input
              autoFocus
              type="text"
              placeholder="t.ex. High-growth OMXS"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              className="w-full rounded-lg px-3 py-2 text-sm text-[#d5d5db] placeholder:text-white/20 bg-white/5 border border-[#27272a] focus:outline-none focus:border-[#8f93ff]/50 transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs text-white/45 mb-1.5">
              Beskrivning <span className="text-white/20">(valfritt)</span>
            </label>
            <input
              type="text"
              placeholder="Kort beskrivning..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm text-[#d5d5db] placeholder:text-white/20 bg-white/5 border border-[#27272a] focus:outline-none focus:border-[#8f93ff]/50 transition-colors"
            />
          </div>
        </div>
        <div className="flex items-center gap-2 mb-4 text-xs text-white/25">
          <span>{selectedMetricsCount} metriker</span>
          <span>·</span>
          <span>{market === 'all' ? 'Alla marknader' : market}</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 px-3 py-2 rounded-lg border border-[#27272a] text-xs text-white/50 hover:text-[#d5d5db] transition-colors"
          >
            Avbryt
          </button>
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className="flex-1 px-3 py-2 rounded-lg bg-[#8f93ff] text-[#d5d5db] text-xs font-semibold transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
          >
            Spara
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Filter chip ─────────────────────────────────────────────────────────────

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

function FilterChip({
  colKey,
  onRemove,
}: {
  colKey: string
  onRemove: () => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const { filters, setFilter, clearFilter } = useScreenerStore()
  const col = COLUMNS.find((c) => c.key === colKey)
  const range = filters[colKey]
  const unit = getColumnUnit(colKey)
  const hasMin = range?.min !== null && range?.min !== undefined
  const hasMax = range?.max !== null && range?.max !== undefined

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  function handleMin(val: string) {
    const parsed = val === '' ? null : parseFloat(val)
    const next = { min: parsed, max: range?.max ?? null }
    if (next.min === null && next.max === null) clearFilter(colKey)
    else setFilter(colKey, next)
  }

  function handleMax(val: string) {
    const parsed = val === '' ? null : parseFloat(val)
    const next = { min: range?.min ?? null, max: parsed }
    if (next.min === null && next.max === null) clearFilter(colKey)
    else setFilter(colKey, next)
  }

  if (!col) return null

  const isActive = hasMin || hasMax

  return (
    <div ref={ref} className="relative shrink-0">
      <div
        className={cn(
          'flex items-center h-8 rounded-lg border cursor-pointer transition-all gap-1.5 px-2.5',
          isActive
            ? 'bg-[#8f93ff]/10 border-[#8f93ff]/40 text-[#8f93ff] hover:bg-[#8f93ff]/15 hover:border-[#8f93ff]/60'
            : 'bg-white/[0.04] border-[#27272a] text-white/50 hover:bg-white/[0.08] hover:border-white/20'
        )}
      >
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1.5 flex-1 h-full text-xs font-medium"
        >
          <span>{col.shortLabel ?? col.label}</span>
          {hasMin && (
            <span className="text-[10px] opacity-75">≥{range.min}</span>
          )}
          {hasMax && (
            <span className="text-[10px] opacity-75">≤{range.max}</span>
          )}
          <ChevronRight className="w-3 h-3 ml-auto opacity-60" />
        </button>
        <button
          onClick={onRemove}
          className="p-0.5 h-full flex items-center hover:opacity-100 opacity-50 transition-opacity shrink-0"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {open && (
        <div
          className="absolute left-0 top-full mt-1.5 z-30 rounded-lg border border-[#27272a] shadow-2xl p-3 min-w-[280px]"
          style={{ background: '#1a1a1a' }}
        >
          <div className="text-[11px] text-[#8f93ff] font-semibold mb-2.5">
            {col.label}
          </div>
          <div className="flex items-center gap-2">
            {/* Min input */}
            <div className="flex items-center flex-1 border border-[#27272a] rounded-md bg-white/[0.03] px-2 py-1.5">
              <input
                autoFocus
                type="number"
                placeholder={col.filterMin !== undefined ? `${col.filterMin}` : 'Min'}
                value={hasMin ? range!.min! : ''}
                onChange={(e) => handleMin(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation()
                  if (e.key === 'Enter' || e.key === 'Escape') {
                    e.preventDefault()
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
            <div className="flex items-center flex-1 border border-[#27272a] rounded-md bg-white/[0.03] px-2 py-1.5">
              <input
                type="number"
                placeholder={col.filterMax !== undefined ? `${col.filterMax}` : 'Max'}
                value={hasMax ? range!.max! : ''}
                onChange={(e) => handleMax(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation()
                  if (e.key === 'Enter' || e.key === 'Escape') {
                    e.preventDefault()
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
      )}
    </div>
  )
}

// ─── Market dropdown ─────────────────────────────────────────────────────────

function MarketDropdown() {
  const { market, setMarket } = useScreenerStore()
  return (
    <div className="relative shrink-0">
      <select
        value={market}
        onChange={(e) => setMarket(e.target.value as MarketFilter)}
        className="appearance-none bg-white/[0.04] border border-[#27272a] rounded-lg pl-3 pr-7 py-1.5 text-xs text-[#d5d5db]/80 focus:outline-none focus:border-[#8f93ff]/30 cursor-pointer hover:border-white/15 transition-colors"
      >
        <option value="all">Alla marknader</option>
        <option value="OMXS">OMXS</option>
        <option value="Nasdaq 100">Nasdaq 100</option>
      </select>
      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-white/35 pointer-events-none" />
    </div>
  )
}

// ─── Add-filter popover ───────────────────────────────────────────────────────

function AddFilterPopover({
  activeFilterKeys,
  onAdd,
  onRemove,
}: {
  activeFilterKeys: string[]
  onAdd: (key: string) => void
  onRemove: (key: string) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all',
          open
            ? 'bg-[#8f93ff]/10 border-[#8f93ff]/30 text-[#8f93ff]'
            : 'border-[#27272a] text-white/45 hover:text-[#d5d5db] hover:border-white/15'
        )}
      >
        <Plus className="w-3.5 h-3.5" />
        Lägg till filter
      </button>

      {open && (
        <div
          className="absolute left-0 top-full mt-1 z-30 w-60 max-h-80 overflow-y-auto rounded-lg border border-[#27272a] shadow-2xl"
          style={{ background: '#1d1d1f' }}
        >
          {FILTER_CATEGORIES.map((cat) => {
            const cols = COLUMNS.filter(
              (c) => c.category === cat && c.filterMin !== undefined
            )
            if (cols.length === 0) return null
            return (
              <div key={cat} className="border-b border-[#27272a] last:border-0">
                <div className="px-3 py-2 text-[10px] font-semibold text-white/25 uppercase tracking-wider sticky top-0 bg-[#1d1d1f]">
                  {CATEGORY_LABELS[cat]}
                </div>
                {cols.map((col) => {
                  const isActive = activeFilterKeys.includes(col.key as string)
                  return (
                    <button
                      key={col.key}
                      onClick={() => {
                        if (isActive) onRemove(col.key as string)
                        else onAdd(col.key as string)
                      }}
                      className={cn(
                        'w-full flex items-center gap-2.5 px-3 py-2 text-xs transition-colors',
                        isActive
                          ? 'text-[#8f93ff]'
                          : 'text-white/55 hover:bg-white/[0.04] hover:text-[#d5d5db]'
                      )}
                    >
                      <div
                        className={cn(
                          'w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0 transition-colors',
                          isActive
                            ? 'bg-[#8f93ff] border-[#8f93ff]'
                            : 'border-[#27272a]'
                        )}
                      >
                        {isActive && <Check className="w-2.5 h-2.5 text-white" />}
                      </div>
                      {col.label}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Screena tab content ──────────────────────────────────────────────────────

function ScreenaTab({ setSaveOpen }: { setSaveOpen: (v: boolean) => void }) {
  const { filterPanelOpen, toggleFilterPanel, filters, clearFilter, market } =
    useScreenerStore()
  const [pendingFilters, setPendingFilters] = useState<Set<string>>(new Set())

  const allFilterKeys = useMemo(
    () => {
      const keys = [...new Set([...Object.keys(filters), ...Array.from(pendingFilters)])]
      return sortColumnsByDefinition(keys)
    },
    [filters, pendingFilters]
  )
  const filterCount = Object.keys(filters).length

  const stockCount = useMemo(() => {
    let list: Stock[] =
      market === 'all'
        ? enrichedStocks
        : market === 'OMXS'
        ? enrichedOmxsStocks
        : enrichedNasdaqStocks

    for (const [key, range] of Object.entries(filters)) {
      list = list.filter((s) => {
        const val = s[key as keyof Stock] as number | null | undefined
        if (val == null) return false
        if (range.min !== null && val < range.min) return false
        if (range.max !== null && val > range.max) return false
        return true
      })
    }
    return list.length
  }, [market, filters])

  function handleAddFilter(key: string) {
    setPendingFilters((prev) => new Set([...prev, key]))
    if (!filterPanelOpen) toggleFilterPanel()
  }

  function handleRemoveFilter(key: string) {
    clearFilter(key)
    setPendingFilters((prev) => {
      const next = new Set(prev)
      next.delete(key)
      return next
    })
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* ── Toolbar ── */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#27272a] bg-[#161616] shrink-0 min-h-0 flex-wrap">
        <MarketDropdown />

        <div className="w-px h-4 bg-white/[0.07] shrink-0" />

        {/* Inställningar toggle */}
        <button
          onClick={toggleFilterPanel}
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all shrink-0',
            filterPanelOpen
              ? 'bg-[#8f93ff]/10 border-[#8f93ff]/30 text-[#8f93ff]'
              : 'border-[#27272a] text-white/45 hover:text-[#d5d5db] hover:border-white/15'
          )}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Inställningar
          {filterCount > 0 && (
            <span className="text-[10px] bg-[#8f93ff] text-white px-1.5 py-0.5 rounded-full leading-none font-semibold">
              {filterCount}
            </span>
          )}
        </button>

        <AddFilterPopover
          activeFilterKeys={allFilterKeys}
          onAdd={handleAddFilter}
          onRemove={handleRemoveFilter}
        />

        <StrategiesDropdown />

        {/* Stock count */}
        <span className="ml-auto text-xs text-white/40 whitespace-nowrap shrink-0">
          <span className="text-[#d5d5db] font-semibold">{stockCount}</span>
          {' '}bolag
        </span>

        <div className="w-px h-4 bg-white/[0.07] shrink-0" />

        <ColumnPicker />

        <button
          onClick={() => setSaveOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#8f93ff]/10 hover:bg-[#8f93ff]/20 text-[#8f93ff] border border-[#8f93ff]/20 transition-all shrink-0"
        >
          <Bookmark className="w-3.5 h-3.5" />
          Spara som strategi
        </button>
      </div>

      {/* ── Active filter chips (collapsible) ── */}
      <AnimatePresence initial={false}>
        {filterPanelOpen && (
          <motion.div
            key="filter-chips"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden shrink-0 border-b border-[#27272a]"
            style={{ background: '#141414' }}
          >
            <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 min-h-[44px]">
              {allFilterKeys.length > 0 ? (
                allFilterKeys.map((key) => (
                  <FilterChip
                    key={key}
                    colKey={key}
                    onRemove={() => handleRemoveFilter(key)}
                  />
                ))
              ) : (
                <span className="text-xs text-white/20 italic">
                  Inga aktiva filter — klicka &quot;Lägg till filter&quot; för att börja filtrera
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Table ── */}
      <div className="flex-1 overflow-hidden">
        <StockTable />
      </div>
    </div>
  )
}

// ─── Strategier tab ──────────────────────────────────────────────────────────

// Swedish display names for all filter keys (covers both COLUMNS keys and
// keys used in filters that have no matching column entry)
const FILTER_LABELS: Record<string, string> = {
  // Valuation
  peRatio: 'P/E',
  pbRatio: 'P/B',
  priceToBook: 'P/B',
  priceToSales: 'P/S',
  priceToFreeCashFlow: 'P/Fritt kassaflöde',
  pegRatio: 'PEG-tal',
  evEbitda: 'EV/EBITDA',
  evRevenue: 'EV/Omsättning',
  forwardPE: 'Fwd. P/E',
  // Profitability
  roe: 'ROE',
  roa: 'ROA',
  roic: 'ROIC',
  grossMargin: 'Bruttomarginal',
  operatingMargin: 'Rörelsemarginal',
  netProfitMargin: 'Vinstmarginal',
  ebitdaMargin: 'EBITDA-marginal',
  freeCashFlowTTM: 'Fritt kassaflöde TTM',
  // Financial health
  debtToEquity: 'Skuld/EK',
  debtToEbitda: 'Skuld/EBITDA',
  currentRatio: 'Likviditetsgrad',
  quickRatio: 'Snabblikviditet',
  interestCoverage: 'Räntetäckningsgrad',
  cashToDebt: 'Kassa/Skuld',
  soliditet: 'Soliditet',
  // Growth
  revenueGrowth1Y: 'Omsättningstillväxt 1Y',
  revenueGrowthTTM: 'Omsättningstillväxt TTM',
  revenueGrowth5Y: 'Omsättningstillväxt 5Y',
  earningsGrowthTTM: 'Vinsttillväxt TTM',
  earningsGrowth1Y: 'Vinsttillväxt 1Y',
  epsGrowth1Y: 'Vinst per aktie-tillväxt 1Y',
  epsGrowth5Y: 'Vinst per aktie-tillväxt 5Y',
  freeCashFlowGrowth1Y: 'Kassaflödestillväxt 1Y',
  // Default / SAVR columns
  dividendYield: 'Direktavkastning',
  utdelning: 'Utdelning',
  utdelningsandel: 'Utdelningsandel',
  marketCap: 'Börsvärde',
  enterpriseValue: 'Företagsvärde',
  omsattning: 'Omsättning',
  vinst: 'Vinst',
  // Momentum
  beta: 'Beta',
  relativeVolume: 'Relativ volym',
  priceVs50MA: 'Kurs vs 50MA',
  priceVs200MA: 'Kurs vs 200MA',
  week52HighPct: '52v Topp%',
  week52LowPct: '52v Botten%',
  // Size & Ownership
  employees: 'Antal anställda',
  sharesOutstanding: 'Utestående aktier',
  floatPct: 'Flottörsandel',
  insiderOwnership: 'Insiderägande',
  institutionalOwnership: 'Institutionellt ägande',
}

// Format types for keys not in COLUMNS (pbRatio kept as backwards-compat alias)
const FILTER_FORMATS: Record<string, 'percent' | 'ratio' | 'mdr-mkr'> = {
  pbRatio: 'ratio',
}


function formatCriterion(crit: { key: string; min: number | null; max: number | null }): string {
  const label = FILTER_LABELS[crit.key] ?? COLUMNS.find((c) => c.key === crit.key)?.shortLabel ?? crit.key
  const col = COLUMNS.find((c) => c.key === crit.key)
  const format = col?.format ?? FILTER_FORMATS[crit.key]

  function fmtVal(v: number): string {
    if (format === 'percent') return `${Math.round(v * 100)}%`
    return `${v}`
  }

  if (crit.min !== null && crit.max !== null) return `${label} ${fmtVal(crit.min)}–${fmtVal(crit.max)}`
  if (crit.min !== null) return `${label} > ${fmtVal(crit.min)}`
  if (crit.max !== null) return `${label} < ${fmtVal(crit.max)}`
  return label
}

// Formats just the condition part (no label) for the criteria table "Villkor" column
function formatCriterionCondition(crit: { key: string; min: number | null; max: number | null }): string {
  const col = COLUMNS.find((c) => c.key === crit.key)
  const format = col?.format ?? FILTER_FORMATS[crit.key]
  function fmtVal(v: number): string {
    if (format === 'percent') return `${Math.round(v * 100)}%`
    return `${v}`
  }
  if (crit.min !== null && crit.max !== null) return `${fmtVal(crit.min)} – ${fmtVal(crit.max)}`
  if (crit.min !== null) return `> ${fmtVal(crit.min)}`
  if (crit.max !== null) return `< ${fmtVal(crit.max)}`
  return '—'
}

function getFulfillmentColor(pct: number): string {
  if (pct >= 80) return 'bg-[#8f93ff]/20 text-[#8f93ff] border-[#8f93ff]/30'
  if (pct >= 60) return 'bg-[#8f93ff]/10 text-[#8f93ff]/70 border-[#8f93ff]/20'
  if (pct >= 40) return 'bg-white/[0.06] text-white/50 border-[#27272a]'
  return 'bg-white/[0.03] text-white/20 border-[#1e1e1e]'
}

const SCORE_COLOR_MAP = {
  positive: 'text-[#8f93ff]',
  negative: 'text-[#f04040]',
  neutral: 'text-white/65',
} as const

function isCriteriaMet(value: number, criterion: { min: number | null; max: number | null }): boolean {
  if (criterion.min !== null && criterion.max !== null) return value >= criterion.min && value <= criterion.max
  if (criterion.min !== null) return value >= criterion.min
  if (criterion.max !== null) return value <= criterion.max
  return false
}

function countStrategyMatch(strategy: Strategy): number {
  const activeCriteria = (strategy.criteria ?? []).filter((c) => c.min !== null || c.max !== null)
  if (activeCriteria.length === 0) return 0
  const source =
    strategy.market === 'OMXS' ? enrichedOmxsStocks
    : strategy.market === 'Nasdaq 100' ? enrichedNasdaqStocks
    : enrichedStocks
  return source.filter((stock) =>
    activeCriteria.every((crit) => {
      const range = strategy.filters[crit.key] ?? { min: null, max: null }
      const val = stock[crit.key as keyof Stock] as number | null
      if (val === null) return false
      return isCriteriaMet(val, range)
    })
  ).length
}

// ─── Demo toast ───────────────────────────────────────────────────────────────

function DemoToast({
  stockName,
  ticker,
  onDismiss,
}: {
  stockName: string
  ticker: string
  onDismiss: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-[9999] w-full max-w-72 rounded-xl border border-[#27272a] shadow-2xl p-4"
      style={{ background: '#1d1d1f' }}
    >
      <p className="text-[#8f93ff] text-xs font-semibold mb-2">🔔 Ny aktie i strategi</p>
      <div className="mb-1">
        <span className="text-sm font-semibold text-[#d5d5db]">{stockName}</span>
        <span className="ml-2 text-xs text-white/35 font-mono">{ticker}</span>
      </div>
      <p className="text-[#d5d5db]/70 text-sm mb-3">
        uppfyller nu alla kriterier för Kvalitetstillväxt
      </p>
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-white/30">% Uppfyllt</span>
        <span className="text-xs font-semibold px-2 py-0.5 rounded border bg-[#8f93ff]/20 text-[#8f93ff] border-[#8f93ff]/30">
          100%
        </span>
      </div>
    </motion.div>
  )
}

// ─── Strategy detail view ─────────────────────────────────────────────────────

type EditCriterion = { key: string; min: string; max: string }

function StrategyDetailView({
  strategy,
  onBack,
}: {
  strategy: Strategy
  onBack: () => void
}) {
  const { strategies, deleteStrategy, toggleNotification, updateStrategy, demoCountAdjustments, addDemoCountAdjustment } = useStrategyStore()
  const notificationEnabled = strategies.find((s) => s.id === strategy.id)?.notificationEnabled ?? strategy.notificationEnabled
  const { loadFromStrategy, setActiveTab } = useScreenerStore()
  const [sortKey, setSortKey] = useState<string>('fulfillmentPct')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [showDelete, setShowDelete] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editCriteria, setEditCriteria] = useState<EditCriterion[]>([])
  const [addCriterionOpen, setAddCriterionOpen] = useState(false)
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null)
  // ── Demo state ──
  const [demoStockId, setDemoStockId] = useState<string | null>(null)
  const [demoStock, setDemoStock] = useState<{ name: string; ticker: string } | null>(null)
  const [demoPulse, setDemoPulse] = useState(false)
  const [demoFullMatch, setDemoFullMatch] = useState(false)
  const [demoReorder, setDemoReorder] = useState(false)
  const [demoDisplayPct, setDemoDisplayPct] = useState<number | null>(null)
  const [showDemoToast, setShowDemoToast] = useState(false)
  const demoIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (showDemoToast) {
      const timer = setTimeout(() => setShowDemoToast(false), 5000)
      return () => clearTimeout(timer)
    }
  }, [showDemoToast])

  const isPreset = strategy.isPreset ?? false
  const activeCriteria = (strategy.criteria ?? []).filter(
    (c) => c.min !== null || c.max !== null
  )
  const date = new Date(strategy.createdAt).toLocaleDateString('sv-SE', {
    year: 'numeric', month: 'short', day: 'numeric',
  })

  function handleSort(key: string) {
    if (sortKey === key) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    else { setSortKey(key); setSortDir('desc') }
  }

  function handleOpenInScreener() {
    loadFromStrategy(strategy.filters, strategy.activeColumns, strategy.market)
    setActiveTab('screena')
  }

  function handleDelete() {
    if (showDelete) { deleteStrategy(strategy.id); onBack() }
    else setShowDelete(true)
  }

  function handleDemo() {
    // Find best near-miss candidate (n-1 or n-2 criteria met)
    const candidate = sorted.find(
      (item) => item.met === activeCriteria.length - 1 || item.met === activeCriteria.length - 2
    )
    if (!candidate) return
    const oldPct = candidate.pct
    setDemoStock({ name: candidate.stock.name, ticker: candidate.stock.ticker })
    setDemoStockId(candidate.stock.id)
    // Step 2 – pulse highlight
    setDemoPulse(true)
    // Step 3 – after 1s: show full match visually + counter animation
    setTimeout(() => {
      setDemoPulse(false)
      setDemoFullMatch(true)
      setDemoDisplayPct(oldPct)
      let current = oldPct
      demoIntervalRef.current = setInterval(() => {
        current += 2
        if (current >= 100) {
          clearInterval(demoIntervalRef.current!)
          setDemoDisplayPct(null)
        } else {
          setDemoDisplayPct(current)
        }
      }, 16)
      // Steps 4 + 5 – after 0.5s more: reorder + toast + global count
      setTimeout(() => {
        setDemoReorder(true)
        setShowDemoToast(true)
        addDemoCountAdjustment('kvalitet-tillvaxt-builtin', 1)
      }, 500)
    }, 1000)
  }

  function handleStartEdit() {
    setEditCriteria((strategy.criteria ?? []).map((c) => {
      const col = COLUMNS.find((col) => col.key === c.key)
      const isPercent = col?.format === 'percent'
      return {
        key: c.key,
        min: c.min !== null ? String(isPercent ? Math.round(c.min * 100) : c.min) : '',
        max: c.max !== null ? String(isPercent ? Math.round(c.max * 100) : c.max) : '',
      }
    }))
    setAddCriterionOpen(false)
    setIsEditing(true)
  }

  function handleCancelEdit() {
    setIsEditing(false)
    setAddCriterionOpen(false)
  }

  function handleSaveEdit() {
    const newCriteria = editCriteria
      .map((c) => {
        const col = COLUMNS.find((col) => col.key === c.key)
        const isPercent = col?.format === 'percent'
        const minNum = c.min !== '' ? parseFloat(c.min) : null
        const maxNum = c.max !== '' ? parseFloat(c.max) : null
        return {
          key: c.key,
          min: minNum !== null && !isNaN(minNum) ? (isPercent ? minNum / 100 : minNum) : null,
          max: maxNum !== null && !isNaN(maxNum) ? (isPercent ? maxNum / 100 : maxNum) : null,
        }
      })
      .filter((c) => c.min !== null || c.max !== null)

    const newFilters: Record<string, FilterRange> = {}
    editCriteria.forEach((c) => {
      const minNum = c.min !== '' ? parseFloat(c.min) : null
      const maxNum = c.max !== '' ? parseFloat(c.max) : null
      const validMin = minNum !== null && !isNaN(minNum) ? minNum : null
      const validMax = maxNum !== null && !isNaN(maxNum) ? maxNum : null
      if (validMin !== null || validMax !== null) {
        newFilters[c.key] = { min: validMin, max: validMax }
      }
    })

    updateStrategy(strategy.id, { criteria: newCriteria, filters: newFilters })
    setIsEditing(false)
  }

  function handleRemoveCriterion(key: string) {
    setEditCriteria((prev) => prev.filter((c) => c.key !== key))
  }

  function handleUpdateCriterion(key: string, field: 'min' | 'max', value: string) {
    setEditCriteria((prev) => prev.map((c) => c.key === key ? { ...c, [field]: value } : c))
  }

  function handleAddCriterion(key: string) {
    setEditCriteria((prev) => [...prev, { key, min: '', max: '' }])
    setAddCriterionOpen(false)
  }

  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [editCriteria.length])

  const usedKeys = useMemo(() => new Set(editCriteria.map((c) => c.key)), [editCriteria])
  const availableToAdd = useMemo(() =>
    FILTER_CATEGORIES
      .map((category) => ({
        category,
        label: CATEGORY_LABELS[category],
        cols: COLUMNS.filter((c) => c.category === category && !usedKeys.has(c.key as string)),
      }))
      .filter((g) => g.cols.length > 0),
    [usedKeys]
  )

  // criteriaByKey maps each active criterion key → its pp-scale range (from filters)
  // filters are stored in pp scale matching stock data, criteria in decimal scale
  const criteriaByKey = useMemo(() => {
    const map: Record<string, { min: number | null; max: number | null }> = {}
    for (const crit of activeCriteria) {
      map[crit.key] = strategy.filters[crit.key] ?? { min: null, max: null }
    }
    return map
  }, [activeCriteria, strategy.filters])

  const source =
    strategy.market === 'OMXS' ? enrichedOmxsStocks
    : strategy.market === 'Nasdaq 100' ? enrichedNasdaqStocks
    : enrichedStocks

  const stocksWithScores = useMemo(() => source.map((stock) => {
    if (demoReorder && stock.id === demoStockId) {
      return { stock, met: activeCriteria.length, pct: 100 }
    }
    let met = 0
    for (const crit of activeCriteria) {
      const val = stock[crit.key as keyof Stock] as number | null
      if (val === null) continue
      if (isCriteriaMet(val, criteriaByKey[crit.key])) met++
    }
    const total = activeCriteria.length
    const pct = total > 0 ? Math.round((met / total) * 100) : 0
    return { stock, met, pct }
  }), [activeCriteria, criteriaByKey, source, demoReorder, demoStockId]) // eslint-disable-line react-hooks/exhaustive-deps

  const sorted = useMemo(() => [...stocksWithScores].sort((a, b) => {
    if (sortKey === 'fulfillmentPct') return sortDir === 'desc' ? b.pct - a.pct : a.pct - b.pct
    if (sortKey === 'fulfillmentMet') return sortDir === 'desc' ? b.met - a.met : a.met - b.met
    const aVal = a.stock[sortKey as keyof Stock] as number | null
    const bVal = b.stock[sortKey as keyof Stock] as number | null
    if (aVal === null && bVal === null) return 0
    if (aVal === null) return 1
    if (bVal === null) return -1
    return sortDir === 'desc' ? (bVal as number) - (aVal as number) : (aVal as number) - (bVal as number)
  }), [stocksWithScores, sortKey, sortDir])

  const displayCols = useMemo(() => {
    const nameCol = COLUMNS.find((c) => c.key === 'name')!
    const criteriaKeys = activeCriteria.map((c) => c.key)
    const rest = criteriaKeys
      .map((k) => COLUMNS.find((c) => c.key === k))
      .filter(Boolean) as typeof COLUMNS
    return [nameCol, ...rest]
  }, [activeCriteria])

  const SortIcon = ({ k }: { k: string }) => {
    if (sortKey !== k) return <ArrowUpDown className="w-2.5 h-2.5 opacity-20" />
    return sortDir === 'desc'
      ? <ArrowDown className="w-2.5 h-2.5 text-[#8f93ff]" />
      : <ArrowUp className="w-2.5 h-2.5 text-[#8f93ff]" />
  }

  const fullMatchCount = useMemo(
    () => sorted.filter((s) => s.pct === 100).length,
    [sorted]
  )

  const showSidebar = isEditing || activeCriteria.length > 0

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* ── Header bar ── */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-[#27272a] bg-[#161616] shrink-0 flex-wrap">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs text-white/35 hover:text-[#d5d5db] transition-colors shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Strategier
        </button>
        <span className="text-white/15 shrink-0">·</span>
        <span className="text-sm font-semibold text-[#d5d5db] truncate min-w-0">{strategy.name}</span>
        {strategy.isPreset ? (
          <span className="text-[10px] bg-[#8f93ff]/10 text-[#8f93ff]/70 border border-[#8f93ff]/20 px-2 py-0.5 rounded-full shrink-0">
            Förvald
          </span>
        ) : (
          <span className="text-[10px] text-white/25 shrink-0">{date}</span>
        )}
        <span className="text-xs text-white/30 shrink-0">
          <span className="font-semibold text-[#d5d5db]/70">{fullMatchCount}</span> bolag matchar
        </span>
        <div className="ml-auto flex items-center gap-2 shrink-0">
          <button
            onClick={() => toggleNotification(strategy.id)}
            className={cn(
              'p-1.5 rounded-lg border cursor-pointer transition-colors',
              notificationEnabled
                ? 'bg-[#8f93ff]/10 border-[#8f93ff]/40 text-[#8f93ff]'
                : 'border-[#27272a] text-[#d5d5db]/30 hover:text-[#d5d5db]/60'
            )}
            title={notificationEnabled ? 'Avaktivera notiser' : 'Aktivera notiser'}
          >
            {notificationEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
          </button>
          {!isPreset && !isEditing && (
            <button
              onClick={handleDelete}
              className={cn(
                'p-1.5 rounded-lg border transition-colors',
                showDelete
                  ? 'bg-red-500/10 border-red-500/30 text-red-400'
                  : 'border-[#27272a] text-white/20 hover:text-red-400'
              )}
              title={showDelete ? 'Bekräfta radering' : 'Radera strategi'}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          {!isEditing && strategy.id === 'kvalitet-tillvaxt-builtin' && (
            <button
              onClick={handleDemo}
              className="px-3 py-1.5 rounded-lg text-sm font-medium bg-[#8f93ff]/10 text-[#8f93ff] border border-[#8f93ff]/20 hover:bg-[#8f93ff]/20 transition-colors"
            >
              ▶ Demo
            </button>
          )}
          {!isEditing && (
            <button
              onClick={handleOpenInScreener}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#8f93ff]/10 text-[#8f93ff] border border-[#8f93ff]/20 hover:bg-[#8f93ff]/20 transition-colors"
            >
              Öppna i screener
            </button>
          )}
        </div>
      </div>

      {/* ── Description ── */}
      {(strategy.description || strategy.comment) && (
        <div className="px-5 py-2.5 border-b border-[#27272a] shrink-0" style={{ background: '#0d0d0d' }}>
          <p className="text-xs text-white/40">{strategy.description ?? strategy.comment}</p>
        </div>
      )}

      {/* ── Stock detail panel ── */}
      <AnimatePresence>
        {selectedStock && (
          <StockDetailPanel stock={selectedStock} onClose={() => setSelectedStock(null)} />
        )}
      </AnimatePresence>

      {/* ── Body: criteria sidebar + results table ── */}
      <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
        {/* Criteria sidebar */}
        {showSidebar && (
          <div
            className={cn(
              'shrink-0 border-b md:border-b-0 md:border-r border-[#27272a] flex flex-col overflow-y-auto',
              'max-h-48 md:max-h-none md:transition-[width]',
              isEditing ? 'md:w-72' : 'md:w-52'
            )}
            style={{ background: '#0a0a0a' }}
          >
            <div className="px-4 py-2.5 border-b border-[#27272a] sticky top-0 z-10 flex items-center justify-between" style={{ background: '#0a0a0a' }}>
              <span className="text-[10px] font-semibold text-white/25 uppercase tracking-wider">Kriterier</span>
              {!isPreset && !isEditing && (
                <button
                  onClick={handleStartEdit}
                  className="flex items-center gap-1 border border-[#27272a] rounded-lg px-2 py-0.5 bg-[#1d1d1f] hover:bg-[#27272a] text-xs text-[#d5d5db]/60 hover:text-[#d5d5db] transition-colors"
                >
                  <Pencil className="w-3 h-3" />
                  Redigera
                </button>
              )}
            </div>

            {isEditing ? (
              <>
                {/* Add criterion — above the list */}
                <div className="p-2 border-b border-[#27272a]">
                  {addCriterionOpen ? (
                    <div className="rounded-lg border border-[#8f93ff]/20 overflow-hidden" style={{ background: '#0d0d0d' }}>
                      <div className="flex items-center justify-between px-3 py-2 border-b border-[#27272a]">
                        <span className="text-[10px] font-semibold text-white/35 uppercase tracking-wider">Välj metrik</span>
                        <button
                          onClick={() => setAddCriterionOpen(false)}
                          className="text-white/25 hover:text-white/60 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="max-h-52 overflow-y-auto">
                        {availableToAdd.map(({ category, label, cols }) => (
                          <div key={category}>
                            <div
                              className="px-3 py-1 text-[9px] font-semibold uppercase tracking-wider text-white/20 sticky top-0"
                              style={{ background: '#0d0d0d' }}
                            >
                              {label}
                            </div>
                            {cols.map((col) => (
                              <button
                                key={col.key as string}
                                onClick={() => handleAddCriterion(col.key as string)}
                                className="w-full text-left px-3 py-1.5 text-[11px] text-white/55 hover:bg-[#8f93ff]/10 hover:text-[#d5d5db] transition-colors"
                              >
                                {col.shortLabel ?? col.label}
                              </button>
                            ))}
                          </div>
                        ))}
                        {availableToAdd.length === 0 && (
                          <p className="px-3 py-3 text-[11px] text-white/25 italic">Alla metriker tillagda</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setAddCriterionOpen(true)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-[#27272a] text-[11px] text-white/30 hover:text-white/60 hover:border-[#8f93ff]/30 transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      Lägg till kriterium
                    </button>
                  )}
                </div>

                {/* Criteria rows */}
                <div ref={listRef} className="p-2 flex flex-col gap-1.5">
                  {editCriteria.map((ec) => {
                    const col = COLUMNS.find((c) => c.key === ec.key)
                    const isPercent = col?.format === 'percent'
                    const unit = isPercent ? '%' : ''
                    const label = FILTER_LABELS[ec.key] ?? col?.shortLabel ?? col?.label ?? ec.key
                    return (
                      <div key={ec.key} className="p-2 rounded-lg border border-[#27272a]" style={{ background: '#111' }}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[11px] text-white/55 leading-tight truncate mr-2">{label}</span>
                          <button
                            onClick={() => handleRemoveCriterion(ec.key)}
                            className="shrink-0 text-white/20 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="relative flex-1">
                            <input
                              type="number"
                              value={ec.min}
                              onChange={(e) => handleUpdateCriterion(ec.key, 'min', e.target.value)}
                              placeholder="Min"
                              className="w-full bg-[#1a1a1a] border border-[#333] rounded px-2 py-1 text-xs text-[#d5d5db] placeholder:text-white/15 focus:outline-none focus:border-[#8f93ff]/40 transition-colors"
                              style={unit ? { paddingRight: '1.5rem' } : {}}
                            />
                            {unit && (
                              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-white/25 pointer-events-none">
                                {unit}
                              </span>
                            )}
                          </div>
                          <span className="text-white/20 text-[10px] shrink-0">–</span>
                          <div className="relative flex-1">
                            <input
                              type="number"
                              value={ec.max}
                              onChange={(e) => handleUpdateCriterion(ec.key, 'max', e.target.value)}
                              placeholder="Max"
                              className="w-full bg-[#1a1a1a] border border-[#333] rounded px-2 py-1 text-xs text-[#d5d5db] placeholder:text-white/15 focus:outline-none focus:border-[#8f93ff]/40 transition-colors"
                              style={unit ? { paddingRight: '1.5rem' } : {}}
                            />
                            {unit && (
                              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-white/25 pointer-events-none">
                                {unit}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Save / Cancel — sticky at bottom */}
                <div
                  className="sticky bottom-0 border-t border-[#27272a] p-2.5 flex flex-col gap-1.5"
                  style={{ background: '#0a0a0a' }}
                >
                  <button
                    onClick={handleSaveEdit}
                    className="w-full py-1.5 rounded-lg text-xs font-medium bg-[#8f93ff]/10 text-[#8f93ff] border border-[#8f93ff]/20 hover:bg-[#8f93ff]/20 transition-colors"
                  >
                    Spara ändringar
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="w-full py-1.5 rounded-lg text-xs text-white/40 border border-[#27272a] hover:text-white/70 transition-colors"
                  >
                    Avbryt
                  </button>
                </div>
              </>
            ) : (
              /* Read-only criteria table */
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#27272a]">
                    <th className="px-4 py-2 text-left text-[10px] text-white/25 font-medium">Metrik</th>
                    <th className="px-4 py-2 text-right text-[10px] text-white/25 font-medium">Villkor</th>
                  </tr>
                </thead>
                <tbody>
                  {activeCriteria.map((crit) => (
                    <tr key={crit.key} className="border-b border-[#1a1a1a] last:border-0">
                      <td className="px-4 py-2.5 text-[11px] text-white/55">
                        {FILTER_LABELS[crit.key] ?? COLUMNS.find((c) => c.key === crit.key)?.shortLabel ?? crit.key}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <span className="text-[11px] font-mono text-[#8f93ff]">
                          {formatCriterionCondition(crit)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Demo toast – portalled to body to escape modal transform context */}
        {typeof document !== 'undefined' && createPortal(
          <AnimatePresence>
            {showDemoToast && demoStock && (
              <DemoToast
                stockName={demoStock.name}
                ticker={demoStock.ticker}
                onDismiss={() => setShowDemoToast(false)}
              />
            )}
          </AnimatePresence>,
          document.body
        )}

        {/* Results table */}
        <div className="flex-1 overflow-auto min-w-0">
          <table className="w-full min-w-max text-xs">
            <thead className="sticky top-0 z-10" style={{ background: '#161616' }}>
              <tr className="border-b border-[#27272a]">
                <th
                  className="px-3 py-2.5 text-left text-white/40 font-medium sticky left-0 z-20 min-w-[160px]"
                  style={{ background: '#161616' }}
                >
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
              {sorted.map(({ stock, met, pct }, ri) => {
                const isDemoStock = stock.id === demoStockId
                const displayPct = isDemoStock && demoFullMatch
                  ? (demoDisplayPct ?? 100)
                  : pct
                const displayMet = isDemoStock && demoFullMatch ? activeCriteria.length : met
                return (
                  <motion.tr
                    key={stock.id}
                    layoutId={stock.id}
                    layout
                    transition={{ layout: { duration: 0.6, ease: 'easeInOut' } }}
                    onClick={() => setSelectedStock(stock)}
                    className={cn(
                      'border-b border-[#27272a]/50 hover:bg-white/[0.02] cursor-pointer',
                      ri % 2 !== 0 ? 'bg-white/[0.01]' : '',
                      demoPulse && isDemoStock
                        ? 'ring-2 ring-inset ring-yellow-500/50 bg-yellow-500/5 animate-pulse'
                        : 'transition-colors'
                    )}
                  >
                    <td
                      className="sticky left-0 z-10 px-3 py-2 min-w-[160px]"
                      style={{ background: ri % 2 === 0 ? '#161616' : '#111111' }}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm leading-none">
                          {stock.market === 'OMXS' ? '🇸🇪' : '🇺🇸'}
                        </span>
                        <div className="flex flex-col leading-none gap-0.5">
                          <span className="font-semibold text-[#d5d5db]">{stock.name}</span>
                          <span className="text-[10px] text-white/30 font-mono">{stock.ticker}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right font-mono border-l border-[#27272a]/50 text-white/45">
                      {displayMet}/{activeCriteria.length}
                    </td>
                    <td className="px-3 py-2 text-right border-l border-[#27272a]/50">
                      <span className={cn(
                        'inline-block px-2 py-0.5 rounded text-[10px] font-semibold border',
                        getFulfillmentColor(displayPct)
                      )}>
                        {displayPct}%
                      </span>
                    </td>
                    {displayCols.slice(1).map((col) => {
                      const raw = stock[col.key as keyof Stock]
                      const numVal = typeof raw === 'number' ? raw : null
                      const strVal = typeof raw === 'string' ? raw : null
                      const criterion = criteriaByKey[col.key as string]
                      const cellMet = (isDemoStock && demoFullMatch)
                        ? true
                        : numVal !== null && criterion ? isCriteriaMet(numVal, criterion) : null
                      const formatted = numVal !== null
                        ? formatValue(numVal, col.format)
                        : strVal ?? '—'
                      return (
                        <td
                          key={col.key as string}
                          className={cn(
                            'px-3 py-2 font-mono whitespace-nowrap text-right border-l border-[#27272a]/50',
                            cellMet === true ? 'text-[#8f93ff]'
                            : cellMet === false ? 'text-[#d5d5db]/60'
                            : 'text-white/25'
                          )}
                        >
                          {formatted}
                        </td>
                      )
                    })}
                  </motion.tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─── Strategy card (overview) ─────────────────────────────────────────────────

function StrategyCard({
  strategy,
  onSelect,
  onOpenInScreener,
  matchCountAdjustment = 0,
}: {
  strategy: Strategy
  onSelect: (s: Strategy) => void
  onOpenInScreener: (s: Strategy) => void
  matchCountAdjustment?: number
}) {
  const { updateStrategy, deleteStrategy, toggleNotification, demoCountAdjustments } = useStrategyStore()
  const [comment, setComment] = useState(strategy.comment ?? '')
  const [showDelete, setShowDelete] = useState(false)

  function handleCommentBlur() {
    if (comment !== (strategy.comment ?? '')) {
      updateStrategy(strategy.id, { comment })
    }
  }

  function handleDelete() {
    if (showDelete) {
      deleteStrategy(strategy.id)
    } else {
      setShowDelete(true)
    }
  }

  const matchCount = useMemo(() => countStrategyMatch(strategy), [strategy])
  const criteria = (strategy.criteria ?? []).filter((c) => c.min !== null || c.max !== null)
  const date = new Date(strategy.createdAt).toLocaleDateString('sv-SE', {
    year: 'numeric', month: 'short', day: 'numeric',
  })

  return (
    <div
      className="rounded-2xl border border-[#27272a] p-5 flex flex-col gap-4 cursor-pointer hover:border-[#8f93ff]/30 transition-colors"
      style={{ background: '#1d1d1f' }}
      onClick={() => onSelect(strategy)}
    >
      {/* Top row: name + notification toggle */}
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold text-[#d5d5db] leading-tight">{strategy.name}</h3>
        <button
          onClick={(e) => { e.stopPropagation(); toggleNotification(strategy.id) }}
          className={cn(
            'shrink-0 p-1.5 rounded-lg border transition-colors',
            strategy.notificationEnabled
              ? 'bg-[#8f93ff]/10 border-[#8f93ff]/30 text-[#8f93ff]'
              : 'border-[#27272a] text-white/25 hover:text-white/60'
          )}
          title={strategy.notificationEnabled ? 'Avaktivera notiser' : 'Aktivera notiser'}
        >
          {strategy.notificationEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
        </button>
      </div>

      {/* Match count + badge */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold text-[#8f93ff]">{matchCount + matchCountAdjustment + (demoCountAdjustments[strategy.id] ?? 0)} bolag matchar</span>
        <span className="text-[10px] text-white/25">·</span>
        {strategy.isPreset ? (
          <span className="text-[10px] bg-[#8f93ff]/10 text-[#8f93ff]/70 border border-[#8f93ff]/20 px-2 py-0.5 rounded-full">
            Förvald
          </span>
        ) : (
          <span className="text-[10px] text-white/30">{date}</span>
        )}
      </div>

      {/* Criteria */}
      <div>
        <p className="text-xs text-[#d5d5db]/50 uppercase tracking-wider mb-2">Kriterier</p>
        <div className="flex flex-wrap gap-1.5">
          {criteria.length > 0 ? criteria.map((crit) => (
            <span
              key={crit.key}
              className="text-xs text-[#d5d5db]/70 border border-[#27272a] rounded-full px-2 py-0.5"
              style={{ background: '#0a0a0a' }}
            >
              {formatCriterion(crit)}
            </span>
          )) : (
            <span className="text-xs text-white/25 italic">Inga kriterier satta</span>
          )}
        </div>
      </div>

      {/* Comment */}
      <div>
        <p className="text-xs text-[#d5d5db]/50 uppercase tracking-wider mb-2">Kommentar</p>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onBlur={handleCommentBlur}
          onClick={(e) => e.stopPropagation()}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          autoComplete="off"
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Escape') {
              e.preventDefault()
              e.currentTarget.blur()
            }
          }}
          placeholder="Lägg till en kommentar..."
          rows={2}
          className="w-full bg-transparent border border-[#27272a] rounded-lg p-2 text-sm text-[#d5d5db]/70 placeholder:text-white/20 resize-none focus:outline-none focus:border-[#8f93ff]/30 transition-colors"
        />
      </div>

      {/* Bottom row: actions */}
      <div className="flex items-center gap-2 mt-auto pt-1">
        <button
          onClick={(e) => { e.stopPropagation(); onOpenInScreener(strategy) }}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-sm bg-[#8f93ff]/10 text-[#8f93ff] border border-[#8f93ff]/20 hover:bg-[#8f93ff]/20 transition-colors"
        >
          Öppna i screener
        </button>
        {!strategy.isPreset && (
          <button
            onClick={(e) => { e.stopPropagation(); handleDelete() }}
            className={cn(
              'p-1.5 rounded-lg border transition-colors',
              showDelete
                ? 'bg-red-500/10 border-red-500/30 text-red-400'
                : 'border-[#27272a] text-[#d5d5db]/30 hover:text-[#f04040]'
            )}
            title={showDelete ? 'Bekräfta radering' : 'Radera strategi'}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Notification toast (overview demo) ──────────────────────────────────────

type NotificationEntry = {
  id: string
  title: string
  stockName?: string
  ticker?: string
  message: string
  pct?: number
  isEnter?: boolean
  isMuted?: boolean
}

function NotificationToast({
  entry,
  onDismiss,
}: {
  entry: NotificationEntry
  onDismiss: () => void
}) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 5000)
    return () => clearTimeout(t)
  }, [onDismiss])

  if (entry.isMuted) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="w-full max-w-72 rounded-xl border border-[#27272a] shadow-2xl px-4 py-3"
        style={{ background: '#1d1d1f' }}
      >
        <p className="text-white/35 text-xs">{entry.message}</p>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="w-full max-w-72 rounded-xl border border-[#27272a] shadow-2xl p-4"
      style={{ background: '#1d1d1f' }}
    >
      <p className="text-[#8f93ff] text-xs font-semibold mb-2">{entry.title}</p>
      <div className="mb-1">
        <span className="text-sm font-semibold text-[#d5d5db]">{entry.stockName}</span>
        <span className="ml-2 text-xs text-white/35 font-mono">{entry.ticker}</span>
      </div>
      <p className="text-[#d5d5db]/70 text-sm mb-3">{entry.message}</p>
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-white/30">% Uppfyllt</span>
        <span className={cn(
          'text-xs font-semibold px-2 py-0.5 rounded border',
          entry.isEnter
            ? 'bg-[#8f93ff]/20 text-[#8f93ff] border-[#8f93ff]/30'
            : 'bg-white/5 text-[#d5d5db]/60 border-[#27272a]'
        )}>
          {entry.pct}%
        </span>
      </div>
    </motion.div>
  )
}

// ─── Ghost card ───────────────────────────────────────────────────────────────

function GhostCard({ onClick }: { onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      className="rounded-2xl border-2 border-dashed border-[#27272a] bg-transparent hover:border-[#8f93ff]/40 hover:bg-[#8f93ff]/5 transition-colors cursor-pointer flex flex-col items-center justify-center gap-2 p-5 min-h-[200px]"
    >
      <Plus className="w-8 h-8 text-[#d5d5db]/30" />
      <span className="text-sm text-[#d5d5db]/40">Skapa strategi</span>
    </div>
  )
}

// ─── Create strategy view ─────────────────────────────────────────────────────

type CreateCriterion = { key: string; min: string; max: string }

function CreateStrategyView({
  onBack,
  onCreated,
}: {
  onBack: () => void
  onCreated: (strategy: Strategy) => void
}) {
  const { saveStrategy } = useStrategyStore()
  const [name, setName] = useState('')
  const [comment, setComment] = useState('')
  const [criteria, setCriteria] = useState<CreateCriterion[]>([])
  const [addOpen, setAddOpen] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)

  const usedKeys = useMemo(() => new Set(criteria.map((c) => c.key)), [criteria])
  const availableToAdd = useMemo(
    () =>
      FILTER_CATEGORIES.map((category) => ({
        category,
        label: CATEGORY_LABELS[category],
        cols: COLUMNS.filter((c) => c.category === category && !usedKeys.has(c.key as string)),
      })).filter((g) => g.cols.length > 0),
    [usedKeys]
  )

  const canSave = criteria.some((c) => c.min !== '' || c.max !== '')

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [criteria.length])

  function handleAdd(key: string) {
    setCriteria((prev) => [...prev, { key, min: '', max: '' }])
    setAddOpen(false)
  }

  function handleRemove(key: string) {
    setCriteria((prev) => prev.filter((c) => c.key !== key))
  }

  function handleUpdate(key: string, field: 'min' | 'max', value: string) {
    setCriteria((prev) => prev.map((c) => c.key === key ? { ...c, [field]: value } : c))
  }

  function handleSave() {
    if (!canSave) return

    const newCriteria = criteria
      .map((c) => {
        const col = COLUMNS.find((col) => col.key === c.key)
        const isPercent = col?.format === 'percent'
        const minNum = c.min !== '' ? parseFloat(c.min) : null
        const maxNum = c.max !== '' ? parseFloat(c.max) : null
        return {
          key: c.key,
          min: minNum !== null && !isNaN(minNum) ? (isPercent ? minNum / 100 : minNum) : null,
          max: maxNum !== null && !isNaN(maxNum) ? (isPercent ? maxNum / 100 : maxNum) : null,
        }
      })
      .filter((c) => c.min !== null || c.max !== null)

    const newFilters: Record<string, FilterRange> = {}
    criteria.forEach((c) => {
      const minNum = c.min !== '' ? parseFloat(c.min) : null
      const maxNum = c.max !== '' ? parseFloat(c.max) : null
      const validMin = minNum !== null && !isNaN(minNum) ? minNum : null
      const validMax = maxNum !== null && !isNaN(maxNum) ? maxNum : null
      if (validMin !== null || validMax !== null) {
        newFilters[c.key] = { min: validMin, max: validMax }
      }
    })

    const strategy: Strategy = {
      id: `strategy-${Date.now()}`,
      name: name.trim() || 'Namnlös strategi',
      comment: comment.trim() || undefined,
      createdAt: new Date().toISOString(),
      filters: newFilters,
      market: 'all',
      activeColumns: DEFAULT_COLUMNS,
      criteria: newCriteria,
      notificationEnabled: false,
      isPreset: false,
    }
    saveStrategy(strategy)
    onCreated(strategy)
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-[#27272a] bg-[#161616] shrink-0">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs text-white/35 hover:text-[#d5d5db] transition-colors shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Strategier
        </button>
        <span className="text-white/15 shrink-0">·</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Namnlös strategi"
          className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-[#d5d5db] placeholder:text-white/25 focus:outline-none"
        />
        <button
          onClick={handleSave}
          disabled={!canSave}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#8f93ff]/10 text-[#8f93ff] border border-[#8f93ff]/20 hover:bg-[#8f93ff]/20 transition-colors disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
        >
          Spara
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6" style={{ background: '#0a0a0a' }}>
        {/* Criteria builder */}
        <div>
          <p className="text-[10px] font-semibold text-white/25 uppercase tracking-wider mb-3">Kriterier</p>

          {/* Add criterion button / dropdown */}
          <div className="mb-3">
            {addOpen ? (
              <div className="rounded-lg border border-[#8f93ff]/20 overflow-hidden" style={{ background: '#0d0d0d' }}>
                <div className="flex items-center justify-between px-3 py-2 border-b border-[#27272a]">
                  <span className="text-[10px] font-semibold text-white/35 uppercase tracking-wider">Välj metrik</span>
                  <button
                    onClick={() => setAddOpen(false)}
                    className="text-white/25 hover:text-white/60 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <div className="max-h-52 overflow-y-auto">
                  {availableToAdd.map(({ category, label, cols }) => (
                    <div key={category}>
                      <div
                        className="px-3 py-1 text-[9px] font-semibold uppercase tracking-wider text-white/20 sticky top-0"
                        style={{ background: '#0d0d0d' }}
                      >
                        {label}
                      </div>
                      {cols.map((col) => (
                        <button
                          key={col.key as string}
                          onClick={() => handleAdd(col.key as string)}
                          className="w-full text-left px-3 py-1.5 text-[11px] text-white/55 hover:bg-[#8f93ff]/10 hover:text-[#d5d5db] transition-colors"
                        >
                          {col.shortLabel ?? col.label}
                        </button>
                      ))}
                    </div>
                  ))}
                  {availableToAdd.length === 0 && (
                    <p className="px-3 py-3 text-[11px] text-white/25 italic">Alla metriker tillagda</p>
                  )}
                </div>
              </div>
            ) : (
              <button
                onClick={() => setAddOpen(true)}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-[#27272a] text-[11px] text-white/30 hover:text-white/60 hover:border-[#8f93ff]/30 transition-colors"
              >
                <Plus className="w-3 h-3" />
                Lägg till kriterium
              </button>
            )}
          </div>

          {/* Criteria rows */}
          {criteria.length === 0 ? (
            <p className="text-sm text-white/25 italic text-center py-4">Inga kriterier tillagda än</p>
          ) : (
            <div ref={listRef} className="flex flex-col gap-1.5">
              {criteria.map((ec) => {
                const col = COLUMNS.find((c) => c.key === ec.key)
                const isPercent = col?.format === 'percent'
                const unit = isPercent ? '%' : (getColumnUnit(ec.key) ?? '')
                const label = FILTER_LABELS[ec.key] ?? col?.shortLabel ?? col?.label ?? ec.key
                return (
                  <div key={ec.key} className="p-2 rounded-lg border border-[#27272a]" style={{ background: '#111' }}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] text-white/55 leading-tight truncate mr-2">{label}</span>
                      <button
                        onClick={() => handleRemove(ec.key)}
                        className="shrink-0 text-white/20 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1">
                        <input
                          type="number"
                          value={ec.min}
                          onChange={(e) => handleUpdate(ec.key, 'min', e.target.value)}
                          placeholder="Min"
                          className="w-full bg-[#1a1a1a] border border-[#333] rounded px-2 py-1 text-xs text-[#d5d5db] placeholder:text-white/15 focus:outline-none focus:border-[#8f93ff]/40 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          style={unit ? { paddingRight: '1.75rem' } : {}}
                        />
                        {unit && (
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-white/25 pointer-events-none">
                            {unit}
                          </span>
                        )}
                      </div>
                      <span className="text-white/20 text-[10px] shrink-0">–</span>
                      <div className="relative flex-1">
                        <input
                          type="number"
                          value={ec.max}
                          onChange={(e) => handleUpdate(ec.key, 'max', e.target.value)}
                          placeholder="Max"
                          className="w-full bg-[#1a1a1a] border border-[#333] rounded px-2 py-1 text-xs text-[#d5d5db] placeholder:text-white/15 focus:outline-none focus:border-[#8f93ff]/40 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          style={unit ? { paddingRight: '1.75rem' } : {}}
                        />
                        {unit && (
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-white/25 pointer-events-none">
                            {unit}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Comment */}
        <div>
          <p className="text-[10px] font-semibold text-white/25 uppercase tracking-wider mb-3">Kommentar</p>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Lägg till en kommentar..."
            rows={3}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            autoComplete="off"
            className="w-full bg-[#111] border border-[#27272a] rounded-lg p-3 text-sm text-[#d5d5db]/70 placeholder:text-white/20 resize-none focus:outline-none focus:border-[#8f93ff]/30 transition-colors"
          />
        </div>

        {/* Save CTA */}
        <button
          onClick={handleSave}
          disabled={!canSave}
          className="w-full py-2.5 rounded-lg text-sm font-medium bg-[#8f93ff]/10 text-[#8f93ff] border border-[#8f93ff]/20 hover:bg-[#8f93ff]/20 transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
        >
          Spara strategi
        </button>
      </div>
    </div>
  )
}

function StrategierTab() {
  const { strategies } = useStrategyStore()
  const { setActiveTab, loadFromStrategy } = useScreenerStore()
  const [selectedStrategy, setSelectedStrategy] = useState<Strategy | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [demoAdjustments, setDemoAdjustments] = useState<Record<string, number>>({})
  const [notifications, setNotifications] = useState<NotificationEntry[]>([])

  const presets = strategies.filter((s) => s.isPreset)
  const userStrategies = strategies.filter((s) => !s.isPreset)

  function handleOpenInScreener(strategy: Strategy) {
    loadFromStrategy(strategy.filters, strategy.activeColumns, strategy.market)
    setActiveTab('screena')
  }

  function handleDemoNotifications() {
    const now = Date.now()
    const vardeOn = strategies.find((s) => s.id === 'varde-investering-builtin')?.notificationEnabled ?? false
    const kvalitetOn = strategies.find((s) => s.id === 'kvalitet-tillvaxt-builtin')?.notificationEnabled ?? false

    // If nothing would fire, show a muted hint and bail
    if (!vardeOn && !kvalitetOn) {
      const hintId = `notif-${now}-hint`
      setNotifications((prev) => [...prev, {
        id: hintId,
        title: '',
        message: 'Aktivera notifikationer på en strategi för att få aviseringar',
        isMuted: true,
      }])
      setTimeout(() => setNotifications((prev) => prev.filter((n) => n.id !== hintId)), 3000)
      return
    }

    // Toast 1: Volvo enters Värdeinvestering (t=0) — gated on Värdeinvestering
    if (vardeOn) {
      const id1 = `notif-${now}-1`
      setNotifications((prev) => [...prev, {
        id: id1,
        title: '🔔 Ny aktie i strategi',
        stockName: 'Volvo',
        ticker: 'VOLV B',
        message: 'uppfyller nu alla kriterier för Värdeinvestering',
        pct: 100,
        isEnter: true,
      }])
      setDemoAdjustments((prev) => ({
        ...prev,
        'varde-investering-builtin': (prev['varde-investering-builtin'] ?? 0) + 1,
      }))
      setTimeout(() => setNotifications((prev) => prev.filter((n) => n.id !== id1)), 5000)
    }

    // Toast 2: H&M leaves Kvalitetstillväxt (t=2s) — gated on Kvalitetstillväxt
    if (kvalitetOn) {
      setTimeout(() => {
        const id2 = `notif-${now}-2`
        setNotifications((prev) => [...prev, {
          id: id2,
          title: '🔔 Aktie lämnar strategi',
          stockName: 'H&M',
          ticker: 'HM B',
          message: 'uppfyller inte längre alla kriterier för Kvalitetstillväxt',
          pct: 71,
          isEnter: false,
        }])
        setDemoAdjustments((prev) => ({
          ...prev,
          'kvalitet-tillvaxt-builtin': (prev['kvalitet-tillvaxt-builtin'] ?? 0) - 1,
        }))
        setTimeout(() => setNotifications((prev) => prev.filter((n) => n.id !== id2)), 5000)
      }, 2000)
    }

    // Toast 3: Atlas Copco enters Värdeinvestering (t=4s) — gated on Värdeinvestering
    if (vardeOn) {
      setTimeout(() => {
        const id3 = `notif-${now}-3`
        setNotifications((prev) => [...prev, {
          id: id3,
          title: '🔔 Ny aktie i strategi',
          stockName: 'Atlas Copco',
          ticker: 'ATCO A',
          message: 'uppfyller nu alla kriterier för Värdeinvestering',
          pct: 100,
          isEnter: true,
        }])
        setDemoAdjustments((prev) => ({
          ...prev,
          'varde-investering-builtin': (prev['varde-investering-builtin'] ?? 0) + 1,
        }))
        setTimeout(() => setNotifications((prev) => prev.filter((n) => n.id !== id3)), 5000)
      }, 4000)
    }
  }

  if (isCreating) {
    return (
      <CreateStrategyView
        onBack={() => setIsCreating(false)}
        onCreated={(strategy) => {
          setIsCreating(false)
          setSelectedStrategy(strategy)
        }}
      />
    )
  }

  if (selectedStrategy) {
    return (
      <StrategyDetailView
        strategy={selectedStrategy}
        onBack={() => setSelectedStrategy(null)}
      />
    )
  }

  return (
    <div className="flex-1 overflow-y-auto p-6" style={{ background: '#050505' }}>
      {/* Notification toast stack – portalled to body */}
      {typeof document !== 'undefined' && createPortal(
        <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-[9999] flex flex-col-reverse gap-3 max-w-[calc(100vw-2rem)]">
          <AnimatePresence>
            {notifications.map((entry) => (
              <NotificationToast
                key={entry.id}
                entry={entry}
                onDismiss={() => setNotifications((prev) => prev.filter((n) => n.id !== entry.id))}
              />
            ))}
          </AnimatePresence>
        </div>,
        document.body
      )}

      {/* Top bar */}
      <div className="flex items-center justify-between mb-8">
        <span />
        <button
          onClick={handleDemoNotifications}
          className="px-3 py-1.5 rounded-lg text-xs border border-[#27272a] text-[#d5d5db]/60 hover:text-[#d5d5db] transition-colors"
          style={{ background: '#1d1d1f' }}
        >
          🔔 Testa notifikationer
        </button>
      </div>

      {/* Förvalda strategier */}
      <div className="mb-8">
        <h2 className="text-xs font-semibold text-white/30 uppercase tracking-wider mb-4">
          Förvalda strategier
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {presets.map((strategy) => (
            <StrategyCard
              key={strategy.id}
              strategy={strategy}
              onSelect={setSelectedStrategy}
              onOpenInScreener={handleOpenInScreener}
              matchCountAdjustment={demoAdjustments[strategy.id] ?? 0}
            />
          ))}
        </div>
      </div>

      {/* Mina strategier */}
      <div>
        <h2 className="text-xs font-semibold text-white/30 uppercase tracking-wider mb-4">
          Mina strategier
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {userStrategies.map((strategy) => (
            <StrategyCard
              key={strategy.id}
              strategy={strategy}
              onSelect={setSelectedStrategy}
              onOpenInScreener={handleOpenInScreener}
              matchCountAdjustment={demoAdjustments[strategy.id] ?? 0}
            />
          ))}
          <GhostCard onClick={() => setIsCreating(true)} />
        </div>
      </div>
    </div>
  )
}

// ─── Hook ────────────────────────────────────────────────────────────────────

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])
  return isMobile
}

// ─── Main modal ──────────────────────────────────────────────────────────────

export default function SearchModal() {
  const { isModalOpen, activeTab, closeModal, setActiveTab } = useScreenerStore()
  const [saveOpen, setSaveOpen] = useState(false)
  const isExpanded = activeTab === 'screena' || activeTab === 'strategier'
  const isMobile = useIsMobile()

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const tag = document.activeElement?.tagName
        const isInput = tag === 'INPUT' || tag === 'TEXTAREA'
        if (isInput) {
          (document.activeElement as HTMLElement).blur()
          return
        }
        closeModal()
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        if (!isModalOpen) useScreenerStore.getState().openModal('sök')
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [isModalOpen, closeModal])

  return (
    <AnimatePresence>
      {isModalOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={closeModal}
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            key="modal"
            layout={!isMobile}
            initial={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.97, y: -8 }}
            animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.97, y: -8 }}
            transition={
              isMobile
                ? { type: 'spring', damping: 32, stiffness: 320 }
                : {
                    layout: { duration: 0.32, ease: [0.16, 1, 0.3, 1] },
                    opacity: { duration: 0.15 },
                    scale: { duration: 0.15 },
                    y: { duration: 0.15 },
                  }
            }
            className={cn(
              'fixed z-50 flex flex-col overflow-hidden bg-[#1d1d1f]',
              isMobile
                ? 'inset-0 rounded-none border-0'
                : cn(
                    'top-[5%] left-1/2 -translate-x-1/2 rounded-2xl border border-[#27272a] shadow-2xl shadow-black/70',
                    isExpanded
                      ? 'w-[90vw] h-[85vh]'
                      : 'w-[calc(100vw-24px)] max-w-[800px]'
                  )
            )}
          >
            {/* ── Tab bar ── */}
            <div className="flex items-center px-4 border-b border-[#27272a] shrink-0 min-h-[44px]">
              {(['sök', 'screena', 'strategier'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setActiveTab(t)}
                  className={cn(
                    'px-3 py-3.5 text-sm font-medium border-b-2 -mb-px transition-all min-h-[44px]',
                    activeTab === t
                      ? 'text-[#d5d5db] border-[#8f93ff]'
                      : 'text-[#d5d5db]/50 border-transparent hover:text-[#d5d5db]/70'
                  )}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
              <button
                onClick={closeModal}
                className="ml-auto p-2.5 rounded-lg hover:bg-white/[0.07] text-[#d5d5db]/50 hover:text-[#d5d5db] transition-all min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* ── Sök tab ── */}
            {activeTab === 'sök' && (
              <motion.div
                key="sök-content"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.12 }}
                className="flex flex-col"
              >
                <div className="relative flex items-center border-b border-[#27272a]">
                  <Search className="absolute left-6 w-4 h-4 text-[#d5d5db]/50 pointer-events-none" />
                  <input
                    autoFocus
                    type="text"
                    placeholder="Sök värdepapper"
                    className="w-full h-16 pl-14 pr-6 bg-transparent text-[#d5d5db] placeholder:text-[#d5d5db]/50 focus:outline-none text-base"
                  />
                </div>

                <div className="flex items-center justify-between px-5 pt-6 pb-2">
                  <span className="text-xs text-[#d5d5db]/70 font-normal">Senast besökta</span>
                  <button className="text-xs text-[#d5d5db]/50 hover:text-[#d5d5db]/70 transition-colors">
                    Rensa
                  </button>
                </div>

                <div className="px-3 pb-3">
                  {RECENT_ITEMS.map((item, i) => (
                    <div
                      key={item.ticker}
                      className={cn(
                        'grid grid-cols-[1fr_auto] items-center h-12 px-3 rounded-2xl cursor-pointer transition-colors',
                        i === 0 ? 'bg-[#1d1d1f]' : 'hover:bg-white/5'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-6 h-6 rounded-[25%] flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                          style={{ background: item.color }}
                        >
                          {item.initial}
                        </div>
                        <div className="min-w-0">
                          <span className="font-semibold text-[#d5d5db] text-sm leading-none">{item.name}</span>
                          <span className="text-xs text-[#d5d5db]/70 ml-2">{item.flag} {item.ticker}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm text-[#d5d5db]">{item.price}</div>
                        <div className={cn('text-xs', item.positive ? 'text-[#8f93ff]' : 'text-[#f04040]')}>
                          {item.change}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-[#27272a] py-3 px-4">
                  <div className="flex items-center gap-1.5 text-xs text-[#d5d5db]/50">
                    <Kbd>↵</Kbd>
                    <span>Gå till värdepapper</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-[#d5d5db]/50">
                    <span>Stäng</span>
                    <Kbd>esc</Kbd>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ── Screena tab ── */}
            {activeTab === 'screena' && (
              <motion.div
                key="screena-content"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.15, delay: 0.08 }}
                className="flex flex-col flex-1 overflow-hidden relative bg-[#1d1d1f]"
              >
                <ScreenaTab setSaveOpen={setSaveOpen} />
                {saveOpen && <SaveStrategyModal onClose={() => setSaveOpen(false)} />}
              </motion.div>
            )}

            {/* ── Strategier tab ── */}
            {activeTab === 'strategier' && (
              <motion.div
                key="strategier-content"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.15, delay: 0.08 }}
                className="flex flex-col flex-1 overflow-hidden"
              >
                <StrategierTab />
              </motion.div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
