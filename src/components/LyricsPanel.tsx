import { useEffect, useRef, useState } from 'react'
import { getLyrics } from '../services/lyrics'
import type { LyricsResult } from '../types/lyrics'
import type { Track } from '../types/track'

interface LyricsPanelProps {
  track: Track | null
  currentTime: number
  onSeek: (time: number) => void
}

function LyricsPanel({ track, currentTime, onSeek }: LyricsPanelProps) {
  const [loadedLyrics, setLoadedLyrics] = useState<{
    trackKey: string
    result: LyricsResult | null
    error: string | null
  } | null>(null)
  const activeLineRef = useRef<HTMLButtonElement>(null)
  const trackKey = track ? `${track.id}:${track.title}:${track.artist}:${track.duration}` : null

  useEffect(() => {
    let active = true
    if (!track || !trackKey) return () => { active = false }
    getLyrics(track)
      .then((result) => {
        if (active) setLoadedLyrics({ trackKey, result, error: null })
      })
      .catch((requestError: unknown) => {
        if (active) {
          setLoadedLyrics({
            trackKey,
            result: null,
            error:
              requestError instanceof Error
                ? requestError.message
                : 'Lirik tidak dapat dimuat saat ini.',
          })
        }
      })
    return () => {
      active = false
    }
  }, [track, trackKey])

  const result = trackKey && loadedLyrics?.trackKey === trackKey ? loadedLyrics : null
  const lyrics = result?.result ?? null
  const error = result?.error ?? null
  const isLoading = Boolean(track && !result)

  const activeIndex =
    lyrics?.synced
      ? lyrics.lines.reduce(
          (index, line, lineIndex) => (line.time <= currentTime ? lineIndex : index),
          -1,
        )
      : -1

  useEffect(() => {
    if (activeIndex >= 0) {
      activeLineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [activeIndex])

  if (isLoading) {
    return <p className="lyrics-state" role="status">Mencari lirik…</p>
  }
  if (error) {
    return (
      <div className="lyrics-state lyrics-error" role="alert">
        <strong>Lirik tidak tersedia</strong>
        <span>{error}</span>
      </div>
    )
  }
  if (!lyrics) return <p className="lyrics-state">Lirik tidak tersedia</p>

  if (!lyrics.synced) {
    return (
      <div className="lyrics-plain" aria-label="Lirik lagu">
        {lyrics.plainText}
      </div>
    )
  }

  return (
    <div className="lyrics-synced" role="list" aria-label="Lirik tersinkron">
      {lyrics.lines.map((line, index) => (
        <button
          className={`lyrics-line${index === activeIndex ? ' is-active' : ''}`}
          key={`${line.time}-${index}`}
          type="button"
          role="listitem"
          aria-current={index === activeIndex ? 'true' : undefined}
          ref={index === activeIndex ? activeLineRef : null}
          onClick={() => onSeek(line.time)}
        >
          {line.text}
        </button>
      ))}
    </div>
  )
}

export default LyricsPanel
