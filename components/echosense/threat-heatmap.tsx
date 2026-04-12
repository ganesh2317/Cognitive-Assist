'use client'

import { useEffect, useRef } from 'react'

interface Emitter {
  id: string
  name: string
  type: string
  profile: string
  freq: number
  power: number
  threat_score: number
  anomaly_detected: boolean
  x: number
  y: number
}

interface ThreatHeatmapProps {
  emitters: Emitter[]
  isEmconActive: boolean
}

const PROFILE_COLOR: Record<string, [number, number, number]> = {
  Friendly: [0, 255, 65],
  Unknown: [255, 204, 0],
  Hostile: [255, 32, 32],
  Spoofed: [255, 102, 0],
}

export default function ThreatHeatmap({ emitters, isEmconActive }: ThreatHeatmapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef(0)
  const timeRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let running = true

    const draw = () => {
      if (!running) return
      timeRef.current += 0.02

      const rect = canvas.getBoundingClientRect()
      if (canvas.width !== rect.width * 2 || canvas.height !== rect.height * 2) {
        canvas.width = rect.width * 2
        canvas.height = rect.height * 2
        ctx.scale(2, 2)
      }

      const W = rect.width
      const H = rect.height

      // Clear with dark background
      ctx.fillStyle = '#040604'
      ctx.fillRect(0, 0, W, H)

      // Draw grid
      ctx.strokeStyle = 'rgba(0,255,65,0.04)'
      ctx.lineWidth = 0.5
      for (let x = 0; x < W; x += 20) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, H)
        ctx.stroke()
      }
      for (let y = 0; y < H; y += 20) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(W, y)
        ctx.stroke()
      }

      if (isEmconActive) {
        ctx.fillStyle = 'rgba(0,191,255,0.15)'
        ctx.font = '9px JetBrains Mono, monospace'
        ctx.textAlign = 'center'
        ctx.fillText('EMCON — SENSORS PASSIVE', W / 2, H / 2)
        frameRef.current = requestAnimationFrame(draw)
        return
      }

      // Draw heat zones for each emitter
      for (const em of emitters) {
        const ex = (em.x + 1) / 2 * W
        const ey = (1 - (em.y + 1) / 2) * H
        const radius = 15 + em.threat_score * 0.4
        if (!isFinite(ex) || !isFinite(ey) || !isFinite(radius) || radius <= 0) continue
        const [r, g, b] = PROFILE_COLOR[em.profile] || [0, 255, 65]
        const intensity = em.threat_score / 100

        // Heat gradient
        const grad = ctx.createRadialGradient(ex, ey, 0, ex, ey, radius)
        grad.addColorStop(0, `rgba(${r},${g},${b},${0.15 + intensity * 0.2})`)
        grad.addColorStop(0.4, `rgba(${r},${g},${b},${0.06 + intensity * 0.08})`)
        grad.addColorStop(1, 'transparent')
        ctx.fillStyle = grad
        ctx.fillRect(ex - radius, ey - radius, radius * 2, radius * 2)

        // Pulsing ring
        const pulseR = radius * (0.8 + Math.sin(timeRef.current * 2 + parseInt(em.id, 36)) * 0.3)
        ctx.strokeStyle = `rgba(${r},${g},${b},${0.2 + intensity * 0.3})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(ex, ey, pulseR, 0, Math.PI * 2)
        ctx.stroke()

        // Center dot
        ctx.fillStyle = `rgba(${r},${g},${b},${0.6 + intensity * 0.4})`
        ctx.beginPath()
        ctx.arc(ex, ey, 2, 0, Math.PI * 2)
        ctx.fill()

        // Label
        ctx.fillStyle = `rgba(${r},${g},${b},0.6)`
        ctx.font = '5px JetBrains Mono, monospace'
        ctx.textAlign = 'center'
        ctx.fillText(`${em.threat_score}%`, ex, ey + radius * 0.5 + 8)
      }

      // Draw connection lines between hostile emitters
      const hostiles = emitters.filter(e => e.type === 'hostile')
      if (hostiles.length > 1) {
        ctx.strokeStyle = 'rgba(255,32,32,0.12)'
        ctx.lineWidth = 0.5
        ctx.setLineDash([3, 6])
        for (let i = 0; i < hostiles.length - 1; i++) {
          for (let j = i + 1; j < hostiles.length; j++) {
            const x1 = (hostiles[i].x + 1) / 2 * W
            const y1 = (1 - (hostiles[i].y + 1) / 2) * H
            const x2 = (hostiles[j].x + 1) / 2 * W
            const y2 = (1 - (hostiles[j].y + 1) / 2) * H
            ctx.beginPath()
            ctx.moveTo(x1, y1)
            ctx.lineTo(x2, y2)
            ctx.stroke()
          }
        }
        ctx.setLineDash([])
      }

      frameRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => { running = false; cancelAnimationFrame(frameRef.current) }
  }, [emitters, isEmconActive])

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'rgba(4,6,4,0.95)', border: '1px solid rgba(0,255,65,0.08)', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px', borderBottom: '1px solid rgba(0,255,65,0.08)', flexShrink: 0 }}>
        <span className="at-label" style={{ color: '#00ff41', letterSpacing: '0.15em' }}>▌ THREAT HEATMAP</span>
        <span className="at-label" style={{ color: 'rgba(0,255,65,0.35)', fontSize: 7 }}>
          {emitters.filter(e => e.type === 'hostile').length} HOSTILE
        </span>
      </div>
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      </div>
    </div>
  )
}
