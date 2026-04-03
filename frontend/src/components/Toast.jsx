import React, { useState, useEffect } from 'react'
import '../styles/Toast.css'

export function useToast() {
  const [toast, setToast] = useState(null)

  const showToast = (message, type = 'info', duration = 3000) => {
    setToast({ message, type })
    if (duration > 0) {
      setTimeout(() => setToast(null), duration)
    }
  }

  const showError = (message, duration = 4000) => {
    showToast(message, 'error', duration)
  }

  const showSuccess = (message, duration = 3000) => {
    showToast(message, 'success', duration)
  }

  return { toast, showToast, showError, showSuccess, setToast }
}

export default function Toast({ message, type = 'info', onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <div className={`toast toast-${type}`}>
      <div className="toast-content">
        {type === 'error' && <span className="toast-icon">⚠️</span>}
        {type === 'success' && <span className="toast-icon">✓</span>}
        {type === 'info' && <span className="toast-icon">ℹ️</span>}
        <span>{message}</span>
      </div>
    </div>
  )
}
