import { useEffect, useRef } from 'react'
import { useState } from 'react'
import { ensureAudioGraph, getAudioGraph } from '../services/audioGraph'
import { usePlayerStore } from '../store/playerStore'
import type { VisualizerMode } from '../types/audioSettings'

interface VisualizerProps {
  mode: VisualizerMode
  className?: string
}

function Visualizer({ mode, className = '' }: VisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audio = usePlayerStore((state) => state.audioElement)
  const [graphVersion, setGraphVersion] = useState(0)

  useEffect(() => {
    if (!audio) return
    if (audio.dataset.visualizerDisabled === 'true') return
    let active = true
    void ensureAudioGraph(audio).then(() => {
      if (active) setGraphVersion((version) => version + 1)
    })
    return () => {
      active = false
    }
  }, [audio])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    let frame = 0
    let lastWidth = 0
    let lastHeight = 0
    const graph = audio ? getAudioGraph(audio) : null
    const analyser = graph?.analyser ?? null
    const frequencyData = analyser ? new Uint8Array(analyser.frequencyBinCount) : null
    const waveData = analyser ? new Uint8Array(analyser.fftSize) : null

    const draw = (time: number) => {
      const bounds = canvas.getBoundingClientRect()
      const pixelRatio = Math.max(1, window.devicePixelRatio || 1)
      const width = Math.max(1, Math.round(bounds.width * pixelRatio))
      const height = Math.max(1, Math.round(bounds.height * pixelRatio))
      if (width !== lastWidth || height !== lastHeight) {
        canvas.width = width
        canvas.height = height
        lastWidth = width
        lastHeight = height
      }
      context.clearRect(0, 0, width, height)
      const gradient = context.createLinearGradient(0, height, width, 0)
      gradient.addColorStop(0, '#8b5cf6')
      gradient.addColorStop(1, '#ec4899')
      context.fillStyle = gradient
      context.strokeStyle = gradient
      context.lineWidth = Math.max(2, 2.5 * pixelRatio)

      let hasSignal = false
      if (analyser && frequencyData && waveData) {
        analyser.getByteFrequencyData(frequencyData)
        analyser.getByteTimeDomainData(waveData)
        hasSignal = frequencyData.some((value) => value > 2)
      }

      const bars = 48
      const valueAt = (index: number) => {
        if (hasSignal && frequencyData) {
          const bin = Math.floor((index / bars) * frequencyData.length * 0.72)
          return frequencyData[bin] / 255
        }
        const phase = time / 490 + index * 0.37
        return 0.12 + (Math.sin(phase) + 1) * 0.18 + (Math.sin(phase * 0.43) + 1) * 0.1
      }

      if (mode === 'bars') {
        const gap = 3 * pixelRatio
        const barWidth = (width - gap * (bars - 1)) / bars
        for (let index = 0; index < bars; index += 1) {
          const barHeight = Math.max(2 * pixelRatio, valueAt(index) * height * 0.9)
          context.fillRect(index * (barWidth + gap), height - barHeight, barWidth, barHeight)
        }
      } else if (mode === 'circle') {
        const centerX = width / 2
        const centerY = height / 2
        const radius = Math.min(width, height) * 0.23
        for (let index = 0; index < bars; index += 1) {
          const angle = (index / bars) * Math.PI * 2 - Math.PI / 2
          const innerRadius = radius
          const outerRadius = radius + Math.max(3 * pixelRatio, valueAt(index) * height * 0.28)
          context.beginPath()
          context.moveTo(
            centerX + Math.cos(angle) * innerRadius,
            centerY + Math.sin(angle) * innerRadius,
          )
          context.lineTo(
            centerX + Math.cos(angle) * outerRadius,
            centerY + Math.sin(angle) * outerRadius,
          )
          context.stroke()
        }
        context.beginPath()
        context.arc(centerX, centerY, radius - 4 * pixelRatio, 0, Math.PI * 2)
        context.globalAlpha = 0.24
        context.stroke()
        context.globalAlpha = 1
      } else {
        context.beginPath()
        for (let index = 0; index < bars * 2; index += 1) {
          const x = (index / (bars * 2 - 1)) * width
          const signal =
            hasSignal && waveData
              ? (waveData[Math.floor((index / (bars * 2)) * waveData.length)] - 128) / 128
              : Math.sin(time / 330 + index * 0.075) * 0.62 +
                Math.sin(time / 510 + index * 0.031) * 0.24
          const y = height / 2 + signal * height * 0.36
          if (index === 0) context.moveTo(x, y)
          else context.lineTo(x, y)
        }
        context.stroke()
      }

      frame = requestAnimationFrame(draw)
    }

    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [audio, graphVersion, mode])

  return (
    <canvas
      ref={canvasRef}
      className={`audio-visualizer ${className}`.trim()}
      role="img"
      aria-label={`Visualizer mode ${mode}`}
    />
  )
}

export default Visualizer
