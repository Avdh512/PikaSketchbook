import { useEffect, useRef, useState } from 'react'
import { ImageIcon, UploadCloud, X } from 'lucide-react'

function FilePreview({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [url, setUrl] = useState('')

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])

  return (
    <div className="file-preview">
      {url ? <img src={url} alt={file.name} /> : <ImageIcon size={20} />}
      <span title={file.name}>{file.name}</span>
      <button type="button" onClick={onRemove} aria-label={`Remove ${file.name}`}>
        <X size={14} />
      </button>
    </div>
  )
}

interface DropzoneProps {
  files: File[]
  onFiles: (files: File[]) => void
  multiple?: boolean
  title?: string
  hint?: string
}

export default function Dropzone({
  files,
  onFiles,
  multiple = false,
  title = 'Drop images here',
  hint = 'or click to browse · JPG, PNG, GIF, WebP',
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  function acceptFiles(list: FileList | null) {
    if (!list) return
    const images = Array.from(list).filter((file) => file.type.startsWith('image/'))
    onFiles(multiple ? [...files, ...images] : images.slice(0, 1))
  }

  return (
    <div className="dropzone-block">
      <div
        className={`dropzone ${dragging ? 'is-dragging' : ''} ${files.length ? 'has-files' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click()
        }}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          acceptFiles(event.dataTransfer.files)
        }}
      >
        <div className="dropzone-icon">
          <UploadCloud size={26} />
        </div>
        <div className="dropzone-title">{title}</div>
        <div className="dropzone-hint">{hint}</div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple={multiple}
          hidden
          onChange={(event) => {
            acceptFiles(event.target.files)
            event.target.value = ''
          }}
        />
      </div>

      {files.length > 0 && (
        <div className="file-previews">
          {files.slice(0, 8).map((file, index) => (
            <FilePreview
              key={`${file.name}-${file.size}-${index}`}
              file={file}
              onRemove={() => onFiles(files.filter((_, itemIndex) => itemIndex !== index))}
            />
          ))}
          {files.length > 8 && <div className="file-more">+{files.length - 8} more</div>}
        </div>
      )}
    </div>
  )
}
