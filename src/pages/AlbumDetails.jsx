import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Disc3, Play } from 'lucide-react'
import TrackSection from '../components/TrackSection.jsx'
import PageLoading from '../components/PageLoading.jsx'
import { getAlbumDetails } from '../services/jiosaavnApi.js'
import useMusic from '../hooks/useMusic.js'

export default function AlbumDetails() {
  const { albumId } = useParams()
  const [result, setResult] = useState({ albumId: null, data: null, error: '' })
  const { playTrack } = useMusic()

  useEffect(() => {
    const controller = new AbortController()
    getAlbumDetails(albumId, { signal: controller.signal })
      .then((data) => setResult({ albumId, data, error: '' }))
      .catch((requestError) => { if (requestError.name !== 'AbortError') setResult({ albumId, data: null, error: requestError.message }) })
    return () => controller.abort()
  }, [albumId])

  const data = result.albumId === albumId ? result.data : null
  const error = result.albumId === albumId ? result.error : ''

  if (error) return <section className="content-page"><div className="empty-state"><Disc3 size={24} /><p>Album unavailable</p><span>{error}</span></div></section>
  if (!data) return <section className="content-page"><PageLoading label="Loading album" /></section>

  return (
    <section className="content-page collection-page media-detail-page">
      <div className="media-hero album-media-hero">
        {data.image && <img className="media-hero-backdrop" src={data.image} alt="" aria-hidden="true" />}
        <div className="media-hero-art">{data.image ? <img src={data.image} alt={`${data.name} cover`} /> : <Disc3 size={56} />}</div>
        <div className="media-hero-copy">
          <span className="eyebrow">ALBUM</span>
          <h1>{data.name}</h1>
          <p>{data.artist || 'Melo collection'} · {data.songs.length} {data.songs.length === 1 ? 'song' : 'songs'}</p>
          <button className="primary media-hero-play" onClick={() => data.songs[0] && playTrack(data.songs[0], data.songs, 'playlist')} disabled={!data.songs.length}><Play size={18} fill="currentColor" /> Play album</button>
        </div>
      </div>
      <TrackSection title="Songs" subtitle={data.songs.length ? `${data.songs.length} tracks` : undefined} tracks={data.songs} mode="playlist" emptyMessage="No songs are available for this album." />
    </section>
  )
}
