import { Link } from 'react-router-dom'
import type { AlbumCardProps } from '../types/music'

function AlbumCard({ album }: AlbumCardProps) {
  return (
    <Link className="entity-card album-card" to={`/album/${album.id}`}>
      <img src={album.cover} alt="" loading="lazy" />
      <strong>{album.name}</strong>
      <span>{album.artistName}</span>
    </Link>
  )
}

export default AlbumCard
