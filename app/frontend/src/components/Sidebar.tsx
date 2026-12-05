import {
  BookOpenText,
  CalendarDays,
  Database,
  LayoutGrid,
  LockKeyhole,
  LogIn,
  PencilLine,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useSketchbook } from '../context/SketchbookContext'

const groups = [
  {
    label: 'Library',
    items: [
      { to: '/gallery', label: 'Gallery', icon: LayoutGrid },
      { to: '/blog', label: 'Journal', icon: BookOpenText },
      { to: '/calendar', label: 'Calendar', icon: CalendarDays },
    ],
  },
  {
    label: 'Create',
    items: [
      { to: '/upload', label: 'New sketch', icon: UploadCloud },
      { to: '/bulk', label: 'AI import', icon: Sparkles },
    ],
  },
  {
    label: 'Manage',
    items: [
      { to: '/edit', label: 'Edit photos', icon: PencilLine },
      { to: '/data', label: 'Data & backup', icon: Database },
    ],
  },
]

interface SidebarProps {
  open: boolean
  onClose: () => void
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { photos, session, isOwner, logoutUser } = useSketchbook()
  const visibleGroups = groups.filter((group) => isOwner || group.label === 'Library')

  return (
    <>
      <div className={`sidebar-scrim ${open ? 'is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">P</div>
          <div className="brand-copy">
            <span className="brand-name">PikaSketchbook</span>
            <span className="brand-tagline">Ink, paper, memory</span>
          </div>
          <button type="button" className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {visibleGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}
                    onClick={onClose}
                  >
                    <Icon size={18} strokeWidth={1.9} />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-stat">
            <span className="sidebar-stat-value">{photos.length}</span>
            <span className="sidebar-stat-label">
              {photos.length === 1 ? 'sketch archived' : 'sketches archived'}
            </span>
          </div>
          {session?.authEnabled && isOwner && (
            <button type="button" className="nav-item sidebar-logout" onClick={() => void logoutUser()}>
              <LockKeyhole size={18} strokeWidth={1.9} />
              <span>Lock sketchbook</span>
            </button>
          )}
          {session?.authEnabled && !isOwner && (
            <NavLink to="/login" className="nav-item sidebar-login" onClick={onClose}>
              <LogIn size={18} strokeWidth={1.9} />
              <span>Owner sign in</span>
            </NavLink>
          )}
        </div>
      </aside>
    </>
  )
}
