import { Heart, RotateCcw } from 'lucide-react'
import { useSketchbook } from '../context/SketchbookContext'

export default function FilterBar() {
  const {
    tags,
    albums,
    isOwner,
    favoritesOnly,
    setFavoritesOnly,
    albumFilter,
    setAlbumFilter,
    activeTag,
    setActiveTag,
    hasFilters,
    clearFilters,
  } = useSketchbook()

  const visibleTags = tags.slice(0, 14)

  return (
    <div className="filter-bar">
      {isOwner && (
        <button
          type="button"
          className={`chip ${favoritesOnly ? 'is-active' : ''}`}
          onClick={() => setFavoritesOnly(!favoritesOnly)}
        >
          <Heart size={14} fill={favoritesOnly ? 'currentColor' : 'none'} />
          Favorites
        </button>
      )}

      <select
        className="chip-select"
        value={albumFilter}
        onChange={(event) => setAlbumFilter(event.target.value)}
        aria-label="Filter by album"
      >
        <option value="">All albums</option>
        {albums.map((album) => (
          <option key={album} value={album}>
            {album}
          </option>
        ))}
      </select>

      {visibleTags.map((tag) => (
        <button
          key={tag.name}
          type="button"
          className={`chip chip-tag ${activeTag === tag.name ? 'is-active' : ''}`}
          onClick={() => setActiveTag(activeTag === tag.name ? '' : tag.name)}
          title={`${tag.count} ${tag.count === 1 ? 'sketch' : 'sketches'}`}
        >
          #{tag.name}
        </button>
      ))}

      {tags.length === 0 && (
        <span className="filter-hint">Tags appear after AI import or editing.</span>
      )}

      {hasFilters && (
        <button type="button" className="chip chip-ghost" onClick={clearFilters}>
          <RotateCcw size={14} />
          Clear all
        </button>
      )}
    </div>
  )
}
