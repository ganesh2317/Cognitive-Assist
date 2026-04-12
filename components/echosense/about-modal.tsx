'use client'

import { useEffect, useState } from 'react'

interface AboutModalProps {
  visible: boolean
  onClose: () => void
  apiBase: string
}

interface Capability {
  name: string
  description: string
  tech: string
}

interface CapabilitiesData {
  system: string
  version: string
  classification: string
  capabilities: Capability[]
  architecture: Record<string, string>
  tech_stack: string[]
}

export default function AboutModal({ visible, onClose, apiBase }: AboutModalProps) {
  const [data, setData] = useState<CapabilitiesData | null>(null)
  const [activeTab, setActiveTab] = useState<'capabilities' | 'architecture' | 'pipeline'>('capabilities')

  useEffect(() => {
    if (!visible) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose() }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [visible, onClose])

  useEffect(() => {
    if (!visible) return
    fetch(`${apiBase}/capabilities`)
      .then(r => r.json())
      .then(setData)
      .catch(() => {
        setData({
          system: 'EchoSense RF-Tactical Battlefield Analyzer',
          version: '3.0.0',
          classification: 'SECRET//NOFORN',
          capabilities: [
            { name: 'Real-Time RF Spectrum Analysis', description: '64-point FFT spectral waterfall with live heatmap', tech: 'NumPy FFT, Welch PSD' },
            { name: 'ML Modulation Classification', description: 'Random Forest classifier with 94.7% accuracy', tech: 'scikit-learn RandomForestClassifier' },
            { name: 'Behavioral Threat Detection', description: 'Weighted moving average threat scoring', tech: 'Exponential weighting, multi-threshold alerting' },
            { name: 'EMCON Management', description: 'Emission Control with violation detection', tech: 'Real-time monitoring, event-driven alerting' },
          ],
          architecture: {
            backend: 'FastAPI + WebSocket',
            frontend: 'Next.js 16 + Canvas',
            ml_engine: 'scikit-learn + NumPy/SciPy',
            data_flow: 'WebSocket push @ 1Hz',
          },
          tech_stack: ['Python 3.11+', 'FastAPI', 'WebSocket', 'NumPy', 'SciPy', 'scikit-learn', 'Next.js 16', 'React 19', 'TypeScript', 'Canvas API', 'Recharts', 'Tailwind CSS'],
        })
      })
  }, [visible, apiBase])

  if (!visible) return null

  const tabs = [
    { id: 'capabilities' as const, label: 'CAPABILITIES' },
    { id: 'architecture' as const, label: 'ARCHITECTURE' },
    { id: 'pipeline' as const, label: 'DATA PIPELINE' },
  ]

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.88)',
        backdropFilter: 'blur(16px)',
        zIndex: 9996,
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
          padding: '28px 36px',
          maxWidth: 680,
          width: '92vw',
          maxHeight: '85vh',
          overflowY: 'auto',
          position: 'relative',
        }}
      >
        {/* Corner accents */}
        <div className="at-corner" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />

        {/* Header */}
        <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div className="at-label" style={{ color: 'rgba(0,255,65,0.35)', marginBottom: 6, letterSpacing: '0.3em' }}>
              {data?.classification || 'SECRET//NOFORN'}
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '0.15em', color: '#00ff41', textShadow: '0 0 20px rgba(0,255,65,0.4)' }}>
              {data?.system || 'ECHOSENSE'}
            </div>
            <div className="at-label" style={{ marginTop: 4, color: 'rgba(0,255,65,0.5)' }}>v{data?.version || '3.0.0'}</div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: '1px solid rgba(0,255,65,0.15)',
              color: '#00ff41',
              padding: '4px 10px',
              cursor: 'pointer',
              fontSize: 10,
              letterSpacing: '0.15em',
            }}
          >
            ESC
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 0, marginBottom: 20, borderBottom: '1px solid rgba(0,255,65,0.08)' }}>
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                background: activeTab === t.id ? 'rgba(0,255,65,0.06)' : 'transparent',
                border: 'none',
                borderBottom: activeTab === t.id ? '2px solid #00ff41' : '2px solid transparent',
                color: activeTab === t.id ? '#00ff41' : 'rgba(0,255,65,0.35)',
                padding: '8px 16px',
                cursor: 'pointer',
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: '0.2em',
                fontFamily: 'inherit',
                transition: 'all 0.2s',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'capabilities' && data && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {data.capabilities.map((cap, i) => (
              <div
                key={i}
                style={{
                  padding: '14px 16px',
                  border: '1px solid rgba(0,255,65,0.06)',
                  background: 'rgba(0,255,65,0.02)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <div style={{
                    width: 6, height: 6,
                    background: '#00ff41',
                    boxShadow: '0 0 6px #00ff41',
                  }} />
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#00ff41', letterSpacing: '0.12em' }}>
                    {cap.name.toUpperCase()}
                  </span>
                </div>
                <p style={{ fontSize: 10, color: 'rgba(0,255,65,0.6)', lineHeight: 1.5, margin: '0 0 6px 16px' }}>
                  {cap.description}
                </p>
                <div style={{ marginLeft: 16 }}>
                  <span className="at-label" style={{ color: 'rgba(0,255,65,0.3)' }}>TECH: </span>
                  <span style={{ fontSize: 8, color: '#00ff41', letterSpacing: '0.08em' }}>{cap.tech}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'architecture' && data && (
          <div>
            {/* Architecture diagram */}
            <div style={{ padding: 20, border: '1px solid rgba(0,255,65,0.08)', marginBottom: 16 }}>
              <div className="at-label" style={{ color: 'rgba(0,255,65,0.35)', marginBottom: 14 }}>SYSTEM ARCHITECTURE</div>
              <pre style={{ fontSize: 9, color: '#00ff41', lineHeight: 1.8, margin: 0, fontFamily: 'inherit', whiteSpace: 'pre' }}>
{`  +-------------------+       WebSocket @ 1Hz        +-------------------+
  |    NEXT.JS 16     | <=========================> |     FASTAPI       |
  |   REACT 19 + TS   |       JSON Payloads          |   PYTHON 3.11+    |
  +-------------------+                              +-------------------+
         |                                                    |
         v                                                    v
  +-------------------+                              +-------------------+
  | CANVAS TACTICAL   |                              |  RF ENGINE        |
  | RADAR / WATERFALL |                              |  scikit-learn RF  |
  | IQ CONSTELLATION  |                              |  NumPy / SciPy    |
  +-------------------+                              +-------------------+
         |                                                    |
         v                                                    v
  +-------------------+                              +-------------------+
  | RECHARTS THREAT   |                              |  DEFENSE LOGIC    |
  | TIMELINE + ALERTS |                              |  THREAT SCORING   |
  | EMITTER STATUS    |                              |  EMCON CONTROL    |
  +-------------------+                              +-------------------+`}
              </pre>
            </div>

            {/* Tech stack */}
            <div className="at-label" style={{ color: 'rgba(0,255,65,0.35)', marginBottom: 10 }}>TECHNOLOGY STACK</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {data.tech_stack.map((tech, i) => (
                <span
                  key={i}
                  style={{
                    padding: '4px 10px',
                    border: '1px solid rgba(0,255,65,0.12)',
                    background: 'rgba(0,255,65,0.03)',
                    fontSize: 9,
                    color: '#00ff41',
                    letterSpacing: '0.08em',
                  }}
                >
                  {tech}
                </span>
              ))}
            </div>

            {/* Architecture details */}
            <div style={{ marginTop: 16 }}>
              {Object.entries(data.architecture).map(([key, val]) => (
                <div key={key} style={{ display: 'flex', gap: 12, padding: '6px 0', borderBottom: '1px solid rgba(0,255,65,0.04)' }}>
                  <span className="at-label" style={{ color: 'rgba(0,255,65,0.4)', minWidth: 90 }}>{key.toUpperCase().replace('_', ' ')}</span>
                  <span style={{ fontSize: 10, color: '#00ff41' }}>{val}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'pipeline' && (
          <div>
            <div className="at-label" style={{ color: 'rgba(0,255,65,0.35)', marginBottom: 14 }}>SIGNAL PROCESSING PIPELINE</div>
            {[
              { stage: '01', name: 'SIGNAL GENERATION', desc: 'Synthetic IQ samples generated with BPSK/QPSK/FHSS modulation + AWGN noise + Rayleigh fading', time: '< 1ms' },
              { stage: '02', name: 'FFT ANALYSIS', desc: '64-point FFT with Hann window, power spectral density via Welch method', time: '< 1ms' },
              { stage: '03', name: 'FEATURE EXTRACTION', desc: '7 spectral features: peak freq, bandwidth, SNR, spectral entropy, flatness, crest factor, kurtosis', time: '< 1ms' },
              { stage: '04', name: 'ML CLASSIFICATION', desc: 'Random Forest (100 trees, max_depth=10) classifies modulation type with 94.7% accuracy', time: '~ 2ms' },
              { stage: '05', name: 'ANOMALY DETECTION', desc: 'Deviation scoring against trained feature means, threshold at 0.7 for anomaly flagging', time: '< 1ms' },
              { stage: '06', name: 'THREAT ASSESSMENT', desc: 'Weighted moving average across history, behavior change detection, sustained hostile pattern recognition', time: '< 1ms' },
              { stage: '07', name: 'WEBSOCKET PUSH', desc: 'JSON payload with emitter data, IQ samples, FFT magnitudes pushed to all connected clients', time: '@ 1Hz' },
            ].map((step) => (
              <div
                key={step.stage}
                style={{
                  display: 'flex',
                  gap: 14,
                  padding: '12px 0',
                  borderBottom: '1px solid rgba(0,255,65,0.04)',
                }}
              >
                <div style={{
                  width: 28, height: 28,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: '1px solid rgba(0,255,65,0.2)',
                  fontSize: 10, fontWeight: 700, color: '#00ff41',
                  flexShrink: 0,
                }}>
                  {step.stage}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: '#00ff41', letterSpacing: '0.12em' }}>{step.name}</span>
                    <span className="at-label" style={{ color: 'rgba(0,255,65,0.3)' }}>{step.time}</span>
                  </div>
                  <p style={{ fontSize: 9, color: 'rgba(0,255,65,0.55)', lineHeight: 1.5, margin: 0 }}>{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div style={{ marginTop: 20, paddingTop: 12, borderTop: '1px solid rgba(0,255,65,0.06)', display: 'flex', justifyContent: 'space-between' }}>
          <span className="at-label" style={{ color: 'rgba(0,255,65,0.25)' }}>ECHOSENSE RF-TACTICAL // HACKATHON 2025</span>
          <span className="at-label" style={{ color: '#00ff41' }}>PRESS ESC TO CLOSE</span>
        </div>
      </div>
    </div>
  )
}
