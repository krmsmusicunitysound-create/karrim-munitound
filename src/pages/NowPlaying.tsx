import {
  AudioLines,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import FavoriteButton from '../components/FavoriteButton'
import LyricsPanel from '../components/LyricsPanel'
import QueuePanel from '../components/QueuePanel'
import TrackActionsMenu from '../components/TrackActionsMenu'
import Visualizer from '../components/Visualizer'
import EmptyPage from '../components/EmptyPage'
import useDominantColor from '../hooks/useDominantColor'
import usePageTitle from '../hooks/usePageTitle'
import { useAudioSettingsStore } from '../store/audioSettingsStore'
import { usePlayerStore } from '../store/playerStore'

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return '0:00'
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

function NowPlaying() {
  usePageTitle('Sedang diputar')
  const [activeTab, setActiveTab] = useState<'lyrics' | 'queue'>('lyrics')
  const track = usePlayerStore((state) => state.currentTrack)
  const isPlaying = usePlayerStore((state) => state.isPlaying)
  const currentTime = usePlayerStore((state) => state.currentTime)
  const duration = usePlayerStore((state) => state.duration)
  const volume = usePlayerStore((state) => state.volume)
  const isMuted = usePlayerStore((state) => state.isMuted)
  const shuffle = usePlayerStore((state) => state.shuffle)
  const repeat = usePlayerStore((state) => state.repeat)
  const togglePlay = usePlayerStore((state) => state.togglePlay)
  const next = usePlayerStore((state) => state.next)
  const prev = usePlayerStore((state) => state.prev)
  const seek = usePlayerStore((state) => state.seek)
  const setVolume = usePlayerStore((state) => state.setVolume)
  const toggleMute = usePlayerStore((state) => state.toggleMute)
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle)
  const cycleRepeat = usePlayerStore((state) => state.cycleRepeat)
  const visualizerMode = useAudioSettingsStore((state) => state.visualizerMode)
  const dominantColor = useDominantColor(track?.cover ?? '')

  if (!track) {
    return <EmptyPage title="Sedang diputar" description="Pilih lagu untuk mulai mendengarkan." />
  }

  const progress = duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat

  return (
    <section className="now-playing-fullscreen" style={{ backgroundColor: dominantColor }}>
      <div className="now-playing-backdrop" aria-hidden="true">
        <img src={track.cover} alt="" />
      </div>
      <div className="now-playing-content">
        <header className="now-playing-topbar">
          <Link className="now-playing-back-link" to="/" aria-label="Kembali ke beranda">
            <AudioLines aria-hidden="true" size={18} />
            <span>SEDANG DIPUTAR</span>
          </Link>
          <span className="now-playing-source">{track.source === 'local' ? 'Lagu lokal' : 'Jamendo'}</span>
        </header>

        <div className="now-playing-main">
          <div className="now-playing-art-area">
            <div className="now-playing-art-frame">
              <img className="now-playing-cover" src={track.cover} alt={`Sampul ${track.album}`} />
            </div>
            <Visualizer mode={visualizerMode} className="now-playing-visualizer" />
          </div>

          <div className="now-playing-details">
            <p className="now-playing-album">{track.album}</p>
            <h1>{track.title}</h1>
            <span className="now-playing-artist">{track.artist}</span>
            <div className="now-playing-track-actions">
              <FavoriteButton track={track} />
              <TrackActionsMenu track={track} />
            </div>

            <div className="now-playing-progress">
              <input
                type="range"
                aria-label="Posisi lagu"
                min={0}
                max={duration || 1}
                step={0.1}
                value={Math.min(currentTime, duration || 1)}
                style={{
                  background: `linear-gradient(to right, #e0b5ff ${progress}%, rgba(255,255,255,.2) ${progress}%)`,
                }}
                disabled={!track}
                onChange={(event) => seek(Number(event.target.value))}
              />
              <div>
                <time>{formatTime(currentTime)}</time>
                <time>{formatTime(duration)}</time>
              </div>
            </div>

            <div className="now-playing-controls">
              <button
                className={`icon-button${shuffle ? ' is-active' : ''}`}
                type="button"
                aria-label={shuffle ? 'Matikan acak' : 'Aktifkan acak'}
                aria-pressed={shuffle}
                onClick={toggleShuffle}
              >
                <Shuffle aria-hidden="true" size={18} />
              </button>
              <button className="icon-button" type="button" aria-label="Lagu sebelumnya" onClick={prev}>
                <SkipBack aria-hidden="true" size={23} fill="currentColor" />
              </button>
              <button
                className="play-button"
                type="button"
                aria-label={isPlaying ? 'Jeda' : 'Putar'}
                onClick={togglePlay}
              >
                {isPlaying ? (
                  <Pause aria-hidden="true" size={21} fill="currentColor" />
                ) : (
                  <Play aria-hidden="true" size={21} fill="currentColor" />
                )}
              </button>
              <button className="icon-button" type="button" aria-label="Lagu berikutnya" onClick={next}>
                <SkipForward aria-hidden="true" size={23} fill="currentColor" />
              </button>
              <button
                className={`icon-button${repeat !== 'off' ? ' is-active' : ''}`}
                type="button"
                aria-label={`Mode ulang: ${repeat === 'off' ? 'mati' : repeat === 'all' ? 'semua lagu' : 'satu lagu'}`}
                aria-pressed={repeat !== 'off'}
                onClick={cycleRepeat}
              >
                <RepeatIcon aria-hidden="true" size={18} />
              </button>
            </div>

            <div className="now-playing-volume">
              <button
                className="icon-button"
                type="button"
                aria-label={isMuted ? 'Nyalakan suara' : 'Bisukan suara'}
                aria-pressed={isMuted}
                onClick={toggleMute}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX aria-hidden="true" size={17} />
                ) : (
                  <Volume2 aria-hidden="true" size={17} />
                )}
              </button>
              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(event) => setVolume(Number(event.target.value))}
              />
            </div>
          </div>
        </div>

        <section className="now-playing-extra" aria-label="Lirik dan antrean">
          <div className="now-playing-tabs" role="tablist" aria-label="Panel musik">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'lyrics'}
              className={activeTab === 'lyrics' ? 'is-active' : ''}
              onClick={() => setActiveTab('lyrics')}
            >
              <AudioLines aria-hidden="true" size={16} />
              Lirik
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'queue'}
              className={activeTab === 'queue' ? 'is-active' : ''}
              onClick={() => setActiveTab('queue')}
            >
              <ListMusic aria-hidden="true" size={16} />
              Antrean
            </button>
          </div>
          <div className="now-playing-tab-content" role="tabpanel">
            {activeTab === 'lyrics' ? (
              <LyricsPanel track={track} currentTime={currentTime} onSeek={seek} />
            ) : (
              <QueuePanel embedded />
            )}
          </div>
        </section>
      </div>
    </section>
  )
}

export default NowPlaying
