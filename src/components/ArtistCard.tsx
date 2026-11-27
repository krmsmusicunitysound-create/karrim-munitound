import { Link } from 'react-router-dom'
import type { ArtistCardProps } from '../types/music'

function ArtistCard({ artist }: ArtistCardProps) {
  return (
    <Link className="entity-card artist-card" to={`/artist/${artist.id}`}>
      <img src={artist.image} alt="" loading="lazy" />
      <strong>{artist.name}</strong>
      <span>Artis</span>
    </Link>
  )
}

export default ArtistCard
