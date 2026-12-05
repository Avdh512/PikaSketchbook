import { useEffect, useState } from 'react'
import { CheckCircle2, ImageIcon, Sparkles, UploadCloud } from 'lucide-react'
import { uploadSingle } from '../api/client'
import Dropzone from '../components/Dropzone'
import PageHeader from '../components/PageHeader'
import Seo from '../components/Seo'
import { useSketchbook } from '../context/SketchbookContext'
import { formatBytes, timeInputValue, todayInputValue } from '../lib/format'

const emptyForm = () => ({
  title: '',
  date: todayInputValue(),
  time: timeInputValue(),
  location: '',
  album: '',
  tags: '',
  description: '',
})

export default function UploadPage() {
  const { albums, refresh, addToast } = useSketchbook()
  const [files, setFiles] = useState<File[]>([])
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')

  const [previewUrl, setPreviewUrl] = useState('')

  useEffect(() => {
    if (!files[0]) {
      setPreviewUrl('')
      return
    }
    const url = URL.createObjectURL(files[0])
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [files])

  function update(field: keyof ReturnType<typeof emptyForm>, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
    setSuccess('')
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!form.title.trim()) {
      addToast('Give the sketch a title first.', 'error')
      return
    }
    if (!files.length) {
      addToast('Choose an image to upload.', 'error')
      return
    }

    setSubmitting(true)
    setSuccess('')
    try {
      let uploaded = 0
      for (const file of files) {
        const data = new FormData()
        data.append('image', file)
        data.append('name', form.title.trim())
        data.append('date', form.date)
        data.append('time', form.time)
        data.append('location', form.location.trim())
        data.append('description', form.description.trim())
        data.append('tags', form.tags)
        data.append('album', form.album.trim())
        await uploadSingle(data)
        uploaded += 1
      }
      await refresh()
      setFiles([])
      setForm(emptyForm())
      setSuccess(`${uploaded} ${uploaded === 1 ? 'sketch' : 'sketches'} added to the archive.`)
      addToast('Sketch added to the archive.', 'success')
    } catch (cause) {
      addToast(cause instanceof Error ? cause.message : 'Upload failed.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page">
      <Seo
        title="New sketch — PikaSketchbook"
        description="Add a drawing to the archive with a title, date, album, tags, and story."
        path="/upload"
        noindex
      />
      <PageHeader
        title="Add one page to the sketchbook."
        description="Give the drawing a title, a date, and the story you want to remember around it."
      />

      <form className="create-layout" onSubmit={onSubmit}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Details</h3>
              <p>These fields become the searchable metadata.</p>
            </div>
          </div>

          <div className="form-grid">
            <label className="field span-2">
              <span>Title</span>
              <input
                type="text"
                value={form.title}
                onChange={(event) => update('title', event.target.value)}
                placeholder="Lone traveler under a paper moon"
              />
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
              <input
                type="text"
                value={form.location}
                onChange={(event) => update('location', event.target.value)}
                placeholder="Where were you?"
              />
            </label>

            <label className="field">
              <span>Album</span>
              <input
                type="text"
                list="album-options"
                value={form.album}
                onChange={(event) => update('album', event.target.value)}
                placeholder="Sketchbook 2026"
              />
              <datalist id="album-options">
                {albums.map((album) => (
                  <option key={album} value={album} />
                ))}
              </datalist>
            </label>

            <label className="field span-2">
              <span>Tags</span>
              <input
                type="text"
                value={form.tags}
                onChange={(event) => update('tags', event.target.value)}
                placeholder="ink, portrait, berserk"
              />
              <small>Comma separated. Tags become clickable filters.</small>
            </label>

            <label className="field span-2">
              <span>Story</span>
              <textarea
                rows={6}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                placeholder="What was happening around this drawing?"
              />
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="button button-primary" disabled={submitting}>
              <UploadCloud size={17} />
              {submitting ? 'Uploading…' : 'Add to sketchbook'}
            </button>
            {success && (
              <span className="inline-success">
                <CheckCircle2 size={16} />
                {success}
              </span>
            )}
          </div>
        </div>

        <aside className="create-side">
          <div className="card">
            <div className="card-header">
              <div>
                <h3>Image</h3>
                <p>One image per form. Multiple selected images share this title.</p>
              </div>
            </div>

            <Dropzone
              files={files}
              onFiles={setFiles}
              title="Drop a drawing here"
              hint="or click to browse · one image"
            />

            {previewUrl ? (
              <div className="upload-preview">
                <img src={previewUrl} alt="Selected upload preview" />
                <div className="upload-preview-meta">
                  <strong>{files[0]?.name}</strong>
                  <span>{formatBytes(files[0]?.size || 0)}</span>
                </div>
              </div>
            ) : (
              <div className="upload-preview placeholder">
                <ImageIcon size={26} />
                <span>Your preview will appear here.</span>
              </div>
            )}
          </div>

          <div className="card tip-card">
            <div className="tip-icon">
              <Sparkles size={18} />
            </div>
            <div>
              <h4>Let AI do the first pass</h4>
              <p>
                Drop a whole folder in <strong>AI import</strong> and the local vision model can propose
                titles, descriptions, and tags. You can always edit them afterwards.
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  )
}
