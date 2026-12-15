import { Headphones } from 'lucide-react'
import TrackSection from '../components/TrackSection.jsx'
import useMusic from '../hooks/useMusic.js'

function Library() {
  const { likedSongs, recentlyPlayed } = useMusic()
  const libraryTracks = [...likedSongs, ...recentlyPlayed]
    .filter((track, index, tracks) => tracks.findIndex((item) => item.id === track.id) === index)

  return (
    <section className="content-page collection-page">
      <div className="page-intro"><span className="eyebrow"><Headphones size={14} /> YOUR MUSIC</span><h1 className="page-heading">Your Library</h1><p className="page-description">Your recent listening and favorite songs, together in one place.</p></div>
      <TrackSection title="Recently played" tracks={recentlyPlayed} compact emptyMessage="Tracks you play will show up here." />
      <TrackSection title="Your tracks" tracks={libraryTracks} emptyMessage="Like a song or start listening to build your library." />
    </section>
  )
}

export default Library
