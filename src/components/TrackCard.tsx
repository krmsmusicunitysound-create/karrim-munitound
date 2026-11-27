import { Play } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import FavoriteButton from './FavoriteButton'
import TrackActionsMenu from './TrackActionsMenu'
import {
  getUnstreamableTrackVersion,
  isTrackUnstreamable,
  subscribeToUnstreamableTracks,
} from '../services/jamendo'
import type { TrackCardProps } from '../types/music'

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainder = Math.floor(seconds % 60)
  return `${minutes}:${String(remainder).padStart(2, '0')}`
}

function TrackCard({ track, onPlay, layout = 'card', playlistId }: TrackCardProps) {
  const [actionsOpen, setActionsOpen] = useState(false)
  useSyncExternalStore(
    subscribeToUnstreamableTracks,
    getUnstreamableTrackVersion,
    getUnstreamableTrackVersion,
  )

  if (track.source === 'jamendo' && isTrackUnstreamable(track.id)) return null

  return (
    <article
      className={`music-card music-card-${layout}`}
      onContextMenu={(event) => {
        event.preventDefault()
        setActionsOpen(true)
      }}
    >
      <button
        className="music-card-main"
        type="button"
        aria-label={`Putar ${track.title} oleh ${track.artist}`}
        onClick={onPlay}
      >
        <span className="music-card-cover">
          <img src={track.cover} alt="" loading="lazy" />
          <span className="music-card-play-icon">
            <Play aria-hidden="true" size={18} fill="currentColor" />
          </span>
        </span>
        <span className="music-card-copy">
          <strong>{track.title}</strong>
          <small>{track.artist}</small>
        </span>
      </button>
      <div className="music-card-meta">
        {track.artistId ? (
          <Link to={`/artist/${track.artistId}`}>{track.artist}</Link>
        ) : (
          <span>{track.artist}</span>
        )}
        {track.albumId && (
          <Link to={`/album/${track.albumId}`}>{track.album}</Link>
        )}
      </div>
      <div className="music-card-footer">
        <span>{formatDuration(track.duration)}</span>
        <FavoriteButton track={track} />
        <TrackActionsMenu
          track={track}
          isOpen={actionsOpen}
          onOpenChange={setActionsOpen}
          playlistId={playlistId}
        />
      </div>
    </article>
  )
}

export default TrackCard
