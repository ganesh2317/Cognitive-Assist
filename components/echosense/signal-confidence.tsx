'use client'

import type { Emitter } from '@/lib/echosense-store'

interface SignalConfidenceProps {
  emitters: Emitter[]
  selectedEmitter?: string
}

const PROFILE_COLORS: Record<string, string> = {
  Friendly: '#00ff41',
  Unknown: '#ffcc00',
  Hostile: '#ff2020',
  Spoofed: '#ff6600',
}

export default function SignalConfidence({ emitters, selectedEmitter }: SignalConfidenceProps) {
  const sorted = [...emitters].sort((a, b) => b.confidence - a.confidence)
  const topEmitters = sorted.slice(0, 8)

  // Calculate aggregate stats
  const avgConfidence = emitters.length
    ? Math.round(emitters.reduce((s, e) => s + e.confidence, 0) / emitters.length)
    : 0
  const avgThreat = emitters.length
    ? Math.round(emitters.reduce((s, e) => s + e.threatScore, 0) / emitters.length)
    : 0

  // Modulation distribution
  const modCounts: Record<string, number> = {}
  emitters.forEach((e) => {
    modCounts[e.modulation] = (modCounts[e.modulation] || 0) + 1
  })

  return (
    <div className="at-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '10px 14px 6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span className="at-label" style={{ color: 'rgba(0,255,65,0.35)', letterSpacing: '0.3em' }}>SIGINT</span>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: '#00ff41', marginTop: 2 }}>
            CLASSIFICATION
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="at-label" style={{ color: 'rgba(0,255,65,0.35)' }}>AVG CONF</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#00ff41', letterSpacing: '0.05em' }}>
            {avgConfidence}%
          </div>
        </div>
      </div>

      {/* Aggregate bars */}
      <div style={{ padding: '4px 14px 8px', display: 'flex', gap: 8 }}>
        <AggBar label="CONFIDENCE" value={avgConfidence} color="#00ff41" />
        <AggBar label="THREAT AVG" value={avgThreat} color={avgThreat > 50 ? '#ff2020' : avgThreat > 25 ? '#ffcc00' : '#00ff41'} />
      </div>

      {/* Modulation distribution */}
      <div style={{ padding: '0 14px 8px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {Object.entries(modCounts).map(([mod, count]) => (
          <div
            key={mod}
            style={{
              padding: '2px 8px',
              border: '1px solid rgba(0,255,65,0.1)',
              background: 'rgba(0,255,65,0.03)',
              fontSize: 8,
              letterSpacing: '0.1em',
              color: '#00ff41',
            }}
          >
            {mod}: {count}
          </div>
        ))}
      </div>

      {/* Per-emitter confidence bars */}
      <div style={{ flex: 1, overflow: 'auto', padding: '0 14px 8px' }}>
        {topEmitters.length === 0 && (
          <div style={{ textAlign: 'center', padding: 20 }}>
            <span className="at-label" style={{ color: 'rgba(0,255,65,0.2)' }}>NO EMITTERS TRACKED</span>
          </div>
        )}
        {topEmitters.map((em) => {
          const color = PROFILE_COLORS[em.profile] || '#00ff41'
          const isSelected = em.id === selectedEmitter
          return (
            <div
              key={em.id}
              style={{
                padding: '5px 0',
                borderBottom: '1px solid rgba(0,255,65,0.03)',
                opacity: isSelected ? 1 : 0.8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 5, height: 5, background: color, boxShadow: isSelected ? `0 0 6px ${color}` : 'none' }} />
                  <span style={{ fontSize: 8, fontWeight: 700, color, letterSpacing: '0.1em' }}>
                    {em.name}
                  </span>
                </div>
                <span style={{ fontSize: 8, color: 'rgba(0,255,65,0.4)', letterSpacing: '0.08em' }}>
                  {em.modulation}
                </span>
              </div>
              {/* Confidence bar */}
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span className="at-label" style={{ color: 'rgba(0,255,65,0.3)', minWidth: 28, fontSize: 7 }}>CONF</span>
                <div style={{ flex: 1, height: 4, background: 'rgba(0,255,65,0.06)', position: 'relative' }}>
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      height: '100%',
                      width: `${Math.min(em.confidence, 100)}%`,
                      background: `linear-gradient(90deg, ${color}60, ${color})`,
                      transition: 'width 0.5s ease',
                    }}
                  />
                </div>
                <span style={{ fontSize: 8, color, minWidth: 24, textAlign: 'right' }}>{Math.round(em.confidence)}%</span>
              </div>
              {/* Threat bar */}
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 2 }}>
                <span className="at-label" style={{ color: 'rgba(0,255,65,0.3)', minWidth: 28, fontSize: 7 }}>THRT</span>
                <div style={{ flex: 1, height: 4, background: 'rgba(0,255,65,0.06)', position: 'relative' }}>
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      height: '100%',
                      width: `${Math.min(em.threatScore, 100)}%`,
                      background: em.threatScore > 50
                        ? 'linear-gradient(90deg, #ff202060, #ff2020)'
                        : em.threatScore > 25
                          ? 'linear-gradient(90deg, #ffcc0060, #ffcc00)'
                          : 'linear-gradient(90deg, #00ff4160, #00ff41)',
                      transition: 'width 0.5s ease',
                    }}
                  />
                </div>
                <span style={{ fontSize: 8, color: em.threatScore > 50 ? '#ff2020' : em.threatScore > 25 ? '#ffcc00' : '#00ff41', minWidth: 24, textAlign: 'right' }}>
                  {Math.round(em.threatScore)}%
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function AggBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
        <span className="at-label" style={{ color: 'rgba(0,255,65,0.35)', fontSize: 7 }}>{label}</span>
        <span style={{ fontSize: 8, color, fontWeight: 700 }}>{value}%</span>
      </div>
      <div style={{ height: 3, background: 'rgba(0,255,65,0.06)' }}>
        <div style={{ height: '100%', width: `${value}%`, background: color, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  )
}
