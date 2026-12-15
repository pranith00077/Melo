import { Heart } from 'lucide-react'
import TrackSection from '../components/TrackSection.jsx'
import useMusic from '../hooks/useMusic.js'

function LikedSongs() {
  const { likedSongs } = useMusic()
  return (
    <section className="content-page collection-page">
      <div className="collection-hero liked-hero"><div className="collection-icon"><Heart size={28} fill="currentColor" /></div><div><span className="eyebrow">YOUR COLLECTION</span><h1 className="page-heading">Liked Songs</h1><p>{likedSongs.length} songs saved for later</p></div></div>
      {likedSongs.length ? <TrackSection title="All liked songs" tracks={likedSongs} mode="liked" /> : <div className="empty-state"><Heart size={22} /><p>Songs you like will show up here.</p><span>Tap the heart on any track to save it.</span></div>}
    </section>
  )
}

export default LikedSongs
