import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { SketchbookProvider } from './context/SketchbookContext'
import './styles/global.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SketchbookProvider>
        <App />
      </SketchbookProvider>
    </BrowserRouter>
  </StrictMode>,
)
