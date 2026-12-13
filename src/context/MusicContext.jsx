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
  const [loadingTrackId, setLoadingTrackId] = useState(null)
  const detailsRequestRef = useRef(null)

  useEffect(() => () => detailsRequestRef.current?.controller.abort(), [])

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
      playTrack: (track, tracks = []) => {
        if (!track?.id || track.provider !== 'jiosaavn') return null
        const playableQueue = tracks.filter((item) => item.provider === 'jiosaavn')
        setCurrentTrack(track)
        setQueue(playableQueue.length ? playableQueue : [track])
        setIsPlaying(false)
        setPlaybackError('')
        return resolveAndPlay(track)
      },
      isPlaying,
      playbackError,
      togglePlayback: () => {
        if (currentTrack?.streamUrl) setIsPlaying((playing) => !playing)
      },
      playNext: (direction = 1) => {
        if (!queue.length || !currentTrack?.id) return null
        const currentIndex = queue.findIndex((track) => track.id === currentTrack?.id)
        const nextIndex = (currentIndex + direction + queue.length) % queue.length
        const nextTrack = queue[nextIndex]
        setCurrentTrack(nextTrack)
        setIsPlaying(false)
        setPlaybackError('')
        resolveAndPlay(nextTrack)
        return nextTrack
      },
      likedSongs,
      recentlyPlayed,
      playlists,
      createPlaylist: (name, initialTrack = null) => {
        const playlistName = name.trim()
        if (!playlistName) return null
        const playlist = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: playlistName,
          tracks: initialTrack?.id ? [initialTrack] : [],
        }
        const nextPlaylists = [playlist, ...playlists]
        setPlaylists(nextPlaylists)
        savePlaylists(nextPlaylists)
        return playlist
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
      toggleLike: (track) => {
        if (!track?.id) return
        const nextLikedSongs = likedSongs.some((song) => song.id === track.id)
          ? likedSongs.filter((song) => song.id !== track.id)
          : [...likedSongs, track]
        setLikedSongs(nextLikedSongs)
        saveTracks(LIKED_SONGS_KEY, nextLikedSongs)
      },
    }),
    [currentTrack, isPlaying, likedSongs, loadingTrackId, playbackError, playlists, queue, recentlyPlayed],
  )

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>
}

export default MusicContext
