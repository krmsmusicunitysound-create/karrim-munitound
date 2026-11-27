import {
  AudioLines,
  Download,
  Gauge,
  Repeat,
  Settings as SettingsIcon,
  Timer,
  Upload,
  Waves,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ChangeEvent } from 'react'
import usePageTitle from '../hooks/usePageTitle'
import {
  createLibraryBackup,
  parseLibraryBackup,
  restoreLibraryBackup,
} from '../services/libraryBackup'
import { useAudioSettingsStore } from '../store/audioSettingsStore'
import { usePlayerStore } from '../store/playerStore'

const EQUALIZER_BANDS = [
  { frequency: '60 Hz', label: 'Sub-bass' },
  { frequency: '250 Hz', label: 'Bass' },
  { frequency: '1 kHz', label: 'Mid' },
  { frequency: '4 kHz', label: 'Presence' },
  { frequency: '12 kHz', label: 'Treble' },
]

function formatRemainingTime(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000))
  const minutes = Math.floor(seconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

function Settings() {
  usePageTitle('Pengaturan')
  const [backupMessage, setBackupMessage] = useState<string | null>(null)
  const [backupError, setBackupError] = useState<string | null>(null)
  const [now, setNow] = useState(0)
  const visualizerMode = useAudioSettingsStore((state) => state.visualizerMode)
  const crossfadeSeconds = useAudioSettingsStore((state) => state.crossfadeSeconds)
  const equalizerPreset = useAudioSettingsStore((state) => state.equalizerPreset)
  const equalizerBands = useAudioSettingsStore((state) => state.equalizerBands)
  const sleepTimerMode = useAudioSettingsStore((state) => state.sleepTimerMode)
  const sleepTimerEndsAt = useAudioSettingsStore((state) => state.sleepTimerEndsAt)
  const setVisualizerMode = useAudioSettingsStore((state) => state.setVisualizerMode)
  const setCrossfadeSeconds = useAudioSettingsStore((state) => state.setCrossfadeSeconds)
  const setEqualizerPreset = useAudioSettingsStore((state) => state.setEqualizerPreset)
  const setEqualizerBand = useAudioSettingsStore((state) => state.setEqualizerBand)
  const setSleepTimerMode = useAudioSettingsStore((state) => state.setSleepTimerMode)
  const clearSleepTimer = useAudioSettingsStore((state) => state.clearSleepTimer)
  const playbackRate = usePlayerStore((state) => state.playbackRate)
  const setPlaybackRate = usePlayerStore((state) => state.setPlaybackRate)

  useEffect(() => {
    if (!sleepTimerEndsAt) return
    const initialUpdate = window.setTimeout(() => setNow(Date.now()), 0)
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => {
      window.clearTimeout(initialUpdate)
      window.clearInterval(interval)
    }
  }, [sleepTimerEndsAt])

  const exportBackup = () => {
    setBackupError(null)
    try {
      const backup = createLibraryBackup()
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const objectUrl = URL.createObjectURL(blob)
      const download = document.createElement('a')
      download.href = objectUrl
      download.download = `karrim-munitound-backup-${new Date().toISOString().slice(0, 10)}.json`
      download.click()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
      setBackupMessage('Backup berhasil diunduh.')
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : 'Backup tidak dapat dibuat.')
    }
  }

  const importBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setBackupMessage(null)
    setBackupError(null)
    if (
      !window.confirm(
        'Import akan mengganti playlist, favorit, riwayat, statistik, dan pengaturan saat ini. Lanjutkan?',
      )
    ) {
      return
    }

    try {
      const backup = parseLibraryBackup(await file.text())
      restoreLibraryBackup(backup)
      setBackupMessage('Data dan pengaturan berhasil dipulihkan.')
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : 'File backup tidak dapat diimpor.')
    }
  }

  const handleVisualizerChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const mode = event.target.value
    if (mode === 'bars' || mode === 'wave' || mode === 'circle') {
      setVisualizerMode(mode)
    }
  }

  const handlePresetChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const preset = event.target.value
    if (preset === 'normal' || preset === 'bass' || preset === 'vocal' || preset === 'rock') {
      setEqualizerPreset(preset)
    }
  }

  return (
    <section className="page-section settings-page">
      <p className="eyebrow">KARRIM MUNITOUND</p>
      <h1>Pengaturan</h1>

      <section className="settings-card audio-settings-card" aria-labelledby="audio-settings-heading">
        <span className="empty-icon">
          <AudioLines aria-hidden="true" size={25} />
        </span>
        <div className="settings-card-copy">
          <h2 id="audio-settings-heading">Audio &amp; visualizer</h2>
          <p>Atur tampilan, tempo, transisi, equalizer, dan timer tidur.</p>
        </div>

        <div className="audio-settings-controls">
          <label className="settings-control">
            <span><Waves aria-hidden="true" size={16} /> Mode visualizer</span>
            <select aria-label="Mode visualizer" value={visualizerMode} onChange={handleVisualizerChange}>
              <option value="bars">Bar</option>
              <option value="wave">Gelombang</option>
              <option value="circle">Lingkaran</option>
            </select>
          </label>

          <label className="settings-control settings-range-control">
            <span><Gauge aria-hidden="true" size={16} /> Kecepatan putar <strong>{playbackRate.toFixed(1)}x</strong></span>
            <input
              type="range"
              aria-label="Kecepatan putar"
              min={0.5}
              max={2}
              step={0.1}
              value={playbackRate}
              onChange={(event) => setPlaybackRate(Number(event.target.value))}
            />
            <small>0.5x – 2x</small>
          </label>

          <label className="settings-control settings-range-control">
            <span><Repeat aria-hidden="true" size={16} /> Crossfade <strong>{crossfadeSeconds} detik</strong></span>
            <input
              type="range"
              aria-label="Durasi crossfade"
              min={0}
              max={10}
              step={1}
              value={crossfadeSeconds}
              onChange={(event) => setCrossfadeSeconds(Number(event.target.value))}
            />
            <small>Fade-out lalu fade-in sebelum/ketika berganti lagu.</small>
          </label>

          <div className="settings-control equalizer-control">
            <label htmlFor="equalizer-preset">
              <span><AudioLines aria-hidden="true" size={16} /> Equalizer 5-band</span>
            </label>
            <select
              id="equalizer-preset"
              aria-label="Preset equalizer"
              value={equalizerPreset}
              onChange={handlePresetChange}
            >
              <option value="normal">Normal</option>
              <option value="bass">Bass Boost</option>
              <option value="vocal">Vocal</option>
              <option value="rock">Rock</option>
              <option value="custom" disabled>Custom</option>
            </select>
            <div className="equalizer-bands">
              {EQUALIZER_BANDS.map((band, index) => (
                <label key={band.frequency}>
                  <span>{band.frequency}</span>
                  <input
                    type="range"
                    aria-label={`Equalizer ${band.label}`}
                    min={-12}
                    max={12}
                    step={1}
                    value={equalizerBands[index] ?? 0}
                    onChange={(event) => setEqualizerBand(index, Number(event.target.value))}
                  />
                </label>
              ))}
            </div>
          </div>

          <label className="settings-control">
            <span><Timer aria-hidden="true" size={16} /> Sleep timer</span>
            <select
              aria-label="Sleep timer"
              value={sleepTimerMode}
              onChange={(event) => {
                const mode = event.target.value
                if (mode === 'off' || mode === '15' || mode === '30' || mode === '60' || mode === 'end') {
                  setSleepTimerMode(mode)
                }
              }}
            >
              <option value="off">Mati</option>
              <option value="15">15 menit</option>
              <option value="30">30 menit</option>
              <option value="60">60 menit</option>
              <option value="end">Akhir lagu</option>
            </select>
            {sleepTimerMode !== 'off' && (
              <small className="sleep-timer-status" role="status">
                {sleepTimerMode === 'end'
                  ? 'Pemutaran berhenti setelah lagu ini selesai.'
                  : `Berhenti dalam ${formatRemainingTime((sleepTimerEndsAt ?? now) - now)}.`}
                <button type="button" className="text-button" onClick={clearSleepTimer}>
                  Batalkan
                </button>
              </small>
            )}
          </label>
        </div>
      </section>

      <div className="settings-card settings-backup-card">
        <span className="empty-icon">
          <SettingsIcon aria-hidden="true" size={25} />
        </span>
        <div className="settings-card-copy">
          <h2>Backup &amp; pemulihan</h2>
          <p>
            Ekspor atau pulihkan playlist, lagu disukai, riwayat, statistik, dan pengaturan pemutar
            sebagai file JSON.
          </p>
        </div>
        <div className="settings-backup-actions">
          <button className="primary-button" type="button" onClick={exportBackup}>
            <Download aria-hidden="true" size={17} />
            Ekspor backup
          </button>
          <label className="secondary-button settings-import-button">
            <Upload aria-hidden="true" size={17} />
            Impor backup
            <input
              className="visually-hidden"
              type="file"
              accept=".json,application/json"
              aria-label="Pilih file backup JSON"
              onChange={(event) => void importBackup(event)}
            />
          </label>
        </div>
        <p className="settings-backup-note">
          File audio lokal tidak disertakan dalam JSON. Setelah pindah perangkat, unggah ulang file
          audio untuk memutarnya.
        </p>
        {backupMessage && <p className="settings-message" role="status">{backupMessage}</p>}
        {backupError && <p className="local-action-error" role="alert">{backupError}</p>}
      </div>
    </section>
  )
}

export default Settings
