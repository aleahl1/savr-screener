'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Trash2, ExternalLink, SlidersHorizontal, Bell, BellOff, Lock } from 'lucide-react'
import { Strategy } from '@/lib/types'
import { useStrategyStore } from '@/lib/stores/strategy-store'
import { useScreenerStore } from '@/lib/stores/screener-store'
import { cn } from '@/lib/utils'
import { omxsStocks } from '@/lib/data/omxs-data'
import { nasdaqStocks } from '@/lib/data/nasdaq-data'
import { Stock } from '@/lib/types'

const allStocks = [...omxsStocks, ...nasdaqStocks]

const MARKET_BADGE: Record<string, string> = {
  all: 'bg-white/10 text-white/50',
  OMXS: 'bg-sky-500/15 text-sky-400',
  'Nasdaq 100': 'bg-violet-500/15 text-violet-400',
}

const MARKET_LABEL: Record<string, string> = {
  all: 'Alla',
  OMXS: 'OMXS',
  'Nasdaq 100': 'Nasdaq 100',
}

function countMatching(strategy: Strategy): number {
  const source =
    strategy.market === 'OMXS'
      ? omxsStocks
      : strategy.market === 'Nasdaq 100'
      ? nasdaqStocks
      : allStocks

  return source.filter((stock) => {
    for (const [key, range] of Object.entries(strategy.filters)) {
      const val = stock[key as keyof Stock] as number | null
      if (val === null) return false
      if (range.min !== null && val < range.min) return false
      if (range.max !== null && val > range.max) return false
    }
    return true
  }).length
}

interface Props {
  strategy: Strategy
}

export default function StrategyCard({ strategy }: Props) {
  const { deleteStrategy, toggleNotification } = useStrategyStore()
  const { loadFromStrategy } = useScreenerStore()
  const router = useRouter()

  const filterCount = Object.keys(strategy.filters).length
  const matchCount = countMatching(strategy)
  const isPreset = strategy.isPreset ?? false
  const date = new Date(strategy.createdAt).toLocaleDateString('en-SE', {
    year: 'numeric', month: 'short', day: 'numeric',
  })

  function handleLoad() {
    loadFromStrategy(strategy.filters, strategy.activeColumns, strategy.market)
    router.push('/screener')
  }

  return (
    <div className="rounded-lg border border-[#27272a] p-4 transition-all hover:border-[#27272a] hover:shadow-lg hover:shadow-black/20"
      style={{ background: '#1d1d1f' }}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            {isPreset && (
              <Lock className="w-3 h-3 text-[#8f93ff]/60 shrink-0" />
            )}
            <Link
              href={`/strategy/${strategy.id}`}
              className="text-sm font-semibold text-[#d5d5db] hover:text-[#8f93ff] transition-colors truncate"
            >
              {strategy.name}
            </Link>
          </div>
          {strategy.description && (
            <p className="text-[11px] text-white/35 leading-snug line-clamp-2 mb-1">
              {strategy.description}
            </p>
          )}
          <p className="text-[10px] text-white/25">{date}</p>
        </div>
        <span className={cn(
          'text-[10px] font-medium px-2 py-1 rounded-md shrink-0',
          MARKET_BADGE[strategy.market]
        )}>
          {MARKET_LABEL[strategy.market]}
        </span>
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-3 mb-3">
        <div className="flex items-center gap-1.5 text-xs text-white/40">
          <SlidersHorizontal className="w-3 h-3" />
          <span>{filterCount} kriterier</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-white/60">
          <span className="text-[#d5d5db]">{matchCount}</span>
          <span className="text-white/30">matchande</span>
        </div>
      </div>

      {/* Filter preview tags */}
      {filterCount > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {Object.keys(strategy.filters).slice(0, 4).map((key) => {
            const range = strategy.filters[key]
            const parts = [
              range.min !== null ? `≥${range.min}` : null,
              range.max !== null ? `≤${range.max}` : null,
            ].filter(Boolean).join(' ')
            return (
              <span key={key} className="text-[10px] bg-[#8f93ff]/10 text-[#8f93ff]/70 border border-[#8f93ff]/15 px-1.5 py-0.5 rounded">
                {key}: {parts}
              </span>
            )
          })}
          {filterCount > 4 && (
            <span className="text-[10px] text-white/20">+{filterCount - 4} till</span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleLoad}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#8f93ff]/10 hover:bg-[#8f93ff]/20 text-[#8f93ff] text-xs font-medium transition-colors border border-[#8f93ff]/20"
        >
          <ExternalLink className="w-3 h-3" />
          Screena
        </button>
        <Link
          href={`/strategy/${strategy.id}`}
          className="px-3 py-1.5 rounded bg-white/[0.05] hover:bg-white/[0.08] text-white/50 hover:text-[#d5d5db] text-xs transition-colors border border-[#27272a]"
        >
          Detaljer
        </Link>
        <button
          onClick={() => toggleNotification(strategy.id)}
          className={cn(
            'p-1.5 rounded border transition-colors',
            strategy.notificationEnabled
              ? 'bg-[#8f93ff]/10 border-[#8f93ff]/30 text-[#8f93ff]'
              : 'border-[#27272a] text-white/20 hover:text-white/60'
          )}
          title={strategy.notificationEnabled ? 'Avaktivera notiser' : 'Aktivera notiser'}
        >
          {strategy.notificationEnabled
            ? <Bell className="w-3.5 h-3.5" />
            : <BellOff className="w-3.5 h-3.5" />}
        </button>
        {!isPreset && (
          <button
            onClick={() => deleteStrategy(strategy.id)}
            className="p-1.5 rounded hover:bg-red-500/10 text-white/20 hover:text-red-400 transition-colors border border-[#27272a]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}
