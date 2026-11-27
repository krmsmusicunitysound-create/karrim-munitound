import {
  AudioLines,
  ChevronDown,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  SkipBack,
  SkipForward,
  Shuffle,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import FavoriteButton from './FavoriteButton'
import LyricsPanel from './LyricsPanel'
import QueuePanel from './QueuePanel'
import TrackActionsMenu from './TrackActionsMenu'
import { usePlayerStore } from '../store/playerStore'

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return '0:00'
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60)
  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`
}

function PlayerBar() {
  const [showQueue, setShowQueue] = useState(false)
  const [showLyrics, setShowLyrics] = useState(false)
  const currentTrack = usePlayerStore((state) => state.currentTrack)
  const isPlaying = usePlayerStore((state) => state.isPlaying)
  const volume = usePlayerStore((state) => state.volume)
  const isMuted = usePlayerStore((state) => state.isMuted)
  const currentTime = usePlayerStore((state) => state.currentTime)
  const duration = usePlayerStore((state) => state.duration)
  const shuffle = usePlayerStore((state) => state.shuffle)
  const repeat = usePlayerStore((state) => state.repeat)
  const playbackError = usePlayerStore((state) => state.playbackError)
  const togglePlay = usePlayerStore((state) => state.togglePlay)
  const next = usePlayerStore((state) => state.next)
  const prev = usePlayerStore((state) => state.prev)
  const seek = usePlayerStore((state) => state.seek)
  const setVolume = usePlayerStore((state) => state.setVolume)
  const toggleMute = usePlayerStore((state) => state.toggleMute)
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle)
  const cycleRepeat = usePlayerStore((state) => state.cycleRepeat)
  const progress = duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat

  return (
    <div className="player-wrapper">
      <section className="player-bar" aria-label="Pemutar musik">
        <div className="player-track">
          <Link
            className="player-track-link"
            to="/now-playing"
            aria-label={
              currentTrack
                ? `Buka Sedang diputar: ${currentTrack.title}`
                : 'Buka halaman Sedang diputar'
            }
          >
            {currentTrack ? (
              <img className="player-art" src={currentTrack.cover} alt="" />
            ) : (
              <span className="player-art player-art-empty">
                <AudioLines aria-hidden="true" size={20} />
              </span>
            )}
            <span className="player-track-copy">
              <strong>{currentTrack?.title ?? 'Belum ada lagu diputar'}</strong>
              <small>{currentTrack?.artist ?? 'Pilih lagu untuk mulai'}</small>
            </span>
          </Link>
          {currentTrack && (
            <div className="player-track-actions">
              <FavoriteButton track={currentTrack} className="like-button" />
              <TrackActionsMenu track={currentTrack} />
            </div>
          )}
        </div>

        <div className="player-center">
          <div className="player-controls">
            <button
              className={`icon-button subtle-control${shuffle ? ' is-active' : ''}`}
              type="button"
              aria-label={shuffle ? 'Matikan acak' : 'Aktifkan acak'}
              aria-pressed={shuffle}
              onClick={toggleShuffle}
            >
              <Shuffle aria-hidden="true" size={17} />
            </button>
            <button
              className="icon-button"
              type="button"
              aria-label="Lagu sebelumnya"
              disabled={!currentTrack}
              onClick={prev}
            >
              <SkipBack aria-hidden="true" size={19} fill="currentColor" />
            </button>
            <button
              className="play-button"
              type="button"
              aria-label={isPlaying ? 'Jeda' : 'Putar'}
              disabled={!currentTrack}
              onClick={togglePlay}
            >
              {isPlaying ? (
                <Pause aria-hidden="true" size={18} fill="currentColor" />
              ) : (
                <Play aria-hidden="true" size={18} fill="currentColor" />
              )}
            </button>
            <button
              className="icon-button"
              type="button"
              aria-label="Lagu berikutnya"
              disabled={!currentTrack}
              onClick={next}
            >
              <SkipForward aria-hidden="true" size={19} fill="currentColor" />
            </button>
            <button
              className={`icon-button subtle-control${repeat !== 'off' ? ' is-active' : ''}`}
              type="button"
              aria-label={`Mode ulang: ${repeat === 'off' ? 'mati' : repeat === 'all' ? 'semua lagu' : 'satu lagu'}`}
              aria-pressed={repeat !== 'off'}
              onClick={cycleRepeat}
            >
              <RepeatIcon aria-hidden="true" size={17} />
            </button>
          </div>
          <div className="player-progress">
            <time>{formatTime(currentTime)}</time>
            <input
              type="range"
              aria-label="Posisi lagu"
              min={0}
              max={duration || 1}
              step={0.1}
              value={Math.min(currentTime, duration || 1)}
              style={{
                background: `linear-gradient(to right, #c084fc ${progress}%, rgba(255,255,255,.16) ${progress}%)`,
              }}
              disabled={!currentTrack}
              onChange={(event) => seek(Number(event.target.value))}
            />
            <time>{formatTime(duration)}</time>
          </div>
        </div>

        <div className="player-actions">
          <button
            className={`icon-button subtle-control${showQueue ? ' is-active' : ''}`}
            type="button"
            aria-label="Buka antrean lagu"
            aria-expanded={showQueue}
            onClick={() => {
              setShowQueue((visible) => !visible)
              setShowLyrics(false)
            }}
          >
            <ListMusic aria-hidden="true" size={19} />
          </button>
          <button
            className={`icon-button subtle-control${showLyrics ? ' is-active' : ''}`}
            type="button"
            aria-label="Buka lirik"
            aria-expanded={showLyrics}
            onClick={() => {
              setShowLyrics((visible) => !visible)
              setShowQueue(false)
            }}
          >
            <AudioLines aria-hidden="true" size={19} />
          </button>
          <button
            className="icon-button volume-button"
            type="button"
            aria-label={isMuted ? 'Nyalakan suara' : 'Bisukan suara'}
            aria-pressed={isMuted}
            onClick={toggleMute}
          >
            {isMuted || volume === 0 ? (
              <VolumeX aria-hidden="true" size={18} />
            ) : volume < 0.5 ? (
              <Volume1 aria-hidden="true" size={18} />
            ) : (
              <Volume2 aria-hidden="true" size={18} />
            )}
          </button>
          <input
            className="volume-slider"
            type="range"
            aria-label="Volume"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            style={{
              background: `linear-gradient(to right, #c084fc ${volume * 100}%, rgba(255,255,255,.16) ${volume * 100}%)`,
            }}
            onChange={(event) => setVolume(Number(event.target.value))}
          />
        </div>

        <div className="mini-player-controls">
          <button
            className="icon-button"
            type="button"
            aria-label={isPlaying ? 'Jeda' : 'Putar'}
            disabled={!currentTrack}
            onClick={togglePlay}
          >
            {isPlaying ? (
              <Pause aria-hidden="true" size={21} fill="currentColor" />
            ) : (
              <Play aria-hidden="true" size={21} fill="currentColor" />
            )}
          </button>
          <button
            className="icon-button"
            type="button"
            aria-label="Lagu berikutnya"
            disabled={!currentTrack}
            onClick={next}
          >
            <SkipForward aria-hidden="true" size={19} fill="currentColor" />
          </button>
        </div>

        {playbackError && (
          <p className="playback-error" role="status">
            {playbackError}
          </p>
        )}
      </section>

      {showQueue && <QueuePanel onClose={() => setShowQueue(false)} />}

      {showLyrics && (
        <aside className="player-popover lyrics-popover" aria-label="Lirik lagu">
          <div className="popover-heading">
            <div>
              <strong>Lirik</strong>
              <span>{currentTrack?.title ?? 'Tidak ada lagu diputar'}</span>
            </div>
            <button
              className="icon-button"
              type="button"
              aria-label="Tutup lirik"
              onClick={() => setShowLyrics(false)}
            >
              <ChevronDown aria-hidden="true" size={19} />
            </button>
          </div>
          <LyricsPanel track={currentTrack} currentTime={currentTime} onSeek={seek} />
        </aside>
      )}
    </div>
  )
}

export default PlayerBar
