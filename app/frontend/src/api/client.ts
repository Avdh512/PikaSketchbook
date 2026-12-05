import type {
  BulkUploadResponse,
  Photo,
  PhotosResponse,
  PhotoUpdate,
  SessionInfo,
  SingleUploadResponse,
  Stats,
} from './types'

export class AuthError extends Error {
  constructor() {
    super('Authentication required')
    this.name = 'AuthError'
  }
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  treat401AsAuthError = true,
): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(path, {
    ...options,
    headers,
    credentials: 'same-origin',
  })

  const payload = await response.json().catch(() => ({}))

  if (response.status === 401) {
    if (treat401AsAuthError) throw new AuthError()
    const message = typeof payload?.error === 'string' ? payload.error : 'Authentication failed.'
    throw new ApiError(message, 401)
  }

  if (!response.ok) {
    const message = typeof payload?.error === 'string' ? payload.error : `Request failed (${response.status})`
    throw new ApiError(message, response.status)
  }

  return payload as T
}

export function getSession(): Promise<SessionInfo> {
  return request<SessionInfo>('/api/session')
}

export function login(password: string): Promise<{ message: string }> {
  return request(
    '/api/login',
    {
      method: 'POST',
      body: JSON.stringify({ password }),
    },
    false,
  )
}

export function logout(): Promise<{ message: string }> {
  return request('/api/logout', { method: 'POST' })
}

export function getPhotos(): Promise<PhotosResponse> {
  return request<PhotosResponse>(`/api/photos?_=${Date.now()}`)
}

export function getMetadata(): Promise<Record<string, Photo>> {
  return request<Record<string, Photo>>(`/api/metadata?_=${Date.now()}`)
}

export function getStats(): Promise<Stats> {
  return request<Stats>(`/api/stats?_=${Date.now()}`)
}

export function uploadSingle(formData: FormData): Promise<SingleUploadResponse> {
  return request<SingleUploadResponse>('/api/upload_single', {
    method: 'POST',
    body: formData,
  })
}

export function uploadBulk(formData: FormData): Promise<BulkUploadResponse> {
  return request<BulkUploadResponse>('/api/bulk_upload', {
    method: 'POST',
    body: formData,
  })
}

export function updatePhoto(update: PhotoUpdate): Promise<{ message: string; photoData: Photo }> {
  return request('/api/update_metadata', {
    method: 'POST',
    body: JSON.stringify(update),
  })
}

export function deletePhoto(id: string): Promise<{ message: string }> {
  return request('/api/delete_photo', {
    method: 'POST',
    body: JSON.stringify({ id }),
  })
}

export function deleteAllPhotos(): Promise<{ message: string }> {
  return request('/api/delete_all_photos', {
    method: 'POST',
  })
}

export function photoUrl(photo: Photo): string {
  return `/photos/${encodeURIComponent(photo.fileName)}?v=${encodeURIComponent(photo.lastModified || '')}`
}

export function thumbnailUrl(photo: Photo): string {
  return `/thumbnails/${encodeURIComponent(photo.fileName)}?v=${encodeURIComponent(photo.lastModified || '')}`
}
