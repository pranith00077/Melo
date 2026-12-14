import { ArrowDown, ArrowUpRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import TrackSection from '../components/TrackSection.jsx'
import useMusic from '../hooks/useMusic.js'
import lakeArtwork from '../assets/evenfall-lake.webp'
import woodArtwork from '../assets/evenfall-wood.webp'
import seaArtwork from '../assets/evenfall-sea.webp'

const listeningMoods = [
  { name: 'Blue hour', description: 'Ease into the evening', query: 'ambient evening', image: lakeArtwork },
  { name: 'Quiet focus', description: 'Settle into a slower rhythm', query: 'calm instrumental', image: woodArtwork },
  { name: 'Open water', description: 'Let the day drift by', query: 'ocean ambient', image: seaArtwork },
]

function Home() {
  const { recentlyPlayed, likedSongs } = useMusic()

  return (
    <section className="home-page">
      <div className="home-cover">
        <div className="landscapes" aria-hidden="true">
          <img src={lakeArtwork} alt="" fetchPriority="high" />
        </div>
        <div className="intro">
          <span className="eyebrow"><Sparkles size={15} /> A LITTLE ROOM FOR MUSIC</span>
          <h1>Find your<br />next <em>feeling.</em></h1>
          <p>Discover songs for the long way home, the quiet mornings, and everything in between.</p>
          <Link className="primary" to="/search" viewTransition>Explore music <ArrowUpRight size={18} /></Link>
          <a className="scroll-cue" href="#discover"><ArrowDown size={16} /> Take a moment</a>
        </div>
      </div>

      <section className="home-section discover-section" id="discover">
        <div className="section-title-block">
          <span className="eyebrow">A PLACE FOR EVERY MOOD</span>
          <h2>Somewhere to <em>settle.</em></h2>
        </div>
        <div className="sleeves">
          {listeningMoods.map((mood) => (
            <Link className="scene" key={mood.name} to={`/search?q=${encodeURIComponent(mood.query)}`} viewTransition>
              <img src={mood.image} alt="" loading="lazy" />
              <span>{mood.name}<ArrowUpRight aria-hidden="true" /></span>
              <small>{mood.description}</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section listening-section">
        <div className="section-title-block">
          <span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span>
          <h2>Your listening <em>room.</em></h2>
        </div>
        <div className="home-tracks">
          <TrackSection title="Recently played" tracks={recentlyPlayed} compact emptyMessage="Songs you play will find a place here." />
          <TrackSection title="Made for you" subtitle="Your liked songs" tracks={likedSongs} compact emptyMessage="Save a song you love and it will be waiting here." />
        </div>
      </section>

      <section className="home-note">
        <p>One good song can change the shape of an evening.</p>
        <Link to="/search">Find something new <ArrowUpRight size={18} /></Link>
      </section>
    </section>
  )
}

export default Home
