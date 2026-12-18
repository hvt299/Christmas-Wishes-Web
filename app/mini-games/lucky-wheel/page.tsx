'use client'

// app/mini-games/lucky-wheel/page.tsx — Vòng Quay May Mắn Giáng Sinh (một thẻ cha, gọn)
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Gamepad2, History, RotateCw, Crown, Gift, AlertCircle, Volume2, VolumeX, BookOpen } from 'lucide-react'
import { GameHeader } from '@/components/games/GameHeader'
import { GameFooter } from '@/components/games/GameFooter'
import { ChristmasAmbientBackground } from '@/components/games/ChristmasAmbientBackground'
import { GameResultModal } from '@/components/games/GameResultModal'
import { GameRulesModal } from '@/components/games/GameRulesModal'
import { WheelSpinner } from '@/components/games/lucky-wheel/WheelSpinner'
import { LedgerList } from '@/components/games/LedgerList'
import { gamesApi } from '@/lib/games-api'
import { useGameStore } from '@/store/useGameStore'
import { useGameClock } from '@/hooks/useGameClock'
import { LUCKY_WHEEL_VIP_FEE, LUCKY_WHEEL_FREE, LUCKY_WHEEL_VIP, DEBUG_TEST_MODE, getHolidayDayMultiplier } from '@/constants/games'
import { soundEffects } from '@/lib/sound-effects'
import { saveLocalLedger } from '@/lib/local-ledger'
import type { GameStatus, LuckyWheelMode } from '@/types/games'

type Tab = 'play' | 'history'

const sectionClass =
  'rounded-3xl border border-amber-200/15 bg-[#071b16]/45 shadow-[0_20px_60px_rgba(0,0,0,0.3)] backdrop-blur-xl'

export default function LuckyWheelPage() {
  const [tab, setTab] = useState<Tab>('play')
  const [status, setStatus] = useState<GameStatus>('open')
  const [freeUsed, setFreeUsed] = useState(false)
  const [nyVipFreeAvailable, setNyVipFreeAvailable] = useState(false)
  const [isSpinning, setIsSpinning] = useState(false)
  const [resultIndex, setResultIndex] = useState<number | null>(null)
  const [pendingResult, setPendingResult] = useState<{
    value: number
    newBalance: number
    label: string
    fee?: number
  } | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [activeMode, setActiveMode] = useState<LuckyWheelMode>('free')
  const [error, setError] = useState('')
  const [isMuted, setIsMuted] = useState(false)
  const [showRulesModal, setShowRulesModal] = useState(false)

  const { snowflakes, setSnowflakes, addTransaction, setGameQuotas } = useGameStore()
  const { vnNow } = useGameClock()
  const holidayMult = getHolidayDayMultiplier(vnNow)
  const effectiveVipFee = nyVipFreeAvailable && !DEBUG_TEST_MODE ? 0 : LUCKY_WHEEL_VIP_FEE * holidayMult

  useEffect(() => {
    const init = async () => {
      try {
        const { data } = await gamesApi.getStatus()
        const lw = data.find((g) => g.game === 'lucky-wheel')
        if (lw) {
          setStatus(lw.status as GameStatus)
          setFreeUsed(lw.quotaUsed >= 1)
          setNyVipFreeAvailable(Boolean(lw.nyVipFreeAvailable))
          const qmap: Parameters<typeof setGameQuotas>[0] = {}
          for (const g of data) {
            qmap[g.game as keyof typeof qmap] = {
              used: g.quotaUsed,
              max: g.quotaMax,
              status: g.status as GameStatus,
            }
          }
          setGameQuotas(qmap)
        }
      } catch {
        /* noop */
      }
    }
    init()
  }, [setGameQuotas])

  const handleSpin = async () => {
    if (isSpinning) return
    setError('')
    setIsSpinning(true)
    setResultIndex(null)
    setShowResult(false)

    if (DEBUG_TEST_MODE) {
      const slots = activeMode === 'vip' ? LUCKY_WHEEL_VIP : LUCKY_WHEEL_FREE
      const mockIndex = Math.floor(Math.random() * slots.length)
      const chosen = slots[mockIndex]
      const wonValue = chosen.value * holidayMult
      const netGain = activeMode === 'vip' ? wonValue - LUCKY_WHEEL_VIP_FEE : wonValue
      const simulatedBal = Math.max(0, (snowflakes || 200) + netGain)

      setTimeout(() => {
        setResultIndex(mockIndex)
        setPendingResult({
          value: wonValue,
          newBalance: simulatedBal,
          label: wonValue === 0 ? 'Trắng tay · Chúc may mắn lần sau' : `+${wonValue} ❄️`,
        })
        setSnowflakes(simulatedBal)
        addTransaction(netGain)
        saveLocalLedger('lucky-wheel', netGain, simulatedBal)
      }, 500)
      return
    }

    try {
      const { data } = await gamesApi.luckyWheelSpin(activeMode)
      const actualFee = data.fee ?? effectiveVipFee
      setResultIndex(data.resultIndex)
      setPendingResult({
        value: data.value,
        newBalance: data.newBalance,
        label: data.label,
        fee: actualFee,
      })
      setSnowflakes(data.newBalance)
      const wheelGain = activeMode === 'vip' ? data.value - actualFee : data.value
      addTransaction(wheelGain)
      saveLocalLedger('lucky-wheel', wheelGain, data.newBalance)
      if (activeMode === 'free') setFreeUsed(true)
      if (data.isNewYearBonus) setNyVipFreeAvailable(false)
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } }
      setError(e?.response?.data?.message ?? 'Lỗi khi quay. Vui lòng thử lại!')
      setIsSpinning(false)
    }
  }

  const handleAnimEnd = useCallback(() => {
    setIsSpinning(false)
    setShowResult(true)
  }, [])

  const canSpinFree = DEBUG_TEST_MODE ? true : (!freeUsed && status === 'open')
  const canSpinVip = DEBUG_TEST_MODE
    ? true
    : snowflakes >= effectiveVipFee && (status === 'open' || status === 'quota_reached')
  const vipShortage = Math.max(0, effectiveVipFee - snowflakes)

  return (
    <main className="relative flex min-h-screen flex-col overflow-x-hidden bg-red-950 font-sans text-white selection:bg-yellow-400 selection:text-red-950">
      <ChristmasAmbientBackground />

      <GameHeader
        backHref="/mini-games"
        backLabel="Sảnh trò chơi"
      />

      <div className="relative mx-auto w-full max-w-7xl grow px-3 pb-6 pt-20 sm:px-6 sm:pt-24 lg:pt-20">
        {DEBUG_TEST_MODE && (
          <p className="mx-auto mb-3 max-w-lg rounded-full border border-yellow-400/40 bg-yellow-500/10 px-4 py-1.5 text-center text-xs text-yellow-200">
            🛠️ DEBUG_TEST_MODE đang bật · quay thử không giới hạn · đặt <code className="text-yellow-300">false</code> trong constants/games.ts để tắt
          </p>
        )}

        {/* THẺ CHA DUY NHẤT */}
        <section className={`${sectionClass} relative mx-auto w-full max-w-lg overflow-hidden`}>
          <div className="h-1.5 w-full bg-linear-to-r from-transparent via-yellow-400 to-transparent" />

          {/* Thanh tiêu đề + điều khiển */}
          <div className="flex flex-col items-center gap-2.5 border-b border-yellow-200/10 bg-black/20 px-4 py-3 sm:flex-row sm:justify-between">
            <div className="text-center sm:text-left">
              <h1 className="font-serif text-lg font-black text-yellow-300 drop-shadow-md sm:text-xl">
                Vòng Quay May Mắn
              </h1>
              <p className="mt-0.5 hidden text-xs text-red-100/70 sm:block">
                Quay bánh xe Giáng Sinh, rinh bông tuyết mỗi ngày!
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="inline-flex max-w-full flex-wrap rounded-xl border border-amber-200/20 bg-black/40 p-0.5">
                <button
                  type="button"
                  onClick={() => setTab('play')}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${tab === 'play'
                    ? 'border border-amber-200/40 bg-linear-to-r from-amber-400 to-yellow-300 text-[#35150e] shadow-md'
                    : 'text-amber-100/70 hover:text-white'
                    }`}
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Quay thưởng</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('history')}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${tab === 'history'
                    ? 'border border-amber-200/40 bg-linear-to-r from-amber-400 to-yellow-300 text-[#35150e] shadow-md'
                    : 'text-amber-100/70 hover:text-white'
                    }`}
                >
                  <History className="h-3.5 w-3.5" />
                  <span>Lịch sử</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsMuted(soundEffects.toggleMute())}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-amber-200/20 bg-black/40 text-amber-200 transition hover:bg-black/60"
                title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              >
                {isMuted ? <VolumeX className="h-4 w-4 text-red-300" /> : <Volume2 className="h-4 w-4 text-yellow-300" />}
              </button>

              <button
                type="button"
                onClick={() => setShowRulesModal(true)}
                className="flex min-h-8 items-center gap-1.5 rounded-lg border border-yellow-400/35 bg-yellow-950/40 px-3 text-xs font-semibold text-yellow-200 transition hover:bg-yellow-900/50"
                title="Xem luật chơi & tỷ lệ thưởng"
              >
                <BookOpen className="h-3.5 w-3.5 text-yellow-300" />
                <span>Luật chơi</span>
              </button>
            </div>
          </div>

          {/* Nội dung */}
          <div className="p-3 text-center sm:p-4">
            {tab === 'play' ? (
              <div>
                {holidayMult > 1 && (
                  <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full border border-yellow-400/40 bg-yellow-400/15 px-3 py-0.5 text-[11px] font-bold text-yellow-300">
                    ✨ Hôm nay nhân ×{holidayMult} phần thưởng
                  </div>
                )}

                {/* Chọn chế độ */}
                <div className="block">
                  <div className="mb-3 inline-flex rounded-full border border-white/10 bg-black/40 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        soundEffects.playClick()
                        setActiveMode('free')
                      }}
                      disabled={isSpinning}
                      className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed sm:text-sm ${activeMode === 'free'
                        ? 'border border-yellow-400/50 bg-linear-to-r from-amber-400 to-yellow-300 text-red-950 shadow-md'
                        : 'text-white/60 hover:text-white'
                        }`}
                    >
                      <Gift className="h-3.5 w-3.5" />
                      <span>Miễn Phí</span>
                      <span className="text-[10px] opacity-75">
                        ({freeUsed && !DEBUG_TEST_MODE ? 'Đã quay' : 'Free'})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEffects.playClick()
                        setActiveMode('vip')
                      }}
                      disabled={isSpinning}
                      className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed sm:text-sm ${activeMode === 'vip'
                        ? 'border border-yellow-400/50 bg-linear-to-r from-yellow-500 to-amber-400 text-red-950 shadow-md'
                        : 'text-white/60 hover:text-white'
                        }`}
                    >
                      <Crown className="h-3.5 w-3.5" />
                      <span>Vòng VIP</span>
                      <span className="rounded-full bg-yellow-200/90 px-1.5 text-[10px] font-black text-amber-900">
                        {effectiveVipFee === 0 ? 'Free Tân Niên' : `${effectiveVipFee}❄️`}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Vòng quay */}
                <div className="flex justify-center py-1">
                  <WheelSpinner
                    mode={activeMode}
                    isSpinning={isSpinning}
                    resultIndex={resultIndex}
                    onAnimEnd={handleAnimEnd}
                  />
                </div>

                {error && (
                  <div className="mx-auto mt-3 flex max-w-sm items-center justify-center gap-2 rounded-2xl border border-red-300/30 bg-red-950/70 p-2 text-center text-xs text-red-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-300" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Nút quay */}
                <div className="mt-3 flex flex-col items-center justify-center gap-1.5">
                  {activeMode === 'free' ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEffects.playClick()
                        handleSpin()
                      }}
                      disabled={!canSpinFree || isSpinning}
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-green-300/50 bg-linear-to-r from-green-700 to-green-600 px-8 py-2.5 text-sm font-bold text-white shadow-xl transition hover:scale-105 hover:from-green-600 hover:to-green-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-300 disabled:cursor-not-allowed disabled:opacity-40 sm:text-base"
                    >
                      <RotateCw className={`h-4 w-4 ${isSpinning ? 'animate-spin' : ''}`} />
                      <span>{freeUsed && !DEBUG_TEST_MODE ? 'Đã quay hôm nay' : 'Quay Miễn Phí Ngay'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundEffects.playClick()
                        handleSpin()
                      }}
                      disabled={!canSpinVip || isSpinning}
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-yellow-400/50 bg-linear-to-r from-yellow-500 to-amber-400 px-8 py-2.5 text-sm font-bold text-red-950 shadow-xl transition hover:scale-105 hover:from-yellow-400 hover:to-yellow-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 disabled:cursor-not-allowed disabled:opacity-40 sm:text-base"
                    >
                      <Crown className="h-4 w-4" />
                      <span>
                        {!canSpinVip && !DEBUG_TEST_MODE
                          ? `Thiếu ${vipShortage} ❄️ để quay VIP`
                          : effectiveVipFee === 0
                          ? '🎁 Quay VIP Miễn Phí (Lì xì Tân Niên)'
                          : `Quay VIP · Trừ ${effectiveVipFee} ❄️`}
                      </span>
                    </button>
                  )}
                  {activeMode === 'vip' && !canSpinVip && !DEBUG_TEST_MODE && (
                    <p className="text-xs text-amber-200/80">
                      Bạn cần thêm <strong>{vipShortage} ❄️</strong> ·{' '}
                      <Link href="/mini-games" className="underline text-yellow-300 hover:text-yellow-200">
                        Chơi game miễn phí kiếm tuyết
                      </Link>
                    </p>
                  )}
                  <span className="text-[11px] text-white/45">
                    {activeMode === 'free'
                      ? 'Làm mới vào 00:00 GMT+7 mỗi ngày'
                      : nyVipFreeAvailable
                      ? '🧧 Ưu đãi 26–31/12: Tặng 1 lượt VIP miễn phí mỗi ngày!'
                      : 'Cơ hội nhận tới 500 bông tuyết · Không giới hạn lượt'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-left">
                <p className="mb-3 text-xs text-red-100/60">
                  Danh sách những lần quay Free và VIP của bạn.
                </p>
                <div className="max-h-[calc(100dvh-16rem)] min-h-64 overflow-y-auto pr-1">
                  <LedgerList game="lucky-wheel" />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {pendingResult && (
        <GameResultModal
          isOpen={showResult}
          score={
            activeMode === 'vip' ? pendingResult.value - (pendingResult.fee ?? effectiveVipFee) : pendingResult.value
          }
          newBalance={pendingResult.newBalance}
          isRecord={pendingResult.value >= 100}
          recordLabel="🌟 GIẢI THƯỞNG LỚN TỪ VÒNG QUAY!"
          extra={
            <p className="text-center text-sm font-semibold text-yellow-200">
              {pendingResult.label}
            </p>
          }
          onClose={() => {
            setShowResult(false)
            setPendingResult(null)
          }}
          onPlayAgain={
            canSpinVip && activeMode === 'vip'
              ? () => {
                setShowResult(false)
                setPendingResult(null)
                handleSpin()
              }
              : undefined
          }
          playAgainLabel={`Quay tiếp (${LUCKY_WHEEL_VIP_FEE * holidayMult} ❄️)`}
        />
      )}

      <GameRulesModal
        isOpen={showRulesModal}
        defaultGame="lucky-wheel"
        onClose={() => setShowRulesModal(false)}
      />

      <GameFooter />
    </main>
  )
}