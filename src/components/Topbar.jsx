import { Search } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

function Topbar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const searchQuery = params.get('q') ?? ''

  function handleSearch(event) {
    event.preventDefault()
    const query = String(new FormData(event.currentTarget).get('query') ?? '').trim()
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/search', { viewTransition: true })
  }

  return (
    <form className="topbar-search" key={searchQuery} onSubmit={handleSearch}>
      <Search size={18} aria-hidden="true" />
      <input
        name="query"
        defaultValue={searchQuery}
        onFocus={() => { if (pathname !== '/search') navigate('/search', { viewTransition: true }) }}
        placeholder="Search songs"
        aria-label="Search songs and artists"
      />
    </form>
  )
}

export default Topbar
