import {
  ArrowDownAZ,
  Clock3,
  Heart,
  ListMusic,
  Music2,
  Pencil,
  Play,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import type { FormEvent } from 'react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import FavoriteButton from '../components/FavoriteButton'
import PlaylistCard from '../components/PlaylistCard'
import TrackActionsMenu from '../components/TrackActionsMenu'
import TrackCard from '../components/TrackCard'
import usePageTitle from '../hooks/usePageTitle'
import useStorageUsage from '../hooks/useStorageUsage'
import { useLibraryStore } from '../store/libraryStore'
import { usePlayerStore } from '../store/playerStore'
import { useToastStore } from '../store/toastStore'
import type { LibraryTab } from '../types/library'
import type {
  LocalTrackMetadataUpdate,
  LocalTrackRecord,
  LocalTrackRowProps,
  LocalTrackSortOrder,
} from '../types/localTrack'
import type { Track } from '../types/track'
import {
  deleteLocalTrack,
  getLocalTracks,
  toLocalTrack,
  updateLocalTrackMetadata,
} from '../services/localDB'
import { formatBytes } from '../utils/formatBytes'

function LocalTrackRow({ track, busy, isCurrent, onPlay, onSave, onDelete }: LocalTrackRowProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [actionsOpen, setActionsOpen] = useState(false)
  const [metadata, setMetadata] = useState<LocalTrackMetadataUpdate>({
    title: track.title,
    artist: track.artist,
    album: track.album,
  })

  const submitEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (await onSave(track.id, metadata)) setIsEditing(false)
  }

  return (
    <li
      className={`local-library-item${isCurrent ? ' is-current' : ''}`}
      onContextMenu={(event) => {
        event.preventDefault()
        setActionsOpen(true)
      }}
    >
      <div className="local-library-track">
        <img src={track.cover} alt="" />
        <div className="local-library-copy">
          <strong>{track.title}</strong>
          <span>{track.artist} · {track.album}</span>
          <small>Ditambahkan {new Date(track.addedAt).toLocaleDateString('id-ID')}</small>
        </div>
        <div className="local-track-actions">
          <FavoriteButton track={toLocalTrack(track)} />
          <button
            className="icon-button"
            type="button"
            aria-label={`Putar ${track.title} oleh ${track.artist}`}
            onClick={onPlay}
          >
            <Play aria-hidden="true" size={18} fill="currentColor" />
          </button>
          <button
            className="icon-button"
            type="button"
            aria-label={`${isEditing ? 'Tutup edit' : 'Edit info'} ${track.title}`}
            onClick={() => {
              if (isEditing) {
                setIsEditing(false)
                return
              }
              setMetadata({ title: track.title, artist: track.artist, album: track.album })
              setIsEditing(true)
            }}
          >
            {isEditing ? <X aria-hidden="true" size={18} /> : <Pencil aria-hidden="true" size={17} />}
          </button>
          <button
            className="icon-button local-delete-button"
            type="button"
            aria-label={`Hapus ${track.title}`}
            disabled={busy}
            onClick={() => void onDelete(track)}
          >
            <Trash2 aria-hidden="true" size={17} />
          </button>
          <TrackActionsMenu
            track={toLocalTrack(track)}
            isOpen={actionsOpen}
            onOpenChange={setActionsOpen}
            onDeleteLocal={() => onDelete(track)}
          />
        </div>
      </div>
      {isEditing && (
        <form className="local-track-edit-form" onSubmit={(event) => void submitEdit(event)}>
          <label>
            Judul
            <input
              aria-label={`Judul ${track.title}`}
              required
              value={metadata.title}
              onChange={(event) => setMetadata({ ...metadata, title: event.target.value })}
            />
          </label>
          <label>
            Artis
            <input
              aria-label={`Artis ${track.title}`}
              required
              value={metadata.artist}
              onChange={(event) => setMetadata({ ...metadata, artist: event.target.value })}
            />
          </label>
          <label>
            Album
            <input
              aria-label={`Album ${track.title}`}
              required
              value={metadata.album}
              onChange={(event) => setMetadata({ ...metadata, album: event.target.value })}
            />
          </label>
          <button className="primary-button" type="submit" disabled={busy}>
            <Save aria-hidden="true" size={16} />
            Simpan info
          </button>
        </form>
      )}
    </li>
  )
}

function TrackCollection({
  tracks,
  prefix,
  onPlay,
}: {
  tracks: Track[]
  prefix: string
  onPlay: (tracks: Track[], index: number) => void
}) {
  if (!tracks.length) {
    return (
      <div className="local-empty-state">
        <span className="empty-icon">
          {prefix === 'favorites' ? (
            <Heart aria-hidden="true" size={24} />
          ) : (
            <Clock3 aria-hidden="true" size={24} />
          )}
        </span>
        <h3>{prefix === 'favorites' ? 'Belum ada lagu disukai' : 'Riwayat masih kosong'}</h3>
        <p>
          {prefix === 'favorites'
            ? 'Sukai lagu untuk menyimpannya di sini.'
            : 'Lagu yang kamu putar akan muncul di sini.'}
        </p>
        <Link className="primary-button" to="/search">Cari musik</Link>
      </div>
    )
  }

  return (
    <div className="search-track-results">
      {tracks.map((track, index) => (
        <TrackCard
          key={`${prefix}-${track.id}-${index}`}
          track={track}
          layout="row"
          onPlay={() => onPlay(tracks, index)}
        />
      ))}
    </div>
  )
}

function Library() {
  usePageTitle('Koleksi')
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<LibraryTab>('playlists')
  const [sortOrder, setSortOrder] = useState<LocalTrackSortOrder>('addedAt')
  const [tracks, setTracks] = useState<LocalTrackRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isBusy, setIsBusy] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [newPlaylistName, setNewPlaylistName] = useState('')
  const [newPlaylistDescription, setNewPlaylistDescription] = useState('')
  const currentTrack = usePlayerStore((state) => state.currentTrack)
  const playQueue = usePlayerStore((state) => state.playQueue)
  const removeTrack = usePlayerStore((state) => state.removeTrack)
  const replaceTrack = usePlayerStore((state) => state.replaceTrack)
  const playlists = useLibraryStore((state) => state.playlists)
  const favorites = useLibraryStore((state) => state.favorites)
  const history = useLibraryStore((state) => state.history)
  const playCount = useLibraryStore((state) => state.playCount)
  const tracksById = useLibraryStore((state) => state.tracksById)
  const totalListeningSeconds = useLibraryStore((state) => state.totalListeningSeconds)
  const createPlaylist = useLibraryStore((state) => state.createPlaylist)
  const clearHistory = useLibraryStore((state) => state.clearHistory)
  const addToast = useToastStore((state) => state.addToast)
  const { storageUsage, storageError, refreshStorageUsage } = useStorageUsage()

  useEffect(() => {
    let active = true
    getLocalTracks()
      .then((loadedTracks) => {
        if (!active) return
        setTracks(loadedTracks)
        setLoadError(null)
      })
      .catch((error: unknown) => {
        if (!active) return
        setLoadError(error instanceof Error ? error.message : 'Lagu lokal tidak dapat dimuat.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const refreshTracks = async () => {
    setIsLoading(true)
    try {
      setTracks(await getLocalTracks())
      setLoadError(null)
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Lagu lokal tidak dapat dimuat.')
    } finally {
      setIsLoading(false)
    }
  }

  const sortedTracks = useMemo(
    () =>
      [...tracks].sort((first, second) =>
        sortOrder === 'addedAt'
          ? second.addedAt - first.addedAt
          : first[sortOrder].localeCompare(second[sortOrder], 'id'),
      ),
    [sortOrder, tracks],
  )

  const mostPlayed = Object.entries(playCount).sort((first, second) => second[1] - first[1])[0]
  const mostPlayedTrack = mostPlayed ? tracksById[mostPlayed[0]] : undefined

  const handleSave = async (trackId: string, metadata: LocalTrackMetadataUpdate) => {
    setActionError(null)
    setIsBusy(true)
    try {
      const updatedTrack = await updateLocalTrackMetadata(trackId, metadata)
      replaceTrack(toLocalTrack(updatedTrack))
      setTracks((currentTracks) =>
        currentTracks.map((track) => (track.id === trackId ? updatedTrack : track)),
      )
      await refreshStorageUsage()
      return true
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Info lagu tidak dapat disimpan.')
      return false
    } finally {
      setIsBusy(false)
    }
  }

  const handleDelete = async (track: LocalTrackRecord) => {
    if (!window.confirm(`Hapus "${track.title}" dari perangkat ini?`)) return
    setActionError(null)
    setIsBusy(true)
    try {
      await deleteLocalTrack(track.id)
      removeTrack(track.id)
      setTracks((currentTracks) => currentTracks.filter((currentTrack) => currentTrack.id !== track.id))
      await refreshStorageUsage()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Lagu tidak dapat dihapus.')
    } finally {
      setIsBusy(false)
    }
  }

  const playTracks = (items: Track[], index: number) => playQueue(items, index)
  const handleCreatePlaylist = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const playlistId = createPlaylist(newPlaylistName, newPlaylistDescription)
    addToast('Playlist berhasil dibuat')
    setNewPlaylistName('')
    setNewPlaylistDescription('')
    navigate(`/playlist/${playlistId}`)
  }
  const playAllLocalTracks = () => playTracks(sortedTracks.map(toLocalTrack), 0)

  return (
    <section className="page-section local-music-page">
      <p className="eyebrow">MUSIK ANDA</p>
      <div className="library-heading">
        <div>
          <h1>Koleksi</h1>
          <p className="page-description">Playlist, lagu lokal, dan musik yang kamu sukai.</p>
        </div>
        <Link className="primary-button" to="/upload">
          <Upload aria-hidden="true" size={17} />
          Upload lagu
        </Link>
      </div>

      <div className="library-storage" aria-live="polite">
        <span>
          <strong>Penyimpanan perangkat</strong>
          {storageUsage?.usage === null || !storageUsage
            ? 'Estimasi penggunaan tidak tersedia'
            : `${formatBytes(storageUsage.usage)} digunakan${
                storageUsage.quota === null ? '' : ` dari ${formatBytes(storageUsage.quota)}`
              }`}
        </span>
        {storageError && <small role="alert">{storageError}</small>}
      </div>

      <section className="library-statistics" aria-label="Statistik mendengarkan">
        <div>
          <span>Lagu paling sering diputar</span>
          <strong>{mostPlayedTrack?.title ?? 'Belum ada data'}</strong>
          <small>{mostPlayed ? `${mostPlayed[1]} kali diputar` : 'Putar musik untuk mulai menghitung'}</small>
        </div>
        <div>
          <span>Total waktu mendengarkan</span>
          <strong>{Math.floor(totalListeningSeconds / 60)} menit</strong>
          <small>Waktu dihitung dari pemutaran lagu</small>
        </div>
      </section>

      <div className="library-tabs" role="tablist" aria-label="Jenis koleksi">
        {([
          ['playlists', 'Playlist'],
          ['local', 'Lagu Saya'],
          ['favorites', 'Disukai'],
          ['history', 'Riwayat'],
        ] as const).map(([tab, label]) => (
          <button
            id={`tab-${tab}`}
            key={tab}
            role="tab"
            type="button"
            aria-selected={activeTab === tab}
            aria-controls={`panel-${tab}`}
            className={activeTab === tab ? 'is-active' : ''}
            onClick={() => setActiveTab(tab)}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'playlists' && (
        <section id="panel-playlists" className="library-panel" role="tabpanel" aria-labelledby="tab-playlists">
          <div className="library-list-heading">
            <div>
              <h2>Playlist kamu</h2>
              <span>{playlists.length} playlist</span>
            </div>
          </div>
          <form className="playlist-create-form" onSubmit={handleCreatePlaylist}>
            <label>
              Nama playlist
              <input
                required
                maxLength={60}
                value={newPlaylistName}
                placeholder="Contoh: Musik santai"
                onChange={(event) => setNewPlaylistName(event.target.value)}
              />
            </label>
            <label>
              Deskripsi (opsional)
              <input
                maxLength={240}
                value={newPlaylistDescription}
                placeholder="Ceritakan suasana playlist ini"
                onChange={(event) => setNewPlaylistDescription(event.target.value)}
              />
            </label>
            <button className="primary-button" type="submit">
              <Plus aria-hidden="true" size={17} />
              Buat playlist
            </button>
          </form>
          {playlists.length ? (
            <div className="playlist-grid">
              {playlists.map((playlist) => (
                <PlaylistCard key={playlist.id} playlist={playlist} />
              ))}
            </div>
          ) : (
            <div className="local-state-message">
              <ListMusic aria-hidden="true" size={24} />
              Buat playlist pertama untuk mengumpulkan lagu pilihanmu.
            </div>
          )}
        </section>
      )}

      {activeTab === 'local' && (
        <section id="panel-local" className="library-panel" role="tabpanel" aria-labelledby="tab-local">
          <div className="library-list-heading">
            <div>
              <h2>Lagu Saya</h2>
              <span>{tracks.length} lagu tersimpan di perangkat</span>
            </div>
            <div className="library-list-actions">
              <label className="sort-control">
                <ArrowDownAZ aria-hidden="true" size={16} />
                <span className="visually-hidden">Urutkan lagu</span>
                <select
                  aria-label="Urutkan lagu"
                  value={sortOrder}
                  onChange={(event) => setSortOrder(event.target.value as LocalTrackSortOrder)}
                >
                  <option value="addedAt">Tanggal ditambahkan</option>
                  <option value="title">Judul</option>
                  <option value="artist">Artis</option>
                </select>
              </label>
              <button
                className="icon-button"
                type="button"
                aria-label="Muat ulang lagu saya"
                onClick={() => void refreshTracks()}
              >
                <Music2 aria-hidden="true" size={18} />
              </button>
              <button
                className="text-button library-play-all"
                type="button"
                disabled={!sortedTracks.length}
                onClick={playAllLocalTracks}
              >
                <Play aria-hidden="true" size={15} fill="currentColor" />
                Putar semua
              </button>
            </div>
          </div>
          {loadError && (
            <div className="local-state-message error-state" role="alert">
              <p>{loadError}</p>
              <button className="text-button" type="button" onClick={() => void refreshTracks()}>
                Coba lagi
              </button>
            </div>
          )}
          {actionError && <p className="local-action-error" role="alert">{actionError}</p>}
          {isLoading ? (
            <div className="local-track-skeletons" role="status" aria-label="Memuat lagu lokal">
              {Array.from({ length: 4 }, (_, index) => (
                <div className="local-track-skeleton" aria-hidden="true" key={index}>
                  <span />
                  <i />
                  <i />
                </div>
              ))}
            </div>
          ) : !loadError && sortedTracks.length === 0 ? (
            <div className="local-empty-state">
              <span className="empty-icon"><Music2 aria-hidden="true" size={25} /></span>
              <h3>Belum ada lagu lokal</h3>
              <p>Upload file audio untuk menyimpan dan memutar musik dari perangkat ini.</p>
              <Link className="primary-button" to="/upload">
                <Upload aria-hidden="true" size={16} />
                Upload musik
              </Link>
            </div>
          ) : (
            <ul className="local-library-list">
              {sortedTracks.map((track, index) => (
                <LocalTrackRow
                  key={track.id}
                  track={track}
                  busy={isBusy}
                  isCurrent={currentTrack?.id === track.id}
                  onPlay={() => playTracks(sortedTracks.map(toLocalTrack), index)}
                  onSave={handleSave}
                  onDelete={handleDelete}
                />
              ))}
            </ul>
          )}
        </section>
      )}

      {activeTab === 'favorites' && (
        <section id="panel-favorites" className="library-panel" role="tabpanel" aria-labelledby="tab-favorites">
          <div className="library-list-heading">
            <div>
              <h2>Lagu Disukai</h2>
              <span>{favorites.length} lagu</span>
            </div>
            <button
              className="text-button library-play-all"
              type="button"
              disabled={!favorites.length}
              onClick={() => playTracks(favorites, 0)}
            >
              <Play aria-hidden="true" size={15} fill="currentColor" />
              Putar semua
            </button>
          </div>
          <TrackCollection tracks={favorites} prefix="favorites" onPlay={playTracks} />
        </section>
      )}

      {activeTab === 'history' && (
        <section id="panel-history" className="library-panel" role="tabpanel" aria-labelledby="tab-history">
          <div className="library-list-heading">
            <div>
              <h2>Riwayat pemutaran</h2>
              <span>{history.length} dari 100 lagu terakhir</span>
            </div>
            <button
              className="text-button"
              type="button"
              disabled={!history.length}
              onClick={clearHistory}
            >
              Hapus riwayat
            </button>
          </div>
          <TrackCollection
            tracks={history.map((entry) => entry.track)}
            prefix="history"
            onPlay={playTracks}
          />
        </section>
      )}
    </section>
  )
}

export default Library
