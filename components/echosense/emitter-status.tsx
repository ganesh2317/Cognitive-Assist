'use client'

import type { Emitter } from '@/lib/echosense-store'

interface EmitterStatusProps {
  emitters: Emitter[]
  breachId?: string
  highlightedId?: string
}

function ThreatBar({ score }: { score: number }) {
  const color = score > 75 ? '#ff2020' : score > 40 ? '#ffcc00' : '#00ff41'
  const pct   = Math.round(score)
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ flex: 1, height: 2, background: 'rgba(0,255,65,0.07)', position: 'relative', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            width: `${pct}%`,
            background: color,
            boxShadow: `0 0 5px ${color}88`,
            transition: 'width 0.6s ease, background 0.4s ease',
          }}
        />
      </div>
      <span style={{ fontSize: 8.5, fontWeight: 700, color, minWidth: 28, textAlign: 'right' }}>{pct}%</span>
    </div>
  )
}

export default function EmitterStatus({ emitters, breachId, highlightedId }: EmitterStatusProps) {
  return (
    <div className="at-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      <div className="at-corner" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }} />

      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          borderBottom: '1px solid rgba(0,255,65,0.065)',
          flexShrink: 0,
        }}
      >
        <span className="at-label" style={{ color: '#00ff41', fontSize: 8.5, letterSpacing: '0.25em' }}>EMITTER STATUS</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {highlightedId && (
            <span style={{
              fontSize: 7, fontWeight: 700, letterSpacing: '0.18em',
              color: '#00ff41', padding: '1px 5px',
              border: '1px solid rgba(0,255,65,0.3)',
              background: 'rgba(0,255,65,0.05)',
            }}>
              {highlightedId} SELECTED
            </span>
          )}
          <span className="at-label">{emitters.length} TRACKED</span>
        </div>
      </div>

      {/* Column headers */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '62px 44px 50px 1fr',
          gap: 4,
          padding: '5px 12px',
          borderBottom: '1px solid rgba(0,255,65,0.04)',
          flexShrink: 0,
        }}
      >
        {['ID', 'TYPE', 'MOD', 'THREAT'].map(h => (
          <span key={h} className="at-label" style={{ fontSize: 7 }}>{h}</span>
        ))}
      </div>

      {/* Rows */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {emitters.map(em => {
          const isBreach     = em.id === breachId
          const isHighlighted = em.id === highlightedId
          const typeColor =
            isBreach           ? '#ff2020' :
            em.type === 'hostile' ? '#ff2020' :
            em.type === 'unknown' ? '#ffcc00' : '#00ff41'

          return (
            <div
              key={em.id}
              className="at-panel-hover"
              style={{
                display: 'grid',
                gridTemplateColumns: '62px 44px 50px 1fr',
                gap: 4,
                alignItems: 'center',
                padding: '6px 12px',
                borderBottom: '1px solid rgba(0,255,65,0.035)',
                background: isBreach
                  ? 'rgba(255,32,32,0.05)'
                  : isHighlighted
                  ? 'rgba(0,255,65,0.055)'
                  : em.type === 'hostile'
                  ? 'rgba(255,32,32,0.025)'
                  : 'transparent',
                outline: isHighlighted ? '1px solid rgba(0,255,65,0.25)' : 'none',
                outlineOffset: '-1px',
                transition: 'background 0.3s, outline 0.3s',
              }}
            >
              {/* ID */}
              <div>
                <div
                  className={isBreach ? 'breach-flash' : undefined}
                  style={{
                    fontSize: 8.5,
                    fontWeight: 700,
                    color: typeColor,
                    letterSpacing: '0.04em',
                    textShadow: isBreach ? '0 0 8px #ff2020' : 'none',
                  }}
                >
                  {em.id.slice(0, 7)}
                </div>
                {em.label && (
                  <div className="at-label" style={{ fontSize: 6.5, marginTop: 1 }}>{em.label}</div>
                )}
              </div>

              {/* Type badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                {em.type === 'hostile' ? (
                  <svg width={7} height={7} viewBox="0 0 7 7">
                    <polygon
                      points="3.5,0 7,7 0,7"
                      fill="none"
                      stroke="#ff2020"
                      strokeWidth={1.2}
                      className={isBreach ? 'breach-flash' : undefined}
                    />
                  </svg>
                ) : em.type === 'unknown' ? (
                  <div
                    className="at-dot-unknown"
                    style={{ width: 5, height: 5, background: '#ffcc00', flexShrink: 0 }}
                  />
                ) : (
                  <div
                    className="at-dot-pulse"
                    style={{ width: 5, height: 5, borderRadius: '50%', background: '#00ff41', boxShadow: '0 0 4px #00ff41', flexShrink: 0 }}
                  />
                )}
                <span style={{ fontSize: 7.5, fontWeight: 600, color: typeColor, letterSpacing: '0.08em' }}>
                  {isBreach ? 'BRCH' : em.type.slice(0, 4).toUpperCase()}
                </span>
              </div>

              {/* Modulation */}
              <span className="at-label" style={{ fontSize: 7, color: 'rgba(0,255,65,0.4)' }}>{em.modulation}</span>

              {/* Threat bar */}
              <ThreatBar score={em.threat_score} />
            </div>
          )
        })}

        {emitters.length === 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 60 }}>
            <span className="at-label">NO EMITTERS DETECTED</span>
          </div>
        )}
      </div>
    </div>
  )
}
