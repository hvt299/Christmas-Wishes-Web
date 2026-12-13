'use client'

// components/games/GameHeader.tsx
// Header chuẩn Giáng Sinh đồng nhất với my-trees: Logo, Nút quay lại, Số bông tuyết, Nút đăng xuất
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Snowflake, LogOut } from 'lucide-react'
import { SnowflakeBalance } from './SnowflakeBalance'
import { clearAuthData } from '@/utils/auth'

interface Props {
  backHref?: string
  backLabel?: string
}

export function GameHeader({
  backHref = '/mini-games',
  backLabel = 'Quay lại',
}: Props) {
  const router = useRouter()

  const handleLogout = () => {
    clearAuthData()
    router.replace('/login')
  }

  return (
    <header className="fixed left-0 top-0 z-50 w-full border-b border-yellow-400/20 bg-red-950/40 px-3 py-2 shadow-lg backdrop-blur-xl transition-all sm:px-4 sm:py-2.5 md:px-8 md:py-3">
      <nav className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 sm:gap-3">
        {/* Left: Branding */}
        <Link
          href="/"
          className="group flex min-w-0 shrink-0 items-center gap-1.5 font-serif text-lg font-bold text-yellow-400 drop-shadow-md transition hover:scale-105 hover:text-yellow-200 sm:gap-2 sm:text-xl md:text-2xl"
        >
          <Snowflake className="h-6 w-6 shrink-0 animate-spin text-yellow-300 md:h-7 md:w-7" style={{ animationDuration: '10s' }} />
          <span className="hidden sm:inline">Christmas Wishes</span>
        </Link>

        {/* Right: Actions, Balance & Logout */}
        <div className="flex min-w-0 items-center gap-1 rounded-full border border-yellow-400/30 bg-black/40 py-0.5 pl-1 pr-1.5 shadow-xl backdrop-blur-md sm:gap-2 sm:py-1 sm:pl-1.5 sm:pr-2">
          {/* Back button */}
          <Link
            href={backHref}
            title={backLabel}
            className="group flex min-w-0 items-center gap-1.5 rounded-full px-2 py-1 text-xs text-white/80 transition hover:bg-yellow-400/10 hover:text-yellow-200 sm:gap-2 sm:px-2.5 sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:-translate-x-1 sm:h-4 sm:w-4" />
            <span className="truncate max-w-28 sm:max-w-none">{backLabel}</span>
          </Link>

          <div className="h-4 w-px shrink-0 bg-yellow-400/20 sm:h-5" />

          {/* Snowflake balance */}
          <SnowflakeBalance />

          <div className="h-4 w-px shrink-0 bg-yellow-400/20 sm:h-5" />

          {/* Logout button */}
          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            aria-label="Đăng xuất"
            className="shrink-0 rounded-full p-1 text-white/60 transition hover:bg-red-900/40 hover:text-red-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-yellow-400 sm:p-1.5"
          >
            <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>
      </nav>
    </header>
  )
}
