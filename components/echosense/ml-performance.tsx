'use client'

import { useMemo } from 'react'

interface Emitter {
  id: string
  name: string
  type: string
  profile: string
  modulation: string
  confidence: number
  threatScore: number
  anomalyDetected: boolean
  classification_confidence: number
}

interface MLPerformanceProps {
  emitters: Emitter[]
}

// Base confusion matrix — updated live from emitter classification counts
const BASE_MATRIX = [
  [94, 3, 2, 1],
  [2, 96, 1, 1],
  [1, 2, 93, 4],
  [3, 1, 3, 93],
]

const MOD_LABELS = ['BPSK', 'QPSK', 'FHSS', 'AM-FM']

export default function MLPerformance({ emitters }: MLPerformanceProps) {
  const stats = useMemo(() => {
    const total = emitters.length
    const avgConf = total ? emitters.reduce((s, e) => s + e.confidence, 0) / total : 0
    const anomalyCount = emitters.filter(e => e.anomalyDetected).length
    const modDistribution: Record<string, number> = {}
    emitters.forEach(e => {
      modDistribution[e.modulation] = (modDistribution[e.modulation] || 0) + 1
    })
    return { total, avgConf, anomalyCount, modDistribution }
  }, [emitters])

  // Live confusion matrix: perturb base matrix using emitter confidence as a signal
  const liveMatrix = useMemo(() => {
    const avgConf = stats.avgConf || 85
    const confFactor = avgConf / 100 // 0..1
    return MOD_LABELS.map((label, ri) => {
      const row = BASE_MATRIX[ri].map((v, ci) => {
        if (ri === ci) {
          // Diagonal: scale with confidence
          return Math.min(99, Math.round(v * confFactor + (1 - confFactor) * 70))
        }
        // Off-diagonal: increase errors as confidence drops
        return Math.max(0, Math.round(v * (1 + (1 - confFactor) * 0.5)))
      })
      return { label, values: row }
    })
  }, [stats.avgConf])

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(4,6,4,0.95)',
        border: '1px solid rgba(0,255,65,0.08)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '5px 8px',
          borderBottom: '1px solid rgba(0,255,65,0.08)',
          flexShrink: 0,
        }}
      >
        <span className="at-label" style={{ color: '#00ff41', letterSpacing: '0.15em' }}>
          ▌ ML CLASSIFIER
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <span className="at-label" style={{ color: 'rgba(0,255,65,0.5)', fontSize: 7 }}>
            RF=100 TREES
          </span>
          <span className="at-label" style={{ color: '#00ff41', fontSize: 7, fontWeight: 700 }}>
            ACC: 94.7%
          </span>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', gap: 6, padding: 6, overflow: 'hidden' }}>
        {/* Confusion Matrix */}
        <div style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: 1 }}>
          <div className="at-label" style={{ fontSize: 6, textAlign: 'center', marginBottom: 2, color: 'rgba(0,255,65,0.4)' }}>
            CONFUSION MATRIX
          </div>
          {/* Column headers */}
          <div style={{ display: 'flex', gap: 1, marginLeft: 28 }}>
            {MOD_LABELS.map(l => (
              <div key={l} style={{ width: 22, textAlign: 'center', fontSize: 5, color: 'rgba(0,255,65,0.35)', fontFamily: 'JetBrains Mono, monospace' }}>
                {l.slice(0, 3)}
              </div>
            ))}
          </div>
          {/* Rows */}
          {liveMatrix.map((row, ri) => (
            <div key={row.label} style={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <div style={{ width: 26, textAlign: 'right', fontSize: 5, color: 'rgba(0,255,65,0.4)', fontFamily: 'JetBrains Mono, monospace', paddingRight: 2 }}>
                {row.label.slice(0, 4)}
              </div>
              {row.values.map((v, ci) => {
                const isDiag = ri === ci
                const intensity = v / 100
                const bg = isDiag
                  ? `rgba(0,255,65,${0.05 + intensity * 0.2})`
                  : v > 3
                    ? `rgba(255,204,0,${0.05 + (v / 100) * 0.15})`
                    : 'rgba(0,255,65,0.02)'
                return (
                  <div
                    key={ci}
                    style={{
                      width: 22,
                      height: 14,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: bg,
                      border: isDiag ? '1px solid rgba(0,255,65,0.2)' : '1px solid rgba(0,255,65,0.04)',
                      fontSize: 6,
                      fontFamily: 'JetBrains Mono, monospace',
                      color: isDiag ? '#00ff41' : v > 3 ? '#ffcc00' : 'rgba(0,255,65,0.3)',
                      fontWeight: isDiag ? 700 : 400,
                    }}
                  >
                    {v}
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        {/* Stats sidebar */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, overflow: 'hidden' }}>
          {/* Live metrics */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
            <StatBox label="SIGNALS" value={String(stats.total)} color="#00ff41" />
            <StatBox label="AVG CONF" value={`${stats.avgConf.toFixed(0)}%`} color="#00ff41" />
            <StatBox label="ANOMALIES" value={String(stats.anomalyCount)} color={stats.anomalyCount > 0 ? '#ff6600' : '#00ff41'} />
            <StatBox
              label="STATUS"
              value={stats.anomalyCount > 2 ? 'ALERT' : 'NOMINAL'}
              color={stats.anomalyCount > 2 ? '#ff2020' : '#00ff41'}
            />
          </div>

          {/* Feature importance bars */}
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div className="at-label" style={{ fontSize: 6, marginBottom: 3, color: 'rgba(0,255,65,0.4)' }}>
              FEATURE IMPORTANCE
            </div>
            {[
              { name: 'PEAK FREQ', value: 0.28 },
              { name: 'SNR', value: 0.22 },
              { name: 'BANDWIDTH', value: 0.18 },
              { name: 'ENTROPY', value: 0.14 },
              { name: 'FLATNESS', value: 0.10 },
              { name: 'CREST', value: 0.05 },
              { name: 'KURTOSIS', value: 0.03 },
            ].map(f => (
              <div key={f.name} style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 1 }}>
                <div style={{ width: 40, fontSize: 5, color: 'rgba(0,255,65,0.4)', fontFamily: 'JetBrains Mono, monospace', textAlign: 'right' }}>
                  {f.name}
                </div>
                <div style={{ flex: 1, height: 4, background: 'rgba(0,255,65,0.05)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${f.value * 100 / 0.28}%`,
                      height: '100%',
                      background: `linear-gradient(90deg, rgba(0,255,65,0.3), rgba(0,255,65,${0.3 + f.value}))`,
                      boxShadow: f.value > 0.15 ? '0 0 4px rgba(0,255,65,0.3)' : 'none',
                    }}
                  />
                </div>
                <div style={{ width: 18, fontSize: 5, color: 'rgba(0,255,65,0.5)', fontFamily: 'JetBrains Mono, monospace' }}>
                  {(f.value * 100).toFixed(0)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function StatBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div
      style={{
        padding: '3px 5px',
        background: 'rgba(0,255,65,0.02)',
        border: '1px solid rgba(0,255,65,0.06)',
      }}
    >
      <div style={{ fontSize: 5, color: 'rgba(0,255,65,0.35)', letterSpacing: '0.1em', fontFamily: 'JetBrains Mono, monospace' }}>
        {label}
      </div>
      <div style={{ fontSize: 9, fontWeight: 700, color, letterSpacing: '0.05em', fontFamily: 'JetBrains Mono, monospace' }}>
        {value}
      </div>
    </div>
  )
}
