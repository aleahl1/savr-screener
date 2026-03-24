'use client'
import Link from 'next/link'
import { BookMarked, Plus } from 'lucide-react'
import { useStrategyStore } from '@/lib/stores/strategy-store'
import StrategyCard from './StrategyCard'

export default function StrategyList() {
  const { strategies } = useStrategyStore()

  if (strategies.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 px-4 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#8f93ff]/10 border border-[#8f93ff]/20 flex items-center justify-center mb-4">
          <BookMarked className="w-5 h-5 text-[#8f93ff]/60" />
        </div>
        <h3 className="text-sm font-semibold text-white/70 mb-1">No strategies yet</h3>
        <p className="text-xs text-white/30 mb-5 max-w-xs">
          Save a filter configuration from the screener to reuse it later.
        </p>
        <Link
          href="/screener"
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#8f93ff]/10 hover:bg-[#8f93ff]/20 text-[#8f93ff] text-xs font-medium transition-colors border border-[#8f93ff]/20"
        >
          <Plus className="w-3.5 h-3.5" />
          Go to Screener
        </Link>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {strategies
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((strategy) => (
          <StrategyCard key={strategy.id} strategy={strategy} />
        ))}
    </div>
  )
}
