import { searchJioSaavnSongs } from './jiosaavnApi.js'

const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID
const VERIFIER_KEY = 'melo.spotify.pkce-verifier'
const STATE_KEY = 'melo.spotify.oauth-state'
const PLAYLIST_KEY = 'melo.spotify.pending-playlist'

function base64Url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function randomToken(size = 64) {
  const bytes = crypto.getRandomValues(new Uint8Array(size))
  return base64Url(bytes)
}

async function makeChallenge(verifier) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return base64Url(new Uint8Array(digest))
}

function spotifyPlaylistId(input) {
  try {
    const url = new URL(input.trim())
    if (url.hostname !== 'open.spotify.com') return null
    const match = url.pathname.match(/^\/playlist\/([A-Za-z0-9]{22})\/?$/)
    return match?.[1] || null
  } catch {
    return null
  }
}

export async function beginSpotifyImport(input) {
  const id = spotifyPlaylistId(input)
  if (!id) throw new Error('Paste a valid Spotify playlist link.')
  if (!CLIENT_ID) throw new Error('Spotify import needs VITE_SPOTIFY_CLIENT_ID in your .env.local file.')

  const verifier = randomToken(64)
  const state = randomToken(24)
  sessionStorage.setItem(VERIFIER_KEY, verifier)
  sessionStorage.setItem(STATE_KEY, state)
  sessionStorage.setItem(PLAYLIST_KEY, id)

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: `${window.location.origin}/playlist`,
    code_challenge_method: 'S256',
    code_challenge: await makeChallenge(verifier),
    state,
    scope: 'playlist-read-private playlist-read-collaborative',
  })
  window.location.assign(`https://accounts.spotify.com/authorize?${params}`)
}

async function spotifyRequest(url, token) {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    if (response.status === 404) throw new Error('Spotify playlist is unavailable. Check that the link is public and try again.')
    if (response.status === 429) throw new Error('Spotify is receiving too many requests. Wait a moment and retry.')
    throw new Error(payload.error?.message || 'Spotify could not load this playlist.')
  }
  return payload
}

async function matchTrack(track) {
  if (!track?.name || !track.artists?.length) return null
  const results = await searchJioSaavnSongs(`${track.name} ${track.artists[0].name}`, { limit: 10 })
  const normalizedTitle = track.name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  const normalizedArtist = track.artists[0].name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  return results.find((song) => song.title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') === normalizedTitle
    && song.artist.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').includes(normalizedArtist)) || results[0] || null
}

export async function finishSpotifyImport(search) {
  const params = new URLSearchParams(search)
  const code = params.get('code')
  if (!code) return null
  const state = params.get('state')
  const expectedState = sessionStorage.getItem(STATE_KEY)
  const verifier = sessionStorage.getItem(VERIFIER_KEY)
  const playlistId = sessionStorage.getItem(PLAYLIST_KEY)
  sessionStorage.removeItem(STATE_KEY)
  sessionStorage.removeItem(VERIFIER_KEY)
  sessionStorage.removeItem(PLAYLIST_KEY)
  window.history.replaceState({}, '', `${window.location.pathname}${window.location.hash}`)
  if (!state || state !== expectedState || !verifier || !playlistId) throw new Error('Spotify sign-in expired. Please start the import again.')

  const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: CLIENT_ID,
      grant_type: 'authorization_code',
      code,
      redirect_uri: `${window.location.origin}/playlist`,
      code_verifier: verifier,
    }),
  })
  const tokenPayload = await tokenResponse.json().catch(() => ({}))
  if (!tokenResponse.ok) throw new Error(tokenPayload.error_description || 'Spotify sign-in failed. Please try again.')

  const token = tokenPayload.access_token
  const playlist = await spotifyRequest(`https://api.spotify.com/v1/playlists/${playlistId}`, token)
  const sourceTracks = []
  let next = `https://api.spotify.com/v1/playlists/${playlistId}/items?limit=100`
  while (next && sourceTracks.length < 500) {
    const page = await spotifyRequest(next, token)
    sourceTracks.push(...(page.items || []).map((entry) => entry.item).filter((item) => item?.type === 'track'))
    next = page.next
  }

  const matched = []
  let unmatched = 0
  for (let index = 0; index < sourceTracks.length; index += 4) {
    const matches = await Promise.all(sourceTracks.slice(index, index + 4).map(async (track) => {
      try { return await matchTrack(track) } catch { return null }
    }))
    for (const result of matches) {
      if (result && !matched.some((item) => item.id === result.id)) matched.push(result)
      else if (!result) unmatched += 1
    }
  }
  return { name: playlist.name || 'Spotify playlist', tracks: matched, unmatched, total: sourceTracks.length }
}
