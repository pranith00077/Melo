const API_BASE_URL = 'https://saavn.bycomsolutions.com'

function getApiError(response, payload) {
  const message = payload?.message || payload?.error || payload?.data?.message
  if (response.status === 429) {
    return new Error('Music search is temporarily rate limited. Please wait and try again.')
  }
  const safeMessage = typeof message === 'string'
    ? message.replace(/\bjiosaavn\b/gi, 'music service')
    : null
  return new Error(safeMessage || `Music search request failed (${response.status}).`)
}

async function requestJson(path, { signal } = {}) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { signal, headers: { Accept: 'application/json' } })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Could not connect to music search. Check your connection and try again.')
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error('Music search returned an unreadable response. Please try again.')
  }

  if (!response.ok || payload?.success === false) {
    throw getApiError(response, payload)
  }
  return payload
}

function chooseImage(images = []) {
  if (typeof images === 'string') return images || null
  if (!Array.isArray(images)) return null
  return images.find((image) => image.quality === '500x500' && image.url)?.url
    || images.find((image) => image.quality === '150x150' && image.url)?.url
    || images.find((image) => image.url)?.url
    || null
}

function getArtists(song) {
  const primary = song.artists?.primary
  if (Array.isArray(primary) && primary.length) {
    return primary.map((artist) => artist.name).filter(Boolean).join(', ')
  }
  return song.primaryArtists || song.artist || 'Unknown artist'
}

function getDuration(value) {
  const duration = Number(value)
  return Number.isFinite(duration) && duration > 0 ? duration : null
}

function normalizeSearchResult(song) {
  if (!song?.id) return null
  const artwork = chooseImage(song.image)
  return {
    id: String(song.id),
    provider: 'jiosaavn',
    title: song.name || song.title || 'Untitled song',
    artist: getArtists(song),
    artwork,
    imageUrl: artwork,
    duration: getDuration(song.duration),
    streamUrl: null,
    detailsLoaded: false,
  }
}

function normalizeSongDetails(song) {
  if (!song?.id) throw new Error('Song details were returned without an ID.')

  const audio = Array.isArray(song.downloadUrl) ? song.downloadUrl : []
  const selectedAudio = audio.find((item) => item.quality === '160kbps' && item.url)
    || audio.find((item) => item.quality === '96kbps' && item.url)
  const artwork = chooseImage(song.image)

  return {
    id: String(song.id),
    provider: 'jiosaavn',
    title: song.name || song.title || 'Untitled song',
    artist: getArtists(song),
    album: typeof song.album === 'string' ? song.album : song.album?.name || '',
    artwork,
    imageUrl: artwork,
    duration: getDuration(song.duration),
    streamUrl: selectedAudio?.url || null,
    streamQuality: selectedAudio?.quality || null,
    detailsLoaded: true,
  }
}

export async function searchArtists(query, { signal } = {}) {
  const payload = await requestJson(`/api/search/artists?query=${encodeURIComponent(query)}&page=0&limit=10`, { signal })
  return (payload?.data?.results || []).filter((artist) => artist?.id).map((artist) => ({
    id: String(artist.id), name: artist.name || artist.title || 'Unknown artist',
    image: chooseImage(artist.image),
  }))
}

export async function getArtistDetails(id, { signal } = {}) {
  const [artistResult, albumsResult, songsResult] = await Promise.allSettled([
    requestJson(`/api/artists/${encodeURIComponent(id)}?page=0&songCount=1000&albumCount=100`, { signal }),
    requestJson(`/api/artists/${encodeURIComponent(id)}/albums?page=0&limit=100`, { signal }),
    getAllArtistSongs(id, { signal }),
  ])
  if (artistResult.status === 'rejected') throw artistResult.reason
  const artist = artistResult.value?.data?.artist || artistResult.value?.data
  if (!artist || typeof artist !== 'object') throw new Error('Artist details are unavailable.')
  const albumsPayload = albumsResult.status === 'fulfilled' ? albumsResult.value?.data : null
  const songsPayload = songsResult.status === 'fulfilled' ? songsResult.value : null
  const rawAlbums = albumsPayload?.albums || albumsPayload?.results || albumsPayload?.data || artist.topAlbums?.albums || artist.albums?.data || artist.albums || []
  const rawSongs = Array.isArray(songsPayload) ? songsPayload : songsPayload?.songs || songsPayload?.results || songsPayload?.data || artist.topSongs?.songs || artist.songs?.data || artist.songs || []
  const normalizeAlbum = (album) => ({ id: String(album.id || album.albumId || ''), name: album.name || album.title || album.album || 'Untitled album', image: chooseImage(album.image || album.artwork), year: album.year, songCount: album.songCount || album.song_count })
  return {
    id: String(artist.id || id), name: artist.name || artist.title || 'Unknown artist', image: chooseImage(artist.image || artist.artwork),
    albums: Array.isArray(rawAlbums) ? rawAlbums.filter((item) => item?.id || item?.albumId).map(normalizeAlbum) : [],
    songs: Array.isArray(rawSongs) ? rawSongs.map((item) => normalizeSearchResult(item.song || item)).filter(Boolean) : [],
  }
}

async function getAllArtistSongs(id, { signal }) {
  const allSongs = []
  const seen = new Set()
  const pageSize = 10
  // This endpoint is paginated. Continue until it returns a short or empty page.
  for (let page = 0; page < 100; page += 1) {
    const payload = await requestJson(`/api/artists/${encodeURIComponent(id)}/songs?page=${page}&limit=${pageSize}`, { signal })
    const data = payload?.data
    const items = Array.isArray(data) ? data : data?.songs || data?.results || data?.data || []
    if (!Array.isArray(items) || items.length === 0) break
    for (const item of items) {
      const song = item?.song || item
      const normalized = normalizeSearchResult(song)
      if (normalized && !seen.has(normalized.id)) {
        seen.add(normalized.id)
        allSongs.push(normalized)
      }
    }
    if (items.length < pageSize) break
  }
  return allSongs
}

export async function getAlbumDetails(id, { signal } = {}) {
  const payload = await requestJson(`/api/albums?id=${encodeURIComponent(id)}`, { signal })
  const album = payload?.data?.album || (Array.isArray(payload?.data) ? payload.data[0] : payload?.data)
  if (!album || typeof album !== 'object') throw new Error('Album details are unavailable.')
  const songs = album.songs || album.tracks || album.song?.data || []
  return { id: String(album.id || id), name: album.name || album.title || 'Album', artist: album.primaryArtists || album.artist || '', image: chooseImage(album.image || album.artwork), songs: Array.isArray(songs) ? songs.map((item) => normalizeSearchResult(item.song || item)).filter(Boolean) : [] }
}

export async function searchJioSaavnSongs(query, { signal, page = 0, limit = 10 } = {}) {
  const searchTerm = typeof query === 'string' ? query.trim() : ''
  if (!searchTerm) return []

  const params = new URLSearchParams({
    query: searchTerm,
    page: String(Math.max(0, Number(page) || 0)),
    limit: String(Math.min(Math.max(Number(limit) || 10, 1), 50)),
  })
  const payload = await requestJson(`/api/search/songs?${params}`, { signal })
  const results = payload?.data?.results
  if (!Array.isArray(results)) {
    throw new Error('Search results were returned in an unexpected format.')
  }
  return results.map(normalizeSearchResult).filter(Boolean)
}

export async function getJioSaavnSongDetails(songId, { signal } = {}) {
  if (!songId) throw new Error('A song ID is required to load song details.')
  const payload = await requestJson(`/api/songs/${encodeURIComponent(songId)}`, { signal })
  const song = Array.isArray(payload?.data) ? payload.data[0] : payload?.data
  if (!song || typeof song !== 'object') {
    throw new Error('Song details were returned in an unexpected format.')
  }
  return normalizeSongDetails(song)
}

export default searchJioSaavnSongs
