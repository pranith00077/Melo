import {
  ArrowLeft,
  Heart,
  House,
  LibraryBig,
  ListMusic,
  Menu,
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
    <>
      <div className="brand-nav">
      <button
        className="menu-toggle"
        type="button"
        aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
        aria-expanded={menuOpen}
        aria-controls="main-navigation"
        onClick={() => setMenuOpen((open) => !open)}
      >
        <Menu size={20} aria-hidden="true" />
      </button>
      <Link className="brand" to="/" viewTransition aria-label="Melo home" onClick={() => setMenuOpen(false)}>
        <Music2 className="brand-mark" size={27} aria-hidden="true" />
        <span>Melo</span>
      </Link>
      <nav id="main-navigation" className={`main-nav${menuOpen ? ' open' : ''}`} aria-label="Main navigation">
        <div className="mobile-nav-head">
          <span>Navigate Melo</span>
          <button type="button" className="mobile-nav-back" aria-label="Back and close menu" onClick={() => setMenuOpen(false)}>
            <ArrowLeft size={19} aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>
        <div className="nav-list">
            {primaryLinks.map(({ to, label, Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                viewTransition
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
                viewTransition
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
      </div>
      {menuOpen && <button className="nav-backdrop" type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    </>
  )
}

export default Sidebar
