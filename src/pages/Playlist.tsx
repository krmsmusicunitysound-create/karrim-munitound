import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowLeft, Disc3, GripVertical, ImagePlus, ListMusic, Play, Shuffle, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import TrackCard from '../components/TrackCard'
import usePageTitle from '../hooks/usePageTitle'
import { createPlaylistCover } from '../services/playlistMedia'
import { useLibraryStore } from '../store/libraryStore'
import { usePlayerStore } from '../store/playerStore'
import type { Playlist } from '../types/library'
import type { Track } from '../types/track'
import { getRandomPlaylistGradient } from '../utils/playlistGradients'

interface SortablePlaylistTrackProps {
  playlistId: string
  track: Track
  index: number
  onPlay: () => void
}

function SortablePlaylistTrack({ playlistId, track, index, onPlay }: SortablePlaylistTrackProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: track.id,
  })

  return (
    <li
      className={`playlist-track-item${isDragging ? ' is-dragging' : ''}`}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        className="playlist-drag-handle"
        type="button"
        aria-label={`Urutkan ${track.title} posisi ${index + 1}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical aria-hidden="true" size={18} />
      </button>
      <TrackCard
        track={track}
        layout="row"
        playlistId={playlistId}
        onPlay={onPlay}
      />
    </li>
  )
}

function PlaylistDetail({ playlist }: { playlist: Playlist }) {
  const navigate = useNavigate()
  const [name, setName] = useState(playlist.name)
  const [description, setDescription] = useState(playlist.description)
  const [error, setError] = useState<string | null>(null)
  const updatePlaylist = useLibraryStore((state) => state.updatePlaylist)
  const deletePlaylist = useLibraryStore((state) => state.deletePlaylist)
  const reorderPlaylistTracks = useLibraryStore((state) => state.reorderPlaylistTracks)
  const playQueue = usePlayerStore((state) => state.playQueue)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const handleCoverChange = async (file?: File) => {
    if (!file) return
    setError(null)
    try {
      const cover = await createPlaylistCover(file)
      updatePlaylist(playlist.id, { cover: { type: 'image', value: cover } })
    } catch (coverError) {
      setError(coverError instanceof Error ? coverError.message : 'Cover tidak dapat diperbarui.')
    }
  }

  const handleDeletePlaylist = () => {
    if (!window.confirm(`Hapus playlist "${playlist.name}"?`)) return
    deletePlaylist(playlist.id)
    navigate('/library')
  }

  const handleDragEnd = (event: DragEndEvent) => {
    if (!event.over || event.active.id === event.over.id) return
    const from = playlist.tracks.findIndex((track) => track.id === event.active.id)
    const to = playlist.tracks.findIndex((track) => track.id === event.over?.id)
    if (from >= 0 && to >= 0) reorderPlaylistTracks(playlist.id, from, to)
  }

  const playAll = () => playQueue(playlist.tracks, 0)
  const shufflePlaylist = () => {
    const shuffled = [...playlist.tracks]
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1))
      ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
    }
    playQueue(shuffled, 0)
  }

  return (
    <section className="page-section playlist-detail-page">
      <Link className="back-home-link" to="/library">
        <ArrowLeft aria-hidden="true" size={15} />
        Kembali ke koleksi
      </Link>
      <header className="playlist-detail-header">
        <div
          className="playlist-detail-cover"
          style={playlist.cover.type === 'gradient' ? { background: playlist.cover.value } : undefined}
        >
          {playlist.cover.type === 'image' ? (
            <img src={playlist.cover.value} alt={`Cover ${playlist.name}`} />
          ) : (
            <Disc3 aria-hidden="true" size={64} />
          )}
        </div>
        <div className="playlist-detail-info">
          <p className="eyebrow">PLAYLIST</p>
          <h1>{playlist.name}</h1>
          <p>{playlist.description || 'Belum ada deskripsi.'}</p>
          <span>{playlist.tracks.length} lagu · Dibuat {new Date(playlist.createdAt).toLocaleDateString('id-ID')}</span>
          <div className="playlist-detail-actions">
            <button className="primary-button" type="button" disabled={!playlist.tracks.length} onClick={playAll}>
              <Play aria-hidden="true" size={16} fill="currentColor" />
              Putar semua
            </button>
            <button
              className="secondary-button"
              type="button"
              disabled={!playlist.tracks.length}
              onClick={shufflePlaylist}
            >
              <Shuffle aria-hidden="true" size={16} />
              Acak
            </button>
            <button
              className="icon-button playlist-delete-button"
              type="button"
              aria-label={`Hapus playlist ${playlist.name}`}
              onClick={handleDeletePlaylist}
            >
              <Trash2 aria-hidden="true" size={18} />
            </button>
          </div>
        </div>
      </header>

      <form
        className="playlist-edit-form"
        onSubmit={(event) => {
          event.preventDefault()
          updatePlaylist(playlist.id, { name: name.trim(), description: description.trim() })
        }}
      >
        <label>
          Nama playlist
          <input
            required
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          Deskripsi
          <textarea
            maxLength={240}
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <div className="playlist-cover-actions">
          <label className="secondary-button cover-file-button">
            <ImagePlus aria-hidden="true" size={16} />
            Pilih cover
            <input
              className="visually-hidden"
              type="file"
              accept="image/*"
              aria-label="Pilih gambar cover playlist"
              onChange={(event) => {
                void handleCoverChange(event.currentTarget.files?.[0])
                event.currentTarget.value = ''
              }}
            />
          </label>
          <button
            className="secondary-button"
            type="button"
            onClick={() =>
              updatePlaylist(playlist.id, {
                cover: { type: 'gradient', value: getRandomPlaylistGradient() },
              })
            }
          >
            <Disc3 aria-hidden="true" size={16} />
            Gradient acak
          </button>
          <button className="primary-button" type="submit">Simpan info</button>
        </div>
      </form>

      {error && <p className="local-action-error" role="alert">{error}</p>}

      <div className="detail-section-heading playlist-track-heading">
        <div>
          <h2>Daftar lagu</h2>
          <p>Tambah lagu lewat menu titik tiga pada lagu mana pun.</p>
        </div>
        <span><ListMusic aria-hidden="true" size={17} /> {playlist.tracks.length}</span>
      </div>

      {playlist.tracks.length ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={playlist.tracks.map((track) => track.id)} strategy={verticalListSortingStrategy}>
            <ol className="playlist-track-list">
              {playlist.tracks.map((track, index) => (
                <SortablePlaylistTrack
                  key={track.id}
                  playlistId={playlist.id}
                  track={track}
                  index={index}
                  onPlay={() => playQueue(playlist.tracks, index)}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      ) : (
        <div className="local-empty-state">
          <span className="empty-icon"><ListMusic aria-hidden="true" size={26} /></span>
          <h3>Playlist ini masih kosong</h3>
          <p>Buka menu titik tiga pada lagu lalu pilih “Tambah ke playlist”.</p>
          <Link className="primary-button" to="/search">Cari lagu</Link>
        </div>
      )}
    </section>
  )
}

function Playlist() {
  const { id = '' } = useParams()
  const playlist = useLibraryStore((state) => state.playlists.find((item) => item.id === id))
  usePageTitle(playlist?.name ?? 'Playlist')

  if (!playlist) {
    return (
      <section className="page-section">
        <p className="eyebrow">KOLEKSI</p>
        <h1>Playlist tidak ditemukan</h1>
        <p className="page-description">Playlist ini mungkin sudah dihapus.</p>
        <Link className="primary-button" to="/library">Kembali ke koleksi</Link>
      </section>
    )
  }

  return <PlaylistDetail key={playlist.id} playlist={playlist} />
}

export default Playlist
