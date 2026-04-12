'use client'

import { useEffect, useState } from 'react'

interface MissionTimerProps {
  autoDemoActive: boolean
  isEmconActive: boolean
  threatLevel: number
}

const PHASES = [
  { name: 'RECON', duration: 20, color: '#00ff41' },
  { name: 'CLASSIFY', duration: 20, color: '#00ff41' },
  { name: 'ESCALATE', duration: 20, color: '#ffcc00' },
  { name: 'SPOOF DET', duration: 15, color: '#ff6600' },
  { name: 'EMCON', duration: 10, color: '#ff2020' },
  { name: 'RECOVERY', duration: 5, color: '#00ff41' },
]

export default function MissionTimer({ autoDemoActive, isEmconActive, threatLevel }: MissionTimerProps) {
  const [elapsed, setElapsed] = useState(0)
  const [startTime, setStartTime] = useState<number | null>(null)

  useEffect(() => {
    if (autoDemoActive && !startTime) {
      setStartTime(Date.now())
      setElapsed(0)
    } else if (!autoDemoActive) {
      setStartTime(null)
      setElapsed(0)
    }
  }, [autoDemoActive, startTime])

  useEffect(() => {
    if (!autoDemoActive || !startTime) return
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000))
    }, 250)
    return () => clearInterval(interval)
  }, [autoDemoActive, startTime])

  // Calculate current phase
  let phaseIdx = 0
  let phaseElapsed = elapsed
  let totalDuration = 0
  for (let i = 0; i < PHASES.length; i++) {
    totalDuration += PHASES[i].duration
    if (phaseElapsed < PHASES[i].duration) {
      phaseIdx = i
      break
    }
    phaseElapsed -= PHASES[i].duration
    if (i === PHASES.length - 1) phaseIdx = PHASES.length - 1
  }

  const totalMission = PHASES.reduce((s, p) => s + p.duration, 0)
  const overallProgress = Math.min(1, elapsed / totalMission)

  const fmtTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  }

  const statusColor = threatLevel > 75 ? '#ff2020' : threatLevel > 40 ? '#ffcc00' : '#00ff41'

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(4,6,4,0.95)',
        border: '1px solid rgba(0,255,65,0.08)',
        overflow: 'hidden',
        padding: '5px 8px',
      }}
    >
      {/* Top row: timer + status */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div>
          <div className="at-label" style={{ color: 'rgba(0,255,65,0.4)', fontSize: 6, marginBottom: 1 }}>MISSION ELAPSED</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: statusColor, fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.05em' }}>
            {fmtTime(elapsed)}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="at-label" style={{ color: 'rgba(0,255,65,0.4)', fontSize: 6, marginBottom: 1 }}>THREAT</div>
          <div
            style={{ fontSize: 14, fontWeight: 700, color: statusColor, fontFamily: 'JetBrains Mono, monospace' }}
            className={threatLevel > 75 ? 'at-hostile' : undefined}
          >
            {threatLevel}%
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="at-label" style={{ color: 'rgba(0,255,65,0.4)', fontSize: 6, marginBottom: 1 }}>STATUS</div>
          <div style={{ fontSize: 8, fontWeight: 700, color: isEmconActive ? '#00bfff' : autoDemoActive ? '#00ff41' : 'rgba(0,255,65,0.3)', letterSpacing: '0.08em', fontFamily: 'JetBrains Mono, monospace' }}>
            {isEmconActive ? 'EMCON' : autoDemoActive ? 'ACTIVE' : 'STANDBY'}
          </div>
        </div>
      </div>

      {/* Phase timeline */}
      <div style={{ display: 'flex', gap: 1, marginBottom: 3 }}>
        {PHASES.map((phase, i) => {
          const widthPct = (phase.duration / totalMission) * 100
          const isActive = autoDemoActive && i === phaseIdx
          const isCompleted = autoDemoActive && i < phaseIdx
          return (
            <div
              key={phase.name}
              style={{
                width: `${widthPct}%`,
                height: 12,
                background: isCompleted
                  ? `rgba(0,255,65,0.12)`
                  : isActive
                    ? `linear-gradient(90deg, ${phase.color}22, ${phase.color}08)`
                    : 'rgba(0,255,65,0.02)',
                border: `1px solid ${isActive ? phase.color + '55' : 'rgba(0,255,65,0.06)'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <span style={{ fontSize: 5, color: isActive ? phase.color : isCompleted ? '#00ff41' : 'rgba(0,255,65,0.25)', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.05em', fontWeight: isActive ? 700 : 400 }}>
                {phase.name}
              </span>
              {/* Progress fill within active phase */}
              {isActive && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${(phaseElapsed / phase.duration) * 100}%`,
                    background: `${phase.color}15`,
                    transition: 'width 0.25s linear',
                  }}
                />
              )}
            </div>
          )
        })}
      </div>

      {/* Overall progress */}
      <div style={{ height: 2, background: 'rgba(0,255,65,0.05)', overflow: 'hidden' }}>
        <div
          style={{
            height: '100%',
            width: `${overallProgress * 100}%`,
            background: `linear-gradient(90deg, #00ff41, ${statusColor})`,
            boxShadow: `0 0 6px ${statusColor}44`,
            transition: 'width 0.25s linear',
          }}
        />
      </div>
    </div>
  )
}
