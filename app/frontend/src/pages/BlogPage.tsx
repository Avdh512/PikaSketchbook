import { BookOpenText, Heart, MapPin, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { photoUrl } from '../api/client'
import EmptyState from '../components/EmptyState'
import FilterBar from '../components/FilterBar'
import PageHeader from '../components/PageHeader'
import { useSketchbook } from '../context/SketchbookContext'
import { formatDate, formatTime, groupByDate } from '../lib/format'
import type { Photo } from '../api/types'

interface EntryProps {
  photo: Photo
  index: number
  items: Photo[]
}

function BlogEntry({ photo, index, items }: EntryProps) {
  const { toggleFavorite, openLightbox } = useSketchbook()
  const isFavorite = Number(photo.favorite) === 1
  const tags = photo.tags
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)

  const photoIndex = items.findIndex((item) => item.id === photo.id)

  return (
    <article className={`blog-entry ${index % 2 === 1 ? 'is-reversed' : ''}`}>
      <button
        type="button"
        className="blog-entry-image"
        onClick={() => openLightbox(items, photoIndex)}
        aria-label={`Open ${photo.title}`}
      >
        <img src={photoUrl(photo)} alt={photo.altText || photo.title} loading="lazy" />
      </button>

      <div className="blog-entry-content">
        <div className="blog-entry-top">
          <span className="blog-entry-date">{formatDate(photo.photoDateTime)}</span>
          <button
            type="button"
            className={`heart-button ${isFavorite ? 'is-favorite' : ''}`}
            onClick={() => void toggleFavorite(photo)}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
        </div>

        <h3>{photo.title}</h3>

        <div className="blog-entry-meta">
          <span>{formatTime(photo.photoDateTime)}</span>
          {photo.location && (
            <span>
              <MapPin size={14} />
              {photo.location}
            </span>
          )}
          {photo.album && <span className="album-pill small">{photo.album}</span>}
        </div>

        {photo.description && <p className="blog-entry-story">{photo.description}</p>}

        {tags.length > 0 && (
          <div className="tag-row">
            {tags.map((tag) => (
              <span key={tag} className="tag-pill static">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}

export default function BlogPage() {
  const { visiblePhotos, loading, hasFilters, clearFilters } = useSketchbook()
  const groups = groupByDate(visiblePhotos)

  return (
    <div className="page">
      <PageHeader
        eyebrow="The journal"
        title="The story behind each line."
        description="A chronological sketchbook: dates, places, notes, and the drawings they belong to."
        actions={
          <Link to="/upload" className="button button-primary">
            <Plus size={17} />
            New entry
          </Link>
        }
      />

      <FilterBar />

      {loading && visiblePhotos.length === 0 ? (
        <div className="journal-skeleton">
          <div className="skeleton-line" />
          <div className="skeleton-entry" />
          <div className="skeleton-entry" />
        </div>
      ) : visiblePhotos.length === 0 ? (
        <EmptyState
          icon={BookOpenText}
          title={hasFilters ? 'No entries match those filters' : 'The journal is still blank'}
          description={
            hasFilters
              ? 'Clear the search and filters to read the whole sketchbook again.'
              : 'Upload a sketch with a title and story, and it will become the first entry.'
          }
          action={
            hasFilters ? (
              <button type="button" className="button" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <Link to="/upload" className="button button-primary">
                <Plus size={17} />
                Write the first entry
              </Link>
            )
          }
        />
      ) : (
        <div className="journal">
          {groups.map((group) => (
            <section className="journal-group" key={group.date}>
              <div className="journal-date">
                <span>{formatDate(group.items[0].photoDateTime)}</span>
                <span className="journal-date-count">
                  {group.items.length} {group.items.length === 1 ? 'piece' : 'pieces'}
                </span>
              </div>
              {group.items.map((photo, index) => (
                <BlogEntry key={photo.id} photo={photo} index={index} items={visiblePhotos} />
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
