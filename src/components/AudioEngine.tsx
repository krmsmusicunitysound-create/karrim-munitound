import { useCallback, useEffect, useRef, useState } from 'react'
import { getLocalTrackBlob } from '../services/localDB'
import { ensureAudioGraph, updateAudioEqualizer } from '../services/audioGraph'
import { markTrackUnstreamable } from '../services/jamendo'
import { useAudioSettingsStore } from '../store/audioSettingsStore'
import { useLibraryStore } from '../store/libraryStore'
import { usePlayerStore } from '../store/playerStore'

function AudioEngine() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null)
  const [audioGeneration, setAudioGeneration] = useState(0)
  const [fallbackTrackIds, setFallbackTrackIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const fallbackTrackIdsRef = useRef<ReadonlySet<string>>(fallbackTrackIds)
  const activeObjectUrl = useRef<string | null>(null)
  const loadedTrackId = useRef<string | null>(null)
  const skipPauseEvent = useRef(false)
  const previousPlaybackTime = useRef<number | null>(null)
  const unrecordedListeningSeconds = useRef(0)
  const outputGain = useRef(1)
  const fadeInTrackId = useRef<string | null>(null)
  const recentFailure = useRef<{ audio: HTMLAudioElement; trackId: string; at: number } | null>(null)
  const errorNoticeTimeout = useRef<number | null>(null)
  const startingAudio = useRef<{ audio: HTMLAudioElement; trackId: string } | null>(null)
  const preservePlayingOnPause = useRef(new WeakSet<HTMLAudioElement>())
  const setAudioNode = useCallback((audio: HTMLAudioElement | null) => {
    audioRef.current = audio
    setAudioElement(audio)
  }, [])
  const currentTrack = usePlayerStore((state) => state.currentTrack)
  const isPlaying = usePlayerStore((state) => state.isPlaying)
  const volume = usePlayerStore((state) => state.volume)
  const isMuted = usePlayerStore((state) => state.isMuted)
  const playbackRate = usePlayerStore((state) => state.playbackRate)
  const currentTime = usePlayerStore((state) => state.currentTime)
  const duration = usePlayerStore((state) => state.duration)
  const equalizerPreset = useAudioSettingsStore((state) => state.equalizerPreset)
  const equalizerBands = useAudioSettingsStore((state) => state.equalizerBands)
  const sleepTimerMode = useAudioSettingsStore((state) => state.sleepTimerMode)
  const sleepTimerEndsAt = useAudioSettingsStore((state) => state.sleepTimerEndsAt)

  const handleAudioFailure = useCallback((audio: HTMLAudioElement, error: unknown) => {
    const player = usePlayerStore.getState()
    const track = player.currentTrack
    if (!track || player.audioElement !== audio) return

    const previousFailure = recentFailure.current
    if (
      previousFailure?.audio === audio &&
      previousFailure.trackId === track.id &&
      Date.now() - previousFailure.at < 500
    ) {
      return
    }
    recentFailure.current = { audio, trackId: track.id, at: Date.now() }

    if (track.source === 'jamendo' && !fallbackTrackIdsRef.current.has(track.id)) {
      if (!audio.paused) {
        preservePlayingOnPause.current.add(audio)
        audio.pause()
      }
      const nextFallbackTrackIds = new Set(fallbackTrackIdsRef.current)
      nextFallbackTrackIds.add(track.id)
      fallbackTrackIdsRef.current = nextFallbackTrackIds
      setFallbackTrackIds(nextFallbackTrackIds)
      setAudioGeneration((generation) => generation + 1)
      return
    }

    audio.pause()
    if (track.source === 'jamendo') markTrackUnstreamable(track.id)
    const canContinue =
      player.queue.some(
        (queuedTrack, index) => index > player.queueIndex && queuedTrack.id !== track.id,
      ) ||
      (player.repeat === 'all' && player.queue.some((queuedTrack) => queuedTrack.id !== track.id))
    player.skipFailedTrack()
    usePlayerStore.getState().setPlaybackError(
      canContinue
        ? `Tidak dapat memutar "${track.title}". Melanjutkan ke lagu berikutnya.`
        : `Tidak dapat memutar "${track.title}".`,
    )
    if (errorNoticeTimeout.current !== null) {
      window.clearTimeout(errorNoticeTimeout.current)
    }
    errorNoticeTimeout.current = window.setTimeout(() => {
      usePlayerStore.getState().setPlaybackError(null)
      errorNoticeTimeout.current = null
    }, 3000)
    console.warn(`Audio track ${track.id} gagal dimuat setelah percobaan ulang.`, error)
  }, [])

  const playLoadedTrack = useCallback(
    async (audio: HTMLAudioElement, trackId: string) => {
      if (
        (startingAudio.current?.audio === audio && startingAudio.current.trackId === trackId) ||
        !audio.paused
      ) {
        return
      }
      startingAudio.current = { audio, trackId }
      try {
        if (!fallbackTrackIdsRef.current.has(trackId)) await ensureAudioGraph(audio)
        const state = usePlayerStore.getState()
        if (
          state.audioElement !== audio ||
          state.currentTrack?.id !== trackId ||
          !state.isPlaying
        ) {
          return
        }
        await audio.play()
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        if (usePlayerStore.getState().currentTrack?.id === trackId) {
          handleAudioFailure(audio, error)
        }
      } finally {
        if (
          startingAudio.current?.audio === audio &&
          startingAudio.current.trackId === trackId
        ) {
          startingAudio.current = null
        }
      }
    },
    [handleAudioFailure],
  )

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || audio !== audioElement) return

    const store = usePlayerStore.getState()
    store.setAudioElement(audio)
    audio.volume = store.volume
    audio.muted = store.isMuted

    const reportPlaybackFailure = (error: unknown) => {
      if (error instanceof DOMException && error.name === 'AbortError') return
      handleAudioFailure(audio, error)
    }

    const requestPlayback = () => {
      void audio.play().catch(reportPlaybackFailure)
    }
    const flushListeningTime = () => {
      if (unrecordedListeningSeconds.current > 0) {
        useLibraryStore.getState().recordListeningTime(unrecordedListeningSeconds.current)
        unrecordedListeningSeconds.current = 0
      }
      previousPlaybackTime.current = null
    }
    const handleTimeUpdate = () => {
      const previousTime = previousPlaybackTime.current
      const elapsed = previousTime === null ? 0 : audio.currentTime - previousTime
      if (!audio.paused && elapsed > 0 && elapsed < 3) {
        unrecordedListeningSeconds.current += elapsed
        if (unrecordedListeningSeconds.current >= 10) flushListeningTime()
      }
      previousPlaybackTime.current = audio.currentTime
      const player = usePlayerStore.getState()
      const requestedCrossfade = useAudioSettingsStore.getState().crossfadeSeconds
      const crossfadeSeconds = Math.min(requestedCrossfade, player.duration / 2)
      if (crossfadeSeconds > 0 && player.duration > 0) {
        const hasNext =
          player.queueIndex >= 0 &&
          (player.queueIndex < player.queue.length - 1 ||
            player.repeat === 'all' ||
            player.repeat === 'one')
        let fade = 1
        if (fadeInTrackId.current === player.currentTrack?.id) {
          fade = Math.min(1, audio.currentTime / crossfadeSeconds)
          if (audio.currentTime >= crossfadeSeconds) fadeInTrackId.current = null
        }
        const remaining = player.duration - audio.currentTime
        if (hasNext && remaining <= crossfadeSeconds) {
          fade = Math.min(fade, Math.max(0, remaining / crossfadeSeconds))
        }
        outputGain.current = fade
        audio.volume = player.volume * fade
      } else if (outputGain.current !== 1) {
        outputGain.current = 1
        audio.volume = player.volume
      }
      usePlayerStore.getState().setCurrentTime(audio.currentTime)
    }
    const handleDurationChange = () => {
      if (Number.isFinite(audio.duration)) {
        usePlayerStore.getState().setDuration(audio.duration)
      }
    }
    const handlePlay = () => {
      previousPlaybackTime.current = audio.currentTime
      usePlayerStore.getState().setIsPlaying(true)
    }
    const handlePause = () => {
      flushListeningTime()
      if (preservePlayingOnPause.current.delete(audio)) return
      if (skipPauseEvent.current) {
        skipPauseEvent.current = false
        return
      }
      if (loadedTrackId.current !== usePlayerStore.getState().currentTrack?.id) return
      if (audio.error) return
      usePlayerStore.getState().setIsPlaying(false)
    }
    const handleEnded = () => {
      flushListeningTime()
      const player = usePlayerStore.getState()
      const audioSettings = useAudioSettingsStore.getState()
      if (audioSettings.sleepTimerMode === 'end') {
        audioSettings.clearSleepTimer()
        player.setCurrentTime(player.duration)
        player.setIsPlaying(false)
        return
      }
      const nextTrack =
        player.repeat === 'one'
          ? player.currentTrack
          : player.queueIndex < player.queue.length - 1
            ? player.queue[player.queueIndex + 1]
            : player.repeat === 'all'
              ? player.queue[0]
              : null
      if (nextTrack && audioSettings.crossfadeSeconds > 0) {
        fadeInTrackId.current = nextTrack.id
      }
      const { repeat } = player
      usePlayerStore.getState().handleEnded()
      if (repeat === 'one') requestPlayback()
    }
    const handleError = () => {
      flushListeningTime()
      const track = usePlayerStore.getState().currentTrack
      if (track && loadedTrackId.current === track.id) {
        handleAudioFailure(
          audio,
          new Error(audio.error?.message || 'Sumber audio gagal dimuat.'),
        )
      }
    }

    audio.addEventListener('timeupdate', handleTimeUpdate)
    audio.addEventListener('durationchange', handleDurationChange)
    audio.addEventListener('loadedmetadata', handleDurationChange)
    audio.addEventListener('play', handlePlay)
    audio.addEventListener('pause', handlePause)
    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('error', handleError)
    window.addEventListener('pagehide', flushListeningTime)
    document.addEventListener('visibilitychange', flushListeningTime)

    return () => {
      flushListeningTime()
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('durationchange', handleDurationChange)
      audio.removeEventListener('loadedmetadata', handleDurationChange)
      audio.removeEventListener('play', handlePlay)
      audio.removeEventListener('pause', handlePause)
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('error', handleError)
      window.removeEventListener('pagehide', flushListeningTime)
      document.removeEventListener('visibilitychange', flushListeningTime)
      if (usePlayerStore.getState().audioElement === audio) {
        usePlayerStore.getState().setAudioElement(null)
      }
    }
  }, [audioElement, handleAudioFailure])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || audio !== audioElement) return
    let cancelled = false
    loadedTrackId.current = null
    if (!audio.paused) {
      skipPauseEvent.current = true
      audio.pause()
    }
    audio.removeAttribute('src')
    audio.load()
    if (activeObjectUrl.current) {
      URL.revokeObjectURL(activeObjectUrl.current)
      activeObjectUrl.current = null
    }

    const setSource = async () => {
      let source = currentTrack?.audioUrl.trim() ?? ''
      let objectUrl: string | null = null

      if (currentTrack?.source === 'local') {
        const blob = await getLocalTrackBlob(currentTrack.id)
        objectUrl = URL.createObjectURL(blob)
        source = objectUrl
      }

      if (cancelled) {
        if (objectUrl) URL.revokeObjectURL(objectUrl)
        return
      }

      if (!currentTrack) {
        audio.removeAttribute('src')
        return
      }
      if (!source) {
        handleAudioFailure(audio, new Error('URL audio kosong atau tidak valid.'))
        return
      }

      if (source) audio.src = source
      else audio.removeAttribute('src')
      audio.load()
      activeObjectUrl.current = objectUrl
      loadedTrackId.current = currentTrack?.id ?? null

      const state = usePlayerStore.getState()
      outputGain.current = fadeInTrackId.current === currentTrack?.id ? 0 : 1
      audio.volume = state.volume * outputGain.current
      audio.muted = state.isMuted
      if (state.currentTrack?.id === currentTrack.id && state.isPlaying) {
        await playLoadedTrack(audio, currentTrack.id)
      }
    }

    void setSource().catch((error: unknown) => {
      if (cancelled) return
      handleAudioFailure(audio, error)
    })

    return () => {
      cancelled = true
    }
  }, [audioElement, currentTrack, handleAudioFailure, playLoadedTrack])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || audio !== audioElement || !currentTrack || loadedTrackId.current !== currentTrack.id) return
    if (isPlaying) {
      void playLoadedTrack(audio, currentTrack.id)
    } else {
      audio.pause()
    }
  }, [audioElement, currentTrack, isPlaying, playLoadedTrack])

  useEffect(
    () => () => {
      if (activeObjectUrl.current) URL.revokeObjectURL(activeObjectUrl.current)
      if (errorNoticeTimeout.current !== null) {
        window.clearTimeout(errorNoticeTimeout.current)
      }
    },
    [],
  )

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || audio !== audioElement) return
    audio.volume = volume * outputGain.current
    audio.muted = isMuted
    audio.playbackRate = playbackRate
  }, [audioElement, isMuted, playbackRate, volume])

  useEffect(() => {
    updateAudioEqualizer(equalizerPreset, equalizerBands)
  }, [equalizerBands, equalizerPreset])

  useEffect(() => {
    if (!sleepTimerEndsAt || sleepTimerMode === 'end' || sleepTimerMode === 'off') return
    const remaining = Math.max(0, sleepTimerEndsAt - Date.now())
    const timer = window.setTimeout(() => {
      usePlayerStore.getState().setIsPlaying(false)
      useAudioSettingsStore.getState().clearSleepTimer()
    }, remaining)
    return () => window.clearTimeout(timer)
  }, [sleepTimerEndsAt, sleepTimerMode])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return

    const session = navigator.mediaSession
    const store = () => usePlayerStore.getState()
    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ['play', () => store().setIsPlaying(true)],
      ['pause', () => store().setIsPlaying(false)],
      ['previoustrack', () => store().prev()],
      ['nexttrack', () => store().next()],
      ['seekbackward', (details) => store().seek(store().currentTime - (details.seekOffset ?? 10))],
      ['seekforward', (details) => store().seek(store().currentTime + (details.seekOffset ?? 10))],
      ['seekto', (details) => {
        if (details.seekTime !== undefined) store().seek(details.seekTime)
      }],
    ]

    const registeredActions: MediaSessionAction[] = []
    handlers.forEach(([action, handler]) => {
      try {
        session.setActionHandler(action, handler)
        registeredActions.push(action)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'NotSupportedError') return
        throw error
      }
    })

    return () => {
      registeredActions.forEach((action) => session.setActionHandler(action, null))
      session.metadata = null
    }
  }, [])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return

    const session = navigator.mediaSession
    session.metadata =
      currentTrack && 'MediaMetadata' in window
        ? new MediaMetadata({
          title: currentTrack.title,
          artist: currentTrack.artist,
          album: currentTrack.album,
          artwork: [{ src: currentTrack.cover }],
        })
        : null
    session.playbackState = currentTrack ? (isPlaying ? 'playing' : 'paused') : 'none'

    if (duration > 0 && typeof session.setPositionState === 'function') {
      session.setPositionState({
        duration,
        playbackRate,
        position: Math.min(currentTime, duration),
      })
    }
  }, [currentTime, currentTrack, duration, isPlaying, playbackRate])

  const isCorsFallback = currentTrack?.source === 'jamendo' && fallbackTrackIds.has(currentTrack.id)
  return (
    <audio
      key={audioGeneration}
      ref={setAudioNode}
      className="audio-engine"
      crossOrigin={isCorsFallback ? undefined : 'anonymous'}
      data-visualizer-disabled={isCorsFallback ? 'true' : undefined}
      preload="metadata"
    />
  )
}

export default AudioEngine
