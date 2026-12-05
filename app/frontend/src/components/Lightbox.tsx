import { useEffect } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Heart, MapPin, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { photoUrl } from '../api/client'
import { useSketchbook, splitTags } from '../context/SketchbookContext'
import { formatBytes, formatDate, formatDateTime, formatTime } from '../lib/format'

export default function Lightbox() {
  const {
    lightbox,
    photos,
    isOwner,
    closeLightbox,
    showPrevPhoto,
    showNextPhoto,
    toggleFavorite,
    setActiveTag,
  } = useSketchbook()
  const navigate = useNavigate()

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeLightbox()
      if (event.key === 'ArrowLeft') showPrevPhoto()
      if (event.key === 'ArrowRight') showNextPhoto()
    }
    window.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [closeLightbox, showPrevPhoto, showNextPhoto])

  if (!lightbox) return null

  const basePhoto = lightbox.photos[lightbox.index]
  if (!basePhoto) return null
  const photo = photos.find((item) => item.id === basePhoto.id) || basePhoto
  const tags = splitTags(photo.tags)
  const isFavorite = Number(photo.favorite) === 1

  function jumpToTag(tag: string) {
    setActiveTag(tag)
    closeLightbox()
    navigate('/gallery')
  }

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={photo.title} onClick={closeLightbox}>
      <button type="button" className="lightbox-close" onClick={closeLightbox} aria-label="Close">
        <X size={24} />
      </button>

      {lightbox.photos.length > 1 && (
        <>
          <button
            type="button"
            className="lightbox-nav lightbox-prev"
            onClick={(event) => {
              event.stopPropagation()
              showPrevPhoto()
            }}
            aria-label="Previous photo"
          >
            <ChevronLeft size={28} />
          </button>
          <button
            type="button"
            className="lightbox-nav lightbox-next"
            onClick={(event) => {
              event.stopPropagation()
              showNextPhoto()
            }}
            aria-label="Next photo"
          >
            <ChevronRight size={28} />
          </button>
        </>
      )}

      <figure className="lightbox-figure" onClick={(event) => event.stopPropagation()}>
        <img src={photoUrl(photo)} alt={photo.altText || photo.title} />
      </figure>

      <aside className="lightbox-panel" onClick={(event) => event.stopPropagation()}>
        <div className="lightbox-topline">
          <span className="lightbox-counter">
            {lightbox.index + 1} / {lightbox.photos.length}
          </span>
        </div>

        <div className="lightbox-body">
          <div className="lightbox-title-row">
            <h2>{photo.title}</h2>
            {isOwner && (
              <button
                type="button"
                className={`icon-button lightbox-heart ${isFavorite ? 'is-favorite' : ''}`}
                onClick={() => void toggleFavorite(photo)}
                aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              >
                <Heart size={20} fill={isFavorite ? 'currentColor' : 'none'} />
              </button>
            )}
          </div>

          <div className="lightbox-meta">
            <span>
              <CalendarDays size={15} />
              {formatDate(photo.photoDateTime)} · {formatTime(photo.photoDateTime)}
            </span>
            {photo.location && (
              <span>
                <MapPin size={15} />
                {photo.location}
              </span>
            )}
          </div>

          {photo.album && <div className="album-pill">Album · {photo.album}</div>}

          {photo.description && <p className="lightbox-description">{photo.description}</p>}

          {tags.length > 0 && (
            <div className="tag-row">
              {tags.map((tag) => (
                <button key={tag} type="button" className="tag-pill" onClick={() => jumpToTag(tag)}>
                  #{tag}
                </button>
              ))}
            </div>
          )}

          {isOwner && (
            <dl className="lightbox-facts">
              <div>
                <dt>File</dt>
                <dd title={photo.originalName}>{photo.originalName}</dd>
              </div>
              <div>
                <dt>Size</dt>
                <dd>{formatBytes(photo.fileSize)}</dd>
              </div>
              <div>
                <dt>Added</dt>
                <dd>{formatDateTime(photo.uploadTime)}</dd>
              </div>
            </dl>
          )}
        </div>
      </aside>
    </div>
  )
}
