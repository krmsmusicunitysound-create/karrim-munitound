import { Heart, Home, Library, Search, Upload } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const links = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/search', label: 'Cari', icon: Search },
  { to: '/library', label: 'Koleksi', icon: Library },
  { to: '/favorites', label: 'Favorit', icon: Heart },
  { to: '/upload', label: 'Upload', icon: Upload },
]

function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Navigasi bawah">
      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          className={({ isActive }) => `bottom-nav-link${isActive ? ' active' : ''}`}
          to={to}
          end={end}
        >
          <Icon aria-hidden="true" size={20} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default BottomNav
