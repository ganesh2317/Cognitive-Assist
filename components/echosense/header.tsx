'use client'

import { useEffect, useState } from 'react'

interface HeaderProps {
  isEmconActive: boolean
  wsStatus: 'connected' | 'disconnected' | 'demo'
  threatLevel: number
  injectedHostile: boolean
  onPitchMode?: () => void
}

function Dot({ color, pulse }: { color: string; pulse?: string }) {
  return (
    <div
      className={pulse}
      style={{
        width: 5,
        height: 5,
        borderRadius: '50%',
        background: color,
        boxShadow: `0 0 6px ${color}`,
        flexShrink: 0,
      }}
    />
  )
}

export default function EchoSenseHeader({ isEmconActive, wsStatus, threatLevel, injectedHostile, onPitchMode }: HeaderProps) {
  const [time, setTime] = useState('')
  const [uptime, setUptime] = useState(0)

  useEffect(() => {
    const tick = () => {
      setTime(new Date().toISOString().replace('T', ' ').slice(0, 19) + 'Z')
      setUptime(u => u + 1)
    }
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [])

  const fmt = (s: number) => {
    const h = String(Math.floor(s / 3600)).padStart(2, '0')
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
    const sec = String(s % 60).padStart(2, '0')
    return `${h}:${m}:${sec}`
  }

  const threatColor = threatLevel > 75 ? '#ff2020' : threatLevel > 40 ? '#ffcc00' : '#00ff41'

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'stretch',
        height: 44,
        borderBottom: `1px solid ${
          isEmconActive ? 'rgba(255,204,0,0.22)' :
          injectedHostile ? 'rgba(255,32,32,0.22)' :
          'rgba(0,255,65,0.08)'
        }`,
        background: 'rgba(4,6,4,0.97)',
        backdropFilter: 'blur(20px)',
        position: 'relative',
        flexShrink: 0,
        transition: 'border-color 0.5s',
      }}
    >
      {/* LEFT — wordmark */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '0 20px',
          borderRight: '1px solid rgba(0,255,65,0.07)',
        }}
      >
        <Dot
          color={injectedHostile ? '#ff2020' : isEmconActive ? '#ffcc00' : '#00ff41'}
          pulse={injectedHostile ? 'at-dot-hostile' : 'at-dot-pulse'}
        />
        <div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.25em',
              color: '#00ff41',
              textShadow: '0 0 14px rgba(0,255,65,0.5)',
              lineHeight: 1,
            }}
          >
            ECHOSENSE
          </div>
          <div className="at-label" style={{ marginTop: 2 }}>RF-TACTICAL v3.0</div>
        </div>
      </div>

      {/* CENTER — scrolling ticker of live stats */}
      <div
        style={{
          flex: 1,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          position: 'relative',
        }}
      >
        {/* fade edges */}
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 32, background: 'linear-gradient(to right, rgba(4,6,4,0.97), transparent)', zIndex: 1 }} />
        <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 32, background: 'linear-gradient(to left, rgba(4,6,4,0.97), transparent)', zIndex: 1 }} />

        <div className="at-ticker-track" style={{ gap: '4rem', fontSize: 9, letterSpacing: '0.22em', color: 'rgba(0,255,65,0.35)' }}>
          {[...Array(2)].map((_, ri) => (
            <div key={ri} style={{ display: 'inline-flex', gap: '4rem', alignItems: 'center' }}>
              <Ticker label="UPTIME"      value={fmt(uptime)}         color="#00ff41" />
              <Ticker label="TIMESTAMP"   value={time}                color="rgba(0,255,65,0.45)" />
              <Ticker label="THREAT LVL"  value={`${Math.round(threatLevel)}%`} color={threatColor} />
              <Ticker label="SCAN RANGE"  value="400MHz – 4.0GHz"    color="rgba(0,255,65,0.35)" />
              <Ticker label="FFT BINS"    value="64-POINT"            color="rgba(0,255,65,0.35)" />
              <Ticker label="EMCON"       value={isEmconActive ? 'ACTIVE' : 'PASSIVE'} color={isEmconActive ? '#ffcc00' : 'rgba(0,255,65,0.28)'} />
              <Ticker label="LINK"        value={wsStatus.toUpperCase()} color={wsStatus === 'demo' ? '#ffcc00' : wsStatus === 'connected' ? '#00ff41' : '#ff2020'} />
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT — threat state badge */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '0 20px',
          borderLeft: '1px solid rgba(0,255,65,0.07)',
        }}
      >
        {/* Threat state pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            padding: '4px 10px',
            border: `1px solid ${threatColor}33`,
            background: `${threatColor}09`,
          }}
        >
          <div
            className={threatLevel > 75 ? 'at-dot-hostile' : 'at-dot-pulse'}
            style={{
              width: 5, height: 5, borderRadius: '50%',
              background: threatColor,
              boxShadow: `0 0 6px ${threatColor}`,
            }}
          />
          <span
            style={{
              fontSize: 9,
              fontWeight: 700,
              letterSpacing: '0.22em',
              color: threatColor,
            }}
          >
            {threatLevel > 75 ? 'RED' : threatLevel > 40 ? 'AMBER' : 'GREEN'}
          </span>
        </div>

        {/* EMCON badge */}
        {isEmconActive && (
          <div
            style={{
              fontSize: 8,
              fontWeight: 700,
              letterSpacing: '0.28em',
              color: '#ffcc00',
              textShadow: '0 0 10px rgba(255,204,0,0.6)',
            }}
            className="blink"
          >
            EMCON
          </div>
        )}

        {/* Pitch Mode button */}
        {onPitchMode && (
          <button
            onClick={onPitchMode}
            style={{
              padding: '4px 12px',
              background: 'rgba(0,183,255,0.08)',
              border: '1px solid rgba(0,183,255,0.35)',
              color: '#00b7ff',
              fontSize: 8,
              fontWeight: 700,
              letterSpacing: '0.2em',
              cursor: 'pointer',
              fontFamily: 'inherit',
              transition: 'all 0.2s',
              textShadow: '0 0 8px rgba(0,183,255,0.4)',
              boxShadow: '0 0 12px rgba(0,183,255,0.1)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(0,183,255,0.15)'
              e.currentTarget.style.boxShadow = '0 0 20px rgba(0,183,255,0.25)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(0,183,255,0.08)'
              e.currentTarget.style.boxShadow = '0 0 12px rgba(0,183,255,0.1)'
            }}
          >
            PITCH MODE
          </button>
        )}

        {/* Secure */}
        <div className="at-label" style={{ color: 'rgba(0,255,65,0.3)' }}>SECURE</div>
      </div>

      {/* EMCON/Hostile bottom border glow line */}
      <div
        style={{
          position: 'absolute',
          bottom: 0, left: 0, right: 0, height: 1,
          background: isEmconActive
            ? 'linear-gradient(90deg, transparent 0%, #ffcc00 50%, transparent 100%)'
            : injectedHostile
            ? 'linear-gradient(90deg, transparent 0%, #ff2020 50%, transparent 100%)'
            : 'none',
          boxShadow: isEmconActive
            ? '0 0 10px #ffcc00'
            : injectedHostile
            ? '0 0 10px #ff2020'
            : 'none',
          opacity: 0.6,
          transition: 'all 0.5s',
        }}
      />
    </header>
  )
}

function Ticker({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 7 }}>
      <span className="at-label">{label}</span>
      <span style={{ color, fontSize: 9, fontWeight: 600, letterSpacing: '0.1em' }}>{value}</span>
    </span>
  )
}
