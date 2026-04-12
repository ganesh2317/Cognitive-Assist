'use client'

import { useCallback, useEffect, useState } from 'react'

const SLIDES = [
  {
    phase: 'PROBLEM',
    title: 'The Invisible Battlefield',
    body: [
      'Modern military operations depend on the RF spectrum.',
      'Adversaries exploit radio frequencies to jam, spoof, and intercept communications.',
      'Without real-time spectrum awareness, friendly forces are blind.',
    ],
    stat: '87%',
    statLabel: 'of modern attacks involve RF spectrum manipulation',
    accent: '#ffcc00',
  },
  {
    phase: 'SOLUTION',
    title: 'EchoSense // RF-TACTICAL',
    body: [
      'ML-powered signal intelligence platform for real-time RF threat detection.',
      'Classifies modulations (BPSK, QPSK, FHSS) with 94.7% accuracy.',
      'Detects spoofing, hostile patterns, and EMCON violations in real-time.',
    ],
    stat: '94.7%',
    statLabel: 'ML classification accuracy (Random Forest, 100 trees)',
    accent: '#00ff41',
  },
  {
    phase: 'ARCHITECTURE',
    title: 'Full-Stack Intelligence Pipeline',
    body: [
      'FastAPI backend streams processed signals via WebSocket at 1Hz.',
      'Random Forest classifier extracts 7 spectral features per signal.',
      'Next.js 16 + React 19 frontend renders 19 tactical panels in real-time.',
      'Canvas API powers 6 hardware-accelerated visualizations.',
    ],
    stat: '19',
    statLabel: 'real-time dashboard panels rendering simultaneously',
    accent: '#00b7ff',
  },
  {
    phase: 'ML PIPELINE',
    title: 'Intelligent Classification',
    body: [
      'Feature extraction: peak frequency, bandwidth, SNR, spectral entropy, flatness, crest factor, kurtosis.',
      'Anomaly detection via statistical thresholds (entropy + kurtosis).',
      'Behavioral threat scoring with weighted moving average over time.',
      'Signal spoofing detection through spectral fingerprint analysis.',
    ],
    stat: '7',
    statLabel: 'spectral features extracted per signal for classification',
    accent: '#ff6600',
  },
  {
    phase: 'LIVE DEMO',
    title: 'Watch It In Action',
    body: [
      'Press D to launch the 90-second automated demo sequence.',
      'Observe threat escalation, ML classification, and EMCON protocols.',
      'All 19 panels update in real-time with live signal data.',
      'Audio alerts trigger on hostile detection (880Hz warning, 1200Hz critical).',
    ],
    stat: '90s',
    statLabel: 'automated guided demo sequence for judges',
    accent: '#00ff41',
  },
  {
    phase: 'IMPACT',
    title: 'Real-World Applications',
    body: [
      'Military: Battlefield spectrum dominance and electronic warfare defense.',
      'Intelligence: SIGINT collection and automated report generation.',
      'Critical Infrastructure: Protect power grids and comms from RF attacks.',
      'Telecom: Detect unauthorized transmitters and spectrum violations.',
    ],
    stat: '$14.2B',
    statLabel: 'projected electronic warfare market by 2028',
    accent: '#00ff41',
  },
]

interface JudgeWalkthroughProps {
  visible: boolean
  onClose: () => void
  onStartDemo: () => void
}

export default function JudgeWalkthrough({ visible, onClose, onStartDemo }: JudgeWalkthroughProps) {
  const [currentSlide, setCurrentSlide] = useState(0)
  const [fadeIn, setFadeIn] = useState(true)

  const goTo = useCallback((idx: number) => {
    setFadeIn(false)
    setTimeout(() => {
      setCurrentSlide(idx)
      setFadeIn(true)
    }, 200)
  }, [])

  const next = useCallback(() => {
    if (currentSlide < SLIDES.length - 1) {
      goTo(currentSlide + 1)
    } else {
      onClose()
    }
  }, [currentSlide, goTo, onClose])

  const prev = useCallback(() => {
    if (currentSlide > 0) goTo(currentSlide - 1)
  }, [currentSlide, goTo])

  useEffect(() => {
    if (!visible) return
    setCurrentSlide(0)
    setFadeIn(true)
  }, [visible])

  useEffect(() => {
    if (!visible) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev() }
      else if (e.key === 'Escape') { e.preventDefault(); onClose() }
      else if (e.key === 'd' || e.key === 'D') { e.preventDefault(); onStartDemo(); onClose() }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [visible, next, prev, onClose, onStartDemo])

  if (!visible) return null

  const slide = SLIDES[currentSlide]
  const progress = ((currentSlide + 1) / SLIDES.length) * 100

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 8000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(2,3,2,0.88)',
        backdropFilter: 'blur(8px)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        style={{
          width: 720,
          maxWidth: '92vw',
          background: 'rgba(4,6,4,0.97)',
          border: `1px solid ${slide.accent}33`,
          position: 'relative',
          overflow: 'hidden',
          opacity: fadeIn ? 1 : 0,
          transform: fadeIn ? 'translateY(0)' : 'translateY(8px)',
          transition: 'all 0.25s cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        {/* Corner accents */}
        <div style={{ position: 'absolute', top: 0, left: 0, width: 12, height: 12, borderLeft: `2px solid ${slide.accent}`, borderTop: `2px solid ${slide.accent}` }} />
        <div style={{ position: 'absolute', top: 0, right: 0, width: 12, height: 12, borderRight: `2px solid ${slide.accent}`, borderTop: `2px solid ${slide.accent}` }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, width: 12, height: 12, borderLeft: `2px solid ${slide.accent}`, borderBottom: `2px solid ${slide.accent}` }} />
        <div style={{ position: 'absolute', bottom: 0, right: 0, width: 12, height: 12, borderRight: `2px solid ${slide.accent}`, borderBottom: `2px solid ${slide.accent}` }} />

        {/* Progress bar at top */}
        <div style={{ height: 2, background: 'rgba(0,255,65,0.1)' }}>
          <div style={{ height: '100%', width: `${progress}%`, background: slide.accent, transition: 'width 0.3s ease', boxShadow: `0 0 10px ${slide.accent}66` }} />
        </div>

        {/* Phase indicator */}
        <div style={{ padding: '20px 32px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 8, letterSpacing: '0.3em', color: slide.accent, fontWeight: 700 }}>
              {slide.phase}
            </span>
            <span style={{ fontSize: 7, letterSpacing: '0.2em', color: 'rgba(0,255,65,0.25)' }}>
              {currentSlide + 1} / {SLIDES.length}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            {SLIDES.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                style={{
                  width: i === currentSlide ? 20 : 8,
                  height: 3,
                  background: i === currentSlide ? slide.accent : 'rgba(0,255,65,0.15)',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              />
            ))}
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: '24px 32px 16px' }}>
          <h2 style={{
            fontSize: 28,
            fontWeight: 700,
            color: '#dffedd',
            letterSpacing: '-0.02em',
            marginBottom: 20,
            lineHeight: 1.1,
            textShadow: `0 0 30px ${slide.accent}22`,
          }}>
            {slide.title}
          </h2>

          <div style={{ display: 'flex', gap: 32 }}>
            {/* Body text */}
            <div style={{ flex: 1 }}>
              {slide.body.map((line, i) => (
                <div
                  key={i}
                  style={{
                    fontSize: 11.5,
                    color: 'rgba(223,254,221,0.7)',
                    marginBottom: 12,
                    lineHeight: 1.6,
                    paddingLeft: 12,
                    borderLeft: `1px solid ${slide.accent}33`,
                  }}
                >
                  {line}
                </div>
              ))}
            </div>

            {/* Stat block */}
            <div style={{
              width: 160,
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
              background: `${slide.accent}08`,
              border: `1px solid ${slide.accent}22`,
            }}>
              <div style={{
                fontSize: 42,
                fontWeight: 700,
                color: slide.accent,
                textShadow: `0 0 30px ${slide.accent}55`,
                lineHeight: 1,
                marginBottom: 8,
              }}>
                {slide.stat}
              </div>
              <div style={{
                fontSize: 8,
                color: `${slide.accent}99`,
                textAlign: 'center',
                letterSpacing: '0.08em',
                lineHeight: 1.4,
                textTransform: 'uppercase',
              }}>
                {slide.statLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div style={{
          padding: '12px 32px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: '1px solid rgba(0,255,65,0.06)',
          marginTop: 8,
        }}>
          <div style={{ fontSize: 7, color: 'rgba(0,255,65,0.25)', letterSpacing: '0.15em' }}>
            ARROW KEYS TO NAVIGATE &middot; ESC TO CLOSE &middot; D TO START DEMO
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={prev}
              disabled={currentSlide === 0}
              style={{
                padding: '6px 16px',
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: '0.15em',
                color: currentSlide === 0 ? 'rgba(0,255,65,0.15)' : '#00ff41',
                background: 'rgba(0,255,65,0.04)',
                border: `1px solid ${currentSlide === 0 ? 'rgba(0,255,65,0.06)' : 'rgba(0,255,65,0.2)'}`,
                cursor: currentSlide === 0 ? 'default' : 'pointer',
                fontFamily: 'inherit',
                transition: 'all 0.2s',
              }}
            >
              PREV
            </button>
            <button
              onClick={next}
              style={{
                padding: '6px 16px',
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: '0.15em',
                color: '#040604',
                background: slide.accent,
                border: `1px solid ${slide.accent}`,
                cursor: 'pointer',
                fontFamily: 'inherit',
                boxShadow: `0 0 12px ${slide.accent}44`,
                transition: 'all 0.2s',
              }}
            >
              {currentSlide === SLIDES.length - 1 ? 'CLOSE' : 'NEXT'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
