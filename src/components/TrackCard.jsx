import { Check, Heart, ListPlus, Play, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import useMusic from '../hooks/useMusic.js'

function formatDuration(seconds) {
  const duration = Number(seconds)
  if (!Number.isFinite(duration) || duration <= 0) return null
  return `${Math.floor(duration / 60)}:${Math.floor(duration % 60).toString().padStart(2, '0')}`
}

function TrackCard({ track, tracks, compact = false, mode = 'random', playlistId, showPlaylistButton = false, onAddToPlaylist }) {
  const { playTrack, likedSongs, playlists, toggleLike, removeFromPlaylist } = useMusic()
  const navigate = useNavigate()
  const liked = likedSongs.some((song) => song.id === track.id)
  const inPlaylist = playlists.some((playlist) => playlist.tracks.some((song) => song.id === track.id))
  const jioSaavnTrack = track.provider === 'jiosaavn'
  const playable = Boolean(track.streamUrl)
  const unavailable = jioSaavnTrack && track.detailsLoaded && !playable
  const details = [track.artist, formatDuration(track.duration), unavailable ? 'Unavailable' : null]
    .filter(Boolean)

  function handleSelect() {
    if (jioSaavnTrack) {
      if (!unavailable) playTrack(track, tracks, mode)
      return
    }
    navigate(`/search?q=${encodeURIComponent(`${track.title} ${track.artist ?? ''}`.trim())}`)
  }

  return (
    <article className={`track-card${compact ? ' track-card-compact' : ''}`}>
      <button className="cover-button" onClick={handleSelect} aria-label={unavailable ? `${track.title} is unavailable` : `Select ${track.title}`} disabled={unavailable}>
        {track.artwork || track.image || track.imageUrl || track.thumbnail
          ? <img src={track.artwork ?? track.image ?? track.imageUrl ?? track.thumbnail} alt={`${track.album ?? track.title} artwork`} loading="lazy" />
          : <span className="player-art-empty card-art-fallback">♫</span>}
        <span className="cover-play"><Play size={18} fill="currentColor" /></span>
      </button>
      <div className="track-card-info">
        <div className="track-card-copy"><h3><button className="track-title-button" type="button" onClick={handleSelect} disabled={unavailable}>{track.title}</button></h3><p>{details.join(' · ')}</p></div>
        <button className={`like-button${liked ? ' liked' : ''}`} onClick={() => toggleLike(track)} aria-label={liked ? 'Remove from liked songs' : 'Add to liked songs'}>
          <Heart size={17} fill={liked ? 'currentColor' : 'none'} />
        </button>
        {showPlaylistButton && <button className={`like-button track-playlist-button${inPlaylist ? ' added' : ''}`} type="button" onClick={() => onAddToPlaylist(track)} aria-label={inPlaylist ? `Manage playlists for ${track.title}` : `Add ${track.title} to a playlist`} title={inPlaylist ? 'Manage playlists' : 'Add to playlist'}>
          {inPlaylist ? <Check size={18} /> : <ListPlus size={18} />}
        </button>}
        {playlistId && <button className="like-button track-remove-button" type="button" onClick={() => removeFromPlaylist(playlistId, track.id)} aria-label={`Remove ${track.title} from this playlist`} title="Remove from playlist"><Trash2 size={16} /></button>}
      </div>
    </article>
  )
}

export default TrackCard
