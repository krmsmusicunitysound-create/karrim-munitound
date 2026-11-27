import { Clock3, Search as SearchIcon, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import AlbumCard from '../components/AlbumCard'
import ArtistCard from '../components/ArtistCard'
import TrackCard from '../components/TrackCard'
import { getJamendoErrorMessage, searchAlbums, searchArtists, searchTracks } from '../services/jamendo'
import { usePlayerStore } from '../store/playerStore'
import type { JamendoAlbum, JamendoArtist, JamendoSearchTab } from '../types/jamendo'
import type { Track } from '../types/track'
import usePageTitle from '../hooks/usePageTitle'
import {
  clearSearchHistory,
  readSearchHistory,
  saveSearchHistory,
} from '../utils/searchHistory'

const tabs: Array<{ id: JamendoSearchTab; label: string }> = [
  { id: 'tracks', label: 'Lagu' },
  { id: 'artists', label: 'Artis' },
  { id: 'albums', label: 'Album' },
]

function Search() {
  usePageTitle('Cari musik')
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [activeTab, setActiveTab] = useState<JamendoSearchTab>('tracks')
  const [settledRequest, setSettledRequest] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState(readSearchHistory)
  const [tracks, setTracks] = useState<Track[]>([])
  const [artists, setArtists] = useState<JamendoArtist[]>([])
  const [albums, setAlbums] = useState<JamendoAlbum[]>([])
  const playQueue = usePlayerStore((state) => state.playQueue)
  const requestKey = `${activeTab}:${debouncedQuery}`
  const loading = Boolean(debouncedQuery) && settledRequest !== requestKey

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(query.trim()), 400)
    return () => window.clearTimeout(timeout)
  }, [query])

  useEffect(() => {
    if (!debouncedQuery) return

    let active = true

    async function loadResults() {
      try {
        if (activeTab === 'tracks') {
          const results = await searchTracks(debouncedQuery)
          if (active) setTracks(results)
        } else if (activeTab === 'artists') {
          const results = await searchArtists(debouncedQuery)
          if (active) setArtists(results)
        } else {
          const results = await searchAlbums(debouncedQuery)
          if (active) setAlbums(results)
        }
        if (active) setError(null)
      } catch (requestError) {
        if (active) setError(getJamendoErrorMessage(requestError))
      } finally {
        if (active) {
          setHistory(saveSearchHistory(debouncedQuery))
          setSettledRequest(requestKey)
        }
      }
    }

    void loadResults()
    return () => {
      active = false
    }
  }, [activeTab, debouncedQuery, requestKey])

  function clearHistory() {
    clearSearchHistory()
    setHistory([])
  }

  const hasQuery = Boolean(debouncedQuery)
  const hasResults =
    activeTab === 'tracks'
      ? tracks.length > 0
      : activeTab === 'artists'
        ? artists.length > 0
        : albums.length > 0

  return (
    <section className="page-section search-page">
      <p className="eyebrow">Jelajahi katalog</p>
      <h1>Cari musik</h1>
      <label className="search-input-wrap">
        <SearchIcon aria-hidden="true" size={20} />
        <input
          type="search"
          value={query}
          aria-label="Cari lagu, artis, atau album"
          placeholder="Lagu, artis, atau album"
          onChange={(event) => setQuery(event.target.value)}
        />
        {query && (
          <button
            className="icon-button"
            type="button"
            aria-label="Hapus pencarian"
            onClick={() => setQuery('')}
          >
            <X aria-hidden="true" size={18} />
          </button>
        )}
      </label>

      {history.length > 0 && (
        <div className="search-history">
          <div className="search-history-heading">
            <h2><Clock3 aria-hidden="true" size={15} /> Pencarian terbaru</h2>
            <button type="button" className="text-button" onClick={clearHistory}>
              Hapus riwayat
            </button>
          </div>
          <div className="search-history-items">
            {history.map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => {
                  setQuery(item)
                  setActiveTab('tracks')
                }}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="search-tabs" role="tablist" aria-label="Jenis hasil pencarian">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`search-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls="search-results"
            className={activeTab === tab.id ? 'active' : ''}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div id="search-results" role="tabpanel" aria-labelledby={`search-tab-${activeTab}`}>
        {!hasQuery ? (
          <p className="api-message">Masukkan kata kunci untuk mulai mencari.</p>
        ) : loading ? (
          <div className="search-skeleton-grid" aria-label="Memuat hasil pencarian">
            {Array.from({ length: 6 }, (_, index) => (
              <div className="search-skeleton" aria-hidden="true" key={index}>
                <span />
                <i />
                <i />
              </div>
            ))}
          </div>
        ) : error ? (
          <p className="api-message api-message-error" role="alert">{error}</p>
        ) : !hasResults ? (
          <p className="api-message">Tidak ada hasil untuk “{debouncedQuery}”.</p>
        ) : activeTab === 'tracks' ? (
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
        ) : activeTab === 'artists' ? (
          <div className="entity-grid">
            {artists.map((artist) => <ArtistCard key={artist.id} artist={artist} />)}
          </div>
        ) : (
          <div className="entity-grid">
            {albums.map((album) => <AlbumCard key={album.id} album={album} />)}
          </div>
        )}
      </div>
    </section>
  )
}

export default Search
