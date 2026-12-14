import { NavLink, Outlet } from 'react-router-dom'
import { Heart, House, LibraryBig, Search } from 'lucide-react'
import MusicPlayer from '../components/MusicPlayer.jsx'
import Sidebar from '../components/Sidebar.jsx'
import Topbar from '../components/Topbar.jsx'

function MainLayout() {
  return (
    <div className="app-shell" id="top">
      <header className="site-header">
        <Sidebar />
        <Topbar />
      </header>
      <main className="main-panel">
        <div className="page-content">
          <Outlet />
        </div>
        <footer className="site-footer">
          <a className="footer-brand" href="#top">Melo</a>
          <span>Music for every hour.</span>
          <a href="#top">Back to the top <span aria-hidden="true">↑</span></a>
        </footer>
      </main>
      <MusicPlayer />
      <nav className="bottom-nav" aria-label="Primary navigation">
        {[[ '/', 'Home', House, true ], ['/search', 'Search', Search], ['/library', 'Library', LibraryBig], ['/liked', 'Liked Songs', Heart]].map(([to, label, Icon, end]) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `bottom-nav-link${isActive ? ' active' : ''}`}><Icon size={20} /><span>{label}</span></NavLink>)}
      </nav>
    </div>
  )
}

export default MainLayout
