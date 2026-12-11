'use client'

import { useEffect, useRef, useState } from 'react'
import { Clock3, LockKeyhole } from 'lucide-react'

export interface TreeCountdownProps {
    year: number
    isOwner?: boolean
    contentsUnlocked?: boolean
    isUnlocked?: boolean
    targetDate?: Date | null
    unlockTime?: Date | null
    currentTime?: number | null
    onUnlockTimeReached?: () => void
}

export default function TreeCountdown(props: TreeCountdownProps) {
    const { year, onUnlockTimeReached } = props
    const contentsUnlocked = Boolean(props.contentsUnlocked ?? props.isUnlocked)

    const targetTime = (props.unlockTime || props.targetDate)
        ? (props.unlockTime || props.targetDate)!.getTime()
        : new Date(`${year}-12-25T00:00:00+07:00`).getTime()

    const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null)
    const hasNotifiedRef = useRef(false)
    const onUnlockTimeReachedRef = useRef(onUnlockTimeReached)

    useEffect(() => {
        onUnlockTimeReachedRef.current = onUnlockTimeReached
    }, [onUnlockTimeReached])

    useEffect(() => {
        hasNotifiedRef.current = false

        const updateCountdown = () => {
            const now = props.currentTime ?? Date.now()
            const remaining = Math.max(0, Math.ceil((targetTime - now) / 1000))

            setRemainingSeconds(remaining)

            if (remaining === 0 && !contentsUnlocked && !hasNotifiedRef.current) {
                hasNotifiedRef.current = true
                onUnlockTimeReachedRef.current?.()
            }
        }

        updateCountdown()

        const intervalId = window.setInterval(updateCountdown, 1000)

        return () => window.clearInterval(intervalId)
    }, [targetTime, contentsUnlocked, props.currentTime])

    // Đã mở khóa: trang cha ẩn countdown, nên không render gì ở đây
    if (contentsUnlocked) return null

    const days = remainingSeconds === null ? '--' : Math.floor(remainingSeconds / 86400)
    const hours = remainingSeconds === null ? '--' : Math.floor((remainingSeconds % 86400) / 3600)
    const minutes = remainingSeconds === null ? '--' : Math.floor((remainingSeconds % 3600) / 60)
    const seconds = remainingSeconds === null ? '--' : remainingSeconds % 60

    const countdownItems = [
        { label: 'Ngày', value: days },
        { label: 'Giờ', value: hours },
        { label: 'Phút', value: minutes },
        { label: 'Giây', value: seconds },
    ]

    return (
        <section
            className="w-full rounded-2xl border border-yellow-200/10 bg-black/20 px-3 py-3 text-center text-amber-50"
            aria-label="Đếm ngược mở khóa quà Giáng Sinh"
        >
            {remainingSeconds === 0 ? (
                <div className="flex flex-col items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-300/30 bg-amber-400/10 text-amber-300">
                        <Clock3 size={20} aria-hidden="true" />
                    </span>
                    <p className="font-serif text-base font-bold text-yellow-200">ĐÃ ĐẾN THỜI ĐIỂM MỞ KHÓA</p>
                    <p className="text-xs leading-relaxed text-red-100/70">
                        {onUnlockTimeReached ? 'Đang đồng bộ trạng thái cây thông...' : 'Hãy tải lại cây để cập nhật quyền truy cập.'}
                    </p>
                </div>
            ) : (
                <div className="flex flex-col items-center gap-2.5 sm:gap-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-yellow-200/90 sm:text-sm">
                        <LockKeyhole className="h-4 w-4 text-yellow-300" aria-hidden="true" />
                        <span>Mở quà 00:00 · 25/12/{year} (GMT+7)</span>
                    </div>

                    {/* Ô số — đồng bộ style với ChristmasCountdown ở trang chủ */}
                    <div className="flex w-full justify-center gap-2 sm:gap-3 md:gap-4" aria-label="Thời gian còn lại">
                        {countdownItems.map(({ label, value }) => (
                            <div
                                key={label}
                                className="group min-w-0 flex-1 max-w-20 rounded-xl border border-yellow-300/25 bg-linear-to-b from-red-900/75 to-red-950/85 p-2.5 text-center shadow-[0_4px_15px_rgba(0,0,0,0.15)] backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-yellow-300/50 hover:shadow-[0_6px_20px_rgba(234,179,8,0.12)] sm:max-w-22 sm:p-3"
                            >
                                <div className="font-mono text-2xl font-bold tabular-nums text-yellow-50 drop-shadow-sm sm:text-3xl">
                                    {String(value).padStart(2, '0')}
                                </div>
                                <div className="mt-1 text-[10px] font-semibold tracking-wide text-yellow-200/75 sm:text-xs">{label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </section>
    )
}
