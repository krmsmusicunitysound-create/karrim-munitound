import { Check, Info, X } from 'lucide-react'
import { useEffect } from 'react'
import type { ToastMessage } from '../types/toast'
import { useToastStore } from '../store/toastStore'

function ToastItem({ toast }: { toast: ToastMessage }) {
  const dismissToast = useToastStore((state) => state.dismissToast)

  useEffect(() => {
    const timeout = window.setTimeout(() => dismissToast(toast.id), 3200)
    return () => window.clearTimeout(timeout)
  }, [dismissToast, toast.id])

  const Icon = toast.kind === 'info' ? Info : Check

  return (
    <div className={`toast-message toast-${toast.kind}`} role="status">
      <Icon aria-hidden="true" size={17} />
      <span>{toast.message}</span>
      <button
        className="toast-dismiss"
        type="button"
        aria-label="Tutup notifikasi"
        onClick={() => dismissToast(toast.id)}
      >
        <X aria-hidden="true" size={16} />
      </button>
    </div>
  )
}

function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts)

  return (
    <div className="toast-viewport" aria-live="polite" aria-relevant="additions text">
      {toasts.map((toast) => <ToastItem key={toast.id} toast={toast} />)}
    </div>
  )
}

export default ToastViewport
