import { getJioSaavnSongDetails } from './jiosaavnApi.js'

const NATIVE_QUEUE_LIMIT = 20

export function getMedianMediaBridge() {
  if (typeof window === 'undefined') return null
  return window.median?.backgroundMedia || null
}

export async function prepareMedianPlaylist(queue, currentTrack, playbackMode, { signal } = {}) {
  if (!currentTrack?.id) return null
  const tracks = queue.filter((track) => track?.provider === 'jiosaavn')
  const currentIndex = tracks.findIndex((track) => track.id === currentTrack.id)
  const ordered = playbackMode === 'random'
    ? [currentTrack, ...tracks.filter((track) => track.id !== currentTrack.id).sort(() => Math.random() - 0.5)]
    : tracks
  const selectedIndex = playbackMode === 'random' ? 0 : Math.max(0, currentIndex)
  const start = playbackMode === 'random'
    ? 0
    : Math.max(0, Math.min(selectedIndex - 5, ordered.length - NATIVE_QUEUE_LIMIT))
  const selected = ordered.slice(start, start + NATIVE_QUEUE_LIMIT)
  const nativeTracks = new Array(selected.length)
  let cursor = 0
  async function resolveWorker() {
    while (cursor < selected.length) {
      const index = cursor++
      const track = selected[index]
      try {
        const details = track.id === currentTrack.id && track.detailsLoaded
          ? track
          : await getJioSaavnSongDetails(track.id, { signal })
        if (details.streamUrl) nativeTracks[index] = details
      } catch (error) {
        if (error.name === 'AbortError') throw error
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, selected.length) }, resolveWorker))
  const playableTracks = nativeTracks.filter(Boolean)
  const currentNativeIndex = playableTracks.findIndex((track) => track.id === currentTrack.id)
  if (currentNativeIndex < 0) throw new Error('The selected song could not be prepared for native playback.')
  return {
    tracks: playableTracks,
    currentTrackNumber: currentNativeIndex,
    nativeTracks: playableTracks.map((track) => ({
      url: track.streamUrl,
      title: track.title,
      artist: track.artist || '',
      album: track.album || '',
      artwork: track.artwork || track.imageUrl || '',
    })),
  }
}
