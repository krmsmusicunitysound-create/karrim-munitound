export type VisualizerMode = 'bars' | 'wave' | 'circle'
export type EqualizerPreset = 'normal' | 'bass' | 'vocal' | 'rock' | 'custom'
export type SleepTimerMode = 'off' | '15' | '30' | '60' | 'end'

export interface AudioSettingsSnapshot {
  visualizerMode: VisualizerMode
  crossfadeSeconds: number
  equalizerPreset: EqualizerPreset
  equalizerBands: number[]
  sleepTimerMode: SleepTimerMode
  sleepTimerEndsAt: number | null
}

export interface AudioSettingsState extends AudioSettingsSnapshot {
  setVisualizerMode: (mode: VisualizerMode) => void
  setCrossfadeSeconds: (seconds: number) => void
  setEqualizerPreset: (preset: Exclude<EqualizerPreset, 'custom'>) => void
  setEqualizerBand: (index: number, gain: number) => void
  setSleepTimerMode: (mode: SleepTimerMode) => void
  clearSleepTimer: () => void
  setAudioSettings: (settings: AudioSettingsSnapshot) => void
}
