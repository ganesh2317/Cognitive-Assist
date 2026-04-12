'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { Alert } from '@/lib/echosense-store'
import { alertLevel } from '@/lib/echosense-store'

interface AlertConsoleProps {
  alerts: Alert[]
  isEmconActive: boolean
  onToggleEmcon: () => void
}

function TypewriterLine({ text }: { text: string }) {
  const [displayed, setDisplayed] = useState('')
  const [done, setDone]           = useState(false)

  useEffect(() => {
    setDisplayed('')
    setDone(false)
    let i = 0
    const t = setInterval(() => {
      i++
      setDisplayed(text.slice(0, i))
      if (i >= text.length) { clearInterval(t); setDone(true) }
    }, 16)
    return () => clearInterval(t)
  }, [text])

  return (
    <span>
      {displayed}
      {!done && (
        <span
          className="blink"
          style={{ display: 'inline-block', width: 6, height: 10, background: '#00ff41', marginLeft: 2, verticalAlign: 'middle' }}
        />
      )}
    </span>
  )
}

export default function AlertConsole({ alerts, isEmconActive, onToggleEmcon }: AlertConsoleProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [alerts])

  return (
    <div className="at-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      <div className="at-corner" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }} />

      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 14px',
          borderBottom: '1px solid rgba(0,255,65,0.065)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div
            className={alerts.some(a => a.level === 'critical') ? 'at-dot-hostile' : 'blink'}
            style={{
              width: 5, height: 5, borderRadius: '50%',
              background: alerts.some(a => a.level === 'critical') ? '#ff2020' : '#00ff41',
              boxShadow: `0 0 6px ${alerts.some(a => a.level === 'critical') ? '#ff2020' : '#00ff41'}`,
            }}
          />
          <span className="at-label" style={{ color: '#00ff41', fontSize: 8.5, letterSpacing: '0.25em' }}>SYSTEM LOG</span>
        </div>
        <span className="at-label">{alerts.length} EVENTS</span>
      </div>

      {/* EMCON toggle — AT style: large interactive row */}
      <div
        onClick={onToggleEmcon}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          borderBottom: '1px solid rgba(0,255,65,0.065)',
          background: isEmconActive ? 'rgba(255,204,0,0.04)' : 'transparent',
          cursor: 'none',
          transition: 'background 0.3s',
          flexShrink: 0,
        }}
        className="at-panel-hover"
      >
        <div>
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.2em',
              color: isEmconActive ? '#ffcc00' : 'rgba(0,255,65,0.4)',
              transition: 'color 0.3s',
              marginBottom: 2,
            }}
          >
            EMISSION CONTROL
          </div>
          <div className="at-label" style={{ fontSize: 7 }}>EMCON — TOGGLE RADIO SILENCE</div>
        </div>

        {/* AT-style binary toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="at-label" style={{ color: isEmconActive ? 'rgba(255,204,0,0.4)' : 'rgba(0,255,65,0.4)' }}>
            {isEmconActive ? 'ACTIVE' : 'PASSIVE'}
          </span>
          <div
            style={{
              width: 34, height: 18,
              border: `1px solid ${isEmconActive ? 'rgba(255,204,0,0.5)' : 'rgba(0,255,65,0.2)'}`,
              background: isEmconActive ? 'rgba(255,204,0,0.1)' : 'rgba(0,0,0,0.3)',
              position: 'relative',
              transition: 'all 0.25s',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 2, bottom: 2,
                width: 12,
                left: isEmconActive ? 18 : 2,
                background: isEmconActive ? '#ffcc00' : 'rgba(0,255,65,0.3)',
                boxShadow: isEmconActive ? '0 0 8px #ffcc00' : 'none',
                transition: 'all 0.25s',
              }}
            />
          </div>
        </div>
      </div>

      {/* EMCON active banner */}
      {isEmconActive && (
        <div
          style={{
            padding: '5px 14px',
            borderBottom: '1px solid rgba(255,204,0,0.15)',
            background: 'rgba(255,204,0,0.05)',
            flexShrink: 0,
          }}
        >
          <span
            className="blink"
            style={{ fontSize: 8, letterSpacing: '0.28em', color: '#ffcc00', fontWeight: 700 }}
          >
            — RADIO SILENCE IN EFFECT —
          </span>
        </div>
      )}

      {/* Log feed */}
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
        }}
      >
        {alerts.map((alert, i) => {
          const col = alertLevel(alert.level)
          const isLast = i === alerts.length - 1
          return (
            <div
              key={alert.id}
              className="at-alert-in"
              style={{
                display: 'flex',
                gap: 10,
                padding: '7px 14px',
                borderBottom: '1px solid rgba(0,255,65,0.04)',
                background: alert.level === 'critical' ? 'rgba(255,32,32,0.035)' : 'transparent',
                animationDelay: `${i * 0.03}s`,
              }}
            >
              {/* Level glyph */}
              <div
                style={{
                  width: 1,
                  alignSelf: 'stretch',
                  background: col,
                  flexShrink: 0,
                  opacity: 0.7,
                  boxShadow: `0 0 4px ${col}`,
                }}
              />

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                  <span
                    style={{
                      fontSize: 7.5,
                      fontWeight: 700,
                      letterSpacing: '0.2em',
                      color: col,
                    }}
                  >
                    {alert.level.toUpperCase()}
                  </span>
                  <span className="at-label" style={{ fontSize: 7 }} suppressHydrationWarning>
                    {alert.timestamp.toTimeString().slice(0, 8)}
                  </span>
                </div>
                <div
                  style={{
                    fontSize: 9,
                    lineHeight: 1.55,
                    color: alert.level === 'critical' ? '#ff2020' : alert.level === 'warning' ? '#ffcc00' : 'rgba(223,254,221,0.7)',
                    letterSpacing: '0.02em',
                  }}
                >
                  {isLast ? <TypewriterLine text={alert.message} /> : alert.message}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Status bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '5px 14px',
          borderTop: '1px solid rgba(0,255,65,0.065)',
          flexShrink: 0,
        }}
      >
        <span className="at-label">SYS LOG ACTIVE</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <div className="blink" style={{ width: 4, height: 4, borderRadius: '50%', background: '#00ff41' }} />
          <span className="at-label" style={{ color: '#00ff41' }}>REC</span>
        </div>
      </div>
    </div>
  )
}
