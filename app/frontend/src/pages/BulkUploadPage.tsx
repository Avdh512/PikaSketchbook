import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react'
import { uploadBulk } from '../api/client'
import Dropzone from '../components/Dropzone'
import PageHeader from '../components/PageHeader'
import Seo from '../components/Seo'
import { useSketchbook } from '../context/SketchbookContext'

interface BulkResult {
  name: string
  ok: boolean
  title?: string
  fallback?: boolean
  error?: string
}

const models = [
  { value: '', label: 'Server default' },
  { value: 'llava', label: 'llava' },
  { value: 'llava-llama3', label: 'llava-llama3' },
  { value: 'moondream', label: 'moondream' },
  { value: 'qwen2.5vl', label: 'qwen2.5vl' },
]

export default function BulkUploadPage() {
  const { albums, refresh, addToast } = useSketchbook()
  const [files, setFiles] = useState<File[]>([])
  const [model, setModel] = useState('')
  const [album, setAlbum] = useState('')
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(0)
  const [current, setCurrent] = useState('')
  const [results, setResults] = useState<BulkResult[]>([])

  const total = files.length
  const progress = total ? Math.round((done / total) * 100) : 0

  async function startUpload() {
    if (!files.length || running) return

    setRunning(true)
    setDone(0)
    setResults([])

    const queue = [...files]
    const failedFiles: File[] = []
    let successCount = 0
    let failureCount = 0

    for (let index = 0; index < queue.length; index += 1) {
      const file = queue[index]
      setCurrent(file.name)

      const data = new FormData()
      data.append('images[]', file)
      if (model) data.append('model', model)
      if (album.trim()) data.append('album', album.trim())

      try {
        const response = await uploadBulk(data)
        const photo = response.photosData?.[0]
        successCount += 1
        setResults((currentResults) => [
          ...currentResults,
          {
            name: file.name,
            ok: true,
            title: photo?.title,
            fallback: Boolean(photo?.aiError),
          },
        ])
      } catch (cause) {
        failureCount += 1
        failedFiles.push(file)
        setResults((currentResults) => [
          ...currentResults,
          {
            name: file.name,
            ok: false,
            error: cause instanceof Error ? cause.message : 'Upload failed.',
          },
        ])
      } finally {
        setDone(index + 1)
      }
    }

    setCurrent('')
    setRunning(false)

    if (successCount > 0) {
      await refresh()
    }
    // Keep failed files selected so a retry only resends what broke.
    setFiles(failedFiles)

    addToast(
      `${successCount} ${successCount === 1 ? 'photo' : 'photos'} imported${failureCount ? `, ${failureCount} failed` : ''}.`,
      failureCount ? 'error' : 'success',
    )
  }

  return (
    <div className="page">
      <Seo
        title="AI import — PikaSketchbook"
        description="Import drawings in a batch and let a local vision model propose titles, stories, tags, and alt text."
        path="/bulk"
        noindex
      />
      <PageHeader
        title="Drop a stack. Let the studio name it."
        description="Each image is analyzed one at a time by your local Ollama vision model, then saved with an editable title, story, and tags."
        actions={
          <span className="badge-soft">
            <Sparkles size={14} />
            Local AI
          </span>
        }
      />

      <div className="bulk-layout">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Import settings</h3>
              <p>Optional. The server default works when you are unsure.</p>
            </div>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Vision model</span>
              <select value={model} onChange={(event) => setModel(event.target.value)} disabled={running}>
                {models.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Album for this batch</span>
              <input
                type="text"
                list="bulk-album-options"
                value={album}
                onChange={(event) => setAlbum(event.target.value)}
                placeholder="Bulk import · December"
                disabled={running}
              />
              <datalist id="bulk-album-options">
                {albums.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </label>
          </div>

          <Dropzone
            files={files}
            onFiles={setFiles}
            multiple
            title="Drop multiple drawings here"
            hint="or click to browse · each file becomes its own entry"
          />

          {total > 0 && (
            <div className="bulk-progress">
              <div className="bulk-progress-head">
                <span>
                  {running ? `Analyzing ${current}` : `${total} ${total === 1 ? 'file' : 'files'} ready`}
                </span>
                <strong>{progress}%</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="button button-primary"
              onClick={() => void startUpload()}
              disabled={!files.length || running}
            >
              <Sparkles size={17} />
              {running ? 'Importing…' : 'Import and name photos'}
            </button>
          </div>
        </div>

        <div className="card results-card">
          <div className="card-header">
            <div>
              <h3>Import log</h3>
              <p>One line per image, including AI fallbacks.</p>
            </div>
          </div>

          {results.length === 0 ? (
            <div className="results-empty">
              <Sparkles size={22} />
              <p>Results will appear here as each image is analyzed.</p>
            </div>
          ) : (
            <ul className="result-list">
              {results.map((result, index) => (
                <li key={`${result.name}-${index}`} className={result.ok ? 'is-ok' : 'is-error'}>
                  {result.ok ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
                  <div>
                    <strong>{result.name}</strong>
                    <span>
                      {result.ok ? result.title || 'Uploaded' : result.error}
                      {result.fallback ? ' · AI fallback' : ''}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
