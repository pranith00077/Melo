import { ListMusic, Plus } from 'lucide-react'
import { useState } from 'react'
import TrackSection from '../components/TrackSection.jsx'
import useMusic from '../hooks/useMusic.js'

function Playlist() {
  const { playlists, createPlaylist } = useMusic()
  const [playlistName, setPlaylistName] = useState('')
  const [selectedPlaylistId, setSelectedPlaylistId] = useState('')
  const selectedPlaylist = playlists.find((playlist) => playlist.id === selectedPlaylistId) || playlists[0]

  function handleCreate(event) {
    event.preventDefault()
    const playlist = createPlaylist(playlistName)
    if (!playlist) return
    setPlaylistName('')
    setSelectedPlaylistId(playlist.id)
  }

  return (
    <section className="content-page collection-page playlist-page">
      <div className="page-intro">
        <span className="eyebrow">YOUR COLLECTION</span>
        <h1 className="page-heading">Playlists</h1>
        <p className="page-description">Gather the songs you want to come back to.</p>
      </div>

      <form className="playlist-create-panel" onSubmit={handleCreate}>
        <div className="playlist-create-copy">
          <span className="eyebrow">MAKE IT YOURS</span>
          <h2>Create a playlist</h2>
        </div>
        <label className="playlist-name-field">
          <span className="sr-only">Playlist name</span>
          <input value={playlistName} onChange={(event) => setPlaylistName(event.target.value)} placeholder="Name your playlist" maxLength={48} required />
        </label>
        <button className="primary" type="submit"><Plus size={18} /> Create</button>
      </form>

      {playlists.length === 0 ? (
        <div className="empty-state playlist-empty-state">
          <ListMusic size={24} />
          <p>Your first playlist is waiting.</p>
          <span>Create one here, then use Add to playlist in the player to save songs.</span>
        </div>
      ) : (
        <div className="playlist-browser">
          <nav className="playlist-list" aria-label="Your playlists">
            <span className="eyebrow">YOUR PLAYLISTS</span>
            {playlists.map((playlist) => (
              <button
                className={`playlist-list-item${(selectedPlaylist?.id === playlist.id) ? ' active' : ''}`}
                key={playlist.id}
                type="button"
                onClick={() => setSelectedPlaylistId(playlist.id)}
              >
                <ListMusic size={18} />
                <span>{playlist.name}</span>
                <small>{playlist.tracks.length}</small>
              </button>
            ))}
          </nav>
          {selectedPlaylist && (
            <div className="playlist-detail">
              <div className="playlist-detail-heading">
                <div className="playlist-detail-icon"><ListMusic size={26} /></div>
                <div>
                  <span className="eyebrow">PLAYLIST</span>
                  <h2>{selectedPlaylist.name}</h2>
                  <p>{selectedPlaylist.tracks.length} {selectedPlaylist.tracks.length === 1 ? 'song' : 'songs'}</p>
                </div>
              </div>
              <TrackSection
                title="Songs"
                tracks={selectedPlaylist.tracks} mode="playlist"
                emptyMessage="Choose a song, then use Add to playlist in the player to put it here."
              />
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default Playlist
