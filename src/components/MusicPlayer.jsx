import { Check, ChevronDown, Heart, ListPlus, Pause, Play, Repeat, SkipBack, SkipForward } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import AddToPlaylistDialog from './AddToPlaylistDialog.jsx'
import useMusic from '../hooks/useMusic.js'
import { getMedianMediaBridge, prepareMedianPlaylist } from '../services/medianMedia.js'

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const minutes = Math.floor(seconds / 60)
  const remainder = Math.floor(seconds % 60).toString().padStart(2, '0')
  return `${minutes}:${remainder}`
}

function MusicPlayer() {
  const {
    currentTrack,
    loadingTrackId,
    isPlaying,
    setIsPlaying,
    togglePlayback,
    playNext,
    likedSongs,
    toggleLike,
    playlists,
    createPlaylist,
    addToPlaylist,
    removeFromAllPlaylists,
    playbackError,
    setPlaybackError,
    repeatMode,
    cycleRepeat,
    playbackMode,
    playbackQueue,
    playbackRequestId,
    syncNativePlayback,
  } = useMusic()
  const audioRef = useRef(null)
  const [progress, setProgress] = useState({ trackId: null, currentTime: 0, duration: 0 })
  const [playlistDialogOpen, setPlaylistDialogOpen] = useState(false)
  const [removePlaylistConfirmOpen, setRemovePlaylistConfirmOpen] = useState(false)
  const [playlistNotice, setPlaylistNotice] = useState('')
  const [expanded, setExpanded] = useState(false)
  const touchStart = useRef(null)
  const mediaActionsRef = useRef({})
  const nativeQueueRef = useRef([])
  const nativeRequestRef = useRef(null)
  const nativeStartedRequestRef = useRef(null)
  const nativeWasPausedRef = useRef(false)
  const nativePositionRef = useRef(0)
  const medianBridge = getMedianMediaBridge()
  const medianNativePlayerAvailable = Boolean(medianBridge && typeof medianBridge.playTrack === 'function' && typeof medianBridge.streamPlaylist === 'function')

  useEffect(() => {
    if (!removePlaylistConfirmOpen) return undefined
    function closeOnEscape(event) {
      if (event.key === 'Escape') setRemovePlaylistConfirmOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [removePlaylistConfirmOpen])
  const streamUrl = currentTrack?.streamUrl
  const currentTime = progress.trackId === currentTrack?.id ? progress.currentTime : 0
  const mediaDuration = progress.trackId === currentTrack?.id ? progress.duration : 0
  const duration = mediaDuration || currentTrack?.duration || 0
  const liked = currentTrack && likedSongs.some((track) => track.id === currentTrack.id)
  const addedToPlaylist = currentTrack && playlists.some((playlist) => playlist.tracks.some((track) => track.id === currentTrack.id))
  const containingPlaylists = currentTrack ? playlists.filter((playlist) => playlist.tracks.some((track) => track.id === currentTrack.id)) : []
  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
  const isMedianApp = typeof window !== 'undefined' && Boolean(window.median)
  const androidControlsUnavailable = isAndroid && (isMedianApp ? !medianNativePlayerAvailable : !window.isSecureContext || !navigator.mediaSession)
  const mediaControlsHint = isMedianApp
    ? 'Enable Median Native Media Player in App Studio and rebuild this APK.'
    : 'For notification controls, open Melo in Chrome over HTTPS.'

  function syncMediaSessionState(playing) {
    if (!navigator.mediaSession || !currentTrack) return
    try { navigator.mediaSession.playbackState = playing ? 'playing' : 'paused' } catch { /* Browser session may be inactive */ }
  }

  useEffect(() => {
    mediaActionsRef.current = {
      play: () => setIsPlaying(true),
      pause: () => setIsPlaying(false),
      nexttrack: () => playNext(1),
      previoustrack: () => {
        if (audioRef.current && audioRef.current.currentTime > 3) audioRef.current.currentTime = 0
        else playNext(-1)
      },
      seekto: ({ seekTime }) => {
        if (audioRef.current && Number.isFinite(seekTime)) audioRef.current.currentTime = seekTime
      },
    }
  }, [playNext, setIsPlaying])

  useEffect(() => {
    if (!navigator.mediaSession || medianNativePlayerAvailable) return undefined
    const mediaSession = navigator.mediaSession
    const supportedActions = ['play', 'pause', 'nexttrack', 'previoustrack', 'seekto']
    supportedActions.forEach((action) => {
      try {
        mediaSession.setActionHandler(action, (details) => mediaActionsRef.current[action]?.(details))
      } catch {
        // Some browsers expose Media Session but do not support every action.
      }
    })
    return () => supportedActions.forEach((action) => {
      try { mediaSession.setActionHandler(action, null) } catch { /* Unsupported action */ }
    })
  }, [medianNativePlayerAvailable])

  useEffect(() => {
    if (!navigator.mediaSession || medianNativePlayerAvailable) return
    const mediaSession = navigator.mediaSession
    if (!currentTrack) {
      mediaSession.metadata = null
      mediaSession.playbackState = 'none'
      return
    }
    const artwork = currentTrack.artwork || currentTrack.imageUrl || currentTrack.image
    try {
      if (typeof MediaMetadata === 'function') {
        mediaSession.metadata = new MediaMetadata({
          title: currentTrack.title || 'Melo',
          artist: currentTrack.artist || 'Unknown artist',
          album: currentTrack.album || 'Melo',
          artwork: artwork ? [{ src: artwork, sizes: '512x512' }] : [],
        })
      }
      mediaSession.playbackState = isPlaying ? 'playing' : 'paused'
    } catch {
      // Metadata is optional; preserve playback even when a browser rejects it.
    }
  }, [currentTrack, isPlaying, medianNativePlayerAvailable])

  useEffect(() => {
    if (!navigator.mediaSession || medianNativePlayerAvailable || !duration) return
    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: audioRef.current?.playbackRate || 1,
        position: Math.min(currentTime, duration),
      })
    } catch {
      // Position state is optional and can be unsupported by a browser.
    }
  }, [currentTime, duration, currentTrack, medianNativePlayerAvailable])

  useEffect(() => {
    if (!medianNativePlayerAvailable) return undefined
    const previousGetStatus = window.getPlayerStatus
    const previousUpdateStatus = window.updatePlayerStatus
    window.getPlayerStatus = () => ({
      currentTime: Math.round((audioRef.current?.currentTime || nativePositionRef.current) * 1000),
      isPaused: !isPlaying,
      album: currentTrack?.album || '',
      artist: currentTrack?.artist || '',
      title: currentTrack?.title || '',
      artwork: currentTrack?.artwork || currentTrack?.imageUrl || '',
      url: currentTrack?.streamUrl || '',
    })
    window.updatePlayerStatus = (playerStatus) => {
      const status = playerStatus?.data || playerStatus?.status || playerStatus
      const position = Number(status?.currentTime)
      if (Number.isFinite(position)) {
        nativePositionRef.current = position / 1000
        setProgress((previous) => ({
          ...previous,
          trackId: currentTrack?.id ?? null,
          currentTime: nativePositionRef.current,
        }))
      }
      syncNativePlayback(status, nativeQueueRef.current)
    }
    return () => {
      if (window.getPlayerStatus) window.getPlayerStatus = previousGetStatus
      if (window.updatePlayerStatus) window.updatePlayerStatus = previousUpdateStatus
    }
  }, [medianNativePlayerAvailable, currentTrack, isPlaying, syncNativePlayback])

  useEffect(() => {
    if (!medianNativePlayerAvailable || !isPlaying || !currentTrack || typeof medianBridge.getPlayerStatus !== 'function') return undefined
    let active = true
    const pollStatus = async () => {
      try {
        const response = await medianBridge.getPlayerStatus()
        if (!active) return
        const status = response?.data || response?.status || response
        const position = Number(status?.currentTime)
        if (Number.isFinite(position)) {
          nativePositionRef.current = position / 1000
          setProgress((previous) => ({ ...previous, trackId: currentTrack.id, currentTime: nativePositionRef.current }))
        }
        syncNativePlayback(status, nativeQueueRef.current)
      } catch {
        // Status polling is optional; native playback can continue without it.
      }
    }
    pollStatus()
    const timer = window.setInterval(pollStatus, 2000)
    return () => { active = false; window.clearInterval(timer) }
  }, [medianNativePlayerAvailable, medianBridge, isPlaying, currentTrack, syncNativePlayback])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    if (medianNativePlayerAvailable) {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      return
    }

    if (streamUrl) {
      audio.src = streamUrl
      audio.load()
    } else {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
  }, [streamUrl, medianNativePlayerAvailable])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    if (medianNativePlayerAvailable) {
      audio.pause()
      audio.removeAttribute('src')
      if (!isPlaying) {
        nativeWasPausedRef.current = true
        try { medianBridge.pause?.() } catch { /* Native player may not be active yet */ }
        return
      }
      if (nativeStartedRequestRef.current === playbackRequestId && !nativeWasPausedRef.current) return
      if (!streamUrl || !currentTrack) return
      const controller = new AbortController()
      const requestToken = Symbol(currentTrack.id)
      nativeRequestRef.current = requestToken
      prepareMedianPlaylist(playbackQueue, currentTrack, playbackMode, { signal: controller.signal })
        .then(async (nativePlaylist) => {
          if (nativeRequestRef.current !== requestToken || !nativePlaylist) return
          nativeQueueRef.current = nativePlaylist.tracks
          let response
          if (nativePlaylist.nativeTracks.length > 1) {
            response = await medianBridge.streamPlaylist({
              currentTrackNumber: nativePlaylist.currentTrackNumber,
              tracks: nativePlaylist.nativeTracks,
            })
          } else {
            response = await medianBridge.playTrack(nativePlaylist.nativeTracks[0])
          }
          if (response?.success === false) throw new Error(response.error || 'Median native playback failed.')
          nativePositionRef.current = 0
          nativeStartedRequestRef.current = playbackRequestId
          nativeWasPausedRef.current = false
        })
        .catch((error) => {
          if (error.name !== 'AbortError' && nativeRequestRef.current === requestToken) {
            setIsPlaying(false)
            setPlaybackError('Median could not start native playback. Check that its Native Media Player plugin is enabled.')
          }
        })
      return () => {
        controller.abort()
        if (nativeRequestRef.current === requestToken) nativeRequestRef.current = null
      }
    }

    if (!streamUrl) return

    if (!isPlaying) {
      audio.pause()
      return
    }

    audio.play().catch((error) => {
      if (error.name === 'AbortError') return
      setIsPlaying(false)
      setPlaybackError('Could not start playback. Try another song or try again later.')
    })
  }, [isPlaying, streamUrl, currentTrack, playbackQueue, playbackMode, playbackRequestId, medianNativePlayerAvailable, medianBridge, setIsPlaying, setPlaybackError])

  function updateProgress(audio) {
    setProgress({
      trackId: currentTrack?.id ?? null,
      currentTime: audio.currentTime || 0,
      duration: Number.isFinite(audio.duration) ? audio.duration : 0,
    })
  }

  function seek(event) {
    const nextTime = Number(event.target.value)
    if (audioRef.current) audioRef.current.currentTime = nextTime
    setProgress((previous) => ({ ...previous, trackId: currentTrack?.id, currentTime: nextTime }))
  }

  function handleAudioError(event) {
    const audio = event.currentTarget
    if (!streamUrl || audio.error?.code === 1) return
    setIsPlaying(false)
    setPlaybackError('This audio stream is unavailable right now. Try another song.')
  }

  function handleEnded() {
    const nextTrack = playNext(1, true)
    if (nextTrack?.id === currentTrack?.id && audioRef.current) {
      audioRef.current.currentTime = 0
      audioRef.current.play().catch(() => setPlaybackError('Could not restart this song.'))
    }
  }

  function handlePrevious() {
    if (currentTime > 3) {
      if (audioRef.current) audioRef.current.currentTime = 0
      return
    }
    const previousTrack = playNext(-1)
    if (previousTrack?.id === currentTrack?.id && audioRef.current) {
      audioRef.current.currentTime = 0
      audioRef.current.play().catch(() => setPlaybackError('Could not restart this song.'))
    }
  }

  function handlePlaylistButton() {
    setPlaylistNotice('')
    if (addedToPlaylist) {
      setRemovePlaylistConfirmOpen(true)
      return
    }
    setPlaylistDialogOpen(true)
  }

  return (
    <>
    {expanded && <div className="expanded-player" onTouchStart={(event) => { touchStart.current = event.touches[0].clientY }} onTouchEnd={(event) => { if (touchStart.current !== null && event.changedTouches[0].clientY - touchStart.current > 70) setExpanded(false); touchStart.current = null }}>
      <button className="expanded-close" type="button" aria-label="Minimize player" onClick={() => setExpanded(false)}><ChevronDown /></button>
      {currentTrack?.artwork || currentTrack?.imageUrl ? <img className="expanded-art" src={currentTrack.artwork || currentTrack.imageUrl} alt="" /> : <div className="expanded-art player-art-empty">♫</div>}
      <div className="expanded-copy"><strong>{currentTrack?.title || 'Choose a song'}</strong><span>{currentTrack?.artist}</span></div>
      <div className="expanded-progress">{formatTime(currentTime)}<input type="range" min="0" max={duration || 0} step="0.1" value={Math.min(currentTime, duration || 0)} style={{ '--percent': `${duration ? currentTime / duration * 100 : 0}%` }} onChange={seek} aria-label="Track progress" disabled={!duration} />{formatTime(duration)}</div>
      <div className="expanded-controls"><button className="player-control" aria-label="Previous track" onClick={handlePrevious}><SkipBack /></button><button className="player-play" aria-label={isPlaying ? 'Pause' : 'Play'} onClick={togglePlayback}>{isPlaying ? <Pause /> : <Play />}</button><button className="player-control" aria-label="Next track" onClick={() => playNext(1)}><SkipForward /></button></div>
      <button className={`expanded-playlist-button${addedToPlaylist ? ' added' : ''}`} type="button" onClick={handlePlaylistButton} aria-label={addedToPlaylist ? 'Remove song from playlists' : 'Add song to playlist'}>
        {addedToPlaylist ? <Check size={19} /> : <ListPlus size={19} />}
        <span>{addedToPlaylist ? 'In playlist' : 'Add to playlist'}</span>
      </button>
      <button className={`repeat-toggle${repeatMode !== 'off' ? ' active' : ''}`} type="button" onClick={cycleRepeat} aria-label={`Repeat ${repeatMode}`}><Repeat /> {repeatMode === 'one' ? '1' : ''} <span>{repeatMode === 'off' ? 'Repeat off' : repeatMode === 'all' ? 'Repeat all' : 'Repeat one'}</span></button>
    </div>}
    {currentTrack && <footer className="music-player" aria-label="Music player">
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={(event) => updateProgress(event.currentTarget)}
        onLoadedMetadata={(event) => updateProgress(event.currentTarget)}
        onDurationChange={(event) => updateProgress(event.currentTarget)}
        onPlay={() => { setPlaybackError(''); setIsPlaying(true); syncMediaSessionState(true) }}
        onPause={() => { if (audioRef.current?.src) { setIsPlaying(false); syncMediaSessionState(false) } }}
        onEnded={handleEnded}
        onError={handleAudioError}
      />
      <span className="player-progress-line" aria-hidden="true"><span style={{ width: `${duration ? Math.min(100, (currentTime / duration) * 100) : 0}%` }} /></span>
      <div className="player-track">
        <button className="player-expand-trigger" type="button" aria-label="Expand player" onClick={() => setExpanded(true)} onTouchStart={(event) => { touchStart.current = event.touches[0].clientY }} onTouchEnd={(event) => { if (touchStart.current !== null && touchStart.current - event.changedTouches[0].clientY > 30) setExpanded(true); touchStart.current = null }} />
        {currentTrack?.artwork || currentTrack?.imageUrl || currentTrack?.image
          ? <img className="player-art" src={currentTrack.artwork ?? currentTrack.imageUrl ?? currentTrack.image} alt="" />
          : <div className="player-art player-art-empty">♫</div>}
        <div className="player-track-copy">
          <strong>{currentTrack?.title ?? 'Search for a song'}</strong>
          <span title={playbackError || undefined}>{playbackError || (androidControlsUnavailable ? mediaControlsHint : loadingTrackId === currentTrack?.id ? 'Loading song details…' : currentTrack?.artist || 'Your music will play here')}</span>
        </div>
        <button className={`like-button player-like${liked ? ' liked' : ''}`} onClick={() => currentTrack && toggleLike(currentTrack)} aria-label={liked ? 'Remove like' : 'Like track'} disabled={!currentTrack}>
          <Heart size={17} fill={liked ? 'currentColor' : 'none'} />
        </button>
        <button className={`like-button player-add${addedToPlaylist ? ' added' : ''}`} type="button" title={addedToPlaylist ? 'Remove from playlist' : 'Add to playlist'} onClick={handlePlaylistButton} aria-label={addedToPlaylist ? 'Remove song from playlists' : 'Add song to playlist'} disabled={!currentTrack}>
          {addedToPlaylist ? <Check size={19} /> : <ListPlus size={19} />}
        </button>
      </div>
      <div className="player-center">
        <div className="player-controls">
          <button className={`player-control repeat-toggle${repeatMode !== 'off' ? ' active' : ''}`} type="button" aria-label={`Repeat ${repeatMode}`} title={`Repeat ${repeatMode}`} onClick={cycleRepeat}><Repeat size={16} />{repeatMode === 'one' && <small>1</small>}</button>
          <button className="player-control" type="button" aria-label="Previous track" disabled={!currentTrack} onClick={handlePrevious}><SkipBack size={18} fill="currentColor" /></button>
          <button className="player-play" type="button" aria-label={isPlaying ? 'Pause' : 'Play'} onClick={togglePlayback} disabled={!streamUrl}>{isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}</button>
          <button className="player-control" type="button" aria-label="Next track" disabled={!currentTrack} onClick={() => playNext(1)}><SkipForward size={18} fill="currentColor" /></button>
        </div>
        <div className="progress-row">
          <span>{formatTime(currentTime)}</span>
          <input type="range" min="0" max={duration || 0} step="0.1" value={Math.min(currentTime, duration || 0)} style={{ '--percent': `${duration ? (currentTime / duration) * 100 : 0}%` }} onChange={seek} aria-label="Track progress" disabled={!duration || !streamUrl} />
          <span>{formatTime(duration)}</span>
        </div>
      </div>
    </footer>}
    {playlistNotice && <div className="player-notice" role="status">{playlistNotice}</div>}
    {removePlaylistConfirmOpen && currentTrack && <div className="playlist-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setRemovePlaylistConfirmOpen(false) }}>
      <section className="playlist-confirm-dialog player-remove-playlist-dialog" role="alertdialog" aria-modal="true" aria-labelledby="remove-current-track-title" aria-describedby="remove-current-track-description">
        <span className="playlist-confirm-icon"><Check size={21} /></span>
        <h2 id="remove-current-track-title">Remove from playlist?</h2>
        <p id="remove-current-track-description">Remove <strong>{currentTrack.title}</strong> from {containingPlaylists.length === 1 ? <strong>{containingPlaylists[0].name}</strong> : <><strong>all {containingPlaylists.length} playlists</strong> that contain it</>}?</p>
        <div className="playlist-confirm-actions">
          <button type="button" className="playlist-cancel-delete" onClick={() => setRemovePlaylistConfirmOpen(false)}>No</button>
          <button type="button" className="playlist-confirm-delete" onClick={() => { removeFromAllPlaylists(currentTrack.id); setRemovePlaylistConfirmOpen(false) }}>Yes, remove</button>
        </div>
      </section>
    </div>}
    {playlistDialogOpen && currentTrack && (
      <AddToPlaylistDialog
        track={currentTrack}
        playlists={playlists}
        onAdd={addToPlaylist}
        onCreate={createPlaylist}
        onNotice={setPlaylistNotice}
        onClose={() => setPlaylistDialogOpen(false)}
      />
    )}
    </>
  )
}

export default MusicPlayer
