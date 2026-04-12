'use client'

import { useEffect, useState } from 'react'

interface ThreatBannerProps {
  threatLevel: number
  hostileCount: number
  unknownCount: number
  isEmconActive: boolean
  autoDemoActive: boolean
}

export default function ThreatBanner({
  threatLevel,
  hostileCount,
  unknownCount,
  isEmconActive,
  autoDemoActive,
}: ThreatBannerProps) {
  const [pulsePhase, setPulsePhase] = useState(0)

  useEffect(() => {
    if (threatLevel < 40) return
    const interval = setInterval(() => {
      setPulsePhase(p => (p + 1) % 100)
    }, 50)
    return () => clearInterval(interval)
  }, [threatLevel])

  // Determine threat state
  const isCritical = threatLevel > 75
  const isElevated = threatLevel > 40
  const isNormal = !isCritical && !isElevated

  if (isNormal && !isEmconActive && !autoDemoActive) return null

  const pulseOpacity = isCritical
    ? 0.6 + Math.sin(pulsePhase * 0.15) * 0.4
    : isElevated
    ? 0.4 + Math.sin(pulsePhase * 0.1) * 0.2
    : 1

  const bgColor = isCritical
    ? `rgba(255,32,32,${0.08 + Math.sin(pulsePhase * 0.15) * 0.04})`
    : isElevated
    ? `rgba(255,204,0,${0.06 + Math.sin(pulsePhase * 0.1) * 0.02})`
    : isEmconActive
    ? 'rgba(255,204,0,0.04)'
    : 'rgba(0,255,65,0.03)'

  const borderColor = isCritical
    ? `rgba(255,32,32,${0.3 + Math.sin(pulsePhase * 0.15) * 0.2})`
    : isElevated
    ? `rgba(255,204,0,${0.2 + Math.sin(pulsePhase * 0.1) * 0.1})`
    : isEmconActive
    ? 'rgba(255,204,0,0.15)'
    : 'rgba(0,255,65,0.08)'

  const textColor = isCritical ? '#ff2020' : isElevated ? '#ffcc00' : isEmconActive ? '#ffcc00' : '#00ff41'

  const statusText = isCritical
    ? 'THREAT LEVEL CRITICAL — MULTIPLE HOSTILE SIGNALS DETECTED'
    : isElevated
    ? 'ELEVATED THREAT — UNIDENTIFIED SIGNALS IN SPECTRUM'
    : isEmconActive
    ? 'EMISSION CONTROL ACTIVE — RADIO SILENCE ENFORCED'
    : autoDemoActive
    ? 'AUTOMATED DEMONSTRATION IN PROGRESS'
    : ''

  return (
    <div
      style={{
        height: 24,
        background: bgColor,
        borderBottom: `1px solid ${borderColor}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        flexShrink: 0,
        transition: 'all 0.3s',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Animated scan line */}
      {isCritical && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: `${(pulsePhase * 3) % 200 - 50}%`,
            width: '30%',
            height: '100%',
            background: 'linear-gradient(90deg, transparent, rgba(255,32,32,0.08), transparent)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Pulsing dot */}
      <div
        style={{
          width: 4,
          height: 4,
          borderRadius: '50%',
          background: textColor,
          boxShadow: `0 0 8px ${textColor}`,
          opacity: pulseOpacity,
        }}
      />

      {/* Status text */}
      <span
        className={isCritical ? 'at-hostile' : undefined}
        style={{
          fontSize: 7.5,
          fontWeight: 700,
          letterSpacing: '0.25em',
          color: textColor,
          textShadow: `0 0 10px ${textColor}44`,
          opacity: pulseOpacity,
        }}
      >
        {statusText}
      </span>

      {/* Counts */}
      {(hostileCount > 0 || unknownCount > 0) && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {hostileCount > 0 && (
            <span style={{ fontSize: 7, fontWeight: 700, letterSpacing: '0.15em', color: '#ff2020' }}>
              {hostileCount} HOSTILE
            </span>
          )}
          {unknownCount > 0 && (
            <span style={{ fontSize: 7, fontWeight: 700, letterSpacing: '0.15em', color: '#ffcc00' }}>
              {unknownCount} UNKNOWN
            </span>
          )}
        </div>
      )}

      {/* Demo badge */}
      {autoDemoActive && (
        <div
          className="blink"
          style={{
            position: 'absolute',
            right: 12,
            fontSize: 7,
            fontWeight: 700,
            letterSpacing: '0.2em',
            color: '#00ff41',
            padding: '1px 6px',
            border: '1px solid rgba(0,255,65,0.2)',
          }}
        >
          DEMO
        </div>
      )}
    </div>
  )
}
