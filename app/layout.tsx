import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Navbar from '@/components/layout/Navbar'
import Sidebar from '@/components/layout/Sidebar'
import BottomNav from '@/components/layout/BottomNav'
import SearchModal from '@/components/search/SearchModal'

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' })

export const metadata: Metadata = {
  title: 'SAVR Screener',
  description: 'Stock screener for OMXS and Nasdaq 100',
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`dark ${inter.variable}`}>
      <body className="antialiased font-sans overflow-hidden" style={{ background: '#050505', height: '100dvh' }}>
        {/*
          Split-header layout (matching SAVR):
          ┌──────────────┬──────────────────────────────────┐
          │  SAVR logo   │  tickers · search · actions      │  ← h-16 row
          ├──────────────┼──────────────────────────────────┤
          │  Sidebar nav │  page content                    │
          └──────────────┴──────────────────────────────────┘
        */}
        <div className="flex h-full overflow-hidden">
          {/* Left: Sidebar — owns logo at top */}
          <Sidebar />

          {/* Right: header + content column */}
          <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
            <Navbar />
            <main className="flex-1 min-h-0 overflow-hidden">
              {children}
            </main>
          </div>
        </div>

        <SearchModal />
        <BottomNav />
      </body>
    </html>
  )
}
