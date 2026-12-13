import { createContext, useEffect, useMemo, useRef, useState } from 'react'
import { getJioSaavnSongDetails } from '../services/jiosaavnApi.js'

const MusicContext = createContext(null)

export function MusicProvider({ children }) {
  const [currentTrack, setCurrentTrack] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackError, setPlaybackError] = useState('')
  const [likedSongs, setLikedSongs] = useState([])
  const [recentlyPlayed, setRecentlyPlayed] = useState([])
  const [queue, setQueue] = useState([])
  const [loadingTrackId, setLoadingTrackId] = useState(null)
  const detailsRequestRef = useRef(null)

  useEffect(() => () => detailsRequestRef.current?.controller.abort(), [])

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
      toggleLike: (track) => setLikedSongs((songs) => (
        songs.some((song) => song.id === track.id)
          ? songs.filter((song) => song.id !== track.id)
          : [...songs, track]
      )),
    }),
    [currentTrack, isPlaying, likedSongs, loadingTrackId, playbackError, queue, recentlyPlayed],
  )

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>
}

export default MusicContext
