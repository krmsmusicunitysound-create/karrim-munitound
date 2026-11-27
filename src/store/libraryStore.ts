import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { LibrarySnapshot, LibraryState, Playlist, TrackHistoryEntry } from '../types/library'
import type { Track } from '../types/track'
import { getRandomPlaylistGradient } from '../utils/playlistGradients'

const HISTORY_LIMIT = 100

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isTrack(value: unknown): value is Track {
  if (!isRecord(value)) return false
  return (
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

function readLegacyTracks() {
  const saved = localStorage.getItem('karrim-player-recently-played')
  if (!saved) return []
  try {
    const parsed: unknown = JSON.parse(saved)
    return Array.isArray(parsed) ? parsed.filter(isTrack) : []
  } catch (error) {
    if (error instanceof SyntaxError) return []
    throw error
  }
}

function readLegacyFavoriteIds() {
  const saved = localStorage.getItem('karrim-player-likes')
  if (!saved) return []
  try {
    const parsed: unknown = JSON.parse(saved)
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch (error) {
    if (error instanceof SyntaxError) return []
    throw error
  }
}

const legacyTracks = readLegacyTracks()
const legacyFavoriteIds = new Set(readLegacyFavoriteIds())

function moveTrack<T>(items: T[], fromIndex: number, toIndex: number) {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items
  }
  const next = [...items]
  const [item] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, item)
  return next
}

const legacyHistory: TrackHistoryEntry[] = legacyTracks.map((track, index) => ({
  track,
  playedAt: Date.now() - index,
}))

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set) => ({
      playlists: [],
      favorites: legacyTracks.filter((track) => legacyFavoriteIds.has(track.id)),
      history: legacyHistory.slice(0, HISTORY_LIMIT),
      playCount: {},
      tracksById: Object.fromEntries(legacyTracks.map((track) => [track.id, track])),
      totalListeningSeconds: 0,

      createPlaylist: (name, description = '') => {
        const id = crypto.randomUUID()
        const now = Date.now()
        const playlist: Playlist = {
          id,
          name: name.trim() || 'Playlist baru',
          description: description.trim(),
          cover: { type: 'gradient', value: getRandomPlaylistGradient() },
          tracks: [],
          createdAt: now,
          updatedAt: now,
        }
        set((state) => ({ playlists: [...state.playlists, playlist] }))
        return id
      },
      updatePlaylist: (playlistId, changes) =>
        set((state) => ({
          playlists: state.playlists.map((playlist) =>
            playlist.id === playlistId
              ? { ...playlist, ...changes, updatedAt: Date.now() }
              : playlist,
          ),
        })),
      deletePlaylist: (playlistId) =>
        set((state) => ({
          playlists: state.playlists.filter((playlist) => playlist.id !== playlistId),
        })),
      addTrackToPlaylist: (playlistId, track) =>
        set((state) => ({
          playlists: state.playlists.map((playlist) =>
            playlist.id === playlistId && !playlist.tracks.some((item) => item.id === track.id)
              ? { ...playlist, tracks: [...playlist.tracks, track], updatedAt: Date.now() }
              : playlist,
          ),
          tracksById: { ...state.tracksById, [track.id]: track },
        })),
      removeTrackFromPlaylist: (playlistId, trackId) =>
        set((state) => ({
          playlists: state.playlists.map((playlist) =>
            playlist.id === playlistId
              ? {
                  ...playlist,
                  tracks: playlist.tracks.filter((track) => track.id !== trackId),
                  updatedAt: Date.now(),
                }
              : playlist,
          ),
        })),
      reorderPlaylistTracks: (playlistId, fromIndex, toIndex) =>
        set((state) => ({
          playlists: state.playlists.map((playlist) =>
            playlist.id === playlistId
              ? {
                  ...playlist,
                  tracks: moveTrack(playlist.tracks, fromIndex, toIndex),
                  updatedAt: Date.now(),
                }
              : playlist,
          ),
        })),
      toggleFavorite: (track) =>
        set((state) => {
          const exists = state.favorites.some((favorite) => favorite.id === track.id)
          return {
            favorites: exists
              ? state.favorites.filter((favorite) => favorite.id !== track.id)
              : [...state.favorites, track],
            tracksById: { ...state.tracksById, [track.id]: track },
          }
        }),
      recordPlay: (track) =>
        set((state) => ({
          history: [{ track, playedAt: Date.now() }, ...state.history].slice(0, HISTORY_LIMIT),
          playCount: { ...state.playCount, [track.id]: (state.playCount[track.id] ?? 0) + 1 },
          tracksById: { ...state.tracksById, [track.id]: track },
        })),
      recordListeningTime: (seconds) => {
        if (!Number.isFinite(seconds) || seconds <= 0) return
        set((state) => ({ totalListeningSeconds: state.totalListeningSeconds + seconds }))
      },
      clearHistory: () => set({ history: [] }),
      removeTrack: (trackId) =>
        set((state) => {
          const playCount = { ...state.playCount }
          const tracksById = { ...state.tracksById }
          delete playCount[trackId]
          delete tracksById[trackId]
          return {
            favorites: state.favorites.filter((track) => track.id !== trackId),
            history: state.history.filter((entry) => entry.track.id !== trackId),
            playlists: state.playlists.map((playlist) => ({
              ...playlist,
              tracks: playlist.tracks.filter((track) => track.id !== trackId),
            })),
            playCount,
            tracksById,
          }
        }),
      updateTrack: (track) =>
        set((state) => ({
          favorites: state.favorites.map((favorite) => (favorite.id === track.id ? track : favorite)),
          history: state.history.map((entry) =>
            entry.track.id === track.id ? { ...entry, track } : entry,
          ),
          playlists: state.playlists.map((playlist) => ({
            ...playlist,
            tracks: playlist.tracks.map((item) => (item.id === track.id ? track : item)),
          })),
          tracksById: { ...state.tracksById, [track.id]: track },
        })),
      replaceLibraryData: (data: LibrarySnapshot) =>
        set({
          playlists: data.playlists,
          favorites: data.favorites,
          history: data.history.slice(0, HISTORY_LIMIT),
          playCount: data.playCount,
          tracksById: data.tracksById,
          totalListeningSeconds: data.totalListeningSeconds,
        }),
    }),
    { name: 'karrim-library' },
  ),
)
