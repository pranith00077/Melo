import { ChevronRight, Download, ListMusic, MoreVertical, Pencil, Play, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import TrackSection from '../components/TrackSection.jsx'
import useMusic from '../hooks/useMusic.js'
import { beginSpotifyImport, finishSpotifyImport } from '../services/spotifyImport.js'

function Playlist() {
  const { playlists, createPlaylist, renamePlaylist, deletePlaylist, playTrack } = useMusic()
  const [playlistName, setPlaylistName] = useState('')
  const [createFormOpen, setCreateFormOpen] = useState(false)
  const [selectedPlaylistId, setSelectedPlaylistId] = useState('')
  const [editingName, setEditingName] = useState('')
  const [editingPlaylistId, setEditingPlaylistId] = useState('')
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)
  const overflowMenuRef = useRef(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [spotifyUrl, setSpotifyUrl] = useState('')
  const [spotifyBusy, setSpotifyBusy] = useState(false)
  const [spotifyNotice, setSpotifyNotice] = useState('')
  const selectedPlaylist = playlists.find((playlist) => playlist.id === selectedPlaylistId) || playlists[0]
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('code')) return
    setSpotifyBusy(true)
    finishSpotifyImport(window.location.search)
      .then((result) => {
        if (!result) return
        if (!result.tracks.length) {
          setSpotifyNotice('No songs matched Melo catalog.')
          return
        }
        const playlist = createPlaylist(result.name, result.tracks)
        setSelectedPlaylistId(playlist.id)
        setSpotifyUrl('')
        setSpotifyNotice(`Imported ${result.tracks.length} of ${result.total} songs${result.unmatched ? `; ${result.unmatched} could not be matched` : ''}.`)
      })
      .catch((error) => setSpotifyNotice(error.message || 'Spotify import failed.'))
      .finally(() => setSpotifyBusy(false))
  }, [])

  async function handleSpotifyImport(event) {
    event.preventDefault()
    setSpotifyNotice('')
    setSpotifyBusy(true)
    try {
      await beginSpotifyImport(spotifyUrl)
    } catch (error) {
      setSpotifyNotice(error.message || 'Spotify import could not start.')
      setSpotifyBusy(false)
    }
  }

  useEffect(() => {
    if (!moreMenuOpen) return undefined
    function dismissOnOutsidePointer(event) {
      if (!overflowMenuRef.current?.contains(event.target)) setMoreMenuOpen(false)
    }
    function dismissOnEscape(event) {
      if (event.key === 'Escape') setMoreMenuOpen(false)
    }
    document.addEventListener('pointerdown', dismissOnOutsidePointer)
    window.addEventListener('keydown', dismissOnEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOnOutsidePointer)
      window.removeEventListener('keydown', dismissOnEscape)
    }
  }, [moreMenuOpen])

  function handleCreate(event) {
    event.preventDefault()
    const playlist = createPlaylist(playlistName)
    if (!playlist) return
    setPlaylistName('')
    setCreateFormOpen(false)
    setSelectedPlaylistId(playlist.id)
  }

  function handleRename(event) {
    event.preventDefault()
    if (!editingPlaylistId || !renamePlaylist(editingPlaylistId, editingName)) return
    setEditingName('')
    setEditingPlaylistId('')
  }

  function confirmDelete() {
    if (!deleteTarget) return
    deletePlaylist(deleteTarget.id)
    if (selectedPlaylist?.id === deleteTarget.id) setSelectedPlaylistId('')
    setDeleteTarget(null)
    setEditingName('')
    setEditingPlaylistId('')
  }

  return (
    <section className="content-page collection-page playlist-page">
      <div className="page-intro">
        <span className="eyebrow">YOUR COLLECTION</span>
        <h1 className="page-heading">Playlists</h1>
        <p className="page-description">Gather the songs you want to come back to.</p>
      </div>

      <div className="playlist-create-area">
        {!createFormOpen ? (
          <button className="playlist-create-trigger" type="button" onClick={() => setCreateFormOpen(true)}>
            <span className="playlist-create-trigger-icon"><Plus size={20} /></span>
            <span><strong>Create playlist</strong><small>Build a collection for a mood or moment</small></span>
            <ChevronRight className="playlist-create-chevron" size={19} />
          </button>
        ) : (
          <form className="playlist-create-form-panel" onSubmit={handleCreate}>
            <div className="playlist-create-form-heading">
              <span className="playlist-create-trigger-icon"><ListMusic size={20} /></span>
              <div><strong>Name your playlist</strong><small>You can add songs to it anytime.</small></div>
              <button className="playlist-create-dismiss" type="button" aria-label="Cancel creating playlist" onClick={() => { setCreateFormOpen(false); setPlaylistName('') }}><X size={19} /></button>
            </div>
            <label className="playlist-name-field"><span className="sr-only">Playlist name</span><input autoFocus value={playlistName} onChange={(event) => setPlaylistName(event.target.value)} placeholder="e.g. Late night drives" maxLength={48} required /></label>
            <button className="primary playlist-create-submit" type="submit" disabled={!playlistName.trim()}><Plus size={18} /> Create playlist</button>
          </form>
        )}
      </div>

      <form className="spotify-import-panel" onSubmit={handleSpotifyImport}>
        <div className="spotify-import-copy"><strong>Import from Spotify</strong><span>Paste a playlist link to bring matching songs into Melo.</span></div>
        <label><span className="sr-only">Spotify playlist link</span><input type="url" value={spotifyUrl} onChange={(event) => setSpotifyUrl(event.target.value)} placeholder="https://open.spotify.com/playlist/..." required /></label>
        <button className="primary" type="submit" disabled={spotifyBusy || !spotifyUrl.trim()}><Download size={17} /> {spotifyBusy ? 'Importing...' : 'Import'}</button>
        {spotifyNotice && <p className="spotify-import-notice" role="status">{spotifyNotice}</p>}
      </form>

      {playlists.length === 0 ? (
        <div className="empty-state playlist-empty-state"><ListMusic size={24} /><p>Your first playlist is waiting.</p><span>Create one here, then use Add to playlist in the player to save songs.</span></div>
      ) : (
        <div className="playlist-browser">
          <nav className="playlist-list" aria-label="Your playlists">
            <div className="playlist-list-heading"><span className="eyebrow">YOUR PLAYLISTS</span><span>{playlists.length}</span></div>
            {playlists.map((playlist) => {
              const cover = playlist.tracks[0]?.artwork || playlist.tracks[0]?.imageUrl
              return <button className={`playlist-list-item${selectedPlaylist?.id === playlist.id ? ' active' : ''}`} key={playlist.id} type="button" aria-current={selectedPlaylist?.id === playlist.id ? 'true' : undefined} onClick={() => { setSelectedPlaylistId(playlist.id); setEditingName(''); setEditingPlaylistId(''); setMoreMenuOpen(false) }}>
                <span className="playlist-list-art">{cover ? <img src={cover} alt="" /> : <ListMusic size={19} />}</span>
                <span className="playlist-list-copy"><strong>{playlist.name}</strong><small>{playlist.tracks.length} {playlist.tracks.length === 1 ? 'song' : 'songs'}</small></span>
                <ChevronRight className="playlist-list-chevron" size={17} />
              </button>
            })}
          </nav>
          {selectedPlaylist && <div className="playlist-detail">
            <div className="playlist-detail-menu-row">
              <div className="playlist-overflow-wrap" ref={overflowMenuRef}>
                <button className="playlist-overflow-button" type="button" aria-label="Playlist options" aria-haspopup="menu" aria-expanded={moreMenuOpen} onClick={() => setMoreMenuOpen((open) => !open)}><MoreVertical size={22} /></button>
                {moreMenuOpen && <div className="playlist-overflow-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => { setEditingName(selectedPlaylist.name); setEditingPlaylistId(selectedPlaylist.id); setMoreMenuOpen(false) }}><Pencil size={17} /><span>Rename playlist</span></button>
                  <button type="button" role="menuitem" className="playlist-overflow-delete" onClick={() => { setDeleteTarget(selectedPlaylist); setMoreMenuOpen(false) }}><Trash2 size={17} /><span>Delete playlist</span></button>
                </div>}
              </div>
            </div>
            <div className="playlist-hero">
              {(selectedPlaylist.tracks[0]?.artwork || selectedPlaylist.tracks[0]?.imageUrl) && <img className="playlist-hero-backdrop" src={selectedPlaylist.tracks[0].artwork || selectedPlaylist.tracks[0].imageUrl} alt="" aria-hidden="true" />}
              <div className="playlist-hero-cover">{selectedPlaylist.tracks[0]?.artwork || selectedPlaylist.tracks[0]?.imageUrl
                ? <img src={selectedPlaylist.tracks[0].artwork || selectedPlaylist.tracks[0].imageUrl} alt={`${selectedPlaylist.name} cover`} />
                : <ListMusic size={52} />}</div>
              <div className="playlist-detail-copy">
                <span className="eyebrow">MELO PLAYLIST</span>
                <h2>{selectedPlaylist.name}</h2>
                <p>{selectedPlaylist.tracks.length} {selectedPlaylist.tracks.length === 1 ? 'song' : 'songs'}</p>
              </div>
              <button className="playlist-play-button" type="button" aria-label={`Play ${selectedPlaylist.name}`} disabled={!selectedPlaylist.tracks.length} onClick={() => playTrack(selectedPlaylist.tracks[0], selectedPlaylist.tracks, 'playlist')}><Play size={19} fill="currentColor" /></button>
            </div>
            <TrackSection title="Songs" tracks={selectedPlaylist.tracks} mode="playlist" playlistId={selectedPlaylist.id} compact emptyMessage="Add songs to this playlist from the player menu while listening." />
          </div>}
        </div>
      )}
      {deleteTarget && <div className="playlist-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null) }}>
        <section className="playlist-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-playlist-title">
          <span className="playlist-confirm-icon"><Trash2 size={21} /></span><h2 id="delete-playlist-title">Delete playlist?</h2>
          <p><strong>{deleteTarget.name}</strong> will be removed from your library. This cannot be undone.</p>
          <div className="playlist-confirm-actions"><button type="button" className="playlist-cancel-delete" onClick={() => setDeleteTarget(null)}>Keep playlist</button><button type="button" className="playlist-confirm-delete" onClick={confirmDelete}>Delete playlist</button></div>
        </section>
      </div>}
      {editingPlaylistId && <div className="playlist-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setEditingPlaylistId(''); setEditingName('') } }}>
        <form className="playlist-confirm-dialog playlist-rename-dialog" role="dialog" aria-modal="true" aria-labelledby="rename-playlist-title" onSubmit={handleRename}>
          <span className="playlist-confirm-icon playlist-rename-icon"><Pencil size={20} /></span>
          <h2 id="rename-playlist-title">Rename playlist</h2>
          <p>Choose a name that fits this collection.</p>
          <label className="playlist-rename-field"><span>Playlist name</span><input autoFocus value={editingName} onChange={(event) => setEditingName(event.target.value)} maxLength={48} required /></label>
          <div className="playlist-confirm-actions">
            <button type="button" className="playlist-cancel-delete" onClick={() => { setEditingPlaylistId(''); setEditingName('') }}>Cancel</button>
            <button type="submit" className="playlist-save-rename" disabled={!editingName.trim()}>Save changes</button>
          </div>
        </form>
      </div>}
    </section>
  )
}
export default Playlist

