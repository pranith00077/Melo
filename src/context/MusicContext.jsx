import { createContext, useEffect, useMemo, useRef, useState } from 'react'
import { getJioSaavnSongDetails } from '../services/jiosaavnApi.js'

const MusicContext = createContext(null)

const LIKED_SONGS_KEY = 'melo.liked-songs.v1'
const RECENTLY_PLAYED_KEY = 'melo.recently-played.v1'
const PLAYLISTS_KEY = 'melo.playlists.v1'

function normalizeStoredTrack(track) {
  if (!track?.id || track.provider !== 'jiosaavn') return null
  const { id, provider, title, artist, album, artwork, imageUrl, duration } = track
  return { id, provider, title, artist, album, artwork, imageUrl, duration, streamUrl: null, detailsLoaded: false }
}

function readSavedTracks(key) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) || '[]')
    if (!Array.isArray(saved)) return []
    return saved.map(normalizeStoredTrack).filter(Boolean)
  } catch {
    return []
  }
}

function saveTracks(key, tracks) {
  try {
    const saved = tracks.map(normalizeStoredTrack).filter(Boolean)
    window.localStorage.setItem(key, JSON.stringify(saved))
  } catch {
    // Storage may be unavailable in private or restricted WebView sessions.
  }
}

function readPlaylists() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(PLAYLISTS_KEY) || '[]')
    if (!Array.isArray(saved)) return []
    return saved
      .filter((playlist) => playlist?.id && typeof playlist.name === 'string')
      .map((playlist) => ({
        id: String(playlist.id),
        name: playlist.name,
        tracks: Array.isArray(playlist.tracks)
          ? playlist.tracks.map(normalizeStoredTrack).filter(Boolean)
          : [],
      }))
  } catch {
    return []
  }
}

function savePlaylists(playlists) {
  try {
    const saved = playlists.map(({ id, name, tracks }) => ({
      id,
      name,
      tracks: tracks.map(normalizeStoredTrack).filter(Boolean),
    }))
    window.localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(saved))
  } catch {
    // Storage may be unavailable in private or restricted WebView sessions.
  }
}

export function MusicProvider({ children }) {
  const [currentTrack, setCurrentTrack] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackError, setPlaybackError] = useState('')
  const [likedSongs, setLikedSongs] = useState(() => readSavedTracks(LIKED_SONGS_KEY))
  const [recentlyPlayed, setRecentlyPlayed] = useState(() => readSavedTracks(RECENTLY_PLAYED_KEY))
  const [playlists, setPlaylists] = useState(readPlaylists)
  const [queue, setQueue] = useState([])
  const [playbackMode, setPlaybackMode] = useState('random')
  const [repeatMode, setRepeatMode] = useState('off')
  const [playbackRequestId, setPlaybackRequestId] = useState(0)
  const recentIdsRef = useRef([])
  const [loadingTrackId, setLoadingTrackId] = useState(null)
  const detailsRequestRef = useRef(null)
  const queuePrefetchRef = useRef(null)

  useEffect(() => () => detailsRequestRef.current?.controller.abort(), [])

  // Resolve the next playlist song while the app is still active. That lets
  // the ended handler switch streams immediately when Android backgrounds it.
  useEffect(() => {
    if (!isPlaying || playbackMode !== 'playlist' || !currentTrack?.id || queue.length < 2) return undefined
    const currentIndex = queue.findIndex((track) => track.id === currentTrack.id)
    const nextTrack = currentIndex >= 0 ? queue[currentIndex + 1] : null
    if (!nextTrack || nextTrack.detailsLoaded) return undefined

    const controller = new AbortController()
    const requestId = Symbol(nextTrack.id)
    queuePrefetchRef.current = { requestId, controller }
    getJioSaavnSongDetails(nextTrack.id, { signal: controller.signal })
      .then((details) => {
        if (queuePrefetchRef.current?.requestId !== requestId) return
        setQueue((tracks) => tracks.map((track) => track.id === details.id ? details : track))
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          // Playback can still fetch the song when it is selected.
        }
      })
      .finally(() => {
        if (queuePrefetchRef.current?.requestId === requestId) queuePrefetchRef.current = null
      })

    return () => {
      controller.abort()
      if (queuePrefetchRef.current?.requestId === requestId) queuePrefetchRef.current = null
    }
  }, [isPlaying, playbackMode, currentTrack?.id, queue])

  useEffect(() => saveTracks(LIKED_SONGS_KEY, likedSongs), [likedSongs])
  useEffect(() => saveTracks(RECENTLY_PLAYED_KEY, recentlyPlayed), [recentlyPlayed])
  useEffect(() => savePlaylists(playlists), [playlists])

  async function resolveAndPlay(track) {
    if (track.detailsLoaded) {
      detailsRequestRef.current?.controller.abort()
      detailsRequestRef.current = null
      setLoadingTrackId(null)
      setCurrentTrack(track)
      if (!track.streamUrl) {
        setIsPlaying(false)
        setPlaybackError('No playable audio stream is available for this song.')
        return null
      }
      setIsPlaying(true)
      setPlaybackError('')
      setRecentlyPlayed((recent) => [track, ...recent.filter((item) => item.id !== track.id)].slice(0, 12))
      return track
    }

    if (detailsRequestRef.current?.songId === track.id) {
      return detailsRequestRef.current.promise
    }

    detailsRequestRef.current?.controller.abort()
    const controller = new AbortController()
    const requestId = Symbol(track.id)
    setLoadingTrackId(track.id)

    const promise = getJioSaavnSongDetails(track.id, { signal: controller.signal })
      .then((details) => {
        if (detailsRequestRef.current?.requestId !== requestId) return null
        setCurrentTrack(details)
        setIsPlaying(Boolean(details.streamUrl))
        setLoadingTrackId(null)
        setPlaybackError(details.streamUrl ? '' : 'No playable audio stream is available for this song.')
        if (details.streamUrl) {
          setRecentlyPlayed((recent) => [details, ...recent.filter((item) => item.id !== details.id)].slice(0, 12))
        }
        return details
      })
      .catch((error) => {
        if (error.name === 'AbortError' || detailsRequestRef.current?.requestId !== requestId) return null
        setCurrentTrack(track)
        setIsPlaying(false)
        setLoadingTrackId(null)
        setPlaybackError(error.message || 'Could not load details for this song.')
        return null
      })
      .finally(() => {
        if (detailsRequestRef.current?.requestId === requestId) detailsRequestRef.current = null
      })

    detailsRequestRef.current = { songId: track.id, requestId, controller, promise }
    return promise
  }

  const value = useMemo(
    () => ({
      currentTrack,
      loadingTrackId,
      setIsPlaying,
      setPlaybackError,
      playTrack: (track, tracks = [], mode = 'random') => {
        if (!track?.id || track.provider !== 'jiosaavn') return null
        const playableQueue = tracks.filter((item) => item.provider === 'jiosaavn')
        setCurrentTrack(track)
        setQueue(playableQueue.length ? playableQueue : [track])
        setPlaybackMode(mode)
        setPlaybackRequestId((requestId) => requestId + 1)
        setIsPlaying(false)
        setPlaybackError('')
        return resolveAndPlay(track)
      },
      isPlaying,
      playbackError,
      togglePlayback: () => {
        if (currentTrack?.streamUrl) setIsPlaying((playing) => !playing)
      },
      playNext: (direction = 1, automatic = false) => {
        if (!queue.length || !currentTrack?.id) return null
        if (automatic && repeatMode === 'one') {
          setIsPlaying(true)
          return currentTrack
        }
        if (playbackMode === 'random') {
          const candidates = queue.filter((track) => track.id !== currentTrack.id && !recentIdsRef.current.includes(track.id))
          const fallback = queue.filter((track) => track.id !== currentTrack.id)
          const pool = candidates.length ? candidates : fallback
          if (!pool.length) { setIsPlaying(true); return currentTrack }
          const nextTrack = pool[Math.floor(Math.random() * pool.length)]
          setPlaybackRequestId((requestId) => requestId + 1)
          recentIdsRef.current = [currentTrack.id, ...recentIdsRef.current].slice(0, 5)
          setCurrentTrack(nextTrack)
          setIsPlaying(false)
          setPlaybackError('')
          resolveAndPlay(nextTrack)
          return nextTrack
        }
        const currentIndex = queue.findIndex((track) => track.id === currentTrack?.id)
        if (automatic && repeatMode === 'off' && currentIndex === queue.length - 1) { setIsPlaying(false); return null }
        const nextIndex = (currentIndex + direction + queue.length) % queue.length
        const nextTrack = queue[nextIndex]
        setPlaybackRequestId((requestId) => requestId + 1)
        setCurrentTrack(nextTrack)
        setIsPlaying(false)
        setPlaybackError('')
        resolveAndPlay(nextTrack)
        return nextTrack
      },
      playbackMode,
      playbackQueue: queue,
      playbackRequestId,
      repeatMode,
      syncNativePlayback: (status, nativeTracks = []) => {
        if (nativeTracks.length) setQueue((previous) => (
          previous.length === nativeTracks.length && previous.every((track, index) => track.id === nativeTracks[index]?.id)
            ? previous
            : nativeTracks
        ))
        const matchedTrack = nativeTracks.find((track) => (
          (status?.url && track.streamUrl === status.url)
          || (status?.title && track.title === status.title && (!status.artist || track.artist === status.artist))
        ))
        if (matchedTrack) {
          setCurrentTrack(matchedTrack)
          setRecentlyPlayed((recent) => [matchedTrack, ...recent.filter((track) => track.id !== matchedTrack.id)].slice(0, 12))
        }
        if (typeof status?.isPaused === 'boolean') setIsPlaying(!status.isPaused)
      },
      cycleRepeat: () => setRepeatMode((mode) => mode === 'off' ? 'all' : mode === 'all' ? 'one' : 'off'),
      likedSongs,
      recentlyPlayed,
      playlists,
      createPlaylist: (name, initialTrack = null) => {
        const playlistName = name.trim()
        if (!playlistName) return null
        const playlist = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: playlistName,
          tracks: Array.isArray(initialTrack) ? initialTrack : initialTrack?.id ? [initialTrack] : [],
        }
        const nextPlaylists = [playlist, ...playlists]
        setPlaylists(nextPlaylists)
        savePlaylists(nextPlaylists)
        return playlist
      },
      renamePlaylist: (playlistId, name) => {
        const playlistName = name.trim()
        if (!playlistName || !playlists.some((playlist) => playlist.id === playlistId)) return false
        const nextPlaylists = playlists.map((playlist) => (
          playlist.id === playlistId ? { ...playlist, name: playlistName } : playlist
        ))
        setPlaylists(nextPlaylists)
        savePlaylists(nextPlaylists)
        return true
      },
      deletePlaylist: (playlistId) => {
        const nextPlaylists = playlists.filter((playlist) => playlist.id !== playlistId)
        if (nextPlaylists.length === playlists.length) return false
        setPlaylists(nextPlaylists)
        savePlaylists(nextPlaylists)
        return true
      },
      addToPlaylist: (playlistId, track) => {
        if (!track?.id) return false
        const playlist = playlists.find((item) => item.id === playlistId)
        if (!playlist || playlist.tracks.some((item) => item.id === track.id)) return false
        const nextPlaylists = playlists.map((item) => (
          item.id === playlistId ? { ...item, tracks: [...item.tracks, track] } : item
        ))
        setPlaylists(nextPlaylists)
        savePlaylists(nextPlaylists)
        return true
      },
      removeFromPlaylist: (playlistId, trackId) => {
        const nextPlaylists = playlists.map((item) => (
          item.id === playlistId ? { ...item, tracks: item.tracks.filter((track) => track.id !== trackId) } : item
        ))
        setPlaylists(nextPlaylists)
        savePlaylists(nextPlaylists)
      },
      removeFromAllPlaylists: (trackId) => {
        const nextPlaylists = playlists.map((item) => ({
          ...item,
          tracks: item.tracks.filter((track) => track.id !== trackId),
        }))
        setPlaylists(nextPlaylists)
        savePlaylists(nextPlaylists)
      },
      toggleLike: (track) => {
        if (!track?.id) return
        const nextLikedSongs = likedSongs.some((song) => song.id === track.id)
          ? likedSongs.filter((song) => song.id !== track.id)
          : [...likedSongs, track]
        setLikedSongs(nextLikedSongs)
        saveTracks(LIKED_SONGS_KEY, nextLikedSongs)
      },
    }),
    [currentTrack, isPlaying, likedSongs, loadingTrackId, playbackError, playlists, queue, recentlyPlayed, playbackMode, repeatMode, playbackRequestId],
  )

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>
}

export default MusicContext
