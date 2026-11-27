import { useEffect, useState } from 'react'
import TrackCarousel from '../components/TrackCarousel'
import {
  getByGenre,
  getJamendoErrorMessage,
  getNewReleases,
  getPopular,
} from '../services/jamendo'
import { useLibraryStore } from '../store/libraryStore'
import { usePlayerStore } from '../store/playerStore'
import type { GenreOption } from '../types/jamendo'
import type { Track } from '../types/track'
import usePageTitle from '../hooks/usePageTitle'

const genres: GenreOption[] = [
  { tag: 'pop', label: 'Pop' },
  { tag: 'rock', label: 'Rock' },
  { tag: 'electronic', label: 'Electronic' },
  { tag: 'hiphop', label: 'Hip-hop' },
  { tag: 'jazz', label: 'Jazz' },
  { tag: 'lofi', label: 'Lofi' },
  { tag: 'acoustic', label: 'Acoustic' },
  { tag: 'classical', label: 'Classical' },
]

function getGreeting(hour: number) {
  if (hour >= 5 && hour < 11) return 'Selamat pagi'
  if (hour >= 11 && hour < 15) return 'Selamat siang'
  if (hour >= 15 && hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

function Home() {
  usePageTitle('Beranda')
  const [popular, setPopular] = useState<Track[]>([])
  const [newReleases, setNewReleases] = useState<Track[]>([])
  const [genreTracks, setGenreTracks] = useState<Track[]>([])
  const [selectedGenre, setSelectedGenre] = useState('')
  const [popularLoading, setPopularLoading] = useState(true)
  const [releasesLoading, setReleasesLoading] = useState(true)
  const [genreLoading, setGenreLoading] = useState(false)
  const [popularError, setPopularError] = useState<string | null>(null)
  const [releasesError, setReleasesError] = useState<string | null>(null)
  const [genreError, setGenreError] = useState<string | null>(null)
  const [greeting] = useState(() => getGreeting(new Date().getHours()))
  const history = useLibraryStore((state) => state.history)
  const recentlyPlayed = history
    .filter((entry, index, entries) =>
      entries.findIndex((candidate) => candidate.track.id === entry.track.id) === index,
    )
    .map((entry) => entry.track)
  const playQueue = usePlayerStore((state) => state.playQueue)

  useEffect(() => {
    let active = true
    void Promise.allSettled([getPopular(), getNewReleases()]).then(([popularResult, releaseResult]) => {
      if (!active) return
      if (popularResult.status === 'fulfilled') {
        setPopular(popularResult.value)
      } else {
        setPopularError(getJamendoErrorMessage(popularResult.reason))
      }
      if (releaseResult.status === 'fulfilled') {
        setNewReleases(releaseResult.value)
      } else {
        setReleasesError(getJamendoErrorMessage(releaseResult.reason))
      }
      setPopularLoading(false)
      setReleasesLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!selectedGenre) return
    let active = true
    void getByGenre(selectedGenre)
      .then((tracks) => {
        if (active) setGenreTracks(tracks)
      })
      .catch((error: unknown) => {
        if (active) setGenreError(getJamendoErrorMessage(error))
      })
      .finally(() => {
        if (active) setGenreLoading(false)
      })
    return () => {
      active = false
    }
  }, [selectedGenre])

  function selectGenre(tag: string) {
    if (tag === selectedGenre) return
    setSelectedGenre(tag)
    setGenreLoading(true)
    setGenreError(null)
  }

  const selectedGenreLabel = genres.find((genre) => genre.tag === selectedGenre)?.label

  return (
    <section className="page-section home-page">
      <p className="eyebrow">KARRIM MUNITOUND</p>
      <h1>{greeting}</h1>
      <p className="home-intro">Temukan musik yang cocok untuk suasana hatimu.</p>

      <TrackCarousel
        title="Lagi Populer"
        tracks={popular}
        loading={popularLoading}
        error={popularError}
        emptyMessage="Belum ada lagu populer untuk ditampilkan."
        onPlay={(index) => playQueue(popular, index)}
      />

      <TrackCarousel
        title="Rilis Terbaru"
        tracks={newReleases}
        loading={releasesLoading}
        error={releasesError}
        emptyMessage="Belum ada rilis baru untuk ditampilkan."
        onPlay={(index) => playQueue(newReleases, index)}
      />

      <section className="genre-section">
        <h2>Jelajahi genre</h2>
        <div className="genre-chips" aria-label="Pilih genre">
          {genres.map((genre) => (
            <button
              key={genre.tag}
              type="button"
              aria-pressed={selectedGenre === genre.tag}
              className={selectedGenre === genre.tag ? 'active' : ''}
              onClick={() => selectGenre(genre.tag)}
            >
              {genre.label}
            </button>
          ))}
        </div>
      </section>

      {selectedGenre && (
        <TrackCarousel
          title={`Genre ${selectedGenreLabel ?? selectedGenre}`}
          tracks={genreTracks}
          loading={genreLoading}
          error={genreError}
          emptyMessage="Belum ada lagu untuk genre ini."
          onPlay={(index) => playQueue(genreTracks, index)}
        />
      )}

      <TrackCarousel
        title="Baru Diputar"
        tracks={recentlyPlayed}
        loading={false}
        error={null}
        emptyMessage="Lagu yang kamu putar akan muncul di sini."
        onPlay={(index) => playQueue(recentlyPlayed, index)}
      />
    </section>
  )
}

export default Home
