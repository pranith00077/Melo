import { Check, ListMusic, Plus, X } from 'lucide-react'
import { useEffect, useState } from 'react'

function AddToPlaylistDialog({ track, playlists, onAdd, onCreate, onClose, onNotice }) {
  const [playlistName, setPlaylistName] = useState('')

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  function createAndAdd(event) {
    event.preventDefault()
    const playlist = onCreate(playlistName, track)
    if (!playlist) return
    onNotice(`Added to ${playlist.name}.`)
    onClose()
  }

  function addToExisting(playlist) {
    const alreadyAdded = playlist.tracks.some((item) => item.id === track.id)
    if (alreadyAdded) return
    onAdd(playlist.id, track)
  }

  return (
    <div className="playlist-dialog-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="playlist-dialog" role="dialog" aria-modal="true" aria-labelledby="add-playlist-title">
        <div className="playlist-dialog-heading">
          <div className="playlist-dialog-icon"><ListMusic size={21} /></div>
          <div>
            <span className="eyebrow">SAVE THIS SONG</span>
            <h2 id="add-playlist-title">Add to playlist</h2>
          </div>
          <button className="playlist-dialog-close" type="button" onClick={onClose} aria-label="Close playlist dialog"><X size={20} /></button>
        </div>
        <p className="playlist-dialog-track">{track.title}<span>{track.artist}</span></p>

        {playlists.length > 0 ? (
          <>
            <p className="playlist-dialog-label">Choose a playlist</p>
            <div className="playlist-choice-list">
              {playlists.map((playlist) => (
                <button className="playlist-choice" type="button" key={playlist.id} onClick={() => addToExisting(playlist)} aria-label={`${playlist.name}${playlist.tracks.some((item) => item.id === track.id) ? ', song added' : ', add song'}`}>
                  <span className="playlist-choice-icon"><ListMusic size={18} /></span>
                  <span className="playlist-choice-copy"><strong>{playlist.name}</strong><small>{playlist.tracks.length} {playlist.tracks.length === 1 ? 'song' : 'songs'}</small></span>
                  {playlist.tracks.some((item) => item.id === track.id)
                    ? <Check className="playlist-choice-added" size={19} aria-label="Added" />
                    : <Plus size={18} aria-hidden="true" />}
                </button>
              ))}
            </div>
            <p className="playlist-dialog-label create-playlist-label">Or create a new playlist</p>
          </>
        ) : (
          <p className="playlist-dialog-intro">You haven’t made a playlist yet. Give your first one a name and this song will be added to it.</p>
        )}

        <form className="playlist-create-form" onSubmit={createAndAdd}>
          <label htmlFor="new-playlist-name">Playlist name</label>
          <input id="new-playlist-name" value={playlistName} onChange={(event) => setPlaylistName(event.target.value)} placeholder="e.g. Slow mornings" autoFocus maxLength={48} required />
          <button className="primary" type="submit">{playlists.length ? 'Create and add song' : 'Create playlist and add song'} <Plus size={17} /></button>
        </form>
      </section>
    </div>
  )
}

export default AddToPlaylistDialog
