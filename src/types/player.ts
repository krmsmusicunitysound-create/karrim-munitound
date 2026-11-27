import type { Track } from './track'

export type RepeatMode = 'off' | 'all' | 'one'

export interface PlayerState {
  currentTrack: Track | null
  queue: Track[]
  queueIndex: number
  isPlaying: boolean
  volume: number
  isMuted: boolean
  currentTime: number
  duration: number
  shuffle: boolean
  repeat: RepeatMode
  playbackRate: number
  audioElement: HTMLAudioElement | null
  playbackError: string | null
  playTrack: (track: Track) => void
  playQueue: (tracks: Track[], startIndex: number) => void
  togglePlay: () => void
  next: () => void
  prev: () => void
  handleEnded: () => void
  seek: (time: number) => void
  setVolume: (volume: number) => void
  setPlaybackRate: (rate: number) => void
  toggleMute: () => void
  toggleShuffle: () => void
  cycleRepeat: () => void
  addToQueue: (track: Track) => void
  playNext: (track: Track) => void
  removeFromQueue: (index: number) => void
  skipFailedTrack: () => void
  removeTrack: (trackId: string) => void
  replaceTrack: (track: Track) => void
  reorderQueue: (fromIndex: number, toIndex: number) => void
  clearQueue: () => void
  setAudioElement: (audioElement: HTMLAudioElement | null) => void
  setCurrentTime: (time: number) => void
  setDuration: (duration: number) => void
  setIsPlaying: (isPlaying: boolean) => void
  setPlaybackError: (message: string | null) => void
  setPlaybackPreferences: (
    preferences: Pick<PlayerState, 'volume' | 'isMuted' | 'shuffle' | 'repeat' | 'playbackRate'>,
  ) => void
}
