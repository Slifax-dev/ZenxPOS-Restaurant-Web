import { useEffect, useState } from 'react'
import { subscribeToast } from './toastStore.js'

export function ToastHost() {
  const [toasts, setToasts] = useState([])

  useEffect(() => subscribeToast((toast) => {
    setToasts((current) => [...current, toast])
    setTimeout(() => setToasts((current) => current.filter((item) => item.id !== toast.id)), 4000)
  }), [])

  return (
    <div className="toasts" role="status">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type}`}>
          <strong>{toast.title}</strong>
          {toast.message && <span>{toast.message}</span>}
        </div>
      ))}
    </div>
  )
}
