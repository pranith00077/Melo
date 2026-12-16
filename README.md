# Melo

Melo is a React + Vite music discovery app. Search the JioSaavn catalogue, play selected tracks, and keep a queue, liked songs, and recent listening in one responsive player.

## Run locally

```sh
npm install
npm run dev
```

The app uses the public JioSaavn service configured in `src/services/jiosaavnApi.js`; it does not require a frontend API key. The provider is unofficial and may be unavailable or change its responses.

## Evenfall design source

The interface adapts Screenery's Evenfall ambient soundscapes template. Its visual assets and source license notices are included in `EVENFALL-LICENSE.txt` and `EVENFALL-ART-CREDITS.md`.

## Spotify playlist import

Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard), add the redirect URI http://localhost:5173/playlist (and your deployed site's /playlist URL), then set VITE_SPOTIFY_CLIENT_ID in .env.local. Melo uses Spotify sign-in to read playlist tracks and searches its JioSaavn catalog for playable matches. Tracks without a match are skipped.
