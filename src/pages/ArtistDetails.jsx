import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Play } from 'lucide-react'
import TrackSection from '../components/TrackSection.jsx'
import { getArtistDetails } from '../services/jiosaavnApi.js'
import useMusic from '../hooks/useMusic.js'
export default function ArtistDetails() {
 const { artistId } = useParams(); const [data,setData]=useState(null); const [error,setError]=useState(''); const { playTrack }=useMusic()
 useEffect(()=>{const controller=new AbortController(); getArtistDetails(artistId,{signal:controller.signal}).then(setData).catch(e=>{if(e.name!=='AbortError')setError(e.message)}); return ()=>controller.abort()},[artistId])
 if(error)return <section className="content-page"><h1 className="page-heading">Artist unavailable</h1><p>{error}</p></section>
 if(!data)return <section className="content-page">Loading artist…</section>
 return <section className="content-page collection-page"><div className="artist-hero">{data.image&&<img src={data.image} alt=""/>}<div><span className="eyebrow">ARTIST</span><h1 className="page-heading">{data.name}</h1><button className="primary" onClick={()=>data.songs[0]&&playTrack(data.songs[0],data.songs,'random')} disabled={!data.songs.length}><Play size={18}/> Play all songs</button></div></div>{data.albums.length>0&&<section><h2>Albums</h2><div className="artist-grid">{data.albums.map(album=><Link className="artist-result" to={`/album/${encodeURIComponent(album.id)}`} viewTransition key={album.id}>{album.image?<img src={album.image} alt=""/>:<span className="artist-placeholder">♫</span>}<strong>{album.name}</strong></Link>)}</div></section>}{data.songs.length>0&&<TrackSection title="All songs" tracks={data.songs}/ >}{!data.albums.length&&!data.songs.length&&<p className="page-description">No albums or popular songs are available for this artist.</p>}</section>
}

