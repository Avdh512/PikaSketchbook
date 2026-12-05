import { Heart, ImageIcon, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { thumbnailUrl } from '../api/client'
import EmptyState from '../components/EmptyState'
import FilterBar from '../components/FilterBar'
import PageHeader from '../components/PageHeader'
import { useSketchbook } from '../context/SketchbookContext'
import { formatShortDate } from '../lib/format'

export default function GalleryPage() {
  const {
    photos,
    visiblePhotos,
    loading,
    hasFilters,
    clearFilters,
    favoritesCount,
    toggleFavorite,
    openLightbox,
  } = useSketchbook()

  return (
    <div className="page">
      <PageHeader
        eyebrow="The archive"
        title="A visual index of your practice."
        description={`${photos.length} drawings, ${favoritesCount} ${favoritesCount === 1 ? 'favorite' : 'favorites'}. Browse the whole sketchbook or narrow it with tags, albums, and search.`}
        actions={
          <Link to="/upload" className="button button-primary">
            <Plus size={17} />
            Add a sketch
          </Link>
        }
      />

      <FilterBar />

      {loading && photos.length === 0 ? (
        <div className="masonry">
          {Array.from({ length: 8 }).map((_, index) => (
            <div className="skeleton-card" key={index} style={{ height: `${220 + (index % 4) * 60}px` }} />
          ))}
        </div>
      ) : visiblePhotos.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title={hasFilters ? 'Nothing matches those filters' : 'The gallery is waiting'}
          description={
            hasFilters
              ? 'Try a different word, album, or tag — or clear the filters to see everything.'
              : 'Upload your first drawing and it will appear here with its story and tags.'
          }
          action={
            hasFilters ? (
              <button type="button" className="button" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <Link to="/upload" className="button button-primary">
                <Plus size={17} />
                Upload a sketch
              </Link>
            )
          }
        />
      ) : (
        <div className="masonry">
          {visiblePhotos.map((photo, index) => {
            const isFavorite = Number(photo.favorite) === 1
            return (
              <article className="gallery-card" key={photo.id}>
                <button
                  type="button"
                  className="gallery-card-image"
                  onClick={() => openLightbox(visiblePhotos, index)}
                  aria-label={`Open ${photo.title}`}
                >
                  <img src={thumbnailUrl(photo)} alt={photo.altText || photo.title} loading="lazy" />
                  <span className="gallery-card-hint">View</span>
                </button>

                <div className="gallery-card-body">
                  <div className="gallery-card-title-row">
                    <div>
                      <h3>{photo.title}</h3>
                      <span className="gallery-card-date">{formatShortDate(photo.photoDateTime)}</span>
                    </div>
                    <button
                      type="button"
                      className={`heart-button ${isFavorite ? 'is-favorite' : ''}`}
                      onClick={() => void toggleFavorite(photo)}
                      aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      <Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  {(photo.album || photo.tags) && (
                    <div className="gallery-card-meta">
                      {photo.album && <span className="album-pill small">{photo.album}</span>}
                      {photo.tags && (
                        <span className="gallery-card-tags">
                          {photo.tags
                            .split(',')
                            .map((tag) => tag.trim())
                            .filter(Boolean)
                            .slice(0, 3)
                            .map((tag) => (
                              <span key={tag}>#{tag}</span>
                            ))}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
