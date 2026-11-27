import { create } from 'zustand'
import type { PlayerState, RepeatMode } from '../types/player'
import type { Track } from '../types/track'
import { useLibraryStore } from './libraryStore'

const STORAGE_KEYS = {
  volume: 'karrim-player-volume',
  shuffle: 'karrim-player-shuffle',
  repeat: 'karrim-player-repeat',
  playbackRate: 'karrim-player-playback-rate',
  isMuted: 'karrim-player-muted',
} as const

function readVolume() {
  const raw = localStorage.getItem(STORAGE_KEYS.volume)
  if (raw === null) return 0.7
  const stored = Number(raw)
  return Number.isFinite(stored) && stored >= 0 && stored <= 1 ? stored : 0.7
}

function readShuffle() {
  return localStorage.getItem(STORAGE_KEYS.shuffle) === 'true'
}

function readRepeat(): RepeatMode {
  const stored = localStorage.getItem(STORAGE_KEYS.repeat)
  return stored === 'all' || stored === 'one' ? stored : 'off'
}

function readPlaybackRate() {
  const stored = Number(localStorage.getItem(STORAGE_KEYS.playbackRate))
  return Number.isFinite(stored) && stored >= 0.5 && stored <= 2 ? stored : 1
}

function readIsMuted() {
  const stored = localStorage.getItem(STORAGE_KEYS.isMuted)
  return stored === null ? initialVolume === 0 : stored === 'true'
}

function shuffleTracks(tracks: Track[]) {
  const shuffled = [...tracks]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }
  return shuffled
}

const initialVolume = readVolume()

function moveToTrack(
  track: Track,
  queueIndex: number,
  set: (partial: Partial<PlayerState>) => void,
  isPlaying = true,
) {
  useLibraryStore.getState().recordPlay(track)
  set({
    currentTrack: track,
    queueIndex,
    currentTime: 0,
    duration: track.duration,
    isPlaying,
    playbackError: null,
  })
}

function advance(
  set: (partial: Partial<PlayerState>) => void,
  get: () => PlayerState,
  ended: boolean,
) {
  const state = get()
  if (!state.queue.length || state.queueIndex < 0) {
    set({ isPlaying: false })
    return
  }

  if (ended && state.repeat === 'one') {
    if (state.audioElement) state.audioElement.currentTime = 0
    set({ currentTime: 0, isPlaying: true })
    return
  }

  let nextIndex: number
  if (state.queueIndex < state.queue.length - 1) {
    nextIndex = state.queueIndex + 1
  } else if (state.repeat === 'all') {
    nextIndex = 0
  } else {
    if (ended) set({ isPlaying: false, currentTime: state.duration })
    return
  }

  moveToTrack(
    state.queue[nextIndex],
    nextIndex,
    set,
    ended || state.isPlaying,
  )
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrack: null,
  queue: [],
  queueIndex: -1,
  isPlaying: false,
  volume: initialVolume,
  isMuted: readIsMuted(),
  currentTime: 0,
  duration: 0,
  shuffle: readShuffle(),
  repeat: readRepeat(),
  playbackRate: readPlaybackRate(),
  audioElement: null,
  playbackError: null,

  playTrack: (track) => {
    const audioElement = get().audioElement
    if (get().currentTrack?.id === track.id && audioElement) {
      audioElement.currentTime = 0
    }
    set({
      queue: [track],
      queueIndex: 0,
      currentTrack: track,
      currentTime: 0,
      duration: track.duration,
      isPlaying: true,
      playbackError: null,
    })
    useLibraryStore.getState().recordPlay(track)
  },
  playQueue: (tracks, startIndex) => {
    if (!tracks.length) return
    let queue = [...tracks]
    const requestedIndex = Number.isFinite(startIndex) ? Math.trunc(startIndex) : 0
    let queueIndex = Math.max(0, Math.min(requestedIndex, queue.length - 1))
    if (get().shuffle) {
      const selectedTrack = queue[queueIndex]
      queue = [selectedTrack, ...shuffleTracks(queue.filter((_, index) => index !== queueIndex))]
      queueIndex = 0
    }
    const state = get()
    if (state.currentTrack?.id === queue[queueIndex].id && state.audioElement) {
      state.audioElement.currentTime = 0
    }
    moveToTrack(queue[queueIndex], queueIndex, set)
    set({ queue })
  },
  togglePlay: () => {
    const state = get()
    if (!state.currentTrack) return
    if (!state.isPlaying && state.duration > 0 && state.currentTime >= state.duration) {
      if (state.audioElement) state.audioElement.currentTime = 0
      set({ currentTime: 0 })
    }
    set({ isPlaying: !state.isPlaying, playbackError: null })
  },
  next: () => advance(set, get, false),
  prev: () => {
    const state = get()
    if (!state.currentTrack) return
    if (state.currentTime > 3) {
      if (state.audioElement) state.audioElement.currentTime = 0
      set({ currentTime: 0 })
      return
    }
    if (state.queueIndex > 0) {
      moveToTrack(
        state.queue[state.queueIndex - 1],
        state.queueIndex - 1,
        set,
        state.isPlaying,
      )
      return
    }
    if (state.repeat === 'all' && state.queue.length > 1) {
      const previousIndex = state.queue.length - 1
      moveToTrack(
        state.queue[previousIndex],
        previousIndex,
        set,
        state.isPlaying,
      )
      return
    }
    if (state.audioElement) state.audioElement.currentTime = 0
    set({ currentTime: 0 })
  },
  handleEnded: () => advance(set, get, true),
  seek: (time) => {
    const { audioElement, duration } = get()
    const nextTime = Math.max(0, Math.min(time, duration || time))
    if (audioElement) audioElement.currentTime = nextTime
    set({ currentTime: nextTime })
  },
  setVolume: (volume) => {
    const nextVolume = Math.max(0, Math.min(volume, 1))
    localStorage.setItem(STORAGE_KEYS.volume, String(nextVolume))
    localStorage.setItem(STORAGE_KEYS.isMuted, String(nextVolume === 0))
    set({ volume: nextVolume, isMuted: nextVolume === 0 })
  },
  setPlaybackRate: (rate) => {
    if (!Number.isFinite(rate)) return
    const nextRate = Math.max(0.5, Math.min(2, rate))
    localStorage.setItem(STORAGE_KEYS.playbackRate, String(nextRate))
    set({ playbackRate: nextRate })
  },
  toggleMute: () => {
    const state = get()
    const volume = state.isMuted && state.volume === 0 ? 0.7 : state.volume
    if (volume !== state.volume) localStorage.setItem(STORAGE_KEYS.volume, String(volume))
    const isMuted = !state.isMuted
    localStorage.setItem(STORAGE_KEYS.isMuted, String(isMuted))
    set({ isMuted, volume })
  },
  toggleShuffle: () => {
    const state = get()
    const shuffle = !state.shuffle
    localStorage.setItem(STORAGE_KEYS.shuffle, String(shuffle))
    if (shuffle) {
      const firstUpcomingIndex = Math.max(0, state.queueIndex + 1)
      const queue = [
        ...state.queue.slice(0, firstUpcomingIndex),
        ...shuffleTracks(state.queue.slice(firstUpcomingIndex)),
      ]
      set({ shuffle, queue })
      return
    }
    set({ shuffle })
  },
  skipFailedTrack: () => {
    const state = get()
    if (!state.queue.length || state.queueIndex < 0) {
      set({ isPlaying: false })
      return
    }

    const nextIndex = state.queue.findIndex(
      (track, index) => index > state.queueIndex && track.id !== state.currentTrack?.id,
    )
    const wrappedIndex =
      nextIndex >= 0
        ? nextIndex
        : state.repeat === 'all'
          ? state.queue.findIndex((track) => track.id !== state.currentTrack?.id)
          : -1

    if (wrappedIndex < 0) {
      set({ isPlaying: false })
      return
    }

    moveToTrack(state.queue[wrappedIndex], wrappedIndex, set)
  },
  cycleRepeat: () => {
    const current = get().repeat
    const repeat: RepeatMode = current === 'off' ? 'all' : current === 'all' ? 'one' : 'off'
    localStorage.setItem(STORAGE_KEYS.repeat, repeat)
    set({ repeat })
  },
  addToQueue: (track) => set((state) => ({ queue: [...state.queue, track] })),
  playNext: (track) =>
    set((state) => {
      const insertAt = state.queueIndex >= 0 ? state.queueIndex + 1 : 0
      const queue = [...state.queue]
      queue.splice(insertAt, 0, track)
      return { queue }
    }),
  removeFromQueue: (index) => {
    const state = get()
    if (index < 0 || index >= state.queue.length) return
    const queue = state.queue.filter((_, queueIndex) => queueIndex !== index)
    if (index === state.queueIndex) {
      const nextIndex = Math.min(index, queue.length - 1)
      if (nextIndex < 0) {
        set({
          queue: [],
          queueIndex: -1,
          currentTrack: null,
          currentTime: 0,
          duration: 0,
          isPlaying: false,
        })
      } else {
        useLibraryStore.getState().recordPlay(queue[nextIndex])
        set({
          queue,
          queueIndex: nextIndex,
          currentTrack: queue[nextIndex],
          currentTime: 0,
          duration: queue[nextIndex].duration,
        })
      }
      return
    }
    set({ queue, queueIndex: index < state.queueIndex ? state.queueIndex - 1 : state.queueIndex })
  },
  removeTrack: (trackId) => {
    const state = get()
    useLibraryStore.getState().removeTrack(trackId)
    const queue = state.queue.filter((track) => track.id !== trackId)

    if (state.currentTrack?.id === trackId) {
      const nextTrack =
        state.queue
          .slice(Math.max(state.queueIndex + 1, 0))
          .find((track) => track.id !== trackId) ??
        state.queue
          .slice(0, Math.max(state.queueIndex, 0))
          .reverse()
          .find((track) => track.id !== trackId) ??
        null
      const queueIndex = nextTrack ? queue.indexOf(nextTrack) : -1
      set({
        currentTrack: nextTrack,
        queue,
        queueIndex,
        currentTime: 0,
        duration: nextTrack?.duration ?? 0,
        isPlaying: nextTrack ? state.isPlaying : false,
      })
      return
    }

    const removedBeforeCurrent = state.queue
      .slice(0, Math.max(state.queueIndex, 0))
      .filter((track) => track.id === trackId).length
    set({
      queue,
      queueIndex: state.queueIndex < 0 ? state.queueIndex : state.queueIndex - removedBeforeCurrent,
    })
  },
  replaceTrack: (track) => {
    const state = get()
    useLibraryStore.getState().updateTrack(track)
    set({
      currentTrack: state.currentTrack?.id === track.id ? track : state.currentTrack,
      queue: state.queue.map((queuedTrack) => (queuedTrack.id === track.id ? track : queuedTrack)),
    })
  },
  reorderQueue: (fromIndex, toIndex) => {
    const state = get()
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= state.queue.length ||
      toIndex >= state.queue.length ||
      fromIndex === toIndex
    ) {
      return
    }
    const queue = [...state.queue]
    const [track] = queue.splice(fromIndex, 1)
    queue.splice(toIndex, 0, track)
    let queueIndex = state.queueIndex
    if (queueIndex === fromIndex) queueIndex = toIndex
    else if (fromIndex < queueIndex && toIndex >= queueIndex) queueIndex -= 1
    else if (fromIndex > queueIndex && toIndex <= queueIndex) queueIndex += 1
    set({ queue, queueIndex })
  },
  clearQueue: () =>
    set({
      queue: [],
      queueIndex: -1,
      currentTrack: null,
      currentTime: 0,
      duration: 0,
      isPlaying: false,
      playbackError: null,
    }),
  setAudioElement: (audioElement) => set({ audioElement }),
  setCurrentTime: (currentTime) => set({ currentTime }),
  setDuration: (duration) => set({ duration }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setPlaybackError: (playbackError) => set({ playbackError }),
  setPlaybackPreferences: (preferences) => {
    const isMuted = preferences.isMuted || preferences.volume === 0
    localStorage.setItem(STORAGE_KEYS.volume, String(preferences.volume))
    localStorage.setItem(STORAGE_KEYS.isMuted, String(isMuted))
    localStorage.setItem(STORAGE_KEYS.shuffle, String(preferences.shuffle))
    localStorage.setItem(STORAGE_KEYS.repeat, preferences.repeat)
    localStorage.setItem(STORAGE_KEYS.playbackRate, String(preferences.playbackRate))
    set({ ...preferences, isMuted })
  },
}))
