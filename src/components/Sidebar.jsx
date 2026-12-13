import {
  Heart,
  House,
  LibraryBig,
  ListMusic,
  Music2,
  Search,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

const primaryLinks = [
  { to: '/', label: 'Home', Icon: House, end: true },
  { to: '/search', label: 'Search', Icon: Search },
  { to: '/library', label: 'Your Library', Icon: LibraryBig },
]

const collectionLinks = [
  { to: '/liked', label: 'Liked Songs', Icon: Heart },
  { to: '/playlist', label: 'Playlists', Icon: ListMusic },
]

function Sidebar() {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  return (
    <div className="brand-nav">
      <Link className="brand" to="/" aria-label="Melo home">
        <Music2 className="brand-mark" size={27} aria-hidden="true" />
        <span>Melo</span>
      </Link>
      <nav className={`main-nav${menuOpen ? ' open' : ''}`} aria-label="Main navigation">
        <div className="nav-list">
            {primaryLinks.map(({ to, label, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `nav-link${isActive ? ' active' : ''}`
                }
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
            {collectionLinks.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `nav-link${isActive ? ' active' : ''}`
                }
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
        </div>
      </nav>
      <button
        className="menu-toggle"
        type="button"
        aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span /><span />
      </button>
    </div>
  )
}

export default Sidebar
