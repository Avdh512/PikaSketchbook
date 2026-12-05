export function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown date'
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatShortDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown date'
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatDateTime(value: string): string {
  return `${formatShortDate(value)} · ${formatTime(value)}`
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes < 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function localDateParts(value: string | Date): { year: number; month: string; day: string } {
  const date = value instanceof Date ? value : new Date(value)
  return {
    year: date.getFullYear(),
    month: String(date.getMonth() + 1).padStart(2, '0'),
    day: String(date.getDate()).padStart(2, '0'),
  }
}

export function dateKey(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const parts = localDateParts(date)
  return `${parts.year}-${parts.month}-${parts.day}`
}

export function monthKey(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const parts = localDateParts(date)
  return `${parts.year}-${parts.month}`
}

export function todayInputValue(): string {
  const parts = localDateParts(new Date())
  return `${parts.year}-${parts.month}-${parts.day}`
}

export function timeInputValue(): string {
  const now = new Date()
  return now.toTimeString().slice(0, 5)
}

export function dateInputValue(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return todayInputValue()
  const parts = localDateParts(date)
  return `${parts.year}-${parts.month}-${parts.day}`
}

export function timeInputValueFromDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return timeInputValue()
  return date.toTimeString().slice(0, 5)
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export function groupByDate<T extends { photoDateTime: string }>(
  photos: T[],
): { date: string; items: T[] }[] {
  const groups = new Map<string, T[]>()
  photos.forEach((photo) => {
    const key = dateKey(photo.photoDateTime)
    const list = groups.get(key) || []
    list.push(photo)
    groups.set(key, list)
  })
  return [...groups.entries()].map(([date, items]) => ({ date, items }))
}
