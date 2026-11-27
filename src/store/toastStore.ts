import { create } from 'zustand'
import type { ToastKind, ToastState } from '../types/toast'

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: (message: string, kind: ToastKind = 'success') =>
    set((state) => ({
      toasts: [...state.toasts, { id: crypto.randomUUID(), message, kind }].slice(-3),
    })),
  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
}))
