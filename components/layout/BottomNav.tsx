'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Wallet, Bookmark, Compass } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { icon: Home, label: 'Hem', href: '/' },
  { icon: Wallet, label: 'Innehav', href: '/innehav' },
  { icon: Bookmark, label: 'Bevaka', href: '/bevaka' },
  { icon: Compass, label: 'Upptäck', href: '/discover' },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 h-16 flex items-center justify-around z-30 border-t border-[#27272a]"
      style={{ background: '#1d1d1f' }}
    >
      {NAV_ITEMS.map(({ icon: Icon, label, href }) => {
        const isActive = pathname === href
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex flex-col items-center justify-center gap-1 flex-1 h-full min-h-[44px] transition-colors',
              isActive ? 'text-[#8f93ff]' : 'text-white/40 hover:text-white/70'
            )}
          >
            <Icon className="w-5 h-5" />
            <span className="text-xs">{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
