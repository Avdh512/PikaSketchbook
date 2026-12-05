export interface Photo {
  id: string
  title: string
  fileName: string
  photoDateTime: string
  location: string
  description: string
  fileSize: number
  uploadTime: string
  lastModified: string
  originalName: string
  tags: string
  altText: string
  album: string
  favorite: number
  aiError?: boolean
}

export interface PhotosResponse {
  photos: Record<string, Photo[]>
  totalPhotos: number
}

export interface SessionInfo {
  authEnabled: boolean
  authenticated: boolean
}

export interface Stats {
  totalPhotos: number
  totalDates: number
  photosPerDate: Record<string, number>
  oldestPhoto: string | null
  newestPhoto: string | null
}

export interface BulkUploadResponse {
  message: string
  photosData: Photo[]
}

export interface SingleUploadResponse {
  message: string
  photoData: Photo
}

export interface PhotoUpdate {
  id: string
  title?: string
  photoDateTime?: string
  location?: string
  description?: string
  tags?: string
  album?: string
  favorite?: number
  rotation?: number
}

export interface TagCount {
  name: string
  count: number
}
