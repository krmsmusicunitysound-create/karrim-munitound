import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import TrackCard from '../components/TrackCard'
import { getArtist, getArtistTracks, getJamendoErrorMessage } from '../services/jamendo'
import { usePlayerStore } from '../store/playerStore'
import type { JamendoArtist } from '../types/jamendo'
import type { Track } from '../types/track'
import usePageTitle from '../hooks/usePageTitle'

function Artist() {
  const { id = '' } = useParams()
  const [artist, setArtist] = useState<JamendoArtist | null>(null)
  const [tracks, setTracks] = useState<Track[]>([])
  const [loadedRequest, setLoadedRequest] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const playQueue = usePlayerStore((state) => state.playQueue)
  const requestKey = `${id}:${retry}`
  const loading = loadedRequest !== requestKey

  usePageTitle(artist?.name ?? 'Artis')

  useEffect(() => {
    let active = true
    void Promise.all([getArtist(id), getArtistTracks(id)])
      .then(([artistResult, trackResults]) => {
        if (!active) return
        setArtist(artistResult)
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
        <div className="detail-skeleton" aria-label="Memuat detail artis">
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
        <h1>Artis tidak dapat dimuat</h1>
        <p className="api-message api-message-error" role="alert">{error}</p>
        <button className="primary-button" type="button" onClick={() => setRetry((value) => value + 1)}>
          Coba lagi
        </button>
      </section>
    )
  }

  if (!artist) {
    return (
      <section className="page-section entity-detail-page">
        <p className="eyebrow">JAMENDO</p>
        <h1>Artis tidak ditemukan</h1>
        <p className="api-message">Artis ini tidak tersedia di katalog Jamendo.</p>
      </section>
    )
  }

  return (
    <section className="page-section entity-detail-page">
      <p className="eyebrow">ARTIS JAMENDO</p>
      <header className="entity-detail-header">
        <img src={artist.image} alt="" />
        <div>
          <p>Artis</p>
          <h1>{artist.name}</h1>
          <span>{tracks.length} lagu tersedia</span>
          <button
            className="primary-button"
            type="button"
            disabled={!tracks.length}
            onClick={() => playQueue(tracks, 0)}
          >
            Putar semua lagu
          </button>
        </div>
      </header>
      <div className="detail-section-heading">
        <h2>Lagu dari {artist.name}</h2>
        <Link to="/search">Cari artis lain</Link>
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
        <p className="api-message">Artis ini belum memiliki lagu yang bisa ditampilkan.</p>
      )}
    </section>
  )
}

export default Artist
