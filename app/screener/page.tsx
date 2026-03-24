'use client'
import { useState } from 'react'
import Link from 'next/link'
import { SlidersHorizontal, Bookmark, BookmarkPlus, Columns3, Plus, X } from 'lucide-react'
import { useScreenerStore } from '@/lib/stores/screener-store'
import { useStrategyStore } from '@/lib/stores/strategy-store'
import FilterPanel from '@/components/screener/FilterPanel'
import StockTable from '@/components/screener/StockTable'
import MarketTabs from '@/components/screener/MarketTabs'
import ColumnPicker from '@/components/screener/ColumnPicker'
import { COLUMNS } from '@/lib/columns'
import { Strategy } from '@/lib/types'
import { enrichedOmxsStocks, enrichedNasdaqStocks, enrichedStocks } from '@/lib/data'

function SaveStrategyModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const { filters, activeColumns, market } = useScreenerStore()
  const { saveStrategy } = useStrategyStore()

  function handleSave() {
    if (!name.trim()) return
    const strategy: Strategy = {
      id: `strategy-${Date.now()}`,
      name: name.trim(),
      createdAt: new Date().toISOString(),
      filters,
      market,
      activeColumns,
      notificationEnabled: false,
    }
    saveStrategy(strategy)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div
        className="w-full max-w-sm rounded-xl border border-[#27272a] shadow-2xl p-5"
        style={{ background: '#1d1d1f' }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[#d5d5db]">Save Strategy</h2>
          <button onClick={onClose}>
            <X className="w-4 h-4 text-white/40 hover:text-[#d5d5db]" />
          </button>
        </div>

        <div className="mb-4">
          <label className="block text-xs text-white/50 mb-1.5">Strategy name</label>
          <input
            autoFocus
            type="text"
            placeholder="e.g. High-growth OMXS"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            className="w-full bg-white/[0.06] border border-[#27272a] rounded-lg px-3 py-2 text-sm text-[#d5d5db] placeholder:text-white/25 focus:outline-none focus:border-[#8f93ff]/50"
          />
        </div>

        <div className="flex items-center gap-2 mb-4 text-xs text-white/30">
          <span>{Object.keys(filters).length} active filter{Object.keys(filters).length !== 1 ? 's' : ''}</span>
          <span>·</span>
          <span>{activeColumns.length} columns</span>
          <span>·</span>
          <span>{market === 'all' ? 'All markets' : market}</span>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 px-3 py-2 rounded-lg border border-[#27272a] text-xs text-white/50 hover:text-[#d5d5db] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className="flex-1 px-3 py-2 rounded-lg bg-[#8f93ff] hover:bg-[#5558e8] disabled:opacity-40 disabled:cursor-not-allowed text-[#d5d5db] text-xs font-medium transition-colors"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}

const ICON_BTN = 'w-9 h-9 rounded-lg flex items-center justify-center border border-[#27272a] text-white/50 hover:text-[#d5d5db] transition-colors'

export default function ScreenerPage() {
  const { filterPanelOpen, toggleFilterPanel, filters, market, clearFilter } = useScreenerStore()
  const [saveOpen, setSaveOpen] = useState(false)
  const filterCount = Object.keys(filters).length

  const totalCount =
    market === 'all'
      ? enrichedStocks.length
      : market === 'OMXS'
      ? enrichedOmxsStocks.length
      : enrichedNasdaqStocks.length

  return (
    <div className="flex h-full overflow-hidden" style={{ background: '#050505' }}>
      {/* Filter sidebar — hidden on mobile */}
      {filterPanelOpen && (
        <div className="hidden md:block">
          <FilterPanel />
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* ── Mobile toolbar ───────────────────────────────────────── */}
        <div className="flex flex-col gap-2 px-3 py-2.5 border-b border-[#27272a] shrink-0 md:hidden">
          {/* Row 1: market tabs + count */}
          <div className="flex items-center gap-2">
            <div className="flex-1"><MarketTabs /></div>
            <span className="text-xs text-white/40 shrink-0">{totalCount} bolag</span>
          </div>

          {/* Row 2: icon-only action buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleFilterPanel}
              className={ICON_BTN}
              style={{ background: '#1d1d1f' }}
              title="Inställningar"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            <button
              onClick={toggleFilterPanel}
              className={ICON_BTN}
              style={{ background: '#1d1d1f' }}
              title="Lägg till filter"
            >
              <Plus className="w-4 h-4" />
            </button>
            <Link
              href="/strategy"
              className={ICON_BTN}
              style={{ background: '#1d1d1f' }}
              title="Strategier"
            >
              <Bookmark className="w-4 h-4" />
            </Link>
            <ColumnPicker iconOnly />
            <button
              onClick={() => setSaveOpen(true)}
              className={ICON_BTN}
              style={{ background: '#1d1d1f' }}
              title="Spara som strategi"
            >
              <BookmarkPlus className="w-4 h-4" />
            </button>
          </div>

          {/* Filter pills */}
          {filterCount > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(filters).map(([key, range]) => {
                const col = COLUMNS.find((c) => c.key === key)
                const label = col?.shortLabel ?? col?.label ?? key
                const parts: string[] = []
                if (range.min !== null) parts.push(`≥${range.min}`)
                if (range.max !== null) parts.push(`≤${range.max}`)
                return (
                  <span
                    key={key}
                    className="flex items-center gap-1 text-xs px-2 py-1 rounded-full border border-[#27272a] text-[#8f93ff] bg-[#8f93ff]/10"
                  >
                    {label}{parts.length ? ` ${parts.join(' ')}` : ''}
                    <button onClick={() => clearFilter(key)} className="hover:text-white/70 ml-0.5">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )
              })}
            </div>
          )}
        </div>

        {/* ── Desktop toolbar ──────────────────────────────────────── */}
        <div className="hidden md:flex flex-wrap items-center gap-3 px-4 py-2.5 border-b border-[#27272a] shrink-0">
          <button
            onClick={toggleFilterPanel}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium border transition-colors border-[#27272a] text-white/50 hover:text-[#d5d5db]"
            title={filterPanelOpen ? 'Hide filters' : 'Show filters'}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {!filterPanelOpen && filterCount > 0 && (
              <span className="text-[10px] bg-[#8f93ff] text-[#d5d5db] px-1.5 py-0.5 rounded-full">
                {filterCount}
              </span>
            )}
          </button>

          <div className="w-px h-4 bg-white/[0.08]" />

          <MarketTabs />

          <div className="ml-auto flex items-center gap-2">
            <ColumnPicker />
            <button
              onClick={() => setSaveOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-[#8f93ff]/10 hover:bg-[#8f93ff]/20 text-[#8f93ff] border border-[#8f93ff]/20 transition-colors"
            >
              <Bookmark className="w-3.5 h-3.5" />
              Save Strategy
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-hidden">
          <StockTable />
        </div>
      </div>

      {saveOpen && <SaveStrategyModal onClose={() => setSaveOpen(false)} />}
    </div>
  )
}
