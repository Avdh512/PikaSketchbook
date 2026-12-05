import { useMemo, useState } from 'react'
import {
  CalendarDays,
  Database,
  Download,
  FolderOpen,
  Heart,
  RefreshCw,
  Tags,
  Trash2,
} from 'lucide-react'
import { getMetadata } from '../api/client'
import ConfirmDialog from '../components/ConfirmDialog'
import PageHeader from '../components/PageHeader'
import { useSketchbook } from '../context/SketchbookContext'
import { dateKey, todayInputValue } from '../lib/format'

function downloadJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export default function DataPage() {
  const { photos, tags, albums, favoritesCount, refresh, removeAllPhotos, addToast } = useSketchbook()
  const [exporting, setExporting] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [json, setJson] = useState('')
  const [jsonLoading, setJsonLoading] = useState(false)

  const days = useMemo(() => new Set(photos.map((photo) => dateKey(photo.photoDateTime))).size, [photos])

  const stats = [
    { label: 'Sketches', value: photos.length, icon: Database },
    { label: 'Favorites', value: favoritesCount, icon: Heart },
    { label: 'Days documented', value: days, icon: CalendarDays },
    { label: 'Tags', value: tags.length, icon: Tags },
    { label: 'Albums', value: albums.length, icon: FolderOpen },
  ]

  async function onExport() {
    setExporting(true)
    try {
      const metadata = await getMetadata()
      downloadJson(
        { exportedAt: new Date().toISOString(), totalPhotos: Object.keys(metadata).length, photos: metadata },
        `pikasketchbook-${todayInputValue()}.json`,
      )
      addToast('JSON backup downloaded.', 'success')
    } catch (cause) {
      addToast(cause instanceof Error ? cause.message : 'Export failed.', 'error')
    } finally {
      setExporting(false)
    }
  }

  async function onRefresh() {
    setRefreshing(true)
    try {
      await refresh()
      addToast('Archive refreshed.', 'success')
    } finally {
      setRefreshing(false)
    }
  }

  async function onLoadJson() {
    setJsonLoading(true)
    try {
      const metadata = await getMetadata()
      setJson(JSON.stringify({ totalPhotos: Object.keys(metadata).length, photos: metadata }, null, 2))
    } catch (cause) {
      addToast(cause instanceof Error ? cause.message : 'Could not load JSON.', 'error')
    } finally {
      setJsonLoading(false)
    }
  }

  async function onDeleteAll() {
    setDeleting(true)
    try {
      await removeAllPhotos()
      setConfirmOpen(false)
      setJson('')
      addToast('All photos and metadata deleted.', 'success')
    } catch (cause) {
      addToast(cause instanceof Error ? cause.message : 'Could not delete everything.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Manage"
        title="Data, backups, and the archive."
        description="Everything lives in SQLite on your server. Export a JSON snapshot whenever you want a portable copy."
        actions={
          <>
            <button type="button" className="button" onClick={() => void onRefresh()} disabled={refreshing}>
              <RefreshCw size={16} className={refreshing ? 'spin' : ''} />
              Refresh
            </button>
            <button type="button" className="button button-primary" onClick={() => void onExport()} disabled={exporting}>
              <Download size={16} />
              {exporting ? 'Exporting…' : 'Export JSON'}
            </button>
          </>
        }
      />

      <div className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div className="stat-card" key={stat.label}>
              <span className="stat-icon">
                <Icon size={18} />
              </span>
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </div>
          )
        })}
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3>Raw metadata</h3>
            <p>Exactly what the API sees for every photo.</p>
          </div>
          <button type="button" className="button button-small" onClick={() => void onLoadJson()} disabled={jsonLoading}>
            {jsonLoading ? 'Loading…' : json ? 'Reload JSON' : 'Load JSON'}
          </button>
        </div>
        <pre className="json-view">{json || 'Press “Load JSON” to inspect the archive metadata.'}</pre>
      </div>

      <div className="card danger-card">
        <div className="danger-copy">
          <span className="danger-icon">
            <Trash2 size={20} />
          </span>
          <div>
            <h3>Danger zone</h3>
            <p>
              Permanently delete every photo file, thumbnail, and metadata row. Export a backup first if you
              might need the archive again.
            </p>
          </div>
        </div>
        <button type="button" className="button button-danger" onClick={() => setConfirmOpen(true)}>
          <Trash2 size={16} />
          Delete all photos
        </button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete every photo?"
        message={`This removes all ${photos.length} photos, their cached thumbnails, and the SQLite rows. This cannot be undone.`}
        confirmLabel="Delete everything"
        onConfirm={() => void onDeleteAll()}
        onCancel={() => setConfirmOpen(false)}
        busy={deleting}
      />
    </div>
  )
}
