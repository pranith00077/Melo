import { Outlet } from 'react-router-dom'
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
    </div>
  )
}

export default MainLayout
