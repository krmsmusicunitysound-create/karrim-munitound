import { useSyncExternalStore } from 'react'
import type { TrackCarouselProps } from '../types/music'
import {
  getUnstreamableTrackVersion,
  isTrackUnstreamable,
  subscribeToUnstreamableTracks,
} from '../services/jamendo'
import TrackCard from './TrackCard'

function TrackCarousel({
  title,
  tracks,
  loading,
  error,
  emptyMessage,
  onPlay,
}: TrackCarouselProps) {
  useSyncExternalStore(
    subscribeToUnstreamableTracks,
    getUnstreamableTrackVersion,
    getUnstreamableTrackVersion,
  )
  const availableTracks = tracks
    .map((track, index) => ({ track, index }))
    .filter(({ track }) => track.source !== 'jamendo' || !isTrackUnstreamable(track.id))

  return (
    <section className="track-section">
      <h2>{title}</h2>
      {error && (
        <p className="api-message api-message-error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <div className="track-carousel" aria-label={`${title}, memuat`}>
          {Array.from({ length: 5 }, (_, index) => (
            <div className="music-card-skeleton" aria-hidden="true" key={index}>
              <span />
              <i />
              <i />
            </div>
          ))}
        </div>
      ) : availableTracks.length ? (
        <div className="track-carousel" aria-label={title}>
          {availableTracks.map(({ track, index }) => (
            <TrackCard
              key={`${track.id}-${index}`}
              track={track}
              onPlay={() => onPlay(index)}
            />
          ))}
        </div>
      ) : (
        !error && <p className="api-message">{emptyMessage}</p>
      )}
    </section>
  )
}

export default TrackCarousel
