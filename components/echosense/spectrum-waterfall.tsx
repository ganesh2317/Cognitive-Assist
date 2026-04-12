'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { generateSpectrumRow } from '@/lib/echosense-store'

interface SpectrumWaterfallProps {
  injectedHostile: boolean
  injectedUnknown: boolean
}

const FREQ_LABELS = ['400', '650', '900', '1.15G', '1.4G', '1.65G', '1.9G', '2.15G', '2.65G', '3.15G', '3.65G', '4.0G']
const MODULATIONS = ['FHSS', 'DSSS', 'AM-DSB', 'FM-WB', 'PSK-8', 'QAM-16', 'OFDM', 'FSK-2']
const BANDWIDTHS  = ['2.5 MHz', '5.0 MHz', '1.25 MHz', '200 kHz', '10 MHz', '20 MHz', '18 MHz', '12.5 kHz']
const SIGNAL_IDS  = ['UNIT-07', 'EMT-12A', 'SIG-04B', 'RSP-99', 'TRK-22', 'SIG-07X', 'EMT-03', 'UNIT-15']

function heatRGB(v: number, hostile: boolean, unknown: boolean): [number, number, number] {
  if (hostile && v > 110) {
    // Enhanced hostile: deep red → bright red → white hot
    const t = Math.min(1, (v - 110) / 145)
    if (t > 0.8) {
      const s = (t - 0.8) / 0.2
      return [255, Math.round(s * 180), Math.round(s * 120)] // White-hot peak
    }
    return [Math.round(80 + 175 * t), Math.round(8 * (1 - t)), Math.round(20 * (1 - t))]
  }
  if (unknown && v > 90) {
    // Enhanced unknown: amber → bright yellow
    const t = Math.min(1, (v - 90) / 165)
    return [Math.round(120 + 135 * t), Math.round(80 + 175 * t), Math.round(t * 30)]
  }
  // Enhanced base green spectrum with more detail
  const t = v / 255
  if (t < 0.08) return [0, Math.round(t / 0.08 * 8), Math.round(t / 0.08 * 2)]  // Near-black floor
  if (t < 0.2) { const s = (t - 0.08) / 0.12; return [0, Math.round(8 + s * 35), Math.round(2 + s * 8)] }
  if (t < 0.4) { const s = (t - 0.2) / 0.2; return [0, Math.round(43 + s * 90), Math.round(10 + s * 6)] }
  if (t < 0.6) { const s = (t - 0.4) / 0.2; return [0, Math.round(133 + s * 122), Math.round(16 + s * 6)] }
  if (t < 0.8) { const s = (t - 0.6) / 0.2; return [Math.round(s * 25), 255, Math.round(22 - s * 12)] }
  const s = (t - 0.8) / 0.2
  return [Math.round(25 + s * 230), Math.round(255 - s * 200), Math.round(10 * (1 - s))]
}

export default function SpectrumWaterfall({ injectedHostile, injectedUnknown }: SpectrumWaterfallProps) {
  const canvasRef  = useRef<HTMLCanvasElement>(null)
  const bufRef     = useRef<number[][]>([])
  const frameRef   = useRef(0)
  const [hover, setHover] = useState<{
    x: number; y: number
    freq: string; mod: string; conf: number
    signalId: string; bandwidth: string
    threatScore: number; classification: 'FRIENDLY' | 'UNKNOWN' | 'HOSTILE' | 'NOISE'
  } | null>(null)
  const [hovered, setHovered] = useState(false)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const W = canvas.width
    const H = canvas.height
    const ROWS = Math.floor(H / 2)
    const COLS = 64
    const cw = W / COLS
    const ch = H / ROWS

    // Push new row
    const prev = bufRef.current[bufRef.current.length - 1]
    const row = generateSpectrumRow(prev)

    // Hostile injection — FHSS spreading (hopping) across many bins
    if (injectedHostile) {
      // Simulate frequency hopping: random bins brighten each frame
      const hops = 8
      for (let h = 0; h < hops; h++) {
        const bin = Math.floor(Math.random() * 64)
        row[bin] = Math.min(255, row[bin] + 130 + Math.random() * 80)
      }
    }
    // Unknown injection — fixed-band DSSS
    if (injectedUnknown) {
      for (let i = 18; i < 26; i++) row[i] = Math.min(255, row[i] + 75 + Math.random() * 45)
    }

    bufRef.current.push(row)
    if (bufRef.current.length > ROWS) bufRef.current.shift()

    // Draw
    const imgData = ctx.createImageData(W, H)
    const data = imgData.data

    bufRef.current.forEach((r, ri) => {
      r.forEach((val, ci) => {
        const isHostileBin = injectedHostile
        const isUnknownBin = injectedUnknown && ci >= 18 && ci < 26

        const [red, grn, blu] = heatRGB(val, isHostileBin, isUnknownBin)
        const px = Math.floor(ci * cw)
        const py = Math.floor(ri * ch)
        const bw = Math.ceil(cw)
        const bh = Math.ceil(ch)

        for (let dy = 0; dy < bh; dy++) {
          for (let dx = 0; dx < bw; dx++) {
            const idx = ((py + dy) * W + (px + dx)) * 4
            if (idx + 3 >= data.length) continue
            data[idx]     = red
            data[idx + 1] = grn
            data[idx + 2] = blu
            data[idx + 3] = 255
          }
        }
      })
    })

    ctx.putImageData(imgData, 0, 0)

    // Grid lines
    ctx.strokeStyle = 'rgba(0,255,65,0.06)'
    ctx.lineWidth = 0.5
    for (let i = 0; i <= COLS; i += 8) {
      ctx.beginPath()
      ctx.moveTo(i * cw, 0)
      ctx.lineTo(i * cw, H)
      ctx.stroke()
    }

    frameRef.current = requestAnimationFrame(draw)
  }, [injectedHostile, injectedUnknown])

  useEffect(() => {
    frameRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frameRef.current)
  }, [draw])

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const rx = (e.clientX - rect.left) / rect.width
    const col = Math.floor(rx * 64)
    const freqMHz = 400 + col * 56.25
    const label = freqMHz >= 1000 ? `${(freqMHz / 1000).toFixed(2)} GHz` : `${Math.round(freqMHz)} MHz`
    const lastRow = bufRef.current[bufRef.current.length - 1] ?? []
    const val = lastRow[col] ?? 0
    setHovered(true)
    if (val > 60) {
      const binIdx = Math.floor(col / 8) % MODULATIONS.length
      // Derive classification from value and injection state
      const isHostileBin = injectedHostile && val > 110
      const isUnknownBin = injectedUnknown && col >= 18 && col < 26
      const classification: 'HOSTILE' | 'UNKNOWN' | 'FRIENDLY' | 'NOISE' =
        isHostileBin ? 'HOSTILE' : isUnknownBin ? 'UNKNOWN' : val > 130 ? 'FRIENDLY' : 'NOISE'
      const threatScore = isHostileBin
        ? Math.round(72 + Math.random() * 20)
        : isUnknownBin
        ? Math.round(38 + Math.random() * 25)
        : Math.round(5 + Math.random() * 20)
      setHover({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        freq: label,
        mod: MODULATIONS[binIdx],
        conf: Math.round(72 + Math.random() * 24),
        signalId: SIGNAL_IDS[binIdx],
        bandwidth: BANDWIDTHS[binIdx],
        threatScore,
        classification,
      })
    } else {
      setHover(null)
    }
  }, [injectedHostile, injectedUnknown])

  return (
    <div
      className="at-panel at-panel-hover"
      style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}
    >
      {/* Corner accents */}
      <div className="at-corner" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }} />

      {/* Header row — AT style: label left, metadata right */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 14px',
          borderBottom: '1px solid rgba(0,255,65,0.065)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            className="at-dot-pulse"
            style={{ width: 5, height: 5, borderRadius: '50%', background: '#00ff41', boxShadow: '0 0 6px #00ff41' }}
          />
          <span className="at-label" style={{ color: '#00ff41', letterSpacing: '0.25em', fontSize: 8.5 }}>SPECTRAL WATERFALL</span>
        </div>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
          {injectedHostile && (
            <span className="at-hostile" style={{ fontSize: 8, letterSpacing: '0.2em', color: '#ff2020', fontWeight: 700 }}>
              FHSS HOPPING DETECTED
            </span>
          )}
          {injectedUnknown && !injectedHostile && (
            <span className="blink" style={{ fontSize: 8, letterSpacing: '0.2em', color: '#ffcc00', fontWeight: 700 }}>
              UNKNOWN EMITTER — DSSS LOCK
            </span>
          )}
          <span className="at-label">FFT 64-PT</span>
          <span className="at-label">56.25 MHz/BIN</span>
        </div>
      </div>

      {/* Freq axis */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '3px 14px',
          borderBottom: '1px solid rgba(0,255,65,0.04)',
          flexShrink: 0,
        }}
      >
        {FREQ_LABELS.map(f => (
          <span key={f} className="at-label" style={{ fontSize: 7 }}>{f}</span>
        ))}
      </div>

      {/* Canvas */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          width={640}
          height={360}
          style={{ width: '100%', height: '100%', imageRendering: 'pixelated', display: 'block' }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => { setHover(null); setHovered(false) }}
        />

        {/* Full AT-style tooltip with all metadata */}
        {hover && (
          <div
            style={{
              position: 'absolute',
              left: Math.min(hover.x + 16, 440),
              top: Math.max(hover.y - 8, 4),
              pointerEvents: 'none',
              zIndex: 10,
              background: 'rgba(4,6,4,0.98)',
              border: `1px solid ${
                hover.classification === 'HOSTILE' ? 'rgba(255,32,32,0.45)'
                : hover.classification === 'UNKNOWN' ? 'rgba(255,204,0,0.4)'
                : 'rgba(0,255,65,0.3)'
              }`,
              padding: '10px 13px',
              minWidth: 168,
            }}
          >
            {/* Marching ants border */}
            <svg style={{ position: 'absolute', inset: -1, width: 'calc(100% + 2px)', height: 'calc(100% + 2px)', pointerEvents: 'none' }}>
              <rect
                className={
                  hover.classification === 'HOSTILE' ? 'at-march-rect-hostile' : 'at-march-rect'
                }
                x={0.5} y={0.5}
                width="calc(100% - 1px)" height="calc(100% - 1px)"
              />
            </svg>

            {/* Signal ID + classification pill */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={{
                fontSize: 11, fontWeight: 700, letterSpacing: '-0.01em',
                color: hover.classification === 'HOSTILE' ? '#ff2020'
                  : hover.classification === 'UNKNOWN' ? '#ffcc00'
                  : '#00ff41',
              }}>
                {hover.signalId}
              </div>
              <div style={{
                fontSize: 7, fontWeight: 700, letterSpacing: '0.18em',
                color: hover.classification === 'HOSTILE' ? '#ff2020'
                  : hover.classification === 'UNKNOWN' ? '#ffcc00'
                  : '#00ff41',
                padding: '2px 5px',
                border: `1px solid ${
                  hover.classification === 'HOSTILE' ? 'rgba(255,32,32,0.35)'
                  : hover.classification === 'UNKNOWN' ? 'rgba(255,204,0,0.3)'
                  : 'rgba(0,255,65,0.25)'
                }`,
              }}>
                {hover.classification}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <TipRow label="FREQUENCY"   value={hover.freq} />
              <TipRow label="MODULATION"  value={hover.mod} />
              <TipRow label="BANDWIDTH"   value={hover.bandwidth} />
              <TipRow label="CONFIDENCE"  value={`${hover.conf}%`} />
              <div style={{ borderTop: '1px solid rgba(0,255,65,0.08)', paddingTop: 5, marginTop: 1 }}>
                <TipRow
                  label="THREAT SCORE"
                  value={String(hover.threatScore)}
                  color={hover.threatScore > 65 ? '#ff2020' : hover.threatScore > 35 ? '#ffcc00' : '#00ff41'}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Legend bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: '5px 14px',
          borderTop: '1px solid rgba(0,255,65,0.065)',
          flexShrink: 0,
        }}
      >
        {[
          { color: '#001a00', label: 'FLOOR' },
          { color: '#005c00', label: 'LOW' },
          { color: '#00ff41', label: 'SIGNAL' },
          { color: '#ffcc00', label: 'UNKNOWN' },
          { color: '#ff2020', label: 'HOSTILE' },
        ].map(({ color, label }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 14, height: 3, background: color }} />
            <span className="at-label">{label}</span>
          </div>
        ))}
        <span className="at-label" style={{ marginLeft: 'auto' }}>
          LIVE · {hovered ? 'SCANNING' : 'PASSIVE'}
        </span>
      </div>
    </div>
  )
}

function TipRow({ label, value, color = '#dffedd' }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 14 }}>
      <span style={{ fontSize: 7, letterSpacing: '0.2em', color: '#2e4a2e', fontWeight: 600 }}>{label}</span>
      <span style={{ fontSize: 9.5, fontWeight: 700, color, letterSpacing: '0.02em' }}>{value}</span>
    </div>
  )
}
