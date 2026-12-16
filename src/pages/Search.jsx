import { Search as SearchIcon, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AddToPlaylistDialog from '../components/AddToPlaylistDialog.jsx'
import TrackSection from '../components/TrackSection.jsx'
import PageLoading from '../components/PageLoading.jsx'
import useMusic from '../hooks/useMusic.js'
import { searchArtists, searchJioSaavnSongs } from '../services/jiosaavnApi.js'

function Search() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { playlists, createPlaylist, addToPlaylist } = useMusic()
  const query = (params.get('q') ?? '').trim()
  const [searchDraft, setSearchDraft] = useState({ query, value: query })
  const searchInput = searchDraft.query === query ? searchDraft.value : query
  const [state, setState] = useState({ query: '', songs: [], artists: [], error: null })
  const [playlistTrack, setPlaylistTrack] = useState(null)
  const [playlistNotice, setPlaylistNotice] = useState('')
  const [revision, setRevision] = useState(0)
  const loading = Boolean(query && state.query !== query)
  useEffect(() => {
    if (!query) return undefined
    const controller = new AbortController()
    const timer = window.setTimeout(() => Promise.all([
      searchJioSaavnSongs(query, { signal: controller.signal, page: 0, limit: 10 }),
      searchArtists(query, { signal: controller.signal }).catch(() => []),
    ]).then(([songs, artists]) => setState({ query, songs, artists, error: null })).catch((error) => {
      if (error.name !== 'AbortError') setState({ query, songs: [], artists: [], error })
    }), 250)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [query, revision])
  const songs = state.query === query ? state.songs : []
  const artists = state.query === query ? state.artists : []
  const error = state.query === query ? state.error : null
  function submitSearch(event) {
    event.preventDefault()
    const value = searchInput.trim()
    navigate(value ? `/search?q=${encodeURIComponent(value)}` : '/search', { viewTransition: true })
  }
  return <>
  <section className="content-page search-page">
    <div className="page-intro"><span className="eyebrow"><Sparkles size={14} /> FIND YOUR NEXT FAVORITE</span><h2 className="page-heading">What sounds good?</h2><p className="page-description">Search by song title, artist, or keyword.</p></div>
    <form className="search-page-form" onSubmit={submitSearch} role="search"><SearchIcon size={19} aria-hidden="true"/><input type="search" value={searchInput} onChange={(event) => setSearchDraft({ query, value: event.target.value })} placeholder="Search songs or artists" aria-label="Search songs or artists"/><button type="submit" disabled={!searchInput.trim()}>Search</button></form>
    {loading && <PageLoading label="Finding music" />}
    {error && <div className="search-message search-error" role="alert"><p>{error.message}</p><button className="search-retry" type="button" onClick={() => setRevision((value) => value + 1)}>Try again</button></div>}
    {!loading && !error && query && songs.length === 0 && artists.length === 0 && <div className="empty-state"><SearchIcon size={22} /><p>No results found for “{query}”.</p><span>Try another title, artist, or keyword.</span></div>}
    {!loading && !error && artists.length > 0 && <section className="artist-results"><div className="section-heading"><div><h2>Artists</h2><p>Matching artists</p></div></div><div className="artist-grid">{artists.map((artist) => <Link className="artist-result" to={`/artist/${encodeURIComponent(artist.id)}`} viewTransition key={artist.id}>{artist.image ? <img src={artist.image} alt="" /> : <span className="artist-placeholder">♫</span>}<strong>{artist.name}</strong></Link>)}</div></section>}
    {!loading && !error && songs.length > 0 && <TrackSection title={`Songs for “${query}”`} subtitle={`${songs.length} songs`} tracks={songs} showPlaylistButton onAddToPlaylist={(track) => { setPlaylistNotice(''); setPlaylistTrack(track) }} />}
    {!query && <div className="empty-state"><SearchIcon size={22} /><p>Search to discover music.</p><span>Use the search field above, then select a song to start playback.</span></div>}
  </section>
  {playlistTrack && <AddToPlaylistDialog track={playlistTrack} playlists={playlists} onAdd={addToPlaylist} onCreate={createPlaylist} onNotice={setPlaylistNotice} onClose={() => setPlaylistTrack(null)} />}
  {playlistNotice && <div className="player-notice" role="status">{playlistNotice}</div>}
  </>
}
export default Search
