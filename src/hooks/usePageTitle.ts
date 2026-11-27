import { useEffect } from 'react'
import { usePlayerStore } from '../store/playerStore'

function usePageTitle(title: string) {
  const currentTrack = usePlayerStore((state) => state.currentTrack)
  const isPlaying = usePlayerStore((state) => state.isPlaying)

  useEffect(() => {
    document.title = isPlaying && currentTrack
      ? `▶ ${currentTrack.title} – ${currentTrack.artist} | Karrim Munitound`
      : `${title} | Karrim Munitound`
  }, [currentTrack, isPlaying, title])
}

export default usePageTitle
