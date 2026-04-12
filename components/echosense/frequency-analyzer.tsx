'use client'

import { useEffect, useRef } from 'react'

interface FrequencyAnalyzerProps {
  injectedHostile: boolean
  injectedUnknown: boolean
  isEmconActive: boolean
}

export default function FrequencyAnalyzer({ injectedHostile, injectedUnknown, isEmconActive }: FrequencyAnalyzerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef(0)
  const barsRef = useRef<number[]>(new Array(32).fill(0))
  const targetRef = useRef<number[]>(new Array(32).fill(0))

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let running = true

    const draw = () => {
      if (!running) return

      const rect = canvas.getBoundingClientRect()
      if (canvas.width !== rect.width * 2 || canvas.height !== rect.height * 2) {
        canvas.width = rect.width * 2
        canvas.height = rect.height * 2
        ctx.scale(2, 2)
      }

      const W = rect.width
      const H = rect.height
      const N = 32
      const barW = (W - 4) / N - 1

      // Update targets periodically
      for (let i = 0; i < N; i++) {
        if (Math.random() < 0.15) {
          if (isEmconActive) {
            targetRef.current[i] = Math.random() * 0.05
          } else {
            // Base spectrum shape — higher in middle
            const center = Math.abs(i - N / 2) / (N / 2)
            let base = (1 - center * center) * 0.4 + Math.random() * 0.3

            // Hostile: spike certain frequency bands
            if (injectedHostile && (i >= 18 && i <= 24)) {
              base = 0.6 + Math.random() * 0.4
            }
            // Unknown: mid-range activity
            if (injectedUnknown && (i >= 10 && i <= 16)) {
              base = 0.4 + Math.random() * 0.3
            }

            targetRef.current[i] = base
          }
        }
        // Smooth interpolation
        barsRef.current[i] += (targetRef.current[i] - barsRef.current[i]) * 0.12
      }

      // Clear
      ctx.fillStyle = '#040604'
      ctx.fillRect(0, 0, W, H)

      // Draw bars
      for (let i = 0; i < N; i++) {
        const val = barsRef.current[i]
        const x = 2 + i * (barW + 1)
        const barH = val * (H - 4)
        const y = H - 2 - barH

        // Determine color
        let r: number, g: number, b: number
        if (injectedHostile && i >= 18 && i <= 24 && val > 0.5) {
          r = 255; g = 32; b = 32
        } else if (injectedUnknown && i >= 10 && i <= 16 && val > 0.35) {
          r = 255; g = 204; b = 0
        } else {
          r = 0; g = Math.round(120 + val * 135); b = Math.round(30 + val * 35)
        }

        // Bar gradient
        const grad = ctx.createLinearGradient(x, y, x, H - 2)
        grad.addColorStop(0, `rgba(${r},${g},${b},0.9)`)
        grad.addColorStop(1, `rgba(${r},${g},${b},0.3)`)
        ctx.fillStyle = grad
        ctx.fillRect(x, y, barW, barH)

        // Glow cap
        if (val > 0.4) {
          ctx.fillStyle = `rgba(${r},${g},${b},0.6)`
          ctx.fillRect(x, y, barW, 1)
        }

        // Peak indicator
        if (val > 0.7) {
          ctx.fillStyle = `rgba(${r},${g},${b},0.15)`
          ctx.fillRect(x, 0, barW, y)
        }
      }

      // Frequency labels
      ctx.fillStyle = 'rgba(0,255,65,0.2)'
      ctx.font = '5px JetBrains Mono, monospace'
      ctx.textAlign = 'center'
      const freqs = ['400M', '1.0G', '1.6G', '2.2G', '2.8G', '3.4G', '4.0G']
      freqs.forEach((f, idx) => {
        const x = 2 + (idx / (freqs.length - 1)) * (W - 4)
        ctx.fillText(f, x, H - 0.5)
      })

      frameRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => { running = false; cancelAnimationFrame(frameRef.current) }
  }, [injectedHostile, injectedUnknown, isEmconActive])

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'rgba(4,6,4,0.95)', border: '1px solid rgba(0,255,65,0.08)', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px', borderBottom: '1px solid rgba(0,255,65,0.08)', flexShrink: 0 }}>
        <span className="at-label" style={{ color: '#00ff41', letterSpacing: '0.15em' }}>▌ FFT SPECTRUM</span>
        <span className="at-label" style={{ color: 'rgba(0,255,65,0.35)', fontSize: 7 }}>32-BIN REAL-TIME</span>
      </div>
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
      </div>
    </div>
  )
}
