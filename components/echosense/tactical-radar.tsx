'use client'

import { useEffect, useRef, useState } from 'react'
import type { Emitter } from '@/lib/echosense-store'

interface TacticalRadarProps {
  emitters: Emitter[]
  isEmconActive: boolean
  breachId?: string
}

export default function TacticalRadar({ emitters, isEmconActive, breachId }: TacticalRadarProps) {
  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const sweepRef     = useRef(0)
  const frameRef     = useRef(0)
  const emittersRef  = useRef<Emitter[]>(emitters)
  const breachIdRef  = useRef<string | undefined>(breachId)
  // Track previous emitter state to detect status changes and trigger pulses
  const prevEmittersRef = useRef<Map<string, string>>(new Map())
  // pulses: { id, startTime }
  const pulsesRef = useRef<Map<string, number>>(new Map())
  const [hovered, setHovered] = useState<Emitter | null>(null)
  const [hoverPos, setHoverPos] = useState({ x: 0, y: 0 })

  // Sync refs so the animation loop always sees latest props without restart
  useEffect(() => {
    // Detect type changes → trigger pulse
    emitters.forEach(em => {
      const prev = prevEmittersRef.current.get(em.id)
      if (prev !== undefined && prev !== em.type) {
        pulsesRef.current.set(em.id, performance.now())
      }
    })
    // Detect new emitters → pulse
    emitters.forEach(em => {
      if (!prevEmittersRef.current.has(em.id)) {
        pulsesRef.current.set(em.id, performance.now())
      }
    })
    // Update prev map
    const next = new Map<string, string>()
    emitters.forEach(em => next.set(em.id, em.type))
    prevEmittersRef.current = next

    emittersRef.current  = emitters
    breachIdRef.current  = breachId
  }, [emitters, breachId])

  // Single persistent animation loop — never restarts
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const S = canvas.width
    const CX = S / 2
    const CY = S / 2
    const R  = S / 2 - 10

    function draw() {
      if (!canvas || !ctx) return
      const now = performance.now()
      const currentEmitters = emittersRef.current
      const currentBreachId = breachIdRef.current
      ctx.clearRect(0, 0, S, S)

      // Background circle
      ctx.save()
      ctx.beginPath()
      ctx.arc(CX, CY, R, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(2,5,2,0.88)'
      ctx.fill()
      ctx.restore()

      // Concentric rings
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath()
        ctx.arc(CX, CY, (R * i) / 4, 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(0,255,65,0.09)'
        ctx.lineWidth = 0.75
        ctx.stroke()
        // Range label
        ctx.fillStyle = 'rgba(0,255,65,0.22)'
        ctx.font = '6.5px JetBrains Mono, monospace'
        ctx.textAlign = 'left'
        ctx.fillText(`${i * 25}km`, CX + 3, CY - (R * i) / 4 + 4)
      }

      // Cross-hairs
      ctx.strokeStyle = 'rgba(0,255,65,0.07)'
      ctx.lineWidth = 0.5
      ;[[CX, CY - R, CX, CY + R], [CX - R, CY, CX + R, CY]].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
      })
      // Diagonals
      ;[45, 135].forEach(deg => {
        const rad = deg * Math.PI / 180
        ctx.beginPath()
        ctx.moveTo(CX - Math.cos(rad) * R, CY - Math.sin(rad) * R)
        ctx.lineTo(CX + Math.cos(rad) * R, CY + Math.sin(rad) * R)
        ctx.stroke()
      })

      // Cardinals
      ctx.fillStyle = 'rgba(0,255,65,0.28)'
      ctx.font = '7px JetBrains Mono, monospace'
      ctx.textAlign = 'center'
      ctx.fillText('N', CX, CY - R + 9)
      ctx.fillText('S', CX, CY + R - 2)
      ctx.textAlign = 'left'
      ctx.fillText('E', CX + R - 8, CY + 3)
      ctx.fillText('W', CX - R + 2, CY + 3)

      // Sweep trail — gradient wedge
      const sa = sweepRef.current
      for (let i = 0; i < 70; i++) {
        const alpha = (i / 70) * 0.16
        const a0 = sa - (i * Math.PI) / 180
        ctx.beginPath()
        ctx.moveTo(CX, CY)
        ctx.arc(CX, CY, R, a0, a0 + Math.PI / 180)
        ctx.fillStyle = `rgba(0,255,65,${alpha})`
        ctx.fill()
      }

      // Sweep line
      ctx.beginPath()
      ctx.moveTo(CX, CY)
      ctx.lineTo(CX + Math.cos(sa) * R, CY + Math.sin(sa) * R)
      ctx.strokeStyle = '#00ff41'
      ctx.lineWidth = 1.5
      ctx.shadowBlur = 8
      ctx.shadowColor = '#00ff41'
      ctx.stroke()
      ctx.shadowBlur = 0

      // Emitters
      const t = now / 1000
      currentEmitters.forEach(em => {
        const rad = em.angle * Math.PI / 180
        const dist = em.distance * R
        const ex = CX + Math.cos(rad) * dist
        const ey = CY + Math.sin(rad) * dist
        const isBreach = em.id === currentBreachId

        // Status-change / new-emitter pulse ring
        const pulseStart = pulsesRef.current.get(em.id)
        if (pulseStart !== undefined) {
          const age = (now - pulseStart) / 1000  // seconds
          if (age < 1.8) {
            const progress = age / 1.8
            const pr = 8 + progress * 28
            const alpha = (1 - progress) * 0.7
            const col = em.type === 'hostile' ? `rgba(255,32,32,${alpha})`
              : em.type === 'unknown' ? `rgba(255,204,0,${alpha})`
              : `rgba(0,255,65,${alpha})`
            ctx.save()
            ctx.beginPath()
            ctx.arc(ex, ey, pr, 0, Math.PI * 2)
            ctx.strokeStyle = col
            ctx.lineWidth = 1.5
            ctx.stroke()
            ctx.restore()
          } else {
            pulsesRef.current.delete(em.id)
          }
        }

        ctx.save()
        ctx.translate(ex, ey)

        if (em.type === 'friendly') {
          const col = isBreach
            ? `rgba(255,32,32,${0.7 + Math.sin(t * 9) * 0.3})`
            : '#00ff41'

          // Outer halo
          ctx.beginPath()
          ctx.arc(0, 0, 7, 0, Math.PI * 2)
          ctx.fillStyle = isBreach ? 'rgba(255,32,32,0.1)' : 'rgba(0,255,65,0.08)'
          ctx.fill()

          // Circle
          ctx.beginPath()
          ctx.arc(0, 0, 4, 0, Math.PI * 2)
          ctx.strokeStyle = col
          ctx.lineWidth = 1.5
          ctx.shadowBlur = 10
          ctx.shadowColor = col
          ctx.stroke()
          ctx.shadowBlur = 0

          // Breach pulse ring
          if (isBreach) {
            const pr = 10 + Math.sin(t * 7) * 5
            ctx.beginPath()
            ctx.arc(0, 0, pr, 0, Math.PI * 2)
            ctx.strokeStyle = `rgba(255,32,32,${0.25 + Math.sin(t * 7) * 0.25})`
            ctx.lineWidth = 1
            ctx.stroke()
          }

        } else if (em.type === 'unknown') {
          // Flickering diamond
          const flick = (Math.sin(t * 6) > 0)
          if (flick) {
            ctx.rotate(Math.PI / 4)
            ctx.strokeRect(-4, -4, 8, 8)
            ctx.strokeStyle = '#ffcc00'
            ctx.lineWidth = 1.5
            ctx.shadowBlur = 8
            ctx.shadowColor = '#ffcc00'
            ctx.stroke()
            ctx.shadowBlur = 0
          }
        } else {
          // Hostile triangle — pulsing scale
          const sc = 1 + Math.sin(t * 5) * 0.22
          ctx.scale(sc, sc)
          ctx.beginPath()
          ctx.moveTo(0, -7)
          ctx.lineTo(6, 5)
          ctx.lineTo(-6, 5)
          ctx.closePath()
          ctx.fillStyle = 'rgba(255,32,32,0.15)'
          ctx.fill()
          ctx.strokeStyle = '#ff2020'
          ctx.lineWidth = 1.5
          ctx.shadowBlur = 12
          ctx.shadowColor = '#ff2020'
          ctx.stroke()
          ctx.shadowBlur = 0
        }

        ctx.restore()

        // Label
        ctx.fillStyle = isBreach ? '#ff2020'
          : em.type === 'hostile' ? '#ff2020'
          : em.type === 'unknown' ? '#ffcc00'
          : '#00ff41'
        ctx.font = `bold 6.5px JetBrains Mono, monospace`
        ctx.textAlign = 'left'
        ctx.fillText(isBreach ? '! BREACH' : (em.label ?? em.id.slice(-4)), ex + 9, ey - 2)
        ctx.font = '5.5px JetBrains Mono, monospace'
        ctx.fillStyle = em.type === 'hostile' ? 'rgba(255,32,32,0.45)' : em.type === 'unknown' ? 'rgba(255,204,0,0.45)' : 'rgba(0,255,65,0.28)'
        ctx.fillText(`${em.modulation}`, ex + 9, ey + 7)
      })

      // Clip circle
      ctx.save()
      ctx.globalCompositeOperation = 'destination-in'
      ctx.beginPath()
      ctx.arc(CX, CY, R, 0, Math.PI * 2)
      ctx.fillStyle = '#fff'
      ctx.fill()
      ctx.restore()

      sweepRef.current += 0.022
      if (sweepRef.current > Math.PI * 2) sweepRef.current = 0
      frameRef.current = requestAnimationFrame(draw)
    }

    frameRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frameRef.current)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // empty — loop never restarts; emitters/breachId fed via refs

  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const mx = ((e.clientX - rect.left) / rect.width) * canvas.width
    const my = ((e.clientY - rect.top) / rect.height) * canvas.height
    const CX = canvas.width / 2
    const CY = canvas.height / 2
    const R  = canvas.width / 2 - 10
    let found: Emitter | null = null
    emitters.forEach(em => {
      const rad = em.angle * Math.PI / 180
      const ex = CX + Math.cos(rad) * em.distance * R
      const ey = CY + Math.sin(rad) * em.distance * R
      if (Math.hypot(mx - ex, my - ey) < 16) found = em
    })
    setHovered(found)
    setHoverPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  const friendly = emitters.filter(e => e.type === 'friendly').length
  const unknown  = emitters.filter(e => e.type === 'unknown').length
  const hostile  = emitters.filter(e => e.type === 'hostile').length

  return (
    <div className="at-panel at-panel-hover" style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      <div className="at-corner" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid rgba(0,255,65,0.065)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div className="blink" style={{ width: 5, height: 5, borderRadius: '50%', background: '#00ff41', boxShadow: '0 0 5px #00ff41' }} />
          <span className="at-label" style={{ color: '#00ff41', fontSize: 8.5, letterSpacing: '0.25em' }}>TACTICAL RADAR</span>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <CountBadge n={friendly} color="#00ff41" label="FRN" />
          <CountBadge n={unknown}  color="#ffcc00" label="UNK" />
          <CountBadge n={hostile}  color="#ff2020" label="HOT" pulse={hostile > 0} />
        </div>
      </div>

      {/* Radar canvas */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8, position: 'relative', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          width={260}
          height={260}
          style={{ width: '100%', height: '100%', maxWidth: 260, maxHeight: 260 }}
          onMouseMove={onMouseMove}
          onMouseLeave={() => setHovered(null)}
        />

        {hovered && (
          <div
            style={{
              position: 'absolute',
              left: hoverPos.x + 12,
              top: hoverPos.y - 8,
              background: 'rgba(4,6,4,0.97)',
              border: `1px solid ${hovered.type === 'hostile' ? 'rgba(255,32,32,0.4)' : hovered.type === 'unknown' ? 'rgba(255,204,0,0.4)' : 'rgba(0,255,65,0.3)'}`,
              padding: '8px 11px',
              zIndex: 10,
              pointerEvents: 'none',
              minWidth: 120,
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 700, color: hovered.type === 'hostile' ? '#ff2020' : hovered.type === 'unknown' ? '#ffcc00' : '#00ff41', marginBottom: 6 }}>
              {hovered.id}
            </div>
            <Row label="TYPE" value={hovered.type.toUpperCase()} color={hovered.type === 'hostile' ? '#ff2020' : hovered.type === 'unknown' ? '#ffcc00' : '#00ff41'} />
            <Row label="MOD"  value={hovered.modulation} color="#dffedd" />
            <Row label="THREAT" value={`${Math.round(hovered.threat_score)}%`} color={hovered.threat_score > 75 ? '#ff2020' : '#ffcc00'} />
          </div>
        )}
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '6px 12px', borderTop: '1px solid rgba(0,255,65,0.065)', flexShrink: 0 }}>
        <LegendItem color="#00ff41" label="FRIENDLY" shape="circle" />
        <LegendItem color="#ffcc00" label="UNKNOWN"  shape="diamond" />
        <LegendItem color="#ff2020" label="HOSTILE"  shape="triangle" />
        {isEmconActive && <span className="blink" style={{ fontSize: 7.5, letterSpacing: '0.22em', color: '#ffcc00', fontWeight: 700, marginLeft: 'auto' }}>EMCON</span>}
      </div>
    </div>
  )
}

function CountBadge({ n, color, label, pulse }: { n: number; color: string; label: string; pulse?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
      <span
        className={pulse ? 'at-hostile' : undefined}
        style={{ fontSize: 13, fontWeight: 700, color, textShadow: `0 0 10px ${color}66`, letterSpacing: '-0.02em', lineHeight: 1 }}
      >
        {n}
      </span>
      <span className="at-label" style={{ fontSize: 7 }}>{label}</span>
    </div>
  )
}

function LegendItem({ color, label, shape }: { color: string; label: string; shape: 'circle' | 'diamond' | 'triangle' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      <svg width={9} height={9} viewBox="0 0 9 9">
        {shape === 'circle'   && <circle cx={4.5} cy={4.5} r={3.5} fill="none" stroke={color} strokeWidth={1.3} />}
        {shape === 'diamond'  && <rect x={1} y={1} width={7} height={7} fill="none" stroke={color} strokeWidth={1.3} transform="rotate(45 4.5 4.5)" />}
        {shape === 'triangle' && <polygon points="4.5,0.5 8.5,8.5 0.5,8.5" fill="none" stroke={color} strokeWidth={1.3} />}
      </svg>
      <span className="at-label" style={{ color, fontSize: 7 }}>{label}</span>
    </div>
  )
}

function Row({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 3 }}>
      <span className="at-label" style={{ fontSize: 7 }}>{label}</span>
      <span style={{ fontSize: 8.5, fontWeight: 600, color }}>{value}</span>
    </div>
  )
}
