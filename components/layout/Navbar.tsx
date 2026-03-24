'use client'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { useScreenerStore } from '@/lib/stores/screener-store'

export default function Navbar() {
  const { openModal } = useScreenerStore()

  return (
    <header className="flex items-center gap-2 md:gap-3 px-4 h-16 border-b border-[#27272a] bg-[#050505] w-full">

      {/* Logo — visible on mobile only (sidebar handles desktop) */}
      <Link href="/" className="md:hidden flex items-center select-none shrink-0 mr-1">
        <span className="text-[20px] font-black tracking-[-0.03em] text-[#d5d5db]">
          SAVR
        </span>
      </Link>

      {/* 1. OMXS30 — hidden on mobile */}
      <button className="hidden md:flex shrink-0 px-3 h-9 rounded-xl flex-col items-start justify-center min-w-[90px]">
        <span className="text-[11px] text-[#d5d5db] flex items-center gap-1">🇸🇪 OMXS30</span>
        <span className="text-xs font-bold text-[#f04040]">-1,45%</span>
      </button>

      {/* 2. NASDAQ — hidden on mobile */}
      <button className="hidden md:flex shrink-0 px-3 h-9 rounded-xl flex-col items-start justify-center min-w-[90px]">
        <span className="text-[11px] text-[#d5d5db] flex items-center gap-1">🇺🇸 NASDAQ</span>
        <span className="text-xs font-bold text-[#f04040]">-0,93%</span>
      </button>

      {/* 3. Search — takes all remaining space */}
      <button
        onClick={() => openModal('sök')}
        className="flex-1 h-[44px] md:h-[38px] px-4 rounded-full bg-[#1d1d1f] border border-[#27272a] grid grid-cols-[1fr_auto_1fr] items-center cursor-pointer group"
      >
        <div className="col-start-2 flex items-center gap-2">
          <Search className="w-4 h-4 text-[#d5d5db]" />
          <span className="text-sm text-[#d5d5db]">Sök efter värdepapper</span>
        </div>
        <span className="col-start-3 hidden md:flex justify-end items-center gap-1 invisible group-hover:visible">
          <kbd className="text-[11px] px-1.5 py-0.5 rounded border border-[#27272a] text-[#d5d5db]">ctrl</kbd>
          <kbd className="text-[11px] px-1.5 py-0.5 rounded border border-[#27272a] text-[#d5d5db]">K</kbd>
        </span>
      </button>

      {/* 4. Ordrar — hidden on mobile */}
      <button className="hidden md:flex shrink-0 px-3 h-9 rounded-xl bg-[#1d1d1f] border border-[#27272a] text-sm text-[#d5d5db] items-center gap-1.5">
        Ordrar
        <span className="text-xs text-[#d5d5db]">0</span>
      </button>

      {/* 5. Sätt in pengar — hidden on mobile */}
      <button className="hidden md:flex items-center shrink-0 px-3 h-9 rounded-xl bg-[#1d1d1f] border border-[#27272a] text-sm text-[#d5d5db] hover:text-[#d5d5db] transition-colors">
        Sätt in pengar
      </button>

      {/* 6. Avatar */}
      <button className="shrink-0 w-10 h-10 md:w-9 md:h-9 rounded-full bg-[#1d1d1f] border border-[#27272a] flex items-center justify-center text-[11px] font-bold text-[#d5d5db] hover:opacity-80 transition-opacity">
        AA
      </button>

    </header>
  )
}
