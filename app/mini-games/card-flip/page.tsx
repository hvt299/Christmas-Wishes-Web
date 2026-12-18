'use client'

// app/mini-games/card-flip/page.tsx — Lật thẻ Giáng Sinh (một thẻ cha, vừa khít màn hình)
import { useState, useEffect, useRef } from 'react'
import { Sparkles, Gamepad2, History, Loader2, Play, AlertCircle, Volume2, VolumeX, BookOpen } from 'lucide-react'
import { GameHeader } from '@/components/games/GameHeader'
import { GameFooter } from '@/components/games/GameFooter'
import { ChristmasAmbientBackground } from '@/components/games/ChristmasAmbientBackground'
import { GameResultModal } from '@/components/games/GameResultModal'
import { LedgerList } from '@/components/games/LedgerList'
import { CardFlipGrid, type CardState } from '@/components/games/card-flip/CardFlipGrid'
import { GameRulesModal } from '@/components/games/GameRulesModal'
import { gamesApi } from '@/lib/games-api'
import { useGameStore } from '@/store/useGameStore'
import { useGameClock } from '@/hooks/useGameClock'
import { DEBUG_TEST_MODE, getCardFlipDailyQuota, getCardFlipMilestone } from '@/constants/games'
import { soundEffects } from '@/lib/sound-effects'
import { saveLocalLedger } from '@/lib/local-ledger'
import type { GameStatus } from '@/types/games'

type Tab = 'play' | 'history'

const sectionClass =
  'rounded-3xl border border-amber-200/15 bg-[#071b16]/45 shadow-[0_20px_60px_rgba(0,0,0,0.3)] backdrop-blur-xl'

// Độ rộng thẻ tính theo chiều cao màn hình để lưới 4x4 luôn nằm gọn trong một màn hình desktop
const cardWidthClass = 'max-w-[clamp(24rem,calc(100dvh_-_17.5rem),36rem)]'

export default function CardFlipPage() {
  const [tab, setTab] = useState<Tab>('play')
  const [status, setStatus] = useState<GameStatus>('open')
  const [quotaUsed, setQuotaUsed] = useState(0)
  const [serverQuotaMax, setServerQuotaMax] = useState<number | null>(null)
  const [isMuted, setIsMuted] = useState(false)
  const [showRulesModal, setShowRulesModal] = useState(false)

  // Game state
  const [isPlaying, setIsPlaying] = useState(false)
  const [isStarting, setIsStarting] = useState(false)
  const [isFlipping, setIsFlipping] = useState(false)
  const [sessionId, setSessionId] = useState('')
  const [cards, setCards] = useState<CardState[]>([])
  const [isPreview, setIsPreview] = useState(false)
  const [previewSecLeft, setPreviewSecLeft] = useState(0)
  const [flipsLeft, setFlipsLeft] = useState(7)
  const [shieldActive, setShieldActive] = useState(true)
  const [targetCards, setTargetCards] = useState<string[]>([])
  const [targetsFound, setTargetsFound] = useState(0)
  const [rawScore, setRawScore] = useState(0)
  const [, setMilestone] = useState<any>(null)
  const [multiplier, setMultiplier] = useState(1)
  const [error, setError] = useState('')

  // Result
  const [result, setResult] = useState<{
    rawScore: number
    finalScore: number
    newBalance: number
    isPerfect: boolean
  } | null>(null)
  const [showResultModal, setShowResultModal] = useState(false)

  const { snowflakes, setSnowflakes, addTransaction, incrementQuota, setGameQuotas } = useGameStore()
  const { countdownToMidnight, vnNow, vnDayKey, vnMonthDay } = useGameClock()
  const dailyQuota = serverQuotaMax ?? getCardFlipDailyQuota(vnNow)
  const isHoliday = vnMonthDay === '12-24' || vnMonthDay === '12-25'
  const currentMilestone = getCardFlipMilestone(vnNow)
  const previewTimerRef = useRef<NodeJS.Timeout | null>(null)
  const mockLayoutRef = useRef<{ index: number; cardType: string; emoji: string }[]>([])
  const trapCountRef = useRef(0)

  useEffect(() => {
    const init = async () => {
      try {
        const { data } = await gamesApi.getStatus()
        const cf = data.find((g) => g.game === 'card-flip')
        if (cf) {
          setStatus(cf.status as GameStatus)
          setQuotaUsed(cf.quotaUsed)
          if (typeof cf.quotaMax === 'number') setServerQuotaMax(cf.quotaMax)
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

        if (!DEBUG_TEST_MODE) {
          const { data: active } = await gamesApi.cardFlipActive()
          if (active?.active && active.sessionId && active.cards) {
            setSessionId(active.sessionId)
            setMilestone(active.milestone ?? 'week1')
            setMultiplier(active.multiplier ?? 1)
            setFlipsLeft(active.flipsLeft ?? 7)
            setShieldActive(active.shieldActive ?? true)
            setTargetCards(active.targetCards ?? [])
            setTargetsFound(active.targetsFound ?? 0)
            setRawScore(active.rawScore ?? 0)
            setCards(active.cards.map((c) => ({
              index: c.index,
              isFlipped: c.isFlipped,
              cardType: c.cardType,
              emoji: c.emoji,
            })))
            setIsPreview(false)
            setIsPlaying(true)
          }
        }
      } catch {
        /* noop */
      }
    }
    init()
  }, [vnDayKey, setGameQuotas])

  const handleStartGame = async () => {
    if (!DEBUG_TEST_MODE && quotaUsed >= dailyQuota) return
    setError('')
    setIsStarting(true)
    setShowResultModal(false)
    setResult(null)

    if (DEBUG_TEST_MODE) {
      const pool = [
        { cardType: 'target', emoji: '🔔' },
        { cardType: 'target', emoji: '🔔' },
        { cardType: 'target', emoji: '🔔' },
        { cardType: 'target', emoji: '🔔' },
        { cardType: 'bonus', emoji: '🍬' },
        { cardType: 'bonus', emoji: '🍬' },
        { cardType: 'shield', emoji: '🎅' },
        { cardType: 'trap', emoji: '🪨' },
        { cardType: 'trap', emoji: '🪨' },
        { cardType: 'trap', emoji: '🪨' },
        { cardType: 'trap', emoji: '🪨' },
        { cardType: 'trap', emoji: '🪨' },
        { cardType: 'empty', emoji: '❄️' },
        { cardType: 'empty', emoji: '❄️' },
        { cardType: 'empty', emoji: '❄️' },
        { cardType: 'empty', emoji: '❄️' },
      ].sort(() => Math.random() - 0.5)

      const initialCards: CardState[] = pool.map((p, i) => ({
        index: i,
        isFlipped: false,
        cardType: p.cardType as any,
        emoji: p.emoji,
      }))
      mockLayoutRef.current = initialCards.map((c) => ({
        index: c.index,
        cardType: (c.cardType as string) || 'empty',
        emoji: c.emoji || '',
      }))
      trapCountRef.current = 0

      setSessionId('mock-session-' + Date.now())
      setMilestone('week1')
      setMultiplier(1)
      setFlipsLeft(7)
      setTargetCards(['🔔', '🔔', '🔔', '🔔'])
      setTargetsFound(0)
      setRawScore(0)
      setShieldActive(true)
      setCards(initialCards)
      setIsPlaying(true)
      setIsPreview(true)
      setPreviewSecLeft(3)

      let rem = 3
      if (previewTimerRef.current) clearInterval(previewTimerRef.current)
      previewTimerRef.current = setInterval(() => {
        rem -= 1
        setPreviewSecLeft(rem)
        if (rem <= 0) {
          if (previewTimerRef.current) clearInterval(previewTimerRef.current)
          setIsPreview(false)
        }
      }, 1000)
      setIsStarting(false)
      return
    }

    try {
      const { data } = await gamesApi.cardFlipStart()
      setSessionId(data.sessionId)
      setMilestone(typeof data.milestone === 'string' ? data.milestone : (data.milestone as any)?.key || 'week1')
      setMultiplier(data.multiplier)
      setFlipsLeft(data.maxFlips)
      setTargetCards(data.targetCards)
      setTargetsFound(0)
      setRawScore(0)
      setShieldActive(true)

      const initialCards: CardState[] = data.previewLayout.map((p) => ({
        index: p.index,
        isFlipped: false,
        cardType: p.cardType,
        emoji: p.emoji,
      }))
      setCards(initialCards)
      setIsPlaying(true)
      setIsPreview(true)
      setPreviewSecLeft(Math.ceil(data.previewDuration))

      const endAt = performance.now() + data.previewDuration * 1000
      if (previewTimerRef.current) clearInterval(previewTimerRef.current)
      previewTimerRef.current = setInterval(() => {
        const left = (endAt - performance.now()) / 1000
        setPreviewSecLeft(Math.max(0, Math.ceil(left)))
        if (left <= 0) {
          if (previewTimerRef.current) clearInterval(previewTimerRef.current)
          setIsPreview(false)
        }
      }, 200)

      setQuotaUsed((prev) => prev + 1)
      incrementQuota('card-flip')
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } }
      setError(e?.response?.data?.message || 'Không thể bắt đầu ván. Vui lòng thử lại.')
    } finally {
      setIsStarting(false)
    }
  }

  const handleFlipCard = async (index: number) => {
    if (isFlipping || !isPlaying || isPreview) return
    setIsFlipping(true)

    if (DEBUG_TEST_MODE) {
      const cardData = mockLayoutRef.current[index]
      if (!cardData) {
        setIsFlipping(false)
        return
      }

      let delta = 0
      let shieldUsed = false
      let newShieldActive = shieldActive

      if (cardData.cardType === 'target') {
        delta = 5
      } else if (cardData.cardType === 'bonus') {
        delta = 3
      } else if (cardData.cardType === 'shield') {
        delta = 0
        newShieldActive = true
      } else if (cardData.cardType === 'trap') {
        trapCountRef.current += 1
        if (shieldActive) {
          shieldUsed = true
          newShieldActive = false
          delta = 0
        } else {
          delta = -5
        }
      }

      const nextFlipsLeft = flipsLeft - 1
      const nextTargetsFound = cardData.cardType === 'target' ? targetsFound + 1 : targetsFound
      const nextRawScore = Math.max(-10, rawScore + delta)

      setCards((prev) =>
        prev.map((c) =>
          c.index === index
            ? {
              ...c,
              isFlipped: true,
              cardType: cardData.cardType as any,
              emoji: cardData.emoji,
              scoreDelta: delta,
              shieldUsed,
            }
            : c,
        ),
      )

      setFlipsLeft(nextFlipsLeft)
      setRawScore(nextRawScore)
      setShieldActive(newShieldActive)
      if (cardData.cardType === 'target') {
        setTargetsFound(nextTargetsFound)
        soundEffects.playCardMatch()
      } else if (cardData.cardType === 'trap') {
        if (shieldUsed) {
          soundEffects.playShieldBlock()
        } else {
          soundEffects.playTrapHit()
        }
      } else if (cardData.cardType === 'shield') {
        soundEffects.playShieldBlock()
      }

      const isDone = nextFlipsLeft <= 0 || nextTargetsFound >= 4
      if (isDone) {
        soundEffects.playWinFanfare()
        const isPerfect = nextTargetsFound >= 4 && trapCountRef.current === 0
        const finalScore = Math.max(0, Math.round((nextRawScore + (isPerfect ? 8 : 0)) * multiplier))
        const nextBalance = (snowflakes || 150) + finalScore

        setResult({
          rawScore: nextRawScore,
          finalScore,
          newBalance: nextBalance,
          isPerfect,
        })
        setSnowflakes(nextBalance)
        addTransaction(finalScore)
        saveLocalLedger('card-flip', finalScore, nextBalance)
        setTimeout(() => {
          setIsPlaying(false)
          setShowResultModal(true)
        }, 1500)
      }

      setIsFlipping(false)
      return
    }

    try {
      const { data } = await gamesApi.cardFlipFlip(sessionId, index)

      setCards((prev) =>
        prev.map((c) =>
          c.index === index
            ? {
              ...c,
              isFlipped: true,
              cardType: data.card.type,
              emoji: 'emoji' in data.card ? data.card.emoji : undefined,
              scoreDelta: data.rawScoreDelta,
              shieldUsed: data.shieldUsed,
            }
            : c,
        ),
      )

      setFlipsLeft(data.flipsLeft)
      setRawScore(data.cumulativeRaw)
      setShieldActive(data.shieldActive)
      if (data.card.type === 'target') {
        setTargetsFound((prev) => prev + 1)
        soundEffects.playCardMatch()
      } else if (data.card.type === 'trap') {
        if (data.shieldUsed) {
          soundEffects.playShieldBlock()
        } else {
          soundEffects.playTrapHit()
        }
      } else if (data.card.type === 'shield') {
        soundEffects.playShieldBlock()
      }

      if (data.isDone && data.summary) {
        soundEffects.playWinFanfare()
        setResult(data.summary)
        setSnowflakes(data.summary.newBalance)
        addTransaction(data.summary.finalScore)
        saveLocalLedger('card-flip', data.summary.finalScore, data.summary.newBalance)
        setTimeout(() => {
          setIsPlaying(false)
          setShowResultModal(true)
        }, 1500)
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } }
      setError(e?.response?.data?.message || 'Có lỗi khi lật thẻ.')
    } finally {
      setIsFlipping(false)
    }
  }

  const canPlay = DEBUG_TEST_MODE ? true : quotaUsed < dailyQuota && (status === 'open' || status === 'quota_reached')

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
            🛠️ DEBUG_TEST_MODE đang bật · đặt <code className="text-yellow-300">false</code> trong constants/games.ts để tắt
          </p>
        )}

        {/* THẺ CHA DUY NHẤT */}
        <section className={`${sectionClass} relative mx-auto w-full overflow-hidden ${cardWidthClass}`}>
          <div className="h-1.5 w-full bg-linear-to-r from-transparent via-emerald-300 to-transparent" />

          {/* Thanh tiêu đề + điều khiển */}
          <div className="flex flex-col items-center gap-2.5 border-b border-yellow-200/10 bg-black/20 px-4 py-3 sm:flex-row sm:justify-between">
            <div className="text-center sm:text-left">
              <h1 className="font-serif text-lg font-black text-yellow-300 drop-shadow-md sm:text-xl">
                Lật Thẻ Tìm Quà
              </h1>
              <p className="mt-0.5 hidden text-xs text-red-100/70 sm:block">
                Ghi nhớ bố cục, lật đúng 4 thẻ mục tiêu, né bẫy!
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
                  <span>Lật thẻ</span>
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
                title="Xem luật chơi, mốc tuần & tỷ lệ thẻ"
              >
                <BookOpen className="h-3.5 w-3.5 text-yellow-300" />
                <span>Luật chơi</span>
              </button>
            </div>
          </div>

          {/* Nội dung */}
          <div className="p-3 sm:p-4">
            {tab === 'play' ? (
              <div>
                {error && (
                  <div className="mx-auto mb-3 flex max-w-md items-center justify-center gap-2 rounded-2xl border border-red-300/30 bg-red-950/70 p-2.5 text-center text-xs text-red-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-300" />
                    <span>{error}</span>
                  </div>
                )}

                {!isPlaying ? (
                  <div className="py-5 text-center">
                    <div className="relative mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-300/30 bg-emerald-400/10 shadow-[0_0_25px_rgba(16,185,129,0.2)]">
                      <span className="text-3xl">🃏</span>
                      <Sparkles className="absolute -right-1 -top-1 h-5 w-5 animate-spin text-yellow-300" style={{ animationDuration: '6s' }} />
                    </div>

                    <h3 className="font-serif text-xl font-bold text-yellow-200 sm:text-2xl">
                      Bàn 16 Thẻ Bài Giáng Sinh
                    </h3>
                    <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-red-100/70 sm:text-sm">
                      Ghi nhớ vị trí thẻ quà trong vài giây, sau đó lật để tìm đủ 4 thẻ mục tiêu!
                    </p>

                    {/* Thông tin mốc tuần dạng chip */}
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
                      {currentMilestone?.label && (
                        <span className="rounded-full border border-emerald-300/25 bg-emerald-950/40 px-2.5 py-0.5 text-emerald-200">
                          {currentMilestone.label}
                        </span>
                      )}
                      <span className="rounded-full border border-yellow-400/20 bg-yellow-400/5 px-2.5 py-0.5 text-yellow-200/90">
                        {dailyQuota} lượt/ngày
                      </span>
                      <span className="rounded-full border border-yellow-400/20 bg-yellow-400/5 px-2.5 py-0.5 text-yellow-200/90">
                        Tối đa {currentMilestone?.maxFlips ?? 7} lần lật
                      </span>
                      <span className="rounded-full border border-yellow-400/20 bg-yellow-400/5 px-2.5 py-0.5 text-yellow-200/90">
                        Thưởng ×{currentMilestone?.multiplier ?? 1}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-col items-center gap-2">
                      <button
                        type="button"
                        disabled={!canPlay || isStarting}
                        onClick={handleStartGame}
                        className="inline-flex items-center justify-center gap-2 rounded-full border border-green-300/50 bg-linear-to-r from-green-700 to-green-600 px-7 py-2.5 text-sm font-bold text-white shadow-xl transition hover:scale-105 hover:from-green-600 hover:to-green-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-300 disabled:cursor-not-allowed disabled:opacity-40 sm:text-base"
                      >
                        {isStarting ? (
                          <span className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" /> Đang chuẩn bị...
                          </span>
                        ) : quotaUsed >= dailyQuota && !DEBUG_TEST_MODE ? (
                          `Hết lượt hôm nay · Làm mới sau ${countdownToMidnight}`
                        ) : (
                          <span className="flex items-center gap-2">
                            <Play className="h-4 w-4 fill-current" />
                            <span>Bắt đầu lật thẻ ({quotaUsed}/{dailyQuota} lượt)</span>
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <CardFlipGrid
                    cards={cards}
                    isPreview={isPreview}
                    previewSecondsLeft={previewSecLeft}
                    flipsLeft={flipsLeft}
                    shieldActive={shieldActive}
                    targetCards={targetCards}
                    targetsFound={targetsFound}
                    rawScore={rawScore}
                    disabled={isFlipping}
                    onCardClick={handleFlipCard}
                  />
                )}
              </div>
            ) : (
              <div>
                <p className="mb-3 text-xs text-red-100/60">
                  Nhật ký các ván lật thẻ và điểm số thưởng nhận được.
                </p>
                <div className="max-h-[calc(100dvh-16rem)] min-h-64 overflow-y-auto pr-1">
                  <LedgerList game="card-flip" />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Result Modal */}
      {result && (
        <GameResultModal
          isOpen={showResultModal}
          score={result.finalScore}
          newBalance={result.newBalance}
          isRecord={result.isPerfect}
          recordLabel={`✨ XUẤT SẮC! Hoàn thành không dính bẫy (+${currentMilestone?.perfectBonus ?? 6} thưởng)`}
          extra={
            <div className="space-y-1 rounded-xl border border-white/10 bg-black/25 p-3 text-center text-xs">
              <p className="text-white/70">
                Điểm thô: <span className="font-bold text-white">{result.rawScore > 0 ? `+${result.rawScore}` : result.rawScore}</span>
              </p>
              <p className="text-white/70">
                {isHoliday ? 'Hệ số ngày lễ' : 'Hệ số mốc tuần'}: <span className="font-bold text-yellow-300">×{multiplier}</span>
              </p>
            </div>
          }
          onClose={() => {
            setShowResultModal(false)
            setResult(null)
          }}
          onPlayAgain={canPlay ? handleStartGame : undefined}
          playAgainLabel={`Lật tiếp lượt mới (${quotaUsed}/${dailyQuota})`}
        />
      )}

      <GameRulesModal
        isOpen={showRulesModal}
        defaultGame="card-flip"
        onClose={() => setShowRulesModal(false)}
      />

      <GameFooter />
    </main>
  )
}