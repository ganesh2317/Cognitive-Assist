'use client'

import { useEffect, useRef } from 'react'

interface IQConstellationProps {
  data: { i: number[]; q: number[] } | null
  label: string
}

export default function IQConstellation({ data, label }: IQConstellationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = canvas.width
    const H = canvas.height
    const CX = W / 2
    const CY = H / 2

    ctx.clearRect(0, 0, W, H)

    // Dark background with subtle gradient
    const bg = ctx.createRadialGradient(CX, CY, 0, CX, CY, Math.max(W, H) / 2)
    bg.addColorStop(0, 'rgba(4,8,4,0.95)')
    bg.addColorStop(1, 'rgba(2,4,2,0.98)')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // Grid axes
    ctx.strokeStyle = 'rgba(0,255,65,0.08)'
    ctx.lineWidth = 0.5
    ctx.beginPath()
    ctx.moveTo(CX, 0)
    ctx.lineTo(CX, H)
    ctx.moveTo(0, CY)
    ctx.lineTo(W, CY)
    ctx.stroke()

    // Concentric rings with fading
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath()
      ctx.arc(CX, CY, (Math.min(W, H) / 2 - 10) * (r / 3), 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(0,255,65,${0.04 + r * 0.02})`
      ctx.stroke()
    }

    // Diagonal cross-hairs for extra grid detail
    ctx.strokeStyle = 'rgba(0,255,65,0.03)'
    ctx.beginPath()
    ctx.moveTo(CX - 60, CY - 60)
    ctx.lineTo(CX + 60, CY + 60)
    ctx.moveTo(CX + 60, CY - 60)
    ctx.lineTo(CX - 60, CY + 60)
    ctx.stroke()

    if (!data || !data.i.length) {
      ctx.fillStyle = 'rgba(0,255,65,0.2)'
      ctx.font = '8px JetBrains Mono, monospace'
      ctx.textAlign = 'center'
      ctx.fillText('AWAITING IQ DATA', CX, CY)
      return
    }

    const allVals = [...data.i, ...data.q]
    const maxAbs = Math.max(...allVals.map(Math.abs), 0.001)
    const scale = (Math.min(W, H) / 2 - 15) / maxAbs

    const hasHostile =
      label.includes('FHSS') || label.includes('Hostile') || label.includes('Threat')
    const hasUnknown =
      label.includes('Unknown') || label.includes('QPSK') || label.includes('Unidentified')
    const dotColor = hasHostile ? '#ff2020' : hasUnknown ? '#ffcc00' : '#00ff41'
    const glowColor = hasHostile
      ? 'rgba(255,32,32,0.35)'
      : hasUnknown
      ? 'rgba(255,204,0,0.35)'
      : 'rgba(0,255,65,0.35)'

    // Draw constellation points with glow
    ctx.shadowBlur = 6
    ctx.shadowColor = dotColor
    for (let idx = 0; idx < data.i.length; idx++) {
      const x = CX + data.i[idx] * scale
      const y = CY - data.q[idx] * scale

      ctx.beginPath()
      ctx.arc(x, y, 3, 0, Math.PI * 2)
      ctx.fillStyle = glowColor
      ctx.fill()

      ctx.beginPath()
      ctx.arc(x, y, 1.5, 0, Math.PI * 2)
      ctx.fillStyle = dotColor
      ctx.fill()
    }
    ctx.shadowBlur = 0

    // Axis labels
    ctx.fillStyle = 'rgba(0,255,65,0.25)'
    ctx.font = '6px JetBrains Mono, monospace'
    ctx.textAlign = 'center'
    ctx.fillText('I', W - 8, CY - 3)
    ctx.fillText('Q', CX + 4, 8)

    // Point count indicator
    ctx.fillStyle = 'rgba(0,255,65,0.15)'
    ctx.textAlign = 'right'
    ctx.fillText(`${data.i.length} pts`, W - 6, H - 4)
  }, [data, label])

  return (
    <div className="at-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      <div className="at-corner" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }} />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '5px 10px',
          borderBottom: '1px solid rgba(0,255,65,0.065)',
          flexShrink: 0,
        }}
      >
        <span className="at-label" style={{ color: '#00ff41', fontSize: 8, letterSpacing: '0.25em' }}>
          IQ CONSTELLATION
        </span>
        <span
          className="at-label"
          style={{
            fontSize: 6.5,
            maxWidth: 120,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </span>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 4 }}>
        <canvas
          ref={canvasRef}
          width={200}
          height={110}
          style={{ width: '100%', height: '100%', maxWidth: 200, maxHeight: 110 }}
        />
      </div>
    </div>
  )
}
