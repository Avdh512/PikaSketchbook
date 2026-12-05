import { Navigate, Route, Routes } from 'react-router-dom'
import { useSketchbook } from './context/SketchbookContext'
import AppShell from './components/AppShell'
import Lightbox from './components/Lightbox'
import ToastContainer from './components/ToastContainer'
import LoginPage from './pages/LoginPage'
import UploadPage from './pages/UploadPage'
import BulkUploadPage from './pages/BulkUploadPage'
import EditPage from './pages/EditPage'
import BlogPage from './pages/BlogPage'
import GalleryPage from './pages/GalleryPage'
import CalendarPage from './pages/CalendarPage'
import DataPage from './pages/DataPage'

function Splash() {
  return (
    <div className="splash">
      <div className="splash-mark">P</div>
      <div>
        <div className="splash-title">PikaSketchbook</div>
        <div className="splash-subtitle">Opening your sketchbook…</div>
      </div>
    </div>
  )
}

export default function App() {
  const { booting, session, lightbox } = useSketchbook()

  if (booting) return <Splash />

  if (session?.authEnabled && !session.authenticated) {
    return (
      <>
        <LoginPage />
        <ToastContainer />
      </>
    )
  }

  return (
    <>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/gallery" replace />} />
          <Route path="gallery" element={<GalleryPage />} />
          <Route path="blog" element={<BlogPage />} />
          <Route path="upload" element={<UploadPage />} />
          <Route path="bulk" element={<BulkUploadPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="edit" element={<EditPage />} />
          <Route path="data" element={<DataPage />} />
          <Route path="*" element={<Navigate to="/gallery" replace />} />
        </Route>
      </Routes>
      {lightbox && <Lightbox />}
      <ToastContainer />
    </>
  )
}
