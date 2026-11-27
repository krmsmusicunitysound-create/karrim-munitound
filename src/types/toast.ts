export type ToastKind = 'success' | 'info' | 'error'

export interface ToastMessage {
  id: string
  message: string
  kind: ToastKind
}

export interface ToastState {
  toasts: ToastMessage[]
  addToast: (message: string, kind?: ToastKind) => void
  dismissToast: (id: string) => void
}
