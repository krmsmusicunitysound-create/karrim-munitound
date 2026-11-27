import { Disc3, ListMusic } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Playlist } from '../types/library'

interface PlaylistCardProps {
  playlist: Playlist
}

function PlaylistCard({ playlist }: PlaylistCardProps) {
  return (
    <Link className="playlist-card" to={`/playlist/${playlist.id}`}>
      <span
        className="playlist-card-cover"
        style={playlist.cover.type === 'gradient' ? { background: playlist.cover.value } : undefined}
      >
        {playlist.cover.type === 'image' ? (
          <img src={playlist.cover.value} alt="" />
        ) : (
          <Disc3 aria-hidden="true" size={38} />
        )}
      </span>
      <span className="playlist-card-copy">
        <strong>{playlist.name}</strong>
        <small>{playlist.tracks.length} lagu</small>
      </span>
      <ListMusic aria-hidden="true" className="playlist-card-icon" size={18} />
    </Link>
  )
}

export default PlaylistCard
