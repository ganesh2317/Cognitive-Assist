'use client'

import { useEffect, useState } from 'react'
import type { Emitter } from '@/lib/echosense-store'

interface ThreatIntelSummaryProps {
  emitters: Emitter[]
  threatLevel: number
  isEmconActive: boolean
}

const THREAT_LEVELS = [
  { min: 0, max: 25, label: 'NOMINAL', color: '#00ff41', description: 'No threats detected' },
  { min: 25, max: 50, label: 'ELEVATED', color: '#ffcc00', description: 'Unknown signals present' },
  { min: 50, max: 75, label: 'HIGH', color: '#ff6600', description: 'Hostile activity confirmed' },
  { min: 75, max: 100, label: 'CRITICAL', color: '#ff2020', description: 'Multiple active threats' },
]

export default function ThreatIntelSummary({ emitters, threatLevel, isEmconActive }: ThreatIntelSummaryProps) {
  const [animatedThreat, setAnimatedThreat] = useState(0)
  const [detectionCount, setDetectionCount] = useState(0)

  useEffect(() => {
    const step = () => {
      setAnimatedThreat(prev => {
        const diff = threatLevel - prev
        if (Math.abs(diff) < 0.5) return threatLevel
        return prev + diff * 0.1
      })
    }
    const interval = setInterval(step, 50)
    return () => clearInterval(interval)
  }, [threatLevel])

  useEffect(() => {
    setDetectionCount(prev => prev + 1)
  }, [emitters.length])

  const hostile = emitters.filter(e => e.type === 'hostile').length
  const unknown = emitters.filter(e => e.type === 'unknown').length
  const spoofed = emitters.filter(e => e.type === 'spoofed').length
  const friendly = emitters.filter(e => e.type === 'friendly').length

  const currentLevel = THREAT_LEVELS.find(l => animatedThreat >= l.min && animatedThreat < l.max) || THREAT_LEVELS[0]
  const threatAngle = (animatedThreat / 100) * 180

  return (
    <div className="at-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      <div className="at-corner" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }} />

      <div style={{ padding: '6px 10px', borderBottom: '1px solid rgba(0,255,65,0.065)', flexShrink: 0 }}>
        <span className="at-label" style={{ color: '#00ff41', fontSize: 7.5, letterSpacing: '0.25em' }}>THREAT INTELLIGENCE</span>
      </div>

      <div style={{ flex: 1, padding: '8px 10px', display: 'flex', gap: 10, overflow: 'hidden' }}>
        {/* Threat gauge */}
        <div style={{ width: 80, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <svg width={72} height={40} viewBox="0 0 72 40">
            {/* Background arc */}
            <path
              d="M 6 36 A 30 30 0 0 1 66 36"
              fill="none"
              stroke="rgba(0,255,65,0.08)"
              strokeWidth={4}
              strokeLinecap="round"
            />
            {/* Colored arc segments */}
            <path d="M 6 36 A 30 30 0 0 1 21 11" fill="none" stroke="rgba(0,255,65,0.3)" strokeWidth={4} strokeLinecap="round" />
            <path d="M 21 11 A 30 30 0 0 1 36 6" fill="none" stroke="rgba(255,204,0,0.3)" strokeWidth={4} strokeLinecap="round" />
            <path d="M 36 6 A 30 30 0 0 1 51 11" fill="none" stroke="rgba(255,102,0,0.3)" strokeWidth={4} strokeLinecap="round" />
            <path d="M 51 11 A 30 30 0 0 1 66 36" fill="none" stroke="rgba(255,32,32,0.3)" strokeWidth={4} strokeLinecap="round" />
            {/* Needle */}
            <line
              x1="36"
              y1="36"
              x2={36 + 24 * Math.cos(Math.PI - (threatAngle * Math.PI) / 180)}
              y2={36 - 24 * Math.sin(Math.PI - (threatAngle * Math.PI) / 180)}
              stroke={currentLevel.color}
              strokeWidth={1.5}
              strokeLinecap="round"
              style={{ filter: `drop-shadow(0 0 4px ${currentLevel.color}88)`, transition: 'all 0.3s ease' }}
            />
            {/* Center dot */}
            <circle cx="36" cy="36" r="2" fill={currentLevel.color} style={{ filter: `drop-shadow(0 0 3px ${currentLevel.color})` }} />
          </svg>
          <div style={{
            fontSize: 14,
            fontWeight: 700,
            color: currentLevel.color,
            textShadow: `0 0 12px ${currentLevel.color}55`,
            marginTop: 2,
            lineHeight: 1,
          }}>
            {Math.round(animatedThreat)}%
          </div>
          <div style={{
            fontSize: 6.5,
            fontWeight: 700,
            letterSpacing: '0.2em',
            color: currentLevel.color,
            marginTop: 2,
          }}>
            {currentLevel.label}
          </div>
        </div>

        {/* Stats grid */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4 }}>
          <IntelRow label="HOSTILE" value={hostile} color="#ff2020" total={emitters.length} />
          <IntelRow label="UNKNOWN" value={unknown} color="#ffcc00" total={emitters.length} />
          <IntelRow label="SPOOFED" value={spoofed} color="#ff6600" total={emitters.length} />
          <IntelRow label="FRIENDLY" value={friendly} color="#00ff41" total={emitters.length} />
          {isEmconActive && (
            <div style={{
              fontSize: 7,
              fontWeight: 700,
              color: '#ffcc00',
              letterSpacing: '0.15em',
              marginTop: 2,
              textShadow: '0 0 6px rgba(255,204,0,0.4)',
            }}>
              EMCON ACTIVE — PASSIVE MODE
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function IntelRow({ label, value, color, total }: { label: string; value: number; color: string; total: number }) {
  const pct = total > 0 ? (value / total) * 100 : 0
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 4, height: 4, background: color, flexShrink: 0, boxShadow: value > 0 ? `0 0 4px ${color}` : 'none' }} />
      <div style={{ fontSize: 7, letterSpacing: '0.15em', color: 'rgba(0,255,65,0.35)', width: 52, flexShrink: 0 }}>{label}</div>
      <div style={{ flex: 1, height: 3, background: 'rgba(0,255,65,0.06)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, opacity: 0.6, transition: 'width 0.5s ease' }} />
      </div>
      <div style={{ fontSize: 9, fontWeight: 700, color: value > 0 ? color : 'rgba(0,255,65,0.2)', width: 14, textAlign: 'right' }}>
        {value}
      </div>
    </div>
  )
}
