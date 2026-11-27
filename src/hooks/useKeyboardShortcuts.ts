import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLibraryStore } from '../store/libraryStore'
import { usePlayerStore } from '../store/playerStore'
import { useToastStore } from '../store/toastStore'

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.closest('input, textarea, select, [role="textbox"]') !== null
  )
}

function useKeyboardShortcuts() {
  const [isDialogOpen, setDialogOpen] = useState(false)
  const navigate = useNavigate()
  const closeDialog = useCallback(() => setDialogOpen(false), [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isDialogOpen) {
        closeDialog()
        return
      }
      if (isDialogOpen) return
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isTypingTarget(event.target)
      ) {
        return
      }

      const { currentTrack, currentTime, volume } = usePlayerStore.getState()
      const key = event.key.toLowerCase()

      if (event.key === ' ' || event.code === 'Space') {
        event.preventDefault()
        usePlayerStore.getState().togglePlay()
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        if (event.shiftKey) {
          if (event.key === 'ArrowLeft') usePlayerStore.getState().prev()
          else usePlayerStore.getState().next()
        } else {
          const direction = event.key === 'ArrowLeft' ? -1 : 1
          usePlayerStore.getState().seek(currentTime + direction * 5)
        }
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault()
        const direction = event.key === 'ArrowUp' ? 1 : -1
        usePlayerStore.getState().setVolume(volume + direction * 0.05)
      } else if (event.shiftKey && key !== '?') {
        return
      } else if (key === 'm') {
        usePlayerStore.getState().toggleMute()
      } else if (key === 's') {
        usePlayerStore.getState().toggleShuffle()
      } else if (key === 'r') {
        usePlayerStore.getState().cycleRepeat()
      } else if (key === 'l' && currentTrack) {
        const library = useLibraryStore.getState()
        const wasFavorite = library.favorites.some((track) => track.id === currentTrack.id)
        library.toggleFavorite(currentTrack)
        useToastStore.getState().addToast(
          wasFavorite ? 'Dihapus dari Lagu Disukai' : 'Ditambahkan ke Lagu Disukai',
        )
      } else if (key === '/') {
        navigate('/search')
        window.setTimeout(
          () => document.querySelector<HTMLInputElement>('.search-input-wrap input')?.focus(),
          60,
        )
      } else if (event.key === '?') {
        setDialogOpen(true)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [closeDialog, isDialogOpen, navigate])

  return { isDialogOpen, closeDialog }
}

export default useKeyboardShortcuts
