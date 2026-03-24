'use client'
import { useEffect, useRef, useState } from 'react'
import { Bookmark, ChevronDown, Trash2 } from 'lucide-react'
import { useStrategyStore } from '@/lib/stores/strategy-store'
import { useScreenerStore } from '@/lib/stores/screener-store'
import { DEFAULT_COLUMNS } from '@/lib/columns'
import { enrichedOmxsStocks, enrichedNasdaqStocks, enrichedStocks } from '@/lib/data'
import { Strategy, Stock } from '@/lib/types'
import { cn } from '@/lib/utils'

function isCriteriaMet(value: number, criterion: { min: number | null; max: number | null }): boolean {
  if (criterion.min !== null && criterion.max !== null) return value >= criterion.min && value <= criterion.max
  if (criterion.min !== null) return value >= criterion.min
  if (criterion.max !== null) return value <= criterion.max
  return false
}

function countFullMatch(strategy: Strategy): number {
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

export default function StrategiesDropdown() {
  const { strategies, deleteStrategy, demoCountAdjustments } = useStrategyStore()
  const { filters, setActiveColumns, market, setMarket, clearAllFilters } = useScreenerStore()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  const presets = strategies.filter((s) => s.isPreset)
  const userStrategies = strategies.filter((s) => !s.isPreset)

  function handleLoadStrategy(strategyId: string) {
    const strategy = strategies.find((s) => s.id === strategyId)
    if (!strategy) return

    // Log column keys for verification
    console.log(`Loading strategy: ${strategy.name}`)
    console.log('Requested column keys:', strategy.activeColumns)
    console.log('Active columns in store:', strategy.activeColumns)

    // Clear current filters
    clearAllFilters()

    // Apply strategy filters
    for (const [key, range] of Object.entries(strategy.filters)) {
      useScreenerStore.getState().setFilter(key, range)
    }

    // Apply strategy market if different
    if (strategy.market !== market) {
      setMarket(strategy.market)
    }

    // Apply strategy columns - this will update the visible columns in the table
    setActiveColumns(strategy.activeColumns)

    setOpen(false)
  }

  function handleReset() {
    // Clear all filters
    clearAllFilters()

    // Reset columns to default (the 8 Allmänt columns)
    setActiveColumns(DEFAULT_COLUMNS)

    console.log('Strategy reset - columns:', DEFAULT_COLUMNS)

    setOpen(false)
  }

  function handleDeleteStrategy(id: string, e: React.MouseEvent) {
    e.stopPropagation()
    if (showDeleteConfirm === id) {
      deleteStrategy(id)
      setShowDeleteConfirm(null)
    } else {
      setShowDeleteConfirm(id)
    }
  }

  // Find the currently active strategy
  const currentFilters = filters
  const activeStrategy = strategies.find(
    (s) =>
      JSON.stringify(s.filters) === JSON.stringify(currentFilters) &&
      Object.keys(currentFilters).length > 0
  )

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
        <Bookmark className="w-3.5 h-3.5" />
        Strategier
        {activeStrategy && <span className="text-white/40 text-[11px]">· {activeStrategy.name}</span>}
        <ChevronDown className="w-3 h-3 opacity-50" />
      </button>

      {open && (
        <div
          className="absolute left-0 top-full mt-1 z-30 w-72 max-h-96 overflow-y-auto rounded-lg border border-[#27272a] shadow-2xl"
          style={{ background: '#1d1d1f' }}
        >
          {/* Förvalda strategier */}
          {presets.length > 0 && (
            <>
              <div className="px-3 py-2 text-[10px] font-semibold text-white/25 uppercase tracking-wider sticky top-0 bg-[#1d1d1f]">
                Förvalda strategier
              </div>
              <div className="border-b border-[#27272a]">
                {presets.map((strategy) => {
                  const matchCount = countFullMatch(strategy) + (demoCountAdjustments[strategy.id] ?? 0)
                  const isActive = activeStrategy?.id === strategy.id
                  return (
                    <button
                      key={strategy.id}
                      onClick={() => handleLoadStrategy(strategy.id)}
                      className={cn(
                        'w-full flex items-center justify-between px-3 py-2.5 text-xs transition-colors text-left',
                        isActive
                          ? 'bg-[#8f93ff]/10 text-[#8f93ff]'
                          : 'text-white/55 hover:bg-white/[0.04] hover:text-[#d5d5db]'
                      )}
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium">{strategy.name}</span>
                        <span className="text-[10px] text-white/30">{matchCount} bolag</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {/* Mina strategier */}
          <div className="px-3 py-2 text-[10px] font-semibold text-white/25 uppercase tracking-wider sticky top-0 bg-[#1d1d1f]">
            Mina strategier
          </div>
          {userStrategies.length === 0 ? (
            <div className="px-3 py-4 text-center text-[11px] text-white/30">
              Inga sparade strategier än
            </div>
          ) : (
            <div>
              {userStrategies.map((strategy) => {
                const matchCount = countFullMatch(strategy) + (demoCountAdjustments[strategy.id] ?? 0)
                const isActive = activeStrategy?.id === strategy.id
                return (
                  <div
                    key={strategy.id}
                    className={cn(
                      'flex items-center justify-between px-3 py-2.5 text-xs transition-colors border-b border-[#27272a] last:border-0',
                      isActive ? 'bg-[#8f93ff]/10' : 'hover:bg-white/[0.04]'
                    )}
                  >
                    <button
                      onClick={() => handleLoadStrategy(strategy.id)}
                      className={cn(
                        'flex-1 text-left flex flex-col gap-0.5 transition-colors',
                        isActive ? 'text-[#8f93ff]' : 'text-white/55 hover:text-[#d5d5db]'
                      )}
                    >
                      <span className="font-medium">{strategy.name}</span>
                      <span className="text-[10px] text-white/30">{matchCount} bolag</span>
                    </button>
                    <button
                      onClick={(e) => handleDeleteStrategy(strategy.id, e)}
                      className={cn(
                        'p-1 rounded transition-colors shrink-0',
                        showDeleteConfirm === strategy.id
                          ? 'bg-red-500/20 text-red-400'
                          : 'text-white/20 hover:text-[#f04040]'
                      )}
                      title={showDeleteConfirm === strategy.id ? 'Bekräfta radering' : 'Radera strategi'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {/* Reset button */}
          <div className="border-t border-[#27272a] px-3 py-2">
            <button
              onClick={handleReset}
              className="w-full text-xs font-medium text-[#f04040] hover:text-red-300 hover:bg-red-500/5 rounded px-2 py-1.5 transition-colors"
            >
              Återställ
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
