'use client'

import { useEffect, useRef, useState } from 'react'
import { useMusicStore } from '@/store/useMusicStore'
import { Disc3, Music2, Sparkles, Volume2, VolumeX, X, Play, Pause } from 'lucide-react'

const MUSIC_HINT_STORAGE_KEY = 'cw_music_hint_dismissed'

interface MarqueeTextProps {
  text: string
  className?: string
  speed?: number
  gap?: number
}

function MarqueeText({ text, className = '', speed = 28, gap = 24 }: MarqueeTextProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLSpanElement>(null)
  const [scrollDistance, setScrollDistance] = useState(0)

  useEffect(() => {
    const updateMeasurement = () => {
      const container = containerRef.current
      const measure = measureRef.current
      if (!container || !measure) return
      const textWidth = measure.scrollWidth
      const containerWidth = container.clientWidth
      if (textWidth > containerWidth + 1) {
        setScrollDistance(textWidth + gap)
      } else {
        setScrollDistance(0)
      }
    }

    updateMeasurement()

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateMeasurement) : null
    if (containerRef.current && observer) observer.observe(containerRef.current)
    if (measureRef.current && observer) observer.observe(measureRef.current)
    window.addEventListener('resize', updateMeasurement)

    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', updateMeasurement)
    }
  }, [text, gap])

  const shouldScroll = scrollDistance > 0
  const duration = shouldScroll ? Math.max(4, scrollDistance / speed) : 0

  return (
    <div ref={containerRef} className="relative overflow-hidden whitespace-nowrap">
      <span ref={measureRef} aria-hidden={shouldScroll} className={`inline-block ${className} ${shouldScroll ? 'invisible' : ''}`}>{text}</span>

      {shouldScroll && (
        <div className="pointer-events-none absolute inset-y-0 left-0 flex w-max items-center will-change-transform" style={{ animation: `cw-marquee-train ${duration}s linear infinite`, ['--cw-train-dist' as string]: `-${scrollDistance}px` }}>
          <span className={className} style={{ marginRight: `${gap}px` }}>{text}</span>
          <span aria-hidden="true" className={className} style={{ marginRight: `${gap}px` }}>{text}</span>
        </div>
      )}
    </div>
  )
}

export default function MusicPlayer() {
  const { isPlaying, currentSongUrl, togglePlay } = useMusicStore()

  const audioRef = useRef<HTMLAudioElement>(null)

  const [volume, setVolume] = useState(0.5)
  const [isMuted, setIsMuted] = useState(false)
  const [showVolume, setShowVolume] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [isCompact, setIsCompact] = useState(false)

  const song = {
    title: 'Merry Christmas - Fantasy Orchestral Version',
    artist: 'Sonican',
  }

  useEffect(() => {
    try {
      if (sessionStorage.getItem(MUSIC_HINT_STORAGE_KEY) === '1') return
    } catch { }

    setShowHint(true)

    const timer = window.setTimeout(() => setShowHint(false), 5000)
    return () => window.clearTimeout(timer)
  }, [])

  const dismissHint = () => {
    setShowHint(false)

    try {
      sessionStorage.setItem(MUSIC_HINT_STORAGE_KEY, '1')
    } catch { }
  }

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    audio.volume = volume
    audio.muted = isMuted
  }, [volume, isMuted])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    if (isPlaying) {
      audio.play().catch((error) => console.log('Chặn autoplay:', error))
    } else {
      audio.pause()
    }
  }, [isPlaying, currentSongUrl])

  const handleVolumeChange = (value: number) => {
    setVolume(value)
    if (value > 0 && isMuted) setIsMuted(false)
  }

  const currentVolume = isMuted ? 0 : volume

  return (
    <div className="fixed bottom-5 right-5 z-50 flex w-[calc(100vw-2.5rem)] justify-center md:bottom-6 md:right-6 md:w-auto md:justify-end">
      <style jsx>{`
        @keyframes cw-marquee-train {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(var(--cw-train-dist, 0px), 0, 0);
          }
        }
      `}</style>

      <audio ref={audioRef} src={currentSongUrl || ''} loop />

      {/* Music hint */}
      {!isPlaying && !showVolume && showHint && (
        <div className="absolute bottom-17 right-0 w-52 animate-in fade-in slide-in-from-bottom-2 duration-300 rounded-2xl border border-yellow-300/35 bg-linear-to-br from-red-900/95 via-red-950/95 to-green-950/95 p-3 pr-7 text-left shadow-[0_0_25px_rgba(234,179,8,0.15)] backdrop-blur-xl">
          <button type="button" onClick={dismissHint} aria-label="Đóng gợi ý nhạc" title="Đóng" className="absolute right-1.5 top-1.5 rounded-full p-1 text-yellow-200/70 transition hover:bg-white/10 hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>

          <div className="mb-1 flex items-center gap-1.5 text-yellow-300">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="text-xs font-bold tracking-wide">Giai điệu mùa lễ hội</span>
          </div>

          <p className="text-[11px] leading-relaxed text-red-100/85">Bấm nút nhạc bên dưới nếu bạn muốn bật nhạc Giáng Sinh 🎄</p>

          <div className="absolute -bottom-1.5 right-5 h-3 w-3 rotate-45 border-b border-r border-yellow-300/35 bg-red-950" />
        </div>
      )}

      {/* Fixed size music player */}
      <div className={`relative ml-auto flex h-14.5 items-center overflow-hidden rounded-full border border-yellow-300/35 bg-linear-to-br from-red-900/95 via-red-950/95 to-green-950/95 shadow-[0_0_25px_rgba(234,179,8,0.18)] backdrop-blur-xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-yellow-200/60 hover:shadow-[0_0_30px_rgba(234,179,8,0.25)] ${isCompact ? 'w-14.5' : 'w-72.5'}`}>

        {/* Normal player */}
        <div className={`flex h-full w-full items-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${showVolume ? 'pointer-events-none -translate-x-12 opacity-0' : 'translate-x-0 opacity-100'} ${isCompact ? 'justify-center px-0' : 'gap-2.5 px-2'}`} aria-hidden={showVolume}>

          {/* Album disc */}
          <button type="button" onClick={() => setIsCompact((prev) => !prev)} title={isCompact ? 'Mở rộng trình phát nhạc' : 'Thu gọn trình phát nhạc'} aria-label={isCompact ? 'Mở rộng trình phát nhạc' : 'Thu gọn trình phát nhạc'} className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-yellow-300/50 bg-linear-to-br from-yellow-300 via-amber-500 to-red-900 shadow-inner transition-transform duration-300 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-300 md:h-11 md:w-11">
            <div className="absolute inset-1 rounded-full border border-white/25" />
            {isPlaying ? (
              <Disc3 className="relative z-10 h-6 w-6 animate-spin text-red-950" style={{ animationDuration: '6s' }} />
            ) : (
              <Music2 className="relative z-10 h-5 w-5 text-red-950" />
            )}
          </button>

          {/* Song information */}
          <div className={`min-w-0 overflow-hidden whitespace-nowrap transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${isCompact ? 'pointer-events-none max-w-0 flex-none opacity-0' : 'max-w-41.25 flex-1 opacity-100'}`}>
            <MarqueeText text={song.title} className="text-xs font-bold text-yellow-100" speed={28} gap={24} />
            <MarqueeText text={song.artist} className="text-[10px] text-red-100/60" speed={24} gap={20} />
          </div>

          {/* Play / Pause */}
          <button type="button" onClick={() => { dismissHint(); togglePlay() }} title={isPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc Giáng Sinh'} aria-label={isPlaying ? 'Tạm dừng nhạc' : 'Phát nhạc Giáng Sinh'} aria-pressed={isPlaying} tabIndex={showVolume || isCompact ? -1 : 0} className={`flex shrink-0 items-center justify-center rounded-full border border-yellow-300/60 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 hover:border-yellow-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-300 ${isPlaying ? 'bg-linear-to-br from-yellow-300 via-yellow-500 to-amber-700 text-red-950 shadow-[0_0_15px_rgba(234,179,8,0.3)]' : 'bg-white/5 text-yellow-200 hover:bg-yellow-300/15'} ${isCompact ? 'pointer-events-none h-0 w-0 scale-75 overflow-hidden border-0 p-0 opacity-0' : 'h-9 w-9 opacity-100'}`}>
            {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
          </button>

          {/* Volume button */}
          <button type="button" onClick={() => setShowVolume(true)} title="Chỉnh âm lượng" aria-label="Chỉnh âm lượng" tabIndex={showVolume || isCompact ? -1 : 0} className={`flex shrink-0 items-center justify-center rounded-full text-yellow-200/80 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/10 hover:text-yellow-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-300 ${isCompact ? 'pointer-events-none h-0 w-0 scale-75 overflow-hidden p-0 opacity-0' : 'h-8 w-8 opacity-100'}`}>
            <Volume2 className="h-4 w-4" />
          </button>
        </div>

        {/* Volume mode */}
        <div className={`absolute inset-0 flex items-center gap-3 px-3 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${showVolume && !isCompact ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-12 opacity-0'}`} aria-hidden={!showVolume || isCompact}>

          {/* Volume icon / Back */}
          <button type="button" onClick={() => setShowVolume(false)} title="Quay lại trình phát nhạc" aria-label="Quay lại trình phát nhạc" tabIndex={showVolume && !isCompact ? 0 : -1} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-yellow-200/80 transition duration-200 hover:bg-white/10 hover:text-yellow-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-300">
            {currentVolume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          {/* Slider */}
          <input type="range" min="0" max="1" step="0.01" value={volume} onChange={(e) => handleVolumeChange(Number(e.target.value))} aria-label="Điều chỉnh âm lượng" tabIndex={showVolume && !isCompact ? 0 : -1} className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-white/20 accent-yellow-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-300" />

          {/* Percentage */}
          <span className="w-9 shrink-0 text-right text-[11px] font-semibold tabular-nums text-yellow-100">
            {Math.round(currentVolume * 100)}%
          </span>
        </div>
      </div>
    </div>
  )
}