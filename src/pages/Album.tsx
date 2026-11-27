import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import TrackCard from '../components/TrackCard'
import { getAlbum, getAlbumTracks, getJamendoErrorMessage } from '../services/jamendo'
import { usePlayerStore } from '../store/playerStore'
import type { JamendoAlbum } from '../types/jamendo'
import type { Track } from '../types/track'
import usePageTitle from '../hooks/usePageTitle'

function Album() {
  const { id = '' } = useParams()
  const [album, setAlbum] = useState<JamendoAlbum | null>(null)
  const [tracks, setTracks] = useState<Track[]>([])
  const [loadedRequest, setLoadedRequest] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const playQueue = usePlayerStore((state) => state.playQueue)
  const requestKey = `${id}:${retry}`
  const loading = loadedRequest !== requestKey

  usePageTitle(album?.name ?? 'Album')

  useEffect(() => {
    let active = true
    void Promise.all([getAlbum(id), getAlbumTracks(id)])
      .then(([albumResult, trackResults]) => {
        if (!active) return
        setAlbum(albumResult)
        setTracks(trackResults)
        setError(null)
      })
      .catch((requestError: unknown) => {
        if (active) setError(getJamendoErrorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoadedRequest(requestKey)
      })
    return () => {
      active = false
    }
  }, [id, requestKey, retry])

  if (loading) {
    return (
      <section className="page-section entity-detail-page" aria-busy="true">
        <p className="eyebrow">JAMENDO</p>
        <div className="detail-skeleton" aria-label="Memuat detail album">
          <span />
          <div><i /><i /></div>
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="page-section entity-detail-page">
        <p className="eyebrow">JAMENDO</p>
        <h1>Album tidak dapat dimuat</h1>
        <p className="api-message api-message-error" role="alert">{error}</p>
        <button className="primary-button" type="button" onClick={() => setRetry((value) => value + 1)}>
          Coba lagi
        </button>
      </section>
    )
  }

  if (!album) {
    return (
      <section className="page-section entity-detail-page">
        <p className="eyebrow">JAMENDO</p>
        <h1>Album tidak ditemukan</h1>
        <p className="api-message">Album ini tidak tersedia di katalog Jamendo.</p>
      </section>
    )
  }

  return (
    <section className="page-section entity-detail-page">
      <p className="eyebrow">ALBUM JAMENDO</p>
      <header className="entity-detail-header album-detail-header">
        <img src={album.cover} alt={`Sampul ${album.name}`} />
        <div>
          <p>Album</p>
          <h1>{album.name}</h1>
          {album.artistId ? (
            <Link to={`/artist/${album.artistId}`}>{album.artistName}</Link>
          ) : (
            <span>{album.artistName}</span>
          )}
          <span>{album.trackCount || tracks.length} lagu</span>
          <button
            className="primary-button"
            type="button"
            disabled={!tracks.length}
            onClick={() => playQueue(tracks, 0)}
          >
            Putar album
          </button>
        </div>
      </header>
      <div className="detail-section-heading">
        <h2>Daftar lagu</h2>
        <Link to="/search">Cari album lain</Link>
      </div>
      {tracks.length ? (
        <div className="search-track-results">
          {tracks.map((track, index) => (
            <TrackCard
              key={track.id}
              track={track}
              layout="row"
              onPlay={() => playQueue(tracks, index)}
            />
          ))}
        </div>
      ) : (
        <p className="api-message">Album ini belum memiliki lagu yang bisa ditampilkan.</p>
      )}
    </section>
  )
}

export default Album
