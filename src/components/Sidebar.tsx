import {
  Heart,
  Home,
  Library,
  ListMusic,
  Search,
  Settings,
  Upload,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useLibraryStore } from '../store/libraryStore'

const links = [
  { to: '/', label: 'Beranda', icon: Home, end: true },
  { to: '/search', label: 'Cari', icon: Search },
  { to: '/library', label: 'Koleksi', icon: Library },
  { to: '/favorites', label: 'Favorit', icon: Heart },
  { to: '/upload', label: 'Upload musik', icon: Upload },
  { to: '/settings', label: 'Pengaturan', icon: Settings },
]

function Sidebar() {
  const playlists = useLibraryStore((state) => state.playlists)

  return (
    <aside className="sidebar">
      <NavLink className="brand" to="/" aria-label="Karrim Munitound, beranda">
        Karrim <span>Munitound</span>
      </NavLink>
      <nav className="side-nav" aria-label="Navigasi utama">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            to={to}
            end={end}
          >
            <Icon aria-hidden="true" size={19} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-playlists">
        <p className="nav-section-label">MUSIK ANDA</p>
        {playlists.length ? (
          playlists.map((playlist) => (
            <NavLink
              key={playlist.id}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              to={`/playlist/${playlist.id}`}
            >
              <ListMusic aria-hidden="true" size={19} />
              <span>{playlist.name}</span>
            </NavLink>
          ))
        ) : (
          <NavLink
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            to="/library"
          >
            <ListMusic aria-hidden="true" size={19} />
            <span>Buat playlist</span>
          </NavLink>
        )}
      </div>
      <p className="sidebar-caption">Musik, di ruangmu.</p>
    </aside>
  )
}

export default Sidebar
