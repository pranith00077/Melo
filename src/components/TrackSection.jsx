import TrackCard from './TrackCard.jsx'

function TrackSection({ title, subtitle, tracks, compact = false, mode = 'random', playlistId, showPlaylistButton = false, onAddToPlaylist, emptyMessage = 'No tracks here yet.' }) {
  return (
    <section className="track-section">
      <div className="section-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><span className="section-count">{tracks.length} tracks</span></div>
      {tracks.length
        ? <div className={`track-grid${compact ? ' compact-grid' : ''}`}>
            {tracks.map((track) => <TrackCard key={track.id} track={track} tracks={tracks} compact={compact} mode={mode} playlistId={playlistId} showPlaylistButton={showPlaylistButton} onAddToPlaylist={onAddToPlaylist} />)}
          </div>
        : <p className="track-empty-message">{emptyMessage}</p>}
    </section>
  )
}

export default TrackSection
