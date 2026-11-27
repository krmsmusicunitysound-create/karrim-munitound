import { Heart, ListPlus, MoreHorizontal, Music2, Play, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteLocalTrack } from '../services/localDB'
import { useLibraryStore } from '../store/libraryStore'
import { usePlayerStore } from '../store/playerStore'
import { useToastStore } from '../store/toastStore'
import type { Track } from '../types/track'

interface TrackActionsMenuProps {
  track: Track
  isOpen?: boolean
  onOpenChange?: (open: boolean) => void
  playlistId?: string
  onDeleteLocal?: (track: Track) => Promise<void>
}

function TrackActionsMenu({
  track,
  isOpen,
  onOpenChange,
  playlistId,
  onDeleteLocal,
}: TrackActionsMenuProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const [showPlaylists, setShowPlaylists] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isControlled = isOpen !== undefined
  const menuOpen = isControlled ? isOpen : uncontrolledOpen
  const playlists = useLibraryStore((state) => state.playlists)
  const favorites = useLibraryStore((state) => state.favorites)
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite)
  const addTrackToPlaylist = useLibraryStore((state) => state.addTrackToPlaylist)
  const removeTrackFromPlaylist = useLibraryStore((state) => state.removeTrackFromPlaylist)
  const addToast = useToastStore((state) => state.addToast)
  const addToQueue = usePlayerStore((state) => state.addToQueue)
  const playNext = usePlayerStore((state) => state.playNext)
  const isFavorite = favorites.some((favorite) => favorite.id === track.id)

  const setMenuOpen = useCallback((open: boolean) => {
    if (isControlled) onOpenChange?.(open)
    else setUncontrolledOpen(open)
    if (!open) setShowPlaylists(false)
  }, [isControlled, onOpenChange])

  useEffect(() => {
    if (!menuOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !rootRef.current?.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen, setMenuOpen])

  const deleteLocal = async () => {
    setError(null)
    try {
      if (onDeleteLocal) {
        await onDeleteLocal(track)
      } else {
        if (!window.confirm(`Hapus "${track.title}" dari perangkat ini?`)) return
        await deleteLocalTrack(track.id)
        usePlayerStore.getState().removeTrack(track.id)
      }
      setMenuOpen(false)
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Lagu lokal tidak dapat dihapus.')
    }
  }

  return (
    <div
      className="track-actions-menu"
      ref={rootRef}
      onContextMenu={(event) => {
        event.preventDefault()
        setMenuOpen(true)
      }}
    >
      <button
        className="icon-button track-menu-trigger"
        type="button"
        aria-label={`Opsi ${track.title}`}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={(event) => {
          event.stopPropagation()
          setMenuOpen(!menuOpen)
        }}
      >
        <MoreHorizontal aria-hidden="true" size={19} />
      </button>
      {menuOpen && (
        <div className="track-context-popover" role="menu" aria-label={`Opsi ${track.title}`}>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              playNext(track)
              addToast(`"${track.title}" akan diputar berikutnya`)
              setMenuOpen(false)
            }}
          >
            <Play aria-hidden="true" size={16} />
            Putar berikutnya
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              addToQueue(track)
              addToast(`"${track.title}" ditambahkan ke antrean`)
              setMenuOpen(false)
            }}
          >
            <ListPlus aria-hidden="true" size={16} />
            Tambah ke antrean
          </button>
          <button
            type="button"
            role="menuitem"
            aria-expanded={showPlaylists}
            onClick={() => setShowPlaylists((visible) => !visible)}
          >
            <Plus aria-hidden="true" size={16} />
            Tambah ke playlist
          </button>
          {showPlaylists && (
            <div className="track-playlist-submenu">
              {playlists.length ? (
                playlists.map((playlist) => (
                  <button
                    type="button"
                    role="menuitem"
                    key={playlist.id}
                    onClick={() => {
                      const alreadyAdded = playlist.tracks.some((item) => item.id === track.id)
                      addTrackToPlaylist(playlist.id, track)
                      addToast(
                        alreadyAdded
                          ? 'Lagu sudah ada di playlist'
                          : `Ditambahkan ke playlist "${playlist.name}"`,
                        alreadyAdded ? 'info' : 'success',
                      )
                      setMenuOpen(false)
                    }}
                  >
                    {playlist.name}
                  </button>
                ))
              ) : (
                <Link to="/library" role="menuitem" onClick={() => setMenuOpen(false)}>
                  Buat playlist dulu
                </Link>
              )}
            </div>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              toggleFavorite(track)
              addToast(
                isFavorite ? 'Dihapus dari Lagu Disukai' : 'Ditambahkan ke Lagu Disukai',
              )
              setMenuOpen(false)
            }}
          >
            <Heart aria-hidden="true" size={16} />
            {isFavorite ? 'Hapus dari Lagu Disukai' : 'Suka'}
          </button>
          {track.artistId ? (
            <Link
              role="menuitem"
              to={`/artist/${track.artistId}`}
              onClick={() => setMenuOpen(false)}
            >
              <Music2 aria-hidden="true" size={16} />
              Lihat artis
            </Link>
          ) : (
            <button type="button" role="menuitem" disabled>
              <Music2 aria-hidden="true" size={16} />
              Artis tidak tersedia
            </button>
          )}
          {playlistId && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                removeTrackFromPlaylist(playlistId, track.id)
                addToast('Lagu dihapus dari playlist')
                setMenuOpen(false)
              }}
            >
              <Trash2 aria-hidden="true" size={16} />
              Hapus dari playlist
            </button>
          )}
          {track.source === 'local' && (
            <button type="button" role="menuitem" className="danger-menu-item" onClick={() => void deleteLocal()}>
              <Trash2 aria-hidden="true" size={16} />
              Hapus file lokal
            </button>
          )}
          {error && <p className="track-menu-error" role="alert">{error}</p>}
        </div>
      )}
    </div>
  )
}

export default TrackActionsMenu
