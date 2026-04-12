'use client'

import { useEffect, useState } from 'react'

const DEMO_PHASES = [
  { start: 0, end: 15, label: 'PHASE 1 // BASELINE', description: 'Monitoring 2 friendly emitters — establishing baseline RF signatures', icon: '📡' },
  { start: 15, end: 30, label: 'PHASE 2 // UNKNOWN CONTACT', description: 'Unknown DSSS signal detected — ML classifier analyzing modulation pattern', icon: '🔍' },
  { start: 30, end: 50, label: 'PHASE 3 // THREAT ESCALATION', description: 'Hostile FHSS signal confirmed — behavioral threat scoring active', icon: '⚠️' },
  { start: 50, end: 60, label: 'PHASE 4 // SPOOFING DETECTED', description: 'Signal spoofing anomaly — spectral entropy analysis triggered', icon: '🎭' },
  { start: 60, end: 75, label: 'PHASE 5 // EMCON PROTOCOL', description: 'Emission Control activated — all units entering radio silence', icon: '🔇' },
  { start: 75, end: 90, label: 'PHASE 6 // BREACH & RECOVERY', description: 'EMCON violation detected from friendly unit — system recovery initiated', icon: '⚡' },
]

interface DemoNarrationProps {
  autoDemoActive: boolean
}

export default function DemoNarration({ autoDemoActive }: DemoNarrationProps) {
  const [elapsed, setElapsed] = useState(0)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!autoDemoActive) {
      setElapsed(0)
      setVisible(false)
      return
    }

    setVisible(true)
    setElapsed(0)

    const interval = setInterval(() => {
      setElapsed(prev => {
        if (prev >= 90) {
          clearInterval(interval)
          setTimeout(() => setVisible(false), 2000)
          return 90
        }
        return prev + 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [autoDemoActive])

  if (!visible) return null

  const currentPhase = DEMO_PHASES.find(p => elapsed >= p.start && elapsed < p.end)
    || DEMO_PHASES[DEMO_PHASES.length - 1]

  const phaseProgress = currentPhase
    ? ((elapsed - currentPhase.start) / (currentPhase.end - currentPhase.start)) * 100
    : 100

  const overallProgress = (elapsed / 90) * 100

  return (
    <div
      style={{
        position: 'fixed',
        top: 52,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 7000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4,
        pointerEvents: 'none',
      }}
    >
      {/* Phase label */}
      <div
        style={{
          background: 'rgba(4,6,4,0.92)',
          border: '1px solid rgba(0,255,65,0.2)',
          padding: '6px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          backdropFilter: 'blur(8px)',
        }}
      >
        <span style={{ fontSize: 10 }}>{currentPhase.icon}</span>
        <span style={{
          fontSize: 9,
          fontWeight: 700,
          letterSpacing: '0.2em',
          color: '#00ff41',
          textShadow: '0 0 12px rgba(0,255,65,0.4)',
        }}>
          {currentPhase.label}
        </span>
        <span style={{
          fontSize: 8,
          letterSpacing: '0.1em',
          color: 'rgba(0,255,65,0.4)',
        }}>
          {elapsed}s / 90s
        </span>
      </div>

      {/* Description */}
      <div
        style={{
          background: 'rgba(4,6,4,0.85)',
          border: '1px solid rgba(0,255,65,0.08)',
          padding: '4px 16px',
          maxWidth: 500,
        }}
      >
        <span style={{
          fontSize: 8.5,
          color: 'rgba(223,254,221,0.6)',
          letterSpacing: '0.06em',
        }}>
          {currentPhase.description}
        </span>
      </div>

      {/* Progress bars */}
      <div style={{ display: 'flex', gap: 3, width: 320 }}>
        {DEMO_PHASES.map((phase, i) => {
          const isCurrent = elapsed >= phase.start && elapsed < phase.end
          const isComplete = elapsed >= phase.end
          return (
            <div
              key={i}
              style={{
                flex: 1,
                height: 2,
                background: 'rgba(0,255,65,0.08)',
                overflow: 'hidden',
              }}
            >
              <div style={{
                height: '100%',
                width: isComplete ? '100%' : isCurrent ? `${phaseProgress}%` : '0%',
                background: isComplete ? 'rgba(0,255,65,0.5)' : '#00ff41',
                boxShadow: isCurrent ? '0 0 6px rgba(0,255,65,0.5)' : 'none',
                transition: 'width 1s linear',
              }} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
