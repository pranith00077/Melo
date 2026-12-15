import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Disc3, Play } from 'lucide-react'
import TrackSection from '../components/TrackSection.jsx'
import PageLoading from '../components/PageLoading.jsx'
import { getArtistDetails } from '../services/jiosaavnApi.js'
import useMusic from '../hooks/useMusic.js'

export default function ArtistDetails() {
  const { artistId } = useParams()
  const [result, setResult] = useState({ artistId: null, data: null, error: '' })
  const { playTrack } = useMusic()

  useEffect(() => {
    const controller = new AbortController()
    getArtistDetails(artistId, { signal: controller.signal })
      .then((data) => setResult({ artistId, data, error: '' }))
      .catch((requestError) => { if (requestError.name !== 'AbortError') setResult({ artistId, data: null, error: requestError.message }) })
    return () => controller.abort()
  }, [artistId])

  const data = result.artistId === artistId ? result.data : null
  const error = result.artistId === artistId ? result.error : ''

  if (error) return <section className="content-page"><div className="empty-state"><Disc3 size={24} /><p>Artist unavailable</p><span>{error}</span></div></section>
  if (!data) return <section className="content-page"><PageLoading label="Loading artist" /></section>

  return (
    <section className="content-page collection-page media-detail-page">
      <div className="media-hero artist-media-hero">
        {data.image && <img className="media-hero-backdrop" src={data.image} alt="" aria-hidden="true" />}
        <div className="media-hero-art artist-hero-art">{data.image ? <img src={data.image} alt={`${data.name}`} /> : <Disc3 size={56} />}</div>
        <div className="media-hero-copy">
          <span className="eyebrow">ARTIST</span>
          <h1>{data.name}</h1>
          <p>{data.albums.length} {data.albums.length === 1 ? 'album' : 'albums'} · {data.songs.length} songs</p>
          <button className="primary media-hero-play" onClick={() => data.songs[0] && playTrack(data.songs[0], data.songs, 'random')} disabled={!data.songs.length}><Play size={18} fill="currentColor" /> Play all songs</button>
        </div>
      </div>
      {data.albums.length > 0 && <section className="media-content-section"><div className="section-heading"><div><h2>Albums</h2><p>Explore this artist’s releases</p></div></div><div className="artist-grid">{data.albums.map((album) => <Link className="artist-result album-result" to={`/album/${encodeURIComponent(album.id)}`} viewTransition key={album.id}>{album.image ? <img src={album.image} alt="" /> : <span className="artist-placeholder">♫</span>}<strong>{album.name}</strong></Link>)}</div></section>}
      {data.songs.length > 0 ? <TrackSection title="All songs" subtitle={`${data.songs.length} tracks`} tracks={data.songs} /> : <div className="empty-state"><Disc3 size={22} /><p>No songs found</p><span>This artist has no songs available right now.</span></div>}
    </section>
  )
}
