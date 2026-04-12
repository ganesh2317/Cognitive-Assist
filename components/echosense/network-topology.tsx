'use client'

import { useEffect, useRef } from 'react'
import type { Emitter } from '@/lib/echosense-store'

interface NetworkTopologyProps {
  emitters: Emitter[]
  selectedEmitter?: string
}

const PROFILE_COLORS: Record<string, string> = {
  Friendly: '#00ff41',
  Unknown: '#ffcc00',
  Hostile: '#ff2020',
  Spoofed: '#ff6600',
}

export default function NetworkTopology({ emitters, selectedEmitter }: NetworkTopologyProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef(0)
  const emittersRef = useRef(emitters)

  useEffect(() => {
    emittersRef.current = emitters
  }, [emitters])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = canvas.width
    const H = canvas.height
    const CX = W / 2
    const CY = H / 2

    function draw() {
      if (!ctx) return
      const now = performance.now() / 1000
      const ems = emittersRef.current

      ctx.clearRect(0, 0, W, H)

      // Background
      ctx.fillStyle = 'rgba(4,6,4,0.95)'
      ctx.fillRect(0, 0, W, H)

      if (ems.length === 0) {
        ctx.fillStyle = 'rgba(0,255,65,0.15)'
        ctx.font = '8px JetBrains Mono, monospace'
        ctx.textAlign = 'center'
        ctx.fillText('NO NETWORK DATA', CX, CY)
        frameRef.current = requestAnimationFrame(draw)
        return
      }

      // Position emitters in a circular layout
      const radius = Math.min(W, H) * 0.32
      const positions: { x: number; y: number; em: Emitter }[] = ems.map((em, i) => {
        const angle = (i / ems.length) * Math.PI * 2 - Math.PI / 2
        return {
          x: CX + Math.cos(angle) * radius,
          y: CY + Math.sin(angle) * radius,
          em,
        }
      })

      // Draw connection lines between emitters
      for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
          const a = positions[i]
          const b = positions[j]
          const sameType = a.em.profile === b.em.profile
          const isHostileLink = a.em.profile === 'Hostile' || b.em.profile === 'Hostile'

          // Data flow animation
          const flowPhase = (now * 0.5 + i * 0.3 + j * 0.7) % 1

          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.strokeStyle = isHostileLink
            ? `rgba(255,32,32,${0.06 + Math.sin(now * 3) * 0.03})`
            : sameType
            ? 'rgba(0,255,65,0.06)'
            : 'rgba(255,204,0,0.04)'
          ctx.lineWidth = 0.5
          ctx.stroke()

          // Animated data packet dot traveling along the line
          if (sameType || isHostileLink) {
            const px = a.x + (b.x - a.x) * flowPhase
            const py = a.y + (b.y - a.y) * flowPhase
            ctx.beginPath()
            ctx.arc(px, py, 1.5, 0, Math.PI * 2)
            ctx.fillStyle = isHostileLink
              ? `rgba(255,32,32,${0.4 + Math.sin(now * 5) * 0.2})`
              : 'rgba(0,255,65,0.3)'
            ctx.fill()
          }
        }
      }

      // Draw center hub
      ctx.beginPath()
      ctx.arc(CX, CY, 6, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(0,255,65,0.05)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(0,255,65,0.2)'
      ctx.lineWidth = 0.5
      ctx.stroke()

      // Hub label
      ctx.fillStyle = 'rgba(0,255,65,0.2)'
      ctx.font = '5px JetBrains Mono, monospace'
      ctx.textAlign = 'center'
      ctx.fillText('HUB', CX, CY + 2)

      // Draw lines from hub to each emitter
      positions.forEach(p => {
        const color = PROFILE_COLORS[p.em.profile] || '#00ff41'
        ctx.beginPath()
        ctx.moveTo(CX, CY)
        ctx.lineTo(p.x, p.y)
        ctx.strokeStyle = `${color}15`
        ctx.lineWidth = 0.5
        ctx.setLineDash([2, 3])
        ctx.stroke()
        ctx.setLineDash([])
      })

      // Draw emitter nodes
      positions.forEach(p => {
        const color = PROFILE_COLORS[p.em.profile] || '#00ff41'
        const isSelected = p.em.id === selectedEmitter
        const nodeSize = isSelected ? 5 : 3.5

        // Glow
        ctx.shadowBlur = isSelected ? 12 : 6
        ctx.shadowColor = color

        // Node shape based on type
        if (p.em.profile === 'Hostile') {
          // Triangle
          const s = nodeSize
          ctx.beginPath()
          ctx.moveTo(p.x, p.y - s)
          ctx.lineTo(p.x + s * 0.87, p.y + s * 0.5)
          ctx.lineTo(p.x - s * 0.87, p.y + s * 0.5)
          ctx.closePath()
          ctx.fillStyle = `${color}30`
          ctx.fill()
          ctx.strokeStyle = color
          ctx.lineWidth = 1
          ctx.stroke()
        } else if (p.em.profile === 'Unknown' || p.em.profile === 'Spoofed') {
          // Diamond
          const s = nodeSize
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(Math.PI / 4)
          ctx.fillStyle = `${color}25`
          ctx.fillRect(-s / 2, -s / 2, s, s)
          ctx.strokeStyle = color
          ctx.lineWidth = 1
          ctx.strokeRect(-s / 2, -s / 2, s, s)
          ctx.restore()
        } else {
          // Circle for friendly
          ctx.beginPath()
          ctx.arc(p.x, p.y, nodeSize, 0, Math.PI * 2)
          ctx.fillStyle = `${color}20`
          ctx.fill()
          ctx.strokeStyle = color
          ctx.lineWidth = 1
          ctx.stroke()
        }

        ctx.shadowBlur = 0

        // Label
        ctx.fillStyle = `${color}99`
        ctx.font = '5.5px JetBrains Mono, monospace'
        ctx.textAlign = 'center'
        ctx.fillText(p.em.label || p.em.id.slice(-4), p.x, p.y + nodeSize + 8)

        // Threat score indicator
        if (p.em.threat_score > 30) {
          ctx.fillStyle = `${color}55`
          ctx.font = '5px JetBrains Mono, monospace'
          ctx.fillText(`${Math.round(p.em.threat_score)}%`, p.x, p.y + nodeSize + 15)
        }
      })

      // Title
      ctx.fillStyle = 'rgba(0,255,65,0.12)'
      ctx.font = '5px JetBrains Mono, monospace'
      ctx.textAlign = 'left'
      ctx.fillText(`NODES: ${ems.length}`, 4, H - 4)

      frameRef.current = requestAnimationFrame(draw)
    }

    frameRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frameRef.current)
  }, [selectedEmitter])

  return (
    <div className="at-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '8px 12px', borderBottom: '1px solid rgba(0,255,65,0.065)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div className="at-dot-pulse" style={{ width: 4, height: 4, borderRadius: '50%', background: '#00ff41', boxShadow: '0 0 4px #00ff41' }} />
            <span className="at-label" style={{ color: 'rgba(0,255,65,0.35)', letterSpacing: '0.3em' }}>NETWORK</span>
          </div>
          <span className="at-label" style={{ color: 'rgba(0,255,65,0.2)' }}>TOPOLOGY</span>
        </div>
      </div>
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        <canvas
          ref={canvasRef}
          width={240}
          height={160}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />
      </div>
    </div>
  )
}
