import { Search as SearchIcon, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import TrackSection from '../components/TrackSection.jsx'
import { searchJioSaavnSongs } from '../services/jiosaavnApi.js'

function Search() {
  const [params] = useSearchParams()
  const queryParam = params.get('q') ?? ''
  const query = queryParam.trim()
  const [searchState, setSearchState] = useState({ query: '', results: [], error: null })
  const [searchRevision, setSearchRevision] = useState(0)
  const loading = Boolean(query && searchState.query !== query)
  const results = searchState.query === query ? searchState.results : []
  const error = searchState.query === query ? searchState.error : null

  useEffect(() => {
    if (!query) return undefined

    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => {
      searchJioSaavnSongs(query, { signal: controller.signal, page: 0, limit: 10 })
        .then((songs) => setSearchState({ query, results: songs, error: null }))
        .catch((searchError) => {
          if (searchError.name !== 'AbortError') {
            setSearchState({ query, results: [], error: searchError })
          }
        })
    }, 250)

    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [query, searchRevision])

  return (
    <section className="content-page search-page">
      <div className="page-intro">
        <span className="eyebrow"><Sparkles size={14} /> FIND YOUR NEXT FAVORITE</span>
        <h2 className="page-heading">What sounds good?</h2>
        <p className="page-description">Search by song title, artist, or keyword.</p>
      </div>

      {loading && <div className="search-message" role="status">Finding your music...</div>}
      {error && <div className="search-message search-error" role="alert"><p>{error.message}</p><button className="search-retry" type="button" onClick={() => setSearchRevision((revision) => revision + 1)}>Try again</button></div>}
      {!loading && !error && query && results.length === 0 && (
        <div className="empty-state"><SearchIcon size={22} /><p>No songs found for “{query}”.</p><span>Try another title, artist, or keyword.</span></div>
      )}
      {!loading && !error && results.length > 0 && (
        <TrackSection title={`Results for “${query}”`} subtitle={`${results.length} songs`} tracks={results} />
      )}
      {!query && <div className="empty-state"><SearchIcon size={22} /><p>Search to discover music.</p><span>Use the search field above, then select a song to start playback.</span></div>}
    </section>
  )
}

export default Search
