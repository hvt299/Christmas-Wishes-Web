'use client'

// components/games/snowflake/SnowflakeStatsBar.tsx
// Dải 3 ô thống kê gọn, nằm trong thẻ cha của trang Săn Bông Tuyết
import { Snowflake, Trophy, Sparkles } from 'lucide-react'

interface Props {
  today: number
  record: number
  season: number
  multiplier: number
}

const fmt = (n: number) => n.toLocaleString('vi-VN')

export function SnowflakeStatsBar({ today, record, season, multiplier }: Props) {
  const items = [
    {
      label: 'Hôm nay',
      value: `${today > 0 ? '+' : ''}${fmt(today)}`,
      Icon: Snowflake,
      iconBox: 'border-sky-300/20 bg-sky-400/10 text-sky-200',
      valueClass: 'text-sky-200',
    },
    {
      label: 'Kỷ lục',
      value: fmt(record),
      Icon: Trophy,
      iconBox: 'border-amber-300/20 bg-amber-400/10 text-amber-300',
      valueClass: 'text-amber-200',
    },
    {
      label: 'Tổng mùa',
      value: fmt(season),
      Icon: Sparkles,
      iconBox: 'border-green-300/20 bg-green-400/10 text-green-300',
      valueClass: 'text-green-200',
    },
  ]

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        {items.map(({ label, value, Icon, iconBox, valueClass }) => (
          <div
            key={label}
            className="flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-black/25 px-2 py-1.5 sm:gap-2.5 sm:px-3 sm:py-2"
          >
            <div className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border sm:flex ${iconBox}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 text-center sm:text-left">
              <p className="truncate text-[10px] leading-tight text-white/50 sm:text-xs">{label}</p>
              <p className={`truncate font-serif text-sm font-bold tabular-nums sm:text-base ${valueClass}`}>
                {value} <span className="text-[11px]">❄️</span>
              </p>
            </div>
          </div>
        ))}
      </div>

      {multiplier > 1 && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-yellow-400/30 bg-linear-to-r from-yellow-500/10 via-amber-400/20 to-yellow-500/10 py-1.5 text-xs font-bold text-yellow-300">
          <Sparkles className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: '4s' }} />
          <span>Sự kiện đặc biệt: điểm hôm nay nhân ×{multiplier}!</span>
        </div>
      )}
    </div>
  )
}