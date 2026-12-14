import { ChevronRight, ListMusic, Play, Plus, X } from 'lucide-react'
import { useState } from 'react'
import TrackSection from '../components/TrackSection.jsx'
import useMusic from '../hooks/useMusic.js'

function Playlist() {
  const { playlists, createPlaylist, playTrack } = useMusic()
  const [playlistName, setPlaylistName] = useState('')
  const [createFormOpen, setCreateFormOpen] = useState(false)
  const [selectedPlaylistId, setSelectedPlaylistId] = useState('')
  const selectedPlaylist = playlists.find((playlist) => playlist.id === selectedPlaylistId) || playlists[0]

  function handleCreate(event) {
    event.preventDefault()
    const playlist = createPlaylist(playlistName)
    if (!playlist) return
    setPlaylistName('')
    setCreateFormOpen(false)
    setSelectedPlaylistId(playlist.id)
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
            <label className="playlist-name-field">
              <span className="sr-only">Playlist name</span>
              <input autoFocus value={playlistName} onChange={(event) => setPlaylistName(event.target.value)} placeholder="e.g. Late night drives" maxLength={48} required />
            </label>
            <button className="primary playlist-create-submit" type="submit" disabled={!playlistName.trim()}><Plus size={18} /> Create playlist</button>
          </form>
        )}
      </div>

      {playlists.length === 0 ? (
        <div className="empty-state playlist-empty-state">
          <ListMusic size={24} />
          <p>Your first playlist is waiting.</p>
          <span>Create one here, then use Add to playlist in the player to save songs.</span>
        </div>
      ) : (
        <div className="playlist-browser">
          <nav className="playlist-list" aria-label="Your playlists">
            <div className="playlist-list-heading"><span className="eyebrow">YOUR PLAYLISTS</span><span>{playlists.length}</span></div>
            {playlists.map((playlist) => {
              const cover = playlist.tracks[0]?.artwork || playlist.tracks[0]?.imageUrl
              return <button
                className={`playlist-list-item${selectedPlaylist?.id === playlist.id ? ' active' : ''}`}
                key={playlist.id}
                type="button"
                aria-current={selectedPlaylist?.id === playlist.id ? 'true' : undefined}
                onClick={() => setSelectedPlaylistId(playlist.id)}
              >
                <span className="playlist-list-art">{cover ? <img src={cover} alt="" /> : <ListMusic size={19} />}</span>
                <span className="playlist-list-copy"><strong>{playlist.name}</strong><small>{playlist.tracks.length} {playlist.tracks.length === 1 ? 'song' : 'songs'}</small></span>
                <ChevronRight className="playlist-list-chevron" size={17} />
              </button>
            })}
          </nav>
          {selectedPlaylist && (
            <div className="playlist-detail">
              <div className="playlist-detail-heading">
                <div className="playlist-detail-icon">{selectedPlaylist.tracks[0]?.artwork || selectedPlaylist.tracks[0]?.imageUrl
                  ? <img src={selectedPlaylist.tracks[0].artwork || selectedPlaylist.tracks[0].imageUrl} alt="" />
                  : <ListMusic size={26} />}</div>
                <div className="playlist-detail-copy">
                  <span className="eyebrow">PLAYLIST</span>
                  <h2>{selectedPlaylist.name}</h2>
                  <p>{selectedPlaylist.tracks.length} {selectedPlaylist.tracks.length === 1 ? 'song' : 'songs'} in your collection</p>
                </div>
                <button className="playlist-play-button" type="button" aria-label={`Play ${selectedPlaylist.name}`} disabled={!selectedPlaylist.tracks.length} onClick={() => playTrack(selectedPlaylist.tracks[0], selectedPlaylist.tracks, 'playlist')}><Play size={19} fill="currentColor" /></button>
              </div>
              <TrackSection
                title="Songs"
                tracks={selectedPlaylist.tracks} mode="playlist"
                emptyMessage="Add songs to this playlist from the player menu while listening."
              />
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default Playlist
