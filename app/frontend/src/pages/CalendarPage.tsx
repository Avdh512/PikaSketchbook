import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, ImageIcon } from 'lucide-react'
import { thumbnailUrl } from '../api/client'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import Seo from '../components/Seo'
import { useSketchbook } from '../context/SketchbookContext'
import { dateKey, formatDate } from '../lib/format'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export default function CalendarPage() {
  const { photos, openLightbox } = useSketchbook()
  const today = new Date()
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [selectedDate, setSelectedDate] = useState(() =>
    `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`,
  )

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    photos.forEach((photo) => {
      const key = dateKey(photo.photoDateTime)
      if (key) map.set(key, (map.get(key) || 0) + 1)
    })
    return map
  }, [photos])

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const selectedPhotos = photos.filter((photo) => dateKey(photo.photoDateTime) === selectedDate)

  function shiftMonth(delta: number) {
    setCursor(new Date(year, month + delta, 1))
  }

  function goToday() {
    setCursor(new Date(today.getFullYear(), today.getMonth(), 1))
    setSelectedDate(`${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`)
  }

  return (
    <div className="page">
      <Seo
        title="Calendar — PikaSketchbook"
        description="See which days hold drawings, then open a day to revisit the pieces."
        path="/calendar"
        image={photos[0] ? thumbnailUrl(photos[0]) : undefined}
      />
      <PageHeader
        title="A month at a glance."
        description="See which days hold drawings, then open a day to revisit the pieces."
        actions={
          <button type="button" className="button" onClick={goToday}>
            <CalendarDays size={16} />
            Today
          </button>
        }
      />

      <div className="calendar-layout">
        <div className="card calendar-card">
          <div className="calendar-head">
            <button type="button" className="icon-button" onClick={() => shiftMonth(-1)} aria-label="Previous month">
              <ChevronLeft size={19} />
            </button>
            <h3>
              {monthNames[month]} <span>{year}</span>
            </h3>
            <button type="button" className="icon-button" onClick={() => shiftMonth(1)} aria-label="Next month">
              <ChevronRight size={19} />
            </button>
          </div>

          <div className="calendar-grid">
            {weekdays.map((day) => (
              <div className="calendar-weekday" key={day}>
                {day}
              </div>
            ))}

            {cells.map((day, index) => {
              if (day === null) {
                return <div className="calendar-day is-empty" key={`blank-${index}`} />
              }
              const key = `${year}-${pad(month + 1)}-${pad(day)}`
              const count = counts.get(key) || 0
              const isToday =
                day === today.getDate() && month === today.getMonth() && year === today.getFullYear()
              const isSelected = key === selectedDate
              return (
                <button
                  type="button"
                  key={key}
                  className={`calendar-day ${count ? 'has-work' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setSelectedDate(key)}
                >
                  <span>{day}</span>
                  {count > 0 && <small>{count}</small>}
                </button>
              )
            })}
          </div>
        </div>

        <div className="card calendar-detail">
          <div className="card-header">
            <div>
              <h3>{formatDate(`${selectedDate}T12:00:00`)}</h3>
              <p>
                {selectedPhotos.length} {selectedPhotos.length === 1 ? 'piece' : 'pieces'} on this day
              </p>
            </div>
          </div>

          {selectedPhotos.length === 0 ? (
            <EmptyState
              icon={ImageIcon}
              title="No drawings on this day"
              description="Pick another date, or add a new sketch and choose this day."
            />
          ) : (
            <div className="calendar-photo-grid">
              {selectedPhotos.map((photo, index) => (
                <button
                  type="button"
                  key={photo.id}
                  className="calendar-photo"
                  onClick={() => openLightbox(selectedPhotos, index)}
                  aria-label={`Open ${photo.title}`}
                >
                  <img src={thumbnailUrl(photo)} alt={photo.altText || photo.title} loading="lazy" />
                  <span>{photo.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
