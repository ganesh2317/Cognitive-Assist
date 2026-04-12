'use client'

import { useEffect, useRef } from 'react'

interface SignalWaveformProps {
  injectedHostile: boolean
  injectedUnknown: boolean
  isEmconActive: boolean
}

export default function SignalWaveform({ injectedHostile, injectedUnknown, isEmconActive }: SignalWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef(0)
  const phaseRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let running = true

    const draw = () => {
      if (!running) return
      const rect = canvas.getBoundingClientRect()
      const W = rect.width
      const H = rect.height

      ctx.fillStyle = 'rgba(4,6,4,0.15)'
      ctx.fillRect(0, 0, W, H)

      phaseRef.current += 0.04

      // Draw multiple waveform layers
      const layers = [
        { freq: 2.5, amp: 0.25, color: 'rgba(0,255,65,0.6)', width: 1.5 },
        { freq: 5.0, amp: 0.12, color: 'rgba(0,255,65,0.3)', width: 1 },
        { freq: 8.0, amp: 0.06, color: 'rgba(0,255,65,0.15)', width: 0.5 },
      ]

      if (injectedHostile) {
        layers.push(
          { freq: 12, amp: 0.18, color: 'rgba(255,32,32,0.7)', width: 1.5 },
          { freq: 3.2, amp: 0.3, color: 'rgba(255,32,32,0.35)', width: 1 },
        )
      }
      if (injectedUnknown) {
        layers.push(
          { freq: 7, amp: 0.15, color: 'rgba(255,204,0,0.5)', width: 1 },
        )
      }

      if (isEmconActive) {
        // Silent mode — flat lines
        ctx.strokeStyle = 'rgba(0,191,255,0.3)'
        ctx.lineWidth = 1
        ctx.setLineDash([4, 8])
        ctx.beginPath()
        ctx.moveTo(0, H / 2)
        ctx.lineTo(W, H / 2)
        ctx.stroke()
        ctx.setLineDash([])
        frameRef.current = requestAnimationFrame(draw)
        return
      }

      for (const layer of layers) {
        ctx.strokeStyle = layer.color
        ctx.lineWidth = layer.width
        ctx.beginPath()

        for (let x = 0; x < W; x++) {
          const t = x / W
          // Composite waveform with noise
          const base = Math.sin(t * Math.PI * 2 * layer.freq + phaseRef.current * layer.freq * 0.3)
          const harmonic = Math.sin(t * Math.PI * 2 * layer.freq * 2.1 + phaseRef.current * 0.7) * 0.3
          const noise = (Math.random() - 0.5) * 0.1
          const y = H / 2 + (base + harmonic + noise) * layer.amp * H

          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }

      // Center line
      ctx.strokeStyle = 'rgba(0,255,65,0.06)'
      ctx.lineWidth = 0.5
      ctx.beginPath()
      ctx.moveTo(0, H / 2)
      ctx.lineTo(W, H / 2)
      ctx.stroke()

      // Glow effect on peaks
      if (injectedHostile) {
        const gradient = ctx.createRadialGradient(W * 0.7, H / 2, 0, W * 0.7, H / 2, 40)
        gradient.addColorStop(0, 'rgba(255,32,32,0.08)')
        gradient.addColorStop(1, 'transparent')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, W, H)
      }

      frameRef.current = requestAnimationFrame(draw)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      canvas.width = rect.width * 2
      canvas.height = rect.height * 2
      ctx.scale(2, 2)
    }

    resize()
    draw()

    return () => {
      running = false
      cancelAnimationFrame(frameRef.current)
    }
  }, [injectedHostile, injectedUnknown, isEmconActive])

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
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '4px 8px',
          borderBottom: '1px solid rgba(0,255,65,0.08)',
          flexShrink: 0,
        }}
      >
        <span className="at-label" style={{ color: '#00ff41', letterSpacing: '0.15em' }}>
          ▌ RF WAVEFORM
        </span>
        <span
          className="at-label"
          style={{
            color: injectedHostile ? '#ff2020' : injectedUnknown ? '#ffcc00' : 'rgba(0,255,65,0.35)',
            fontSize: 7,
          }}
        >
          {isEmconActive ? 'SILENT' : injectedHostile ? 'HOSTILE SIG' : injectedUnknown ? 'UNKNOWN SIG' : 'NOMINAL'}
        </span>
      </div>
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />
      </div>
    </div>
  )
}
