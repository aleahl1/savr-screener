'use client'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import StrategyList from '@/components/strategy/StrategyList'
import { useStrategyStore } from '@/lib/stores/strategy-store'

export default function StrategyPage() {
  const { strategies } = useStrategyStore()

  return (
    <div className="min-h-full px-4 md:px-6 py-8 pb-20 md:pb-8" style={{ background: '#050505' }}>
      {/* Page header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-lg font-semibold text-[#d5d5db]">Strategies</h1>
          <p className="text-xs text-white/35 mt-0.5">
            {strategies.length > 0
              ? `${strategies.length} saved strategy${strategies.length !== 1 ? 'ies' : ''}`
              : 'Save filter configurations from the screener'}
          </p>
        </div>

        <Link
          href="/screener"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#8f93ff]/10 hover:bg-[#8f93ff]/20 text-[#8f93ff] text-xs font-medium border border-[#8f93ff]/20 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          New from Screener
        </Link>
      </div>

      <StrategyList />
    </div>
  )
}
