function PageLoading({ label = 'Loading music' }) {
  return (
    <div className="page-loading" role="status" aria-label={label}>
      <div className="loading-pulse loading-hero-art" />
      <div className="loading-copy"><span className="loading-pulse loading-eyebrow" /><span className="loading-pulse loading-title" /><span className="loading-pulse loading-description" /></div>
      <span className="sr-only">{label}…</span>
      <div className="loading-track-list">{[0, 1, 2].map((item) => <div className="loading-track" key={item}><span className="loading-pulse" /><span><i className="loading-pulse" /><i className="loading-pulse" /></span></div>)}</div>
    </div>
  )
}
export default PageLoading
