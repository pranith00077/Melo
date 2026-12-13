import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { MusicProvider } from './context/MusicContext.jsx'
import MainLayout from './layouts/MainLayout.jsx'
import Home from './pages/Home.jsx'
import Library from './pages/Library.jsx'
import LikedSongs from './pages/LikedSongs.jsx'
import Playlist from './pages/Playlist.jsx'
import Search from './pages/Search.jsx'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <MusicProvider>
        <Routes>
          <Route element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="search" element={<Search />} />
            <Route path="library" element={<Library />} />
            <Route path="liked" element={<LikedSongs />} />
            <Route path="playlist" element={<Playlist />} />
          </Route>
        </Routes>
      </MusicProvider>
    </BrowserRouter>
  )
}

export default App
