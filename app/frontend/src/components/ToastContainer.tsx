import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useSketchbook } from '../context/SketchbookContext'

export default function ToastContainer() {
  const { toasts, dismissToast } = useSketchbook()

  if (!toasts.length) return null

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => {
        const Icon = toast.kind === 'error' ? AlertCircle : toast.kind === 'info' ? Info : CheckCircle2
        return (
          <div key={toast.id} className={`toast toast-${toast.kind}`}>
            <Icon size={18} />
            <span>{toast.message}</span>
            <button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
