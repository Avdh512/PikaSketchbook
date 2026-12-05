import { Heart, ImageIcon, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { photoUrl, thumbnailUrl } from '../api/client'
import EmptyState from '../components/EmptyState'
import FilterBar from '../components/FilterBar'
import PageHeader from '../components/PageHeader'
import Seo from '../components/Seo'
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
    isOwner,
    toggleFavorite,
    openLightbox,
  } = useSketchbook()

  const description = isOwner
    ? `${photos.length} drawings, ${favoritesCount} ${favoritesCount === 1 ? 'favorite' : 'favorites'}. Browse the whole sketchbook or narrow it with tags, albums, and search.`
    : `${photos.length} drawings and the stories behind them. Browse by tag, album, or search.`

  const origin = window.location.origin
  const galleryJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'PikaSketchbook gallery',
    description,
    url: `${origin}/gallery`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: visiblePhotos.length,
      itemListElement: visiblePhotos.slice(0, 12).map((photo, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'ImageObject',
          name: photo.title,
          description: photo.description || photo.altText || undefined,
          contentUrl: `${origin}/photos/${encodeURIComponent(photo.fileName)}`,
          thumbnailUrl: `${origin}/thumbnails/${encodeURIComponent(photo.fileName)}`,
        },
      })),
    },
  }

  return (
    <div className="page">
      <Seo
        title="PikaSketchbook — Drawings, stories, and days"
        description={description}
        path="/gallery"
        image={visiblePhotos[0] ? photoUrl(visiblePhotos[0]) : undefined}
        jsonLd={galleryJsonLd}
      />
      <PageHeader
        title="A visual index of the practice."
        description={description}
        actions={
          isOwner ? (
            <Link to="/upload" className="button button-primary">
              <Plus size={17} />
              Add a sketch
            </Link>
          ) : undefined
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
              : isOwner
                ? 'Upload your first drawing and it will appear here with its story and tags.'
                : 'The archive is empty for now. Check back soon.'
          }
          action={
            hasFilters ? (
              <button type="button" className="button" onClick={clearFilters}>
                Clear filters
              </button>
            ) : isOwner ? (
              <Link to="/upload" className="button button-primary">
                <Plus size={17} />
                Upload a sketch
              </Link>
            ) : undefined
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
                    {isOwner && (
                      <button
                        type="button"
                        className={`heart-button ${isFavorite ? 'is-favorite' : ''}`}
                        onClick={() => void toggleFavorite(photo)}
                        aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                      >
                        <Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} />
                      </button>
                    )}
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
