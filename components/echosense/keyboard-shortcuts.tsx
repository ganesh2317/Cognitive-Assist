'use client'

import { useEffect } from 'react'

export interface ShortcutAction {
  key: string
  label: string
  description: string
  action: () => void
  color?: string
}

interface KeyboardShortcutsProps {
  shortcuts: ShortcutAction[]
  enabled: boolean
}

export function useKeyboardShortcuts({ shortcuts, enabled }: KeyboardShortcutsProps) {
  useEffect(() => {
    if (!enabled) return

    const handler = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      const shortcut = shortcuts.find(
        (s) => s.key.toLowerCase() === e.key.toLowerCase()
      )
      if (shortcut) {
        e.preventDefault()
        shortcut.action()
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [shortcuts, enabled])
}

interface ShortcutOverlayProps {
  visible: boolean
  onClose: () => void
  shortcuts: ShortcutAction[]
}

export default function ShortcutOverlay({ visible, onClose, shortcuts }: ShortcutOverlayProps) {
  useEffect(() => {
    if (!visible) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === '?') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [visible, onClose])

  if (!visible) return null

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.85)',
        backdropFilter: 'blur(12px)',
        zIndex: 9995,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        animation: 'at-reveal 0.3s cubic-bezier(0.16,1,0.3,1) both',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'rgba(4,6,4,0.98)',
          border: '1px solid rgba(0,255,65,0.15)',
          padding: '32px 40px',
          maxWidth: 520,
          width: '90vw',
          position: 'relative',
        }}
      >
        {/* Corner accents */}
        <div className="at-corner" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />

        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <div className="at-label" style={{ color: 'rgba(0,255,65,0.35)', marginBottom: 8, letterSpacing: '0.3em' }}>
            ECHOSENSE v3.0.0
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.15em', color: '#00ff41', textShadow: '0 0 20px rgba(0,255,65,0.4)' }}>
            KEYBOARD SHORTCUTS
          </div>
        </div>

        {/* Shortcuts grid */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {shortcuts.map((s) => (
            <div
              key={s.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderBottom: '1px solid rgba(0,255,65,0.04)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    width: 32,
                    height: 26,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: `1px solid ${s.color || '#00ff41'}44`,
                    background: `${s.color || '#00ff41'}0a`,
                    fontSize: 12,
                    fontWeight: 700,
                    color: s.color || '#00ff41',
                    letterSpacing: '0.05em',
                  }}
                >
                  {s.key.toUpperCase()}
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, color: s.color || '#00ff41', letterSpacing: '0.12em', marginBottom: 2 }}>
                    {s.label}
                  </div>
                  <div className="at-label" style={{ fontSize: 7 }}>{s.description}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="at-label" style={{ color: 'rgba(0,255,65,0.3)' }}>PRESS ? OR ESC TO CLOSE</span>
          <span className="at-label" style={{ color: '#00ff41' }}>JUDGE MODE ACTIVE</span>
        </div>
      </div>
    </div>
  )
}
