'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Wallet, Bookmark, Compass, ChevronUp, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

const BG   = '#050505'
const CARD  = '#1d1d1f'
const BORDER = '#27272a'

export default function Sidebar() {
  const pathname = usePathname()
  const [innehavOpen, setInnehavOpen] = useState(true)
  const isHemActive = pathname === '/'

  return (
    <aside
      className="hidden md:flex flex-col shrink-0 border-r h-full"
      style={{ width: 'clamp(280px, 17vw, 320px)', background: BG, borderColor: BORDER }}
    >
      {/* ── Logo area — same h-16 as navbar ── */}
      <div className="flex items-center px-6 h-16 shrink-0">
        <Link href="/" className="flex items-center select-none">
          <span
            className="text-[22px] font-black tracking-[-0.04em] text-[#d5d5db]"
            style={{ letterSpacing: '-0.03em' }}
          >
            SAVR
          </span>
        </Link>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex flex-col gap-px pt-6 pb-4 px-3 flex-1">

        {/* Hem */}
        <Link
          href="/"
          className={cn(
            'flex items-center gap-3 px-4 py-2.5 rounded-xl text-[15px] font-medium transition-colors',
            isHemActive
              ? 'text-[#d5d5db]'
              : 'text-white/60 hover:text-[#d5d5db] hover:bg-white/[0.05]'
          )}
          style={isHemActive ? { background: CARD } : undefined}
        >
          <Home className={cn('w-5 h-5 shrink-0', isHemActive ? 'text-[#d5d5db]' : 'text-white/50')} />
          Hem
        </Link>

        {/* Innehav — expandable */}
        <div className="flex flex-col">
          <button
            onClick={() => setInnehavOpen((v) => !v)}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-[15px] font-medium text-white/60 hover:text-[#d5d5db] hover:bg-white/[0.05] transition-colors w-full text-left"
          >
            <Wallet className="w-5 h-5 shrink-0 text-white/50" />
            <span className="flex-1">Innehav</span>
            {innehavOpen
              ? <ChevronUp className="w-4 h-4 text-white/25" />
              : <ChevronDown className="w-4 h-4 text-white/25" />}
          </button>

          {/* ISK sub-item */}
          {innehavOpen && (
            <div className="px-1 pb-1">
              <div
                className="flex items-center justify-between px-4 py-2.5 rounded-xl hover:bg-white/[0.05] cursor-pointer transition-colors"
              >
                <div>
                  <div className="text-[13px] font-semibold text-[#d5d5db] leading-snug">ISK</div>
                  <div className="text-[13px] text-white/50 tabular-nums leading-snug">0 kr</div>
                </div>
                <div className="text-right">
                  <div className="text-[13px] font-medium text-[#d5d5db] tabular-nums leading-snug">0 kr</div>
                  <div className="text-[13px] font-medium tabular-nums leading-snug text-[#8f93ff]">
                    +17,01 %
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bevaka */}
        <button
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-[15px] font-medium text-white/60 hover:text-[#d5d5db] hover:bg-white/[0.05] transition-colors w-full"
        >
          <Bookmark className="w-5 h-5 shrink-0 text-white/50" />
          Bevaka
        </button>

        {/* Upptäck */}
        <button
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-[15px] font-medium text-white/60 hover:text-[#d5d5db] hover:bg-white/[0.05] transition-colors w-full"
        >
          <Compass className="w-5 h-5 shrink-0 text-white/50" />
          Upptäck
        </button>

      </nav>
    </aside>
  )
}
