import { Heart } from 'lucide-react'
import { useLibraryStore } from '../store/libraryStore'
import { useToastStore } from '../store/toastStore'
import type { Track } from '../types/track'

interface FavoriteButtonProps {
  track: Track
  className?: string
}

function FavoriteButton({ track, className = '' }: FavoriteButtonProps) {
  const isFavorite = useLibraryStore((state) =>
    state.favorites.some((favorite) => favorite.id === track.id),
  )
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite)
  const addToast = useToastStore((state) => state.addToast)

  return (
    <button
      className={`icon-button favorite-button${isFavorite ? ' is-active' : ''} ${className}`.trim()}
      type="button"
      aria-label={isFavorite ? `Hapus ${track.title} dari Lagu Disukai` : `Sukai ${track.title}`}
      aria-pressed={isFavorite}
      onClick={(event) => {
        event.stopPropagation()
        toggleFavorite(track)
        addToast(
          isFavorite ? 'Dihapus dari Lagu Disukai' : 'Ditambahkan ke Lagu Disukai',
        )
      }}
    >
      <Heart aria-hidden="true" size={18} fill={isFavorite ? 'currentColor' : 'none'} />
    </button>
  )
}

export default FavoriteButton
