import type { EqualizerPreset } from '../types/audioSettings'
import { useAudioSettingsStore } from '../store/audioSettingsStore'

export interface AudioGraph {
  audio: HTMLAudioElement
  context: AudioContext
  analyser: AnalyserNode | null
  filters: BiquadFilterNode[]
  directGain: GainNode
  equalizerGain: GainNode
  source: MediaElementAudioSourceNode
  silentAnalyserGain: GainNode
}

const EQUALIZER_FREQUENCIES = [60, 250, 1000, 4000, 12000]
let audioGraph: AudioGraph | null = null
let graphPromise: Promise<AudioGraph | null> | null = null
let sharedContext: AudioContext | null = null

function setGain(node: GainNode, value: number, context: AudioContext) {
  const now = context.currentTime
  node.gain.cancelScheduledValues(now)
  node.gain.setTargetAtTime(value, now, 0.025)
}

export function updateAudioEqualizer(preset: EqualizerPreset, bands: number[]) {
  const graph = audioGraph
  if (!graph) return
  try {
    graph.filters.forEach((filter, index) => {
      filter.gain.setTargetAtTime(bands[index] ?? 0, graph.context.currentTime, 0.025)
    })
    const enabled = preset !== 'normal' && graph.filters.length === EQUALIZER_FREQUENCIES.length
    setGain(graph.directGain, enabled ? 0 : 1, graph.context)
    setGain(graph.equalizerGain, enabled ? 1 : 0, graph.context)
  } catch (error) {
    console.error('Equalizer gagal diterapkan; audio dikembalikan ke jalur normal.', error)
    setGain(graph.directGain, 1, graph.context)
    setGain(graph.equalizerGain, 0, graph.context)
  }
}

function connectGraph(audio: HTMLAudioElement, context: AudioContext): AudioGraph {
  const directGain = context.createGain()
  directGain.gain.value = 1
  directGain.connect(context.destination)

  const equalizerGain = context.createGain()
  equalizerGain.gain.value = 0
  equalizerGain.connect(context.destination)

  const filters = EQUALIZER_FREQUENCIES.map((frequency, index) => {
    const filter = context.createBiquadFilter()
    filter.type = index === 0 ? 'lowshelf' : index === 4 ? 'highshelf' : 'peaking'
    filter.frequency.value = frequency
    filter.Q.value = 1
    return filter
  })
  filters.forEach((filter, index) => {
    if (index < filters.length - 1) filter.connect(filters[index + 1])
  })
  filters[filters.length - 1].connect(equalizerGain)

  const analyser = context.createAnalyser()
  analyser.fftSize = 2048
  const silentAnalyserGain = context.createGain()
  silentAnalyserGain.gain.value = 0
  analyser.connect(silentAnalyserGain)
  silentAnalyserGain.connect(context.destination)

  const source = context.createMediaElementSource(audio)
  try {
    source.connect(directGain)
  } catch (error) {
    console.warn('Jalur audio equalizer gagal; mencoba jalur langsung.', error)
    source.connect(context.destination)
    return {
      audio,
      context,
      analyser: null,
      filters: [],
      directGain,
      equalizerGain,
      source,
      silentAnalyserGain,
    }
  }

  let availableAnalyser: AnalyserNode | null = analyser
  let availableFilters = filters
  try {
    source.connect(filters[0])
  } catch (error) {
    console.warn('Equalizer tidak tersedia; audio tetap melewati jalur langsung.', error)
    availableFilters = []
  }
  try {
    source.connect(analyser)
  } catch (error) {
    console.warn('Analyser tidak tersedia; visualizer memakai animasi fallback.', error)
    availableAnalyser = null
  }

  return {
    audio,
    context,
    analyser: availableAnalyser,
    filters: availableFilters,
    directGain,
    equalizerGain,
    source,
    silentAnalyserGain,
  }
}

function disconnectGraph(graph: AudioGraph) {
  graph.source.disconnect()
  graph.filters.forEach((filter) => filter.disconnect())
  graph.analyser?.disconnect()
  graph.silentAnalyserGain.disconnect()
  graph.directGain.disconnect()
  graph.equalizerGain.disconnect()
}

export async function ensureAudioGraph(audio: HTMLAudioElement): Promise<AudioGraph | null> {
  if (audioGraph?.audio === audio) {
    if (audioGraph.context.state === 'suspended') {
      try {
        await audioGraph.context.resume()
      } catch {
        return null
      }
    }
    return audioGraph
  }
  if (graphPromise) {
    const pendingGraph = await graphPromise
    if (pendingGraph?.audio === audio) return pendingGraph
  }

  if (audioGraph) {
    disconnectGraph(audioGraph)
    audioGraph = null
  }

  if (!sharedContext) {
    try {
      sharedContext = new AudioContext()
    } catch {
      return null
    }
  }

  const context = sharedContext
  const request = (async () => {
    try {
      if (context.state === 'suspended') await context.resume()
      if (context.state !== 'running') return null
      const graph = connectGraph(audio, context)
      audioGraph = graph
      const settings = useAudioSettingsStore.getState()
      updateAudioEqualizer(settings.equalizerPreset, settings.equalizerBands)
      return graph
    } catch (error) {
      console.warn('Visualizer tidak tersedia; pemutaran audio tetap memakai jalur normal.', error)
      return null
    }
  })()
  graphPromise = request
  try {
    return await request
  } finally {
    if (graphPromise === request) graphPromise = null
  }
}

export function getAudioGraph(audio?: HTMLAudioElement) {
  if (audio && audioGraph?.audio !== audio) return null
  return audioGraph
}
