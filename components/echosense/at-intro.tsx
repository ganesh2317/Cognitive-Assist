'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const BOOT_LINES = [
  '> ECHOSENSE RF-TACTICAL v3.0.0',
  '> INITIALIZING RF MODULES...',
  '> SPECTRUM ANALYZER: ONLINE [64-pt FFT + 32-bin ANALYZER]',
  '> TACTICAL RADAR: ONLINE [400MHz-4.0GHz SWEEP]',
  '> ML CLASSIFIER: ONLINE [RF=100 trees, 7 features, acc=94.7%]',
  '> THREAT ENGINE: ONLINE [BEHAVIORAL + ANOMALY + HEATMAP]',
  '> EMCON SUBSYSTEM: STANDBY [BREACH DETECTION ARMED]',
  '> GEOLOCATION: ONLINE [MULTI-STATION TRIANGULATION]',
  '> NETWORK TOPOLOGY: ONLINE [REAL-TIME GRAPH]',
  '> SIGINT REPORT ENGINE: READY',
  '> THREAT INTEL GAUGE: CALIBRATED',
  '> LOADING BATTLEFIELD DATA...',
  '> ALL SYSTEMS NOMINAL — PRESS J FOR JUDGE WALKTHROUGH',
]

interface ATIntroProps {
  onComplete: () => void
}

export default function ATIntro({ onComplete }: ATIntroProps) {
  const [lines, setLines] = useState<string[]>([])
  const [progress, setProgress] = useState(0)
  const [done, setDone] = useState(false)
  const [fading, setFading] = useState(false)
  const skippedRef = useRef(false)

  const skipBoot = useCallback(() => {
    if (skippedRef.current) return
    skippedRef.current = true
    setLines(BOOT_LINES)
    setProgress(100)
    setDone(true)
    setFading(true)
    setTimeout(() => onComplete(), 400)
  }, [onComplete])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault()
        skipBoot()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [skipBoot])

  useEffect(() => {
    let lineIdx = 0

    const addLine = () => {
      if (skippedRef.current) return
      if (lineIdx < BOOT_LINES.length) {
        setLines(prev => [...prev, BOOT_LINES[lineIdx]])
        lineIdx++
        setProgress(Math.round((lineIdx / BOOT_LINES.length) * 100))
        setTimeout(addLine, 180 + Math.random() * 120)
      } else {
        setTimeout(() => setDone(true), 300)
        setTimeout(() => setFading(true), 700)
        setTimeout(() => onComplete(), 1300)
      }
    }

    const t = setTimeout(addLine, 300)
    return () => clearTimeout(t)
  }, [onComplete])

  return (
    <div
      onClick={skipBoot}
      role="button"
      tabIndex={0}
      style={{
        position: 'fixed',
        inset: 0,
        background: '#040604',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: fading ? 0 : 1,
        transition: 'opacity 0.6s cubic-bezier(0.4,0,0.2,1)',
        cursor: 'pointer',
      }}
    >
      <div style={{ width: 480, maxWidth: '90vw' }}>
        {/* Logo */}
        <div style={{ marginBottom: 40 }}>
          <div
            className="at-label"
            style={{ color: 'rgba(0,255,65,0.35)', marginBottom: 6, letterSpacing: '0.4em' }}
          >
            BATTLEFIELD COMMUNICATION ANALYZER
          </div>
          <div
            style={{
              fontSize: 'clamp(28px,5vw,48px)',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: '#00ff41',
              textShadow: '0 0 40px rgba(0,255,65,0.4)',
              lineHeight: 1,
            }}
            className="at-breathe"
          >
            ECHOSENSE
          </div>
          <div
            style={{
              color: 'rgba(0,255,65,0.55)',
              marginTop: 8,
              letterSpacing: '0.12em',
              fontSize: 9,
              fontWeight: 600,
              fontFamily: 'JetBrains Mono, monospace',
            }}
          >
            AI-Powered RF Threat Detection
          </div>
          <div
            className="at-label"
            style={{ color: 'rgba(0,255,65,0.2)', marginTop: 6, letterSpacing: '0.2em', fontSize: 7 }}
          >
            ML-POWERED RF SPECTRUM ANALYSIS // SIGINT PLATFORM
          </div>
        </div>

        {/* Boot lines */}
        <div style={{ marginBottom: 32, minHeight: 160 }}>
          {lines.map((line, i) => (
            <div
              key={i}
              className="at-intro-line"
              style={{
                animationDelay: `${i * 0.02}s`,
                fontSize: 11,
                letterSpacing: '0.08em',
                color: i === lines.length - 1 ? '#dffedd' : 'rgba(0,255,65,0.45)',
                marginBottom: 6,
                fontFamily: 'JetBrains Mono, monospace',
              }}
            >
              {line}
              {i === lines.length - 1 && !done && (
                <span
                  className="blink"
                  style={{ display: 'inline-block', width: 7, height: 11, background: '#00ff41', marginLeft: 4, verticalAlign: 'middle' }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Skip hint */}
        {!done && lines.length > 0 && (
          <div
            style={{
              textAlign: 'center',
              marginBottom: 12,
              fontSize: 8,
              letterSpacing: '0.2em',
              color: 'rgba(0,255,65,0.3)',
              fontFamily: 'JetBrains Mono, monospace',
              animation: 'blink 1.5s ease-in-out infinite',
            }}
          >
            PRESS ENTER OR CLICK TO SKIP
          </div>
        )}

        {/* Progress bar */}
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: 6,
            }}
          >
            <span className="at-label">LOADING</span>
            <span className="at-label" style={{ color: '#00ff41' }}>{progress}%</span>
          </div>
          <div
            style={{
              height: 1,
              background: 'rgba(0,255,65,0.1)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: '#00ff41',
                width: `${progress}%`,
                boxShadow: '0 0 8px rgba(0,255,65,0.6)',
                transition: 'width 0.18s ease',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
