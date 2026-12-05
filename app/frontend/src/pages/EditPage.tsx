import { useState } from 'react'
import { ImageIcon, PencilLine, RotateCw, Save, Search, Trash2 } from 'lucide-react'
import { photoUrl, thumbnailUrl } from '../api/client'
import ConfirmDialog from '../components/ConfirmDialog'
import PageHeader from '../components/PageHeader'
import Seo from '../components/Seo'
import { useSketchbook } from '../context/SketchbookContext'
import { dateInputValue, formatShortDate, timeInputValueFromDate } from '../lib/format'
import type { Photo } from '../api/types'

interface EditForm {
  title: string
  date: string
  time: string
  location: string
  album: string
  tags: string
  description: string
}

function toForm(photo: Photo): EditForm {
  return {
    title: photo.title,
    date: dateInputValue(photo.photoDateTime),
    time: timeInputValueFromDate(photo.photoDateTime),
    location: photo.location || '',
    album: photo.album || '',
    tags: photo.tags || '',
    description: photo.description || '',
  }
}

export default function EditPage() {
  const { photos, albums, savePhoto, removePhoto, addToast } = useSketchbook()
  const [selectedId, setSelectedId] = useState('')
  const [form, setForm] = useState<EditForm | null>(null)
  const [rotation, setRotation] = useState(0)
  const [pickerQuery, setPickerQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const selectedPhoto = photos.find((photo) => photo.id === selectedId) || null
  const filteredPhotos = photos.filter((photo) => {
    const haystack = `${photo.title} ${photo.album} ${photo.tags}`.toLowerCase()
    return haystack.includes(pickerQuery.trim().toLowerCase())
  })

  function selectPhoto(photo: Photo) {
    setSelectedId(photo.id)
    setForm(toForm(photo))
    setRotation(0)
  }

  function update(field: keyof EditForm, value: string) {
    setForm((current) => (current ? { ...current, [field]: value } : current))
  }

  async function onSave(event: React.FormEvent) {
    event.preventDefault()
    if (!selectedPhoto || !form) return
    if (!form.title.trim()) {
      addToast('A title is required.', 'error')
      return
    }

    setSaving(true)
    try {
      await savePhoto({
        id: selectedPhoto.id,
        title: form.title.trim(),
        photoDateTime: `${form.date}T${form.time}:00`,
        location: form.location.trim(),
        description: form.description,
        tags: form.tags,
        album: form.album.trim(),
        rotation,
      })
      setRotation(0)
      addToast('Changes saved.', 'success')
    } catch (cause) {
      addToast(cause instanceof Error ? cause.message : 'Could not save changes.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function onDelete() {
    if (!selectedPhoto) return
    setDeleting(true)
    try {
      await removePhoto(selectedPhoto.id)
      setSelectedId('')
      setForm(null)
      setConfirmOpen(false)
      addToast('Photo deleted.', 'success')
    } catch (cause) {
      addToast(cause instanceof Error ? cause.message : 'Could not delete photo.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="page">
      <Seo
        title="Edit photos — PikaSketchbook"
        description="Refine titles, dates, albums, tags, stories, and image orientation."
        path="/edit"
        noindex
      />
      <PageHeader
        title="Refine the details."
        description="Update titles, dates, albums, tags, stories, or rotate an image. Changes are written straight to SQLite."
      />

      <div className="edit-layout">
        <aside className="card photo-picker">
          <div className="card-header">
            <div>
              <h3>Choose a photo</h3>
              <p>{photos.length} in the archive</p>
            </div>
          </div>

          <label className="picker-search">
            <Search size={16} />
            <input
              type="search"
              value={pickerQuery}
              onChange={(event) => setPickerQuery(event.target.value)}
              placeholder="Find by title, album, or tag"
            />
          </label>

          <div className="picker-list">
            {filteredPhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                className={`picker-item ${photo.id === selectedId ? 'is-selected' : ''}`}
                onClick={() => selectPhoto(photo)}
              >
                <img src={thumbnailUrl(photo)} alt="" loading="lazy" />
                <span>
                  <strong>{photo.title}</strong>
                  <small>{formatShortDate(photo.photoDateTime)}</small>
                </span>
              </button>
            ))}
            {filteredPhotos.length === 0 && (
              <div className="picker-empty">
                <ImageIcon size={20} />
                No photos found.
              </div>
            )}
          </div>
        </aside>

        {selectedPhoto && form ? (
          <form className="card edit-card" onSubmit={onSave}>
            <div className="edit-preview">
              <img
                src={photoUrl(selectedPhoto)}
                alt={selectedPhoto.altText || selectedPhoto.title}
                style={{ transform: `rotate(${rotation}deg)` }}
              />
              <div className="edit-preview-actions">
                <button
                  type="button"
                  className="button button-small"
                  onClick={() => setRotation((current) => (current + 90) % 360)}
                  disabled={saving}
                >
                  <RotateCw size={15} />
                  Rotate 90°
                </button>
                <button
                  type="button"
                  className="button button-small button-danger-ghost"
                  onClick={() => setConfirmOpen(true)}
                  disabled={saving}
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              </div>
            </div>

            <div className="form-grid">
              <label className="field span-2">
                <span>Title</span>
                <input value={form.title} onChange={(event) => update('title', event.target.value)} />
              </label>

              <label className="field">
                <span>Date</span>
                <input type="date" value={form.date} onChange={(event) => update('date', event.target.value)} />
              </label>

              <label className="field">
                <span>Time</span>
                <input type="time" value={form.time} onChange={(event) => update('time', event.target.value)} />
              </label>

              <label className="field">
                <span>Location</span>
                <input value={form.location} onChange={(event) => update('location', event.target.value)} />
              </label>

              <label className="field">
                <span>Album</span>
                <input
                  list="edit-album-options"
                  value={form.album}
                  onChange={(event) => update('album', event.target.value)}
                />
                <datalist id="edit-album-options">
                  {albums.map((album) => (
                    <option key={album} value={album} />
                  ))}
                </datalist>
              </label>

              <label className="field span-2">
                <span>Tags</span>
                <input value={form.tags} onChange={(event) => update('tags', event.target.value)} />
              </label>

              <label className="field span-2">
                <span>Story</span>
                <textarea
                  rows={6}
                  value={form.description}
                  onChange={(event) => update('description', event.target.value)}
                />
              </label>
            </div>

            <div className="form-actions">
              <button type="submit" className="button button-primary" disabled={saving}>
                <Save size={16} />
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        ) : (
          <div className="card edit-placeholder">
            <div className="empty-state-icon">
              <PencilLine size={24} />
            </div>
            <h3>Select a photo to begin</h3>
            <p>Pick any piece from the list. The metadata form and preview will appear here.</p>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this photo?"
        message={`“${selectedPhoto?.title || 'This photo'}” and its file will be permanently removed. This cannot be undone.`}
        confirmLabel="Delete photo"
        onConfirm={() => void onDelete()}
        onCancel={() => setConfirmOpen(false)}
        busy={deleting}
      />
    </div>
  )
}
