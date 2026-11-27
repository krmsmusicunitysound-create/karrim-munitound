import { useLibraryStore } from '../store/libraryStore'
import { usePlayerStore } from '../store/playerStore'
import { useAudioSettingsStore } from '../store/audioSettingsStore'
import type {
  LibraryBackup,
  LibrarySnapshot,
  Playlist,
  PlayerPreferences,
  TrackHistoryEntry,
} from '../types/library'
import type { AudioSettingsSnapshot } from '../types/audioSettings'
import type { Track } from '../types/track'

type PlayerPreferencesInput = Pick<
  PlayerPreferences,
  'volume' | 'shuffle' | 'repeat' | 'playbackRate'
> &
  Partial<Pick<PlayerPreferences, 'isMuted'>> &
  Partial<AudioSettingsSnapshot>

const DEFAULT_AUDIO_SETTINGS: AudioSettingsSnapshot = {
  visualizerMode: 'bars',
  crossfadeSeconds: 0,
  equalizerPreset: 'normal',
  equalizerBands: [0, 0, 0, 0, 0],
  sleepTimerMode: 'off',
  sleepTimerEndsAt: null,
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isTrack(value: unknown): value is Track {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.artist === 'string' &&
    typeof value.album === 'string' &&
    typeof value.cover === 'string' &&
    typeof value.duration === 'number' &&
    typeof value.audioUrl === 'string' &&
    (value.source === 'jamendo' || value.source === 'local')
  )
}

function isPlaylist(value: unknown): value is Playlist {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    isRecord(value.cover) &&
    (value.cover.type === 'gradient' || value.cover.type === 'image') &&
    typeof value.cover.value === 'string' &&
    Array.isArray(value.tracks) &&
    value.tracks.every(isTrack) &&
    typeof value.createdAt === 'number' &&
    typeof value.updatedAt === 'number'
  )
}

function isHistoryEntry(value: unknown): value is TrackHistoryEntry {
  return (
    isRecord(value) &&
    isTrack(value.track) &&
    typeof value.playedAt === 'number' &&
    Number.isFinite(value.playedAt)
  )
}

function isPlayerPreferences(value: unknown): value is PlayerPreferencesInput {
  const includesAudioSettings =
    isRecord(value) &&
    [
      'visualizerMode',
      'crossfadeSeconds',
      'equalizerPreset',
      'equalizerBands',
      'sleepTimerMode',
      'sleepTimerEndsAt',
    ].some((key) => key in value)
  return (
    isRecord(value) &&
    typeof value.volume === 'number' &&
    Number.isFinite(value.volume) &&
    value.volume >= 0 &&
    value.volume <= 1 &&
    (value.isMuted === undefined || typeof value.isMuted === 'boolean') &&
    typeof value.shuffle === 'boolean' &&
    (value.repeat === 'off' || value.repeat === 'all' || value.repeat === 'one') &&
    typeof value.playbackRate === 'number' &&
    Number.isFinite(value.playbackRate) &&
    value.playbackRate >= 0.5 &&
    value.playbackRate <= 2 &&
    (!includesAudioSettings || isAudioSettingsSnapshot(value))
  )
}

function isAudioSettingsSnapshot(value: unknown): value is AudioSettingsSnapshot {
  return (
    isRecord(value) &&
    (value.visualizerMode === 'bars' ||
      value.visualizerMode === 'wave' ||
      value.visualizerMode === 'circle') &&
    typeof value.crossfadeSeconds === 'number' &&
    Number.isFinite(value.crossfadeSeconds) &&
    value.crossfadeSeconds >= 0 &&
    value.crossfadeSeconds <= 10 &&
    (value.equalizerPreset === 'normal' ||
      value.equalizerPreset === 'bass' ||
      value.equalizerPreset === 'vocal' ||
      value.equalizerPreset === 'rock' ||
      value.equalizerPreset === 'custom') &&
    Array.isArray(value.equalizerBands) &&
    value.equalizerBands.length === 5 &&
    value.equalizerBands.every(
      (gain) => typeof gain === 'number' && Number.isFinite(gain) && gain >= -12 && gain <= 12,
    ) &&
    (value.sleepTimerMode === 'off' ||
      value.sleepTimerMode === '15' ||
      value.sleepTimerMode === '30' ||
      value.sleepTimerMode === '60' ||
      value.sleepTimerMode === 'end') &&
    (value.sleepTimerEndsAt === null ||
      (typeof value.sleepTimerEndsAt === 'number' && Number.isFinite(value.sleepTimerEndsAt)))
  )
}

function getAudioSettings(value: PlayerPreferencesInput): AudioSettingsSnapshot {
  const includesAudioSettings = 'visualizerMode' in value
  if (!includesAudioSettings) return DEFAULT_AUDIO_SETTINGS
  if (!isAudioSettingsSnapshot(value)) {
    throw new Error('Pengaturan audio di file backup tidak valid.')
  }
  return {
    visualizerMode: value.visualizerMode,
    crossfadeSeconds: value.crossfadeSeconds,
    equalizerPreset: value.equalizerPreset,
    equalizerBands: value.equalizerBands,
    sleepTimerMode: value.sleepTimerMode,
    sleepTimerEndsAt: value.sleepTimerEndsAt,
  }
}

function parseLibrarySnapshot(value: unknown): LibrarySnapshot {
  if (
    !isRecord(value) ||
    !Array.isArray(value.playlists) ||
    !value.playlists.every(isPlaylist) ||
    !Array.isArray(value.favorites) ||
    !value.favorites.every(isTrack) ||
    !Array.isArray(value.history) ||
    !value.history.every(isHistoryEntry) ||
    !isRecord(value.playCount) ||
    !Object.values(value.playCount).every(
      (count) => typeof count === 'number' && Number.isFinite(count) && count >= 0,
    ) ||
    !isRecord(value.tracksById) ||
    !Object.values(value.tracksById).every(isTrack) ||
    typeof value.totalListeningSeconds !== 'number' ||
    !Number.isFinite(value.totalListeningSeconds) ||
    value.totalListeningSeconds < 0
  ) {
    throw new Error('File backup berisi data library yang tidak valid.')
  }

  return {
    playlists: value.playlists,
    favorites: value.favorites,
    history: value.history.slice(0, 100),
    playCount: value.playCount as Record<string, number>,
    tracksById: value.tracksById as Record<string, Track>,
    totalListeningSeconds: value.totalListeningSeconds,
  }
}

export function createLibraryBackup(): LibraryBackup {
  const library = useLibraryStore.getState()
  const player = usePlayerStore.getState()
  const audioSettings = useAudioSettingsStore.getState()

  return {
    format: 'karrim-munitound-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    library: {
      playlists: library.playlists,
      favorites: library.favorites,
      history: library.history,
      playCount: library.playCount,
      tracksById: library.tracksById,
      totalListeningSeconds: library.totalListeningSeconds,
    },
    settings: {
      volume: player.volume,
      isMuted: player.isMuted,
      shuffle: player.shuffle,
      repeat: player.repeat,
      playbackRate: player.playbackRate,
      visualizerMode: audioSettings.visualizerMode,
      crossfadeSeconds: audioSettings.crossfadeSeconds,
      equalizerPreset: audioSettings.equalizerPreset,
      equalizerBands: audioSettings.equalizerBands,
      sleepTimerMode: audioSettings.sleepTimerMode,
      sleepTimerEndsAt: audioSettings.sleepTimerEndsAt,
    },
  }
}

export function parseLibraryBackup(content: string): LibraryBackup {
  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('File backup bukan JSON yang valid.')
    throw error
  }

  if (!isRecord(parsed) || parsed.format !== 'karrim-munitound-backup' || parsed.version !== 1) {
    throw new Error('Format backup tidak didukung atau datanya tidak lengkap.')
  }
  const settings = parsed.settings
  if (!isPlayerPreferences(settings)) {
    throw new Error('Format backup tidak didukung atau datanya tidak lengkap.')
  }

  return {
    format: 'karrim-munitound-backup',
    version: 1,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
    library: parseLibrarySnapshot(parsed.library),
    settings: {
      volume: settings.volume,
      isMuted: settings.isMuted ?? (settings.volume === 0),
      shuffle: settings.shuffle,
      repeat: settings.repeat,
      playbackRate: settings.playbackRate,
      ...getAudioSettings(settings),
    },
  }
}

export function restoreLibraryBackup(backup: LibraryBackup) {
  useLibraryStore.getState().replaceLibraryData(backup.library)
  const { volume, isMuted, shuffle, repeat, playbackRate, ...audioSettings } = backup.settings
  usePlayerStore.getState().setPlaybackPreferences({
    volume,
    isMuted,
    shuffle,
    repeat,
    playbackRate,
  })
  useAudioSettingsStore.getState().setAudioSettings(audioSettings)
}
