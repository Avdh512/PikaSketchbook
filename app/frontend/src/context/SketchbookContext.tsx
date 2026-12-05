import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  AuthError,
  deleteAllPhotos as deleteAllPhotosRequest,
  deletePhoto as deletePhotoRequest,
  getPhotos,
  getSession,
  login as loginRequest,
  logout as logoutRequest,
  updatePhoto,
} from '../api/client'
import type { Photo, PhotoUpdate, SessionInfo, TagCount } from '../api/types'

type ToastKind = 'success' | 'error' | 'info'

interface Toast {
  id: number
  message: string
  kind: ToastKind
}

interface LightboxState {
  photos: Photo[]
  index: number
}

interface SketchbookContextValue {
  session: SessionInfo | null
  isOwner: boolean
  booting: boolean
  loading: boolean
  error: string
  photos: Photo[]
  visiblePhotos: Photo[]
  tags: TagCount[]
  albums: string[]
  favoritesCount: number
  query: string
  setQuery: (value: string) => void
  favoritesOnly: boolean
  setFavoritesOnly: (value: boolean) => void
  activeTag: string
  setActiveTag: (value: string) => void
  albumFilter: string
  setAlbumFilter: (value: string) => void
  hasFilters: boolean
  clearFilters: () => void
  refresh: () => Promise<void>
  loginWithPassword: (password: string) => Promise<void>
  logoutUser: () => Promise<void>
  toggleFavorite: (photo: Photo) => Promise<void>
  savePhoto: (update: PhotoUpdate) => Promise<Photo>
  removePhoto: (id: string) => Promise<void>
  removeAllPhotos: () => Promise<void>
  toasts: Toast[]
  dismissToast: (id: number) => void
  addToast: (message: string, kind?: ToastKind) => void
  lightbox: LightboxState | null
  openLightbox: (photos: Photo[], index: number) => void
  closeLightbox: () => void
  showPrevPhoto: () => void
  showNextPhoto: () => void
}

const SketchbookContext = createContext<SketchbookContextValue | null>(null)

export function splitTags(tags: string): string[] {
  return String(tags || '')
    .split(',')
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean)
}

export function SketchbookProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionInfo | null>(null)
  const [booting, setBooting] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [photos, setPhotos] = useState<Photo[]>([])

  const [query, setQuery] = useState('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [activeTag, setActiveTag] = useState('')
  const [albumFilter, setAlbumFilter] = useState('')

  const isOwner = Boolean(!session?.authEnabled || session?.authenticated)

  const [toasts, setToasts] = useState<Toast[]>([])
  const toastCounter = useRef(0)

  const [lightbox, setLightbox] = useState<LightboxState | null>(null)

  const addToast = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = ++toastCounter.current
    setToasts((current) => [...current, { id, message, kind }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 4500)
  }, [])

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getPhotos()
      const flat = Object.values(data.photos || {}).flat()
      flat.sort((a, b) => new Date(b.photoDateTime).getTime() - new Date(a.photoDateTime).getTime())
      setPhotos(flat)
    } catch (cause) {
      if (cause instanceof AuthError) {
        setSession({ authEnabled: true, authenticated: false })
      } else {
        setError(cause instanceof Error ? cause.message : 'Could not load the sketchbook.')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function start() {
      try {
        const info = await getSession()
        if (cancelled) return
        setSession(info)
        await refresh()
      } catch (cause) {
        if (!cancelled) {
          setSession({ authEnabled: false, authenticated: true })
          setError(cause instanceof Error ? cause.message : 'Could not reach the server.')
        }
      } finally {
        if (!cancelled) setBooting(false)
      }
    }
    start()
    return () => {
      cancelled = true
    }
  }, [refresh])

  const loginWithPassword = useCallback(
    async (password: string) => {
      await loginRequest(password)
      const info = await getSession()
      setSession(info)
      await refresh()
    },
    [refresh],
  )

  const logoutUser = useCallback(async () => {
    try {
      await logoutRequest()
    } finally {
      setPhotos([])
      setSession((current) => ({ authEnabled: current?.authEnabled ?? true, authenticated: false }))
    }
  }, [])

  const toggleFavorite = useCallback(
    async (photo: Photo) => {
      if (!isOwner) return
      const nextValue = Number(photo.favorite) === 1 ? 0 : 1
      setPhotos((current) =>
        current.map((item) => (item.id === photo.id ? { ...item, favorite: nextValue } : item)),
      )
      try {
        await updatePhoto({ id: photo.id, favorite: nextValue })
      } catch (cause) {
        setPhotos((current) =>
          current.map((item) =>
            item.id === photo.id ? { ...item, favorite: photo.favorite } : item,
          ),
        )
        addToast(cause instanceof Error ? cause.message : 'Could not update favorite.', 'error')
      }
    },
    [addToast, isOwner],
  )

  const savePhoto = useCallback(
    async (update: PhotoUpdate) => {
      const result = await updatePhoto(update)
      setPhotos((current) =>
        current.map((item) => (item.id === result.photoData.id ? result.photoData : item)),
      )
      return result.photoData
    },
    [],
  )

  const removePhoto = useCallback(
    async (id: string) => {
      await deletePhotoRequest(id)
      setPhotos((current) => current.filter((photo) => photo.id !== id))
    },
    [],
  )

  const removeAllPhotos = useCallback(async () => {
    await deleteAllPhotosRequest()
    setPhotos([])
  }, [])

  const tags = useMemo<TagCount[]>(() => {
    const counts = new Map<string, number>()
    photos.forEach((photo) => {
      splitTags(photo.tags).forEach((tag) => {
        counts.set(tag, (counts.get(tag) || 0) + 1)
      })
    })
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  }, [photos])

  const albums = useMemo(
    () =>
      [...new Set(photos.map((photo) => (photo.album || '').trim()).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [photos],
  )

  const favoritesCount = useMemo(
    () => photos.filter((photo) => Number(photo.favorite) === 1).length,
    [photos],
  )

  const visiblePhotos = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return photos.filter((photo) => {
      if (favoritesOnly && Number(photo.favorite) !== 1) return false
      if (albumFilter && (photo.album || '').trim() !== albumFilter) return false
      if (activeTag && !splitTags(photo.tags).includes(activeTag)) return false
      if (normalizedQuery) {
        const haystack = [
          photo.title,
          photo.description,
          photo.location,
          photo.photoDateTime,
          photo.originalName,
          photo.fileName,
          photo.tags,
          photo.album,
          photo.altText,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(normalizedQuery)) return false
      }
      return true
    })
  }, [photos, query, favoritesOnly, albumFilter, activeTag])

  const hasFilters = Boolean(query.trim() || favoritesOnly || activeTag || albumFilter)

  const clearFilters = useCallback(() => {
    setQuery('')
    setFavoritesOnly(false)
    setActiveTag('')
    setAlbumFilter('')
  }, [])

  const openLightbox = useCallback((items: Photo[], index: number) => {
    if (!items.length) return
    setLightbox({ photos: items, index: Math.max(0, Math.min(index, items.length - 1)) })
  }, [])

  const closeLightbox = useCallback(() => setLightbox(null), [])

  const showPrevPhoto = useCallback(() => {
    setLightbox((current) => {
      if (!current) return current
      return {
        ...current,
        index: (current.index - 1 + current.photos.length) % current.photos.length,
      }
    })
  }, [])

  const showNextPhoto = useCallback(() => {
    setLightbox((current) => {
      if (!current) return current
      return { ...current, index: (current.index + 1) % current.photos.length }
    })
  }, [])

  const value: SketchbookContextValue = {
    session,
    isOwner,
    booting,
    loading,
    error,
    photos,
    visiblePhotos,
    tags,
    albums,
    favoritesCount,
    query,
    setQuery,
    favoritesOnly,
    setFavoritesOnly,
    activeTag,
    setActiveTag,
    albumFilter,
    setAlbumFilter,
    hasFilters,
    clearFilters,
    refresh,
    loginWithPassword,
    logoutUser,
    toggleFavorite,
    savePhoto,
    removePhoto,
    removeAllPhotos,
    toasts,
    dismissToast,
    addToast,
    lightbox,
    openLightbox,
    closeLightbox,
    showPrevPhoto,
    showNextPhoto,
  }

  return <SketchbookContext.Provider value={value}>{children}</SketchbookContext.Provider>
}

export function useSketchbook() {
  const context = useContext(SketchbookContext)
  if (!context) {
    throw new Error('useSketchbook must be used inside SketchbookProvider')
  }
  return context
}
