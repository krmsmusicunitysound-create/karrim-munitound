import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AudioSettingsState, EqualizerPreset } from '../types/audioSettings'

export const EQUALIZER_PRESETS: Record<Exclude<EqualizerPreset, 'custom'>, number[]> = {
  normal: [0, 0, 0, 0, 0],
  bass: [7, 5, 1, 0, 0],
  vocal: [-2, 1, 4, 4, 1],
  rock: [5, 3, -1, 3, 5],
}

export const useAudioSettingsStore = create<AudioSettingsState>()(
  persist(
    (set) => ({
      visualizerMode: 'bars',
      crossfadeSeconds: 0,
      equalizerPreset: 'normal',
      equalizerBands: [...EQUALIZER_PRESETS.normal],
      sleepTimerMode: 'off',
      sleepTimerEndsAt: null,
      setVisualizerMode: (visualizerMode) => set({ visualizerMode }),
      setCrossfadeSeconds: (seconds) => {
        if (!Number.isFinite(seconds)) return
        set({ crossfadeSeconds: Math.max(0, Math.min(10, Math.round(seconds))) })
      },
      setEqualizerPreset: (equalizerPreset) =>
        set({
          equalizerPreset,
          equalizerBands: [...EQUALIZER_PRESETS[equalizerPreset]],
        }),
      setEqualizerBand: (index, gain) => {
        if (index < 0 || index >= 5 || !Number.isFinite(gain)) return
        set((state) => {
          const equalizerBands = [...state.equalizerBands]
          equalizerBands[index] = Math.max(-12, Math.min(12, gain))
          return { equalizerPreset: 'custom', equalizerBands }
        })
      },
      setSleepTimerMode: (sleepTimerMode) => {
        const minutes = Number(sleepTimerMode)
        const sleepTimerEndsAt =
          sleepTimerMode === 'off' || sleepTimerMode === 'end'
            ? null
            : Date.now() + minutes * 60_000
        set({ sleepTimerMode, sleepTimerEndsAt })
      },
      clearSleepTimer: () => set({ sleepTimerMode: 'off', sleepTimerEndsAt: null }),
      setAudioSettings: (settings) => set(settings),
    }),
    { name: 'karrim-audio-settings' },
  ),
)
