'use client'
import { useScreenerStore } from '@/lib/stores/screener-store'
import { MarketFilter } from '@/lib/types'
import { omxsStocks } from '@/lib/data/omxs-data'
import { nasdaqStocks } from '@/lib/data/nasdaq-data'
import { cn } from '@/lib/utils'

const tabs: { value: MarketFilter; label: string; count: number }[] = [
  { value: 'all', label: 'All', count: omxsStocks.length + nasdaqStocks.length },
  { value: 'OMXS', label: 'OMXS', count: omxsStocks.length },
  { value: 'Nasdaq 100', label: 'Nasdaq 100', count: nasdaqStocks.length },
]

export default function MarketTabs() {
  const { market, setMarket } = useScreenerStore()

  return (
    <div className="flex items-center gap-1 bg-white/[0.04] rounded-md p-0.5">
      {tabs.map(({ value, label, count }) => (
        <button
          key={value}
          onClick={() => setMarket(value)}
          className={cn(
            'px-3 py-1.5 rounded text-xs font-medium transition-all',
            market === value
              ? 'bg-[#8f93ff] text-[#d5d5db] shadow'
              : 'text-white/50 hover:text-[#d5d5db]'
          )}
        >
          {label}
          <span className={cn(
            'ml-1.5 text-[10px]',
            market === value ? 'text-white/70' : 'text-white/30'
          )}>
            {count}
          </span>
        </button>
      ))}
    </div>
  )
}
