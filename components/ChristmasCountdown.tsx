'use client'

import { useState, useEffect, useRef } from 'react'
import { Clock, Sparkles } from 'lucide-react'
import { checkChristmasState, ChristmasState, getChristmasUnlockTimestamp } from '@/utils/christmasHelper'

interface ChristmasCountdownProps {
  onChristmasArrived?: () => void
}

export default function ChristmasCountdown({ onChristmasArrived }: ChristmasCountdownProps) {
  const [christmasState, setChristmasState] = useState<ChristmasState | null>(null)
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 })
  const [isClient, setIsClient] = useState(false)
  const hasNotifiedRef = useRef(false)
  const onChristmasArrivedRef = useRef(onChristmasArrived)

  useEffect(() => {
    onChristmasArrivedRef.current = onChristmasArrived
  }, [onChristmasArrived])

  useEffect(() => {
    setIsClient(true)

    const updateCountdown = () => {
      const preview =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('preview')
          : null

      const rawState = checkChristmasState()
      const currentState: ChristmasState =
        preview === 'countdown'
          ? {
              ...rawState,
              isChristmasSeason: false,
              targetDate: rawState.isChristmasSeason
                ? getChristmasUnlockTimestamp(rawState.currentYear + 1)
                : rawState.targetDate,
            }
          : preview === 'christmas'
            ? { ...rawState, isChristmasSeason: true }
            : rawState

      setChristmasState(currentState)

      if (currentState.isChristmasSeason) {
        if (!hasNotifiedRef.current) {
          hasNotifiedRef.current = true
          onChristmasArrivedRef.current?.()
        }
        return
      }

      hasNotifiedRef.current = false
      const now = Date.now()
      const diff = currentState.targetDate - now

      if (diff > 0) {
        setTimeLeft({
          days: Math.floor(diff / (1000 * 60 * 60 * 24)),
          hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((diff / 1000 / 60) % 60),
          seconds: Math.floor((diff / 1000) % 60)
        })
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 })
      }
    }

    updateCountdown()
    const timer = setInterval(updateCountdown, 500)

    return () => clearInterval(timer)
  }, [])

  if (!isClient || !christmasState) return null

  if (christmasState.isChristmasSeason) {
    return null
  }

  const countdownItems = [
    { label: 'Ngày', value: timeLeft.days },
    { label: 'Giờ', value: timeLeft.hours },
    { label: 'Phút', value: timeLeft.minutes },
    { label: 'Giây', value: timeLeft.seconds }
  ]

  return (
    <div className="flex flex-col items-center gap-2.5 sm:gap-3">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-yellow-200/90 sm:text-sm">
        <Clock className="h-4 w-4 animate-pulse text-yellow-300" />
        <span>Sắp đến Giáng Sinh rồi</span>
        <Sparkles className="h-3.5 w-3.5 text-yellow-300/80" />
      </div>

      <div className="flex w-full justify-center gap-2 sm:gap-3 md:gap-4">
        {countdownItems.map(({ label, value }) => (
          <div key={label} className="group min-w-0 flex-1 max-w-20 rounded-xl sm:rounded-2xl border border-yellow-300/25 bg-linear-to-b from-red-900/75 to-red-950/85 p-2.5 text-center shadow-[0_4px_15px_rgba(0,0,0,0.15)] backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-yellow-300/50 hover:shadow-[0_6px_20px_rgba(234,179,8,0.12)] sm:max-w-22 sm:p-3">
            <div className="font-mono text-2xl font-bold tabular-nums text-yellow-50 drop-shadow-sm sm:text-3xl">
              {value.toString().padStart(2, '0')}
            </div>
            <div className="mt-1 text-xs font-medium tracking-wide text-yellow-200/75 sm:text-xs">{label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}