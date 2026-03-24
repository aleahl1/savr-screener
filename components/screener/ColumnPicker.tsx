'use client'
import { useEffect, useRef, useState } from 'react'
import { Columns3, X } from 'lucide-react'
import { COLUMNS, CATEGORY_LABELS, DEFAULT_COLUMNS } from '@/lib/columns'
import { useScreenerStore } from '@/lib/stores/screener-store'
import { useStrategyStore } from '@/lib/stores/strategy-store'
import { cn } from '@/lib/utils'

const OPTIONAL_CATEGORIES = ['valuation', 'profitability', 'growth', 'financial-health', 'momentum', 'size']

export default function ColumnPicker({ iconOnly = false }: { iconOnly?: boolean }) {
  const { activeColumns, toggleColumn, setActiveColumns, filters } = useScreenerStore()
  const { strategies } = useStrategyStore()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const activeStrategy = Object.keys(filters).length > 0
    ? strategies.find((s) => JSON.stringify(s.filters) === JSON.stringify(filters))
    : undefined

  const criteriaCount = activeStrategy
    ? (activeStrategy.criteria ?? []).filter((c) => c.min !== null || c.max !== null).length
    : null

  const optionalActive = activeColumns.filter(
    (k) => !COLUMNS.find((c) => c.key === k && c.category === 'identity')
  ).length

  const displayCount = criteriaCount ?? optionalActive

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex items-center justify-center gap-1.5 border transition-colors',
          iconOnly
            ? 'w-9 h-9 rounded-lg'
            : 'px-3 py-1.5 rounded text-xs font-medium',
          open
            ? 'border-[#8f93ff]/50 text-[#8f93ff] bg-[#8f93ff]/10'
            : 'border-[#27272a] bg-[#1d1d1f] text-white/60 hover:text-[#d5d5db]'
        )}
      >
        <Columns3 className="w-4 h-4" />
        {!iconOnly && (
          <>
            <span className="text-xs font-medium">Kolumner</span>
            <span className="text-[10px] bg-[#8f93ff]/20 text-[#8f93ff] px-1.5 py-0.5 rounded-full">
              {displayCount}
            </span>
          </>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 w-72 rounded-lg border border-[#27272a] shadow-2xl z-50 overflow-hidden"
          style={{ background: '#1d1d1f' }}>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#27272a]">
            <span className="text-xs font-semibold text-white/80">Visible Columns</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveColumns(DEFAULT_COLUMNS)}
                className="text-[10px] text-[#8f93ff] hover:underline"
              >
                Reset defaults
              </button>
              <button onClick={() => setOpen(false)}>
                <X className="w-3.5 h-3.5 text-white/40 hover:text-[#d5d5db]" />
              </button>
            </div>
          </div>

          {/* Categories */}
          <div className="overflow-y-auto max-h-[480px]">
            {OPTIONAL_CATEGORIES.map((cat) => {
              const cols = COLUMNS.filter((c) => c.category === cat)
              return (
                <div key={cat} className="border-b border-[#27272a] last:border-0">
                  <div className="px-4 py-2 text-[10px] font-semibold text-white/30 uppercase tracking-wider">
                    {CATEGORY_LABELS[cat]}
                  </div>
                  {cols.map((col) => {
                    const isIdentity = col.category === 'identity'
                    const checked = activeColumns.includes(col.key as string)
                    return (
                      <label
                        key={col.key}
                        className={cn(
                          'flex items-center gap-3 px-4 py-2 cursor-pointer transition-colors',
                          isIdentity ? 'opacity-40 cursor-not-allowed' : 'hover:bg-white/[0.04]'
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={isIdentity}
                          onChange={() => !isIdentity && toggleColumn(col.key as string)}
                          className="accent-[#8f93ff] w-3.5 h-3.5 rounded"
                        />
                        <span className={cn(
                          'text-xs',
                          checked && !isIdentity ? 'text-[#d5d5db]' : 'text-white/50'
                        )}>
                          {col.label}
                        </span>
                        {col.isDefault && (
                          <span className="ml-auto text-[9px] text-white/20">default</span>
                        )}
                      </label>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
