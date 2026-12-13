'use client'

// components/games/snowflake/SnowflakeClosedState.tsx
// Hiển thị trạng thái đóng / chưa mở / hết lượt — cùng khung "màn hình game" với khu chơi
import { useGameClock } from '@/hooks/useGameClock'
import { Lock, Clock, PackageCheck, Sparkles } from 'lucide-react'

type State = 'coming_soon' | 'closed' | 'quota_reached'

interface Props {
  state: State
}

const TARGET_YEAR = new Date().getFullYear()

function getCountdownToOpen(): string {
  const now = new Date()
  const target = new Date(`${TARGET_YEAR}-12-01T00:00:00+07:00`)
  const diff = Math.max(0, target.getTime() - now.getTime())
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor((diff % 86400000) / 3600000)
  return days > 0 ? `${days} ngày ${hours} giờ` : `${hours} giờ`
}

const screenClass =
  'relative flex min-h-[19rem] w-full flex-col items-center justify-center overflow-hidden rounded-3xl border border-sky-300/30 bg-linear-to-b from-[#0c2438] via-[#0a1d2e] to-[#071624] px-5 py-6 text-center shadow-[0_10px_35px_rgba(0,0,0,0.5)] sm:aspect-[480/380] sm:min-h-0'

export function SnowflakeClosedState({ state }: Props) {
  const { countdownToMidnight } = useGameClock()

  return (
    <div className={screenClass}>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-sky-100/20 to-transparent" />
      <span className="pointer-events-none absolute left-[10%] top-[14%] text-2xl opacity-20">❄️</span>
      <span className="pointer-events-none absolute right-[12%] top-[22%] text-3xl opacity-15">❄️</span>

      <div className="relative z-10 flex flex-col items-center">
        <div className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-yellow-400/30 bg-yellow-400/10 shadow-[0_0_30px_rgba(234,179,8,0.1)] sm:h-20 sm:w-20">
          {state === 'coming_soon' && <Lock className="h-8 w-8 text-yellow-300/80 sm:h-10 sm:w-10" />}
          {state === 'closed' && <PackageCheck className="h-8 w-8 text-amber-300/80 sm:h-10 sm:w-10" />}
          {state === 'quota_reached' && <Clock className="h-8 w-8 text-sky-300/80 sm:h-10 sm:w-10" />}
          <Sparkles className="absolute -right-1 -top-1 h-5 w-5 text-yellow-200/70" />
        </div>

        {state === 'coming_soon' && (
          <>
            <h3 className="font-serif text-xl font-bold text-yellow-200 sm:text-2xl">
              Mùa Săn Tuyết Sắp Khởi Động
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-red-100/70 sm:text-sm">
              Cổng săn tuyết mở từ <span className="font-bold text-yellow-300">01/12</span> đến hết ngày{' '}
              <span className="font-bold text-yellow-300">25/12</span>.
            </p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-green-300/30 bg-black/40 px-4 py-1.5 text-xs text-green-200 sm:text-sm">
              <Clock className="h-4 w-4 text-green-300" />
              <span>
                Còn <span className="font-bold tabular-nums">{getCountdownToOpen()}</span>
              </span>
            </div>
          </>
        )}

        {state === 'closed' && (
          <>
            <h3 className="font-serif text-xl font-bold text-yellow-200 sm:text-2xl">
              Mùa Săn Tuyết Đã Khép Lại
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-red-100/70 sm:text-sm">
              Sự kiện đã kết thúc vào 00:00 ngày 26/12. Bạn vẫn có thể xem lại lịch sử nhận thưởng và
              tham gia các trò chơi khác tại Sảnh Mini Games!
            </p>
          </>
        )}

        {state === 'quota_reached' && (
          <>
            <h3 className="font-serif text-xl font-bold text-yellow-200 sm:text-2xl">
              Bạn Đã Dùng Hết Lượt Hôm Nay
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-red-100/70 sm:text-sm">
              Mỗi ngày bạn có 1 lượt hứng tuyết miễn phí. Lượt mới sẽ được làm mới sau:
            </p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-yellow-400/30 bg-black/40 px-5 py-1.5">
              <Clock className="h-4 w-4 animate-pulse text-yellow-300" />
              <span className="font-serif text-base font-bold tabular-nums text-yellow-300 sm:text-lg">
                {countdownToMidnight}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}