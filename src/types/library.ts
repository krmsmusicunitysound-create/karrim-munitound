import type { Track } from './track'
import type { AudioSettingsSnapshot } from './audioSettings'

export interface PlaylistCover {
  type: 'gradient' | 'image'
  value: string
}

export interface Playlist {
  id: string
  name: string
  description: string
  cover: PlaylistCover
  tracks: Track[]
  createdAt: number
  updatedAt: number
}

export interface TrackHistoryEntry {
  track: Track
  playedAt: number
}

export interface LibrarySnapshot {
  playlists: Playlist[]
  favorites: Track[]
  history: TrackHistoryEntry[]
  playCount: Record<string, number>
  tracksById: Record<string, Track>
  totalListeningSeconds: number
}

export interface PlayerPreferences extends AudioSettingsSnapshot {
  volume: number
  isMuted: boolean
  shuffle: boolean
  repeat: 'off' | 'all' | 'one'
  playbackRate: number
}

export interface LibraryBackup {
  format: 'karrim-munitound-backup'
  version: 1
  exportedAt: string
  library: LibrarySnapshot
  settings: PlayerPreferences
}

export interface LibraryState extends LibrarySnapshot {
  createPlaylist: (name: string, description?: string) => string
  updatePlaylist: (playlistId: string, changes: Partial<Pick<Playlist, 'name' | 'description' | 'cover'>>) => void
  deletePlaylist: (playlistId: string) => void
  addTrackToPlaylist: (playlistId: string, track: Track) => void
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void
  reorderPlaylistTracks: (playlistId: string, fromIndex: number, toIndex: number) => void
  toggleFavorite: (track: Track) => void
  recordPlay: (track: Track) => void
  recordListeningTime: (seconds: number) => void
  clearHistory: () => void
  removeTrack: (trackId: string) => void
  updateTrack: (track: Track) => void
  replaceLibraryData: (data: LibrarySnapshot) => void
}

export type LibraryTab = 'playlists' | 'local' | 'favorites' | 'history'
