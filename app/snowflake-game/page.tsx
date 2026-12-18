'use client'

// app/snowflake-game/page.tsx — Săn Bông Tuyết (một thẻ cha, khu chơi vừa khít màn hình)
import { useState, useEffect, useCallback } from 'react'
import { Gamepad2, History, BookOpen, Volume2, VolumeX } from 'lucide-react'
import { GameHeader } from '@/components/games/GameHeader'
import { GameFooter } from '@/components/games/GameFooter'
import { ChristmasAmbientBackground } from '@/components/games/ChristmasAmbientBackground'
import { SnowflakeGameArea } from '@/components/games/snowflake/SnowflakeGameArea'
import { SnowflakeClosedState } from '@/components/games/snowflake/SnowflakeClosedState'
import { SnowflakeStatsBar } from '@/components/games/snowflake/SnowflakeStatsBar'
import { LedgerList } from '@/components/games/LedgerList'
import { GameRulesModal } from '@/components/games/GameRulesModal'
import { GameResultModal } from '@/components/games/GameResultModal'
import { gamesApi } from '@/lib/games-api'
import { useGameStore } from '@/store/useGameStore'
import { useGameClock } from '@/hooks/useGameClock'
import { getGameWindowStatus, getSnowflakeMultiplier, getVnDayKey, DEBUG_TEST_MODE } from '@/constants/games'
import { soundEffects } from '@/lib/sound-effects'
import type { SnowflakeResult } from '@/components/games/snowflake/SnowflakeGameArea'
import type { GameStatus } from '@/types/games'

type Tab = 'play' | 'history'

const sectionClass =
  'rounded-3xl border border-amber-200/15 bg-[#071b16]/45 shadow-[0_20px_60px_rgba(0,0,0,0.3)] backdrop-blur-xl'

// Độ rộng thẻ = độ rộng canvas (tỉ lệ 480:380) tính theo chiều cao màn hình + padding,
// để toàn bộ khu chơi luôn vừa trong một màn hình desktop.
const cardWidthClass =
  'max-w-[clamp(30rem,calc((100dvh_-_19.5rem)*1.263_+_2rem),56rem)]'

export default function SnowflakeGamePage() {
  const [tab, setTab] = useState<Tab>('play')
  const [status, setStatus] = useState<GameStatus>('open')
  const [stats, setStats] = useState({ today: 0, record: 0, season: 0 })
  const [isMuted, setIsMuted] = useState(false)
  const [showRulesModal, setShowRulesModal] = useState(false)
  const [snowflakeResult, setSnowflakeResult] = useState<SnowflakeResult | null>(null)
  const [showResultModal, setShowResultModal] = useState(false)

  const { setSnowflakes, setGameQuotas } = useGameStore()
  const { vnNow, vnDayKey } = useGameClock()
  const multiplier = getSnowflakeMultiplier(vnNow)

  useEffect(() => {
    const init = async () => {
      try {
        const { data } = await gamesApi.getStatus()
        const sf = data.find((g) => g.game === 'snowflake')
        if (sf) {
          setStatus(sf.status as GameStatus)

          const quotaMap: Record<string, { used: number; max: number | null; status: GameStatus }> = {}
          for (const g of data) {
            quotaMap[g.game] = {
              used: g.quotaUsed,
              max: g.quotaMax,
              status: g.status as GameStatus,
            }
          }
          setGameQuotas(quotaMap as Parameters<typeof setGameQuotas>[0])
        }
      } catch {
        const clientStatus = getGameWindowStatus('snowflake', new Date())
        setStatus(clientStatus)
      }
    }
    init()
  }, [vnDayKey, setGameQuotas])

  // Lấy số dư từ user_info trong localStorage & khôi phục thống kê thành tích
  useEffect(() => {
    const userInfo = localStorage.getItem('user_info')
    if (userInfo) {
      try {
        const parsed = JSON.parse(userInfo)
        if (typeof parsed.snowflakes === 'number') {
          setSnowflakes(parsed.snowflakes)
        }
      } catch {
        /* noop */
      }
    }

    const savedStats = localStorage.getItem('snowflake_stats')
    if (savedStats) {
      try {
        const parsed = JSON.parse(savedStats)
        if (parsed && typeof parsed.record === 'number') {
          setStats(parsed)
        }
      } catch {
        /* noop */
      }
    }

    // Đồng bộ thành tích chuẩn xác từ lịch sử nhận thưởng
    gamesApi.getLedger({ game: 'snowflake', limit: 100 })
      .then(({ data }) => {
        if (data?.entries && data.entries.length > 0) {
          const nowStr = getVnDayKey()
          let todaySum = 0
          let maxScore = 0
          let seasonSum = 0
          for (const e of data.entries) {
            if (e.amount > 0) {
              seasonSum += e.amount
              const entryDay = e.dayKey || (e.createdAt ? getVnDayKey(new Date(e.createdAt)) : '')
              if (entryDay === nowStr) {
                todaySum += e.amount
              }
              if (e.amount > maxScore) {
                maxScore = e.amount
              }
            }
          }
          setStats((prev) => {
            const next = {
              today: todaySum || prev.today,
              record: Math.max(maxScore, prev.record),
              season: seasonSum || prev.season,
            }
            localStorage.setItem('snowflake_stats', JSON.stringify(next))
            return next
          })
        }
      })
      .catch(() => { /* noop */ })
  }, [setSnowflakes])

  const handleScoreUpdate = useCallback((today: number, record: number) => {
    setStats((prev) => {
      const next = {
        today: prev.today + today,
        record: Math.max(prev.record, record),
        season: prev.season + today,
      }
      if (typeof window !== 'undefined') {
        localStorage.setItem('snowflake_stats', JSON.stringify(next))
      }
      return next
    })
    if (!DEBUG_TEST_MODE) {
      setStatus('quota_reached')
    }
  }, [])

  const handleResult = useCallback((res: SnowflakeResult) => {
    setSnowflakeResult(res)
    setShowResultModal(true)
  }, [])

  const isPlayable = DEBUG_TEST_MODE ? true : status === 'open'
  const closedReason =
    DEBUG_TEST_MODE
      ? null
      : status === 'coming_soon'
        ? 'coming_soon'
        : status === 'closed'
          ? 'closed'
          : status === 'quota_reached'
            ? 'quota_reached'
            : null

  return (
    <main className="relative flex min-h-screen flex-col overflow-x-hidden bg-red-950 font-sans text-white selection:bg-yellow-400 selection:text-red-950">
      <ChristmasAmbientBackground />

      <GameHeader
        backHref="/"
        backLabel="Trang chủ"
      />

      <div className="relative mx-auto w-full max-w-7xl grow px-3 pb-6 pt-20 sm:px-6 sm:pt-24 lg:pt-20">
        {DEBUG_TEST_MODE && (
          <p className="mx-auto mb-3 max-w-xl rounded-full border border-yellow-400/40 bg-yellow-500/10 px-4 py-1.5 text-center text-xs text-yellow-200">
            🛠️ DEBUG_TEST_MODE đang bật · đặt <code className="text-yellow-300">false</code> trong constants/games.ts để tắt
          </p>
        )}

        {/* THẺ CHA DUY NHẤT */}
        <section className={`${sectionClass} relative mx-auto w-full overflow-hidden ${cardWidthClass}`}>
          <div className="h-1.5 w-full bg-linear-to-r from-transparent via-sky-300 to-transparent" />

          {/* Thanh tiêu đề + điều khiển */}
          <div className="flex flex-col items-center gap-2.5 border-b border-yellow-200/10 bg-black/20 px-4 py-3 sm:flex-row sm:justify-between">
            <div className="text-center sm:text-left">
              <h1 className="font-serif text-lg font-black text-yellow-300 drop-shadow-md sm:text-xl">
                Săn Bông Tuyết Rơi
              </h1>
              <p className="mt-0.5 hidden text-xs text-red-100/70 sm:block">
                Hứng tuyết pha lê và tuyết vàng, né than đá và bóng tối!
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
                  <span>Săn tuyết</span>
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
          <div className="p-3 sm:p-4">
            {tab === 'play' ? (
              <div className="space-y-3">
                <SnowflakeStatsBar
                  today={stats.today}
                  record={stats.record}
                  season={stats.season}
                  multiplier={multiplier}
                />

                {isPlayable ? (
                  <SnowflakeGameArea
                    multiplier={multiplier}
                    onScoreUpdate={handleScoreUpdate}
                    onResult={handleResult}
                  />
                ) : closedReason ? (
                  <SnowflakeClosedState state={closedReason} />
                ) : null}
              </div>
            ) : (
              <div>
                <p className="mb-3 text-xs text-red-100/60">
                  Nhật ký các lượt hứng bông tuyết theo ngày của bạn.
                </p>
                <div className="max-h-[calc(100dvh-17rem)] min-h-64 overflow-y-auto pr-1">
                  <LedgerList game="snowflake" />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Result Modal — hiển thị ở page level, ngoài thẻ chơi */}
      {snowflakeResult && (
        <GameResultModal
          isOpen={showResultModal}
          score={snowflakeResult.score}
          newBalance={snowflakeResult.newBalance}
          isRecord={snowflakeResult.isRecord}
          recordLabel={multiplier > 1 ? `✨ Nhân ×${multiplier} ngày hội Giáng Sinh!` : '🎉 Kỷ lục cá nhân mới!'}
          extra={
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-sky-400/20 bg-sky-950/40 p-2.5 text-center">
                <span className="text-white/60">Kỷ lục:</span>
                <p className="font-bold text-yellow-300">{snowflakeResult.record} ❄️</p>
              </div>
              <div className="rounded-xl border border-amber-400/20 bg-amber-950/40 p-2.5 text-center">
                <span className="text-white/60">Hệ số ngày:</span>
                <p className="font-bold text-yellow-300">×{multiplier}</p>
              </div>
            </div>
          }
          onClose={() => {
            setShowResultModal(false)
            setSnowflakeResult(null)
          }}
          onPlayAgain={DEBUG_TEST_MODE ? () => {
            setShowResultModal(false)
            setSnowflakeResult(null)
          } : undefined}
          playAgainLabel="Chơi lại ván mới (Test)"
        />
      )}

      <GameRulesModal
        isOpen={showRulesModal}
        defaultGame="snowflake"
        onClose={() => setShowRulesModal(false)}
      />

      <GameFooter />
    </main>
  )
}