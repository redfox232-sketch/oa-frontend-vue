import { reactive } from 'vue'

interface ToastItem {
  id: number
  message: string
  type: 'success' | 'error' | 'warning' | 'info'
}

let nextId = 0
export const toastState = reactive<ToastItem[]>([])

function addToast(message: string, type: ToastItem['type'], duration = 3000) {
  const id = nextId++
  toastState.push({ id, message, type })
  setTimeout(() => {
    const idx = toastState.findIndex(t => t.id === id)
    if (idx !== -1) toastState.splice(idx, 1)
  }, duration)
}

export const toast = {
  success: (msg: string, dur?: number) => addToast(msg, 'success', dur),
  error: (msg: string, dur?: number) => addToast(msg, 'error', dur),
  warning: (msg: string, dur?: number) => addToast(msg, 'warning', dur),
  info: (msg: string, dur?: number) => addToast(msg, 'info', dur),
}
