'use client'

import { useEffect, useState, useCallback, useRef } from 'react'

export interface ToastMessage {
  id: string
  level: 'info' | 'warning' | 'critical'
  title: string
  body: string
  timestamp: Date
}

interface ToastProps {
  toasts: ToastMessage[]
  onDismiss: (id: string) => void
}

const LEVEL_CONFIG = {
  info: {
    border: 'rgba(0,255,65,0.3)',
    bg: 'rgba(0,255,65,0.04)',
    color: '#00ff41',
    icon: 'INFO',
    glow: 'rgba(0,255,65,0.15)',
  },
  warning: {
    border: 'rgba(255,204,0,0.4)',
    bg: 'rgba(255,204,0,0.04)',
    color: '#ffcc00',
    icon: 'WARN',
    glow: 'rgba(255,204,0,0.2)',
  },
  critical: {
    border: 'rgba(255,32,32,0.5)',
    bg: 'rgba(255,32,32,0.06)',
    color: '#ff2020',
    icon: 'CRIT',
    glow: 'rgba(255,32,32,0.25)',
  },
}

export function useToastSystem() {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const counterRef = useRef(0)

  const addToast = useCallback((level: ToastMessage['level'], title: string, body: string) => {
    counterRef.current += 1
    const id = `toast-${Date.now()}-${counterRef.current}`
    const toast: ToastMessage = { id, level, title, body, timestamp: new Date() }
    setToasts(prev => [...prev.slice(-4), toast]) // Keep max 5 toasts
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  return { toasts, addToast, dismissToast }
}

export default function ToastContainer({ toasts, onDismiss }: ToastProps) {
  if (toasts.length === 0) return null

  return (
    <div
      style={{
        position: 'fixed',
        top: 52,
        right: 12,
        zIndex: 9000,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        maxWidth: 320,
        pointerEvents: 'none',
      }}
    >
      {toasts.map((toast, idx) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} index={idx} />
      ))}
    </div>
  )
}

function ToastItem({ toast, onDismiss, index }: { toast: ToastMessage; onDismiss: (id: string) => void; index: number }) {
  const [visible, setVisible] = useState(false)
  const cfg = LEVEL_CONFIG[toast.level]

  // Per-toast auto-dismiss timer — independent of other toasts
  useEffect(() => {
    const delay = toast.level === 'critical' ? 8000 : toast.level === 'warning' ? 5000 : 3500
    const timer = setTimeout(() => onDismiss(toast.id), delay)
    return () => clearTimeout(timer)
  }, [toast.id, toast.level, onDismiss])

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 50 + index * 60)
    return () => clearTimeout(t)
  }, [index])

  const timeStr = toast.timestamp.toISOString().slice(11, 19)

  return (
    <div
      style={{
        background: `linear-gradient(135deg, rgba(4,6,4,0.97), ${cfg.bg})`,
        border: `1px solid ${cfg.border}`,
        padding: '10px 14px',
        position: 'relative',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateX(0)' : 'translateX(40px)',
        transition: 'all 0.35s cubic-bezier(0.16,1,0.3,1)',
        pointerEvents: 'auto',
        boxShadow: `0 0 20px ${cfg.glow}, inset 0 0 30px ${cfg.glow}`,
        backdropFilter: 'blur(12px)',
      }}
    >
      {/* Corner accents */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: 6, height: 6, borderLeft: `1px solid ${cfg.color}`, borderTop: `1px solid ${cfg.color}` }} />
      <div style={{ position: 'absolute', bottom: 0, right: 0, width: 6, height: 6, borderRight: `1px solid ${cfg.color}`, borderBottom: `1px solid ${cfg.color}` }} />

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div
            className={toast.level === 'critical' ? 'at-hostile' : undefined}
            style={{
              fontSize: 7,
              fontWeight: 700,
              letterSpacing: '0.2em',
              color: cfg.color,
              padding: '1px 5px',
              border: `1px solid ${cfg.border}`,
              background: cfg.bg,
            }}
          >
            {cfg.icon}
          </div>
          <span style={{ fontSize: 9.5, fontWeight: 700, color: cfg.color, letterSpacing: '0.05em' }}>
            {toast.title}
          </span>
        </div>
        <button
          onClick={() => onDismiss(toast.id)}
          style={{
            background: 'none',
            border: 'none',
            color: 'rgba(0,255,65,0.3)',
            fontSize: 10,
            cursor: 'pointer',
            fontFamily: 'inherit',
            padding: '0 2px',
          }}
        >
          X
        </button>
      </div>

      {/* Body */}
      <div style={{ fontSize: 8, color: 'rgba(223,254,221,0.7)', letterSpacing: '0.04em', lineHeight: 1.4, marginBottom: 4 }}>
        {toast.body}
      </div>

      {/* Timestamp */}
      <div style={{ fontSize: 7, color: 'rgba(0,255,65,0.2)', letterSpacing: '0.15em', textAlign: 'right' }}>
        {timeStr}Z
      </div>

      {/* Progress bar for auto-dismiss */}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 1 }}>
        <div
          style={{
            height: '100%',
            background: cfg.color,
            opacity: 0.4,
            animation: `toast-progress ${toast.level === 'critical' ? '8s' : toast.level === 'warning' ? '5s' : '3.5s'} linear forwards`,
          }}
        />
      </div>
    </div>
  )
}
