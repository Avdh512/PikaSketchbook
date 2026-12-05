import { useEffect, useRef } from 'react'
import { Heart, LogOut, Menu, Moon, Plus, Search, Sun, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useSketchbook } from '../context/SketchbookContext'

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  '/gallery': { title: 'Gallery', subtitle: 'Every line, arranged for browsing.' },
  '/blog': { title: 'Journal', subtitle: 'The stories and days behind the drawings.' },
  '/calendar': { title: 'Calendar', subtitle: 'A month-at-a-glance view of your practice.' },
  '/upload': { title: 'New sketch', subtitle: 'Add one drawing with its own story.' },
  '/bulk': { title: 'AI import', subtitle: 'Drop a stack and let the studio name each piece.' },
  '/edit': { title: 'Edit photos', subtitle: 'Refine titles, tags, albums, and images.' },
  '/data': { title: 'Data & backup', subtitle: 'Export, refresh, and manage the archive.' },
}

interface TopBarProps {
  onMenu: () => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}

export default function TopBar({ onMenu, theme, onToggleTheme }: TopBarProps) {
  const location = useLocation()
  const {
    query,
    setQuery,
    visiblePhotos,
    photos,
    favoritesOnly,
    setFavoritesOnly,
    hasFilters,
    session,
    logoutUser,
  } = useSketchbook()
  const searchRef = useRef<HTMLInputElement>(null)
  const isLibrary = ['/gallery', '/blog'].includes(location.pathname)
  const heading = pageTitles[location.pathname] || pageTitles['/gallery']

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      const typing = target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
      if (!typing && event.key === '/') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="icon-button topbar-menu" onClick={onMenu} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <div className="topbar-heading">
          <span className="topbar-eyebrow">PikaSketchbook</span>
          <h1>{heading.title}</h1>
        </div>
      </div>

      <div className="topbar-actions">
        {isLibrary && (
          <>
            <label className="topbar-search" aria-label="Search the sketchbook">
              <Search size={17} />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search sketches, tags, albums…"
                autoComplete="off"
              />
              {query ? (
                <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Clear search">
                  <X size={15} />
                </button>
              ) : (
                <kbd>/</kbd>
              )}
            </label>

            <button
              type="button"
              className={`icon-button ${favoritesOnly ? 'is-active' : ''}`}
              onClick={() => setFavoritesOnly(!favoritesOnly)}
              title={favoritesOnly ? 'Show all sketches' : 'Show favorites'}
              aria-label="Toggle favorites"
            >
              <Heart size={19} fill={favoritesOnly ? 'currentColor' : 'none'} />
            </button>

            <span className="result-count">
              {hasFilters ? `${visiblePhotos.length} of ${photos.length}` : `${photos.length} pieces`}
            </span>
          </>
        )}

        {!isLibrary && <span className="topbar-subtitle">{heading.subtitle}</span>}

        <button type="button" className="icon-button" onClick={onToggleTheme} aria-label="Toggle dark mode">
          {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <Link to="/upload" className="button button-primary topbar-cta">
          <Plus size={17} />
          <span>New sketch</span>
        </Link>

        {session?.authEnabled && (
          <button type="button" className="icon-button" onClick={() => void logoutUser()} aria-label="Lock sketchbook">
            <LogOut size={19} />
          </button>
        )}
      </div>
    </header>
  )
}
