import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Play } from 'lucide-react'
import TrackSection from '../components/TrackSection.jsx'
import { getAlbumDetails } from '../services/jiosaavnApi.js'
import useMusic from '../hooks/useMusic.js'
export default function AlbumDetails(){const {albumId}=useParams();const [data,setData]=useState(null);const [error,setError]=useState('');const {playTrack}=useMusic();useEffect(()=>{const c=new AbortController();getAlbumDetails(albumId,{signal:c.signal}).then(setData).catch(e=>{if(e.name!=='AbortError')setError(e.message)});return()=>c.abort()},[albumId]);if(error)return <section className="content-page"><h1 className="page-heading">Album unavailable</h1><p>{error}</p></section>;if(!data)return <section className="content-page">Loading album…</section>;return <section className="content-page collection-page"><div className="artist-hero">{data.image&&<img src={data.image} alt=""/>}<div><span className="eyebrow">ALBUM</span><h1 className="page-heading">{data.name}</h1><p>{data.artist}</p><button className="primary" onClick={()=>data.songs[0]&&playTrack(data.songs[0],data.songs,'album')} disabled={!data.songs.length}><Play size={18}/> Play album</button></div></div><TrackSection title="Songs" tracks={data.songs} mode="playlist" emptyMessage="No songs are available for this album."/></section>}
