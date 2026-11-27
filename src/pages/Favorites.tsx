import { Heart, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import TrackCard from '../components/TrackCard'
import { useLibraryStore } from '../store/libraryStore'
import { usePlayerStore } from '../store/playerStore'
import usePageTitle from '../hooks/usePageTitle'

function Favorites() {
  usePageTitle('Lagu Disukai')
  const favorites = useLibraryStore((state) => state.favorites)
  const playQueue = usePlayerStore((state) => state.playQueue)

  return (
    <section className="page-section favorites-page">
      <p className="eyebrow">MUSIK ANDA</p>
      <div className="library-list-heading favorites-heading">
        <div>
          <h1>Lagu Disukai</h1>
          <span>{favorites.length} lagu</span>
        </div>
        <button
          className="primary-button"
          type="button"
          disabled={!favorites.length}
          onClick={() => playQueue(favorites, 0)}
        >
          <Play aria-hidden="true" size={17} fill="currentColor" />
          Putar semua
        </button>
      </div>
      {favorites.length ? (
        <div className="search-track-results favorite-track-results">
          {favorites.map((track, index) => (
            <TrackCard
              key={track.id}
              track={track}
              layout="row"
              onPlay={() => playQueue(favorites, index)}
            />
          ))}
        </div>
      ) : (
        <div className="local-empty-state">
          <span className="empty-icon"><Heart aria-hidden="true" size={25} /></span>
          <h2>Belum ada lagu disukai</h2>
          <p>Tekan ikon hati pada lagu mana pun untuk menyimpannya di sini.</p>
          <Link className="primary-button" to="/search">Cari musik</Link>
        </div>
      )}
    </section>
  )
}

export default Favorites
