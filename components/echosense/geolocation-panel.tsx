'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

interface GeoEmitter {
  emitter_id: string
  emitter_name: string
  profile: string
  latitude: number
  longitude: number
  bearing_deg: number
  range_km: number
  cep_meters: number
  stations_locked: number
  fix_quality: string
  confidence: number
  threat_score: number
}

interface GeoData {
  timestamp: string
  total_tracked: number
  emitters: GeoEmitter[]
}

interface GeolocationPanelProps {
  apiBase: string
  selectedEmitter?: string
  onSelectEmitter?: (id: string) => void
}

const PROFILE_COLORS: Record<string, string> = {
  Friendly: '#00ff41',
  Unknown: '#ffcc00',
  Hostile: '#ff2020',
  Spoofed: '#ff6600',
}

export default function GeolocationPanel({ apiBase, selectedEmitter, onSelectEmitter }: GeolocationPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [geoData, setGeoData] = useState<GeoData | null>(null)
  const [hoveredEmitter, setHoveredEmitter] = useState<GeoEmitter | null>(null)
  const frameRef = useRef<number>(0)
  const mouseRef = useRef({ x: 0, y: 0 })

  // Fetch geolocation data periodically
  useEffect(() => {
    let active = true
    const poll = async () => {
      try {
        const res = await fetch(`${apiBase}/geolocation`)
        if (res.ok && active) {
          const data = await res.json()
          setGeoData(data)
        }
      } catch {}
      if (active) setTimeout(poll, 2000)
    }
    poll()
    return () => { active = false }
  }, [apiBase])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = canvas.width
    const H = canvas.height
    const cx = W / 2
    const cy = H / 2
    const maxR = Math.min(cx, cy) - 20

    // Clear
    ctx.fillStyle = '#040604'
    ctx.fillRect(0, 0, W, H)

    // Grid lines
    ctx.strokeStyle = 'rgba(0,255,65,0.06)'
    ctx.lineWidth = 0.5
    for (let i = 1; i <= 4; i++) {
      const r = (maxR / 4) * i
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Cross-hairs
    ctx.beginPath()
    ctx.moveTo(cx - maxR, cy)
    ctx.lineTo(cx + maxR, cy)
    ctx.moveTo(cx, cy - maxR)
    ctx.lineTo(cx, cy + maxR)
    ctx.strokeStyle = 'rgba(0,255,65,0.05)'
    ctx.stroke()

    // Range labels
    ctx.font = '7px JetBrains Mono, monospace'
    ctx.fillStyle = 'rgba(0,255,65,0.2)'
    ctx.textAlign = 'left'
    for (let i = 1; i <= 4; i++) {
      const r = (maxR / 4) * i
      ctx.fillText(`${i * 12.5}km`, cx + 4, cy - r + 10)
    }

    // Cardinal directions
    ctx.fillStyle = 'rgba(0,255,65,0.15)'
    ctx.textAlign = 'center'
    ctx.fillText('N', cx, cy - maxR - 4)
    ctx.fillText('S', cx, cy + maxR + 10)
    ctx.fillText('E', cx + maxR + 8, cy + 3)
    ctx.fillText('W', cx - maxR - 8, cy + 3)

    // Center station marker
    ctx.fillStyle = '#00ff41'
    ctx.shadowColor = '#00ff41'
    ctx.shadowBlur = 8
    ctx.fillRect(cx - 3, cy - 3, 6, 6)
    ctx.shadowBlur = 0

    if (!geoData?.emitters?.length) {
      ctx.font = '8px JetBrains Mono, monospace'
      ctx.fillStyle = 'rgba(0,255,65,0.25)'
      ctx.textAlign = 'center'
      ctx.fillText('AWAITING GEOLOCATION DATA...', cx, cy + 30)
      return
    }

    // Plot emitters based on bearing + range
    let foundHover: GeoEmitter | null = null

    geoData.emitters.forEach((em) => {
      const angleRad = (em.bearing_deg - 90) * (Math.PI / 180)
      const normRange = Math.min(em.range_km / 50, 1) // Normalize to 50km max
      const px = cx + Math.cos(angleRad) * normRange * maxR
      const py = cy + Math.sin(angleRad) * normRange * maxR
      const color = PROFILE_COLORS[em.profile] || '#00ff41'
      const isSelected = em.emitter_id === selectedEmitter
      const sz = isSelected ? 7 : 5

      // CEP circle
      const cepRadius = Math.max(3, (em.cep_meters / 100) * 8)
      ctx.beginPath()
      ctx.arc(px, py, cepRadius, 0, Math.PI * 2)
      ctx.fillStyle = `${color}10`
      ctx.strokeStyle = `${color}30`
      ctx.lineWidth = 0.5
      ctx.fill()
      ctx.stroke()

      // Bearing line from center
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(px, py)
      ctx.strokeStyle = `${color}15`
      ctx.lineWidth = 0.5
      ctx.stroke()

      // Emitter symbol
      ctx.shadowColor = color
      ctx.shadowBlur = isSelected ? 12 : 6
      ctx.fillStyle = color

      if (em.profile === 'Hostile') {
        // Triangle
        ctx.beginPath()
        ctx.moveTo(px, py - sz)
        ctx.lineTo(px - sz, py + sz)
        ctx.lineTo(px + sz, py + sz)
        ctx.closePath()
        ctx.fill()
      } else if (em.profile === 'Unknown' || em.profile === 'Spoofed') {
        // Diamond
        ctx.beginPath()
        ctx.moveTo(px, py - sz)
        ctx.lineTo(px + sz, py)
        ctx.lineTo(px, py + sz)
        ctx.lineTo(px - sz, py)
        ctx.closePath()
        ctx.fill()
      } else {
        // Circle for friendly
        ctx.beginPath()
        ctx.arc(px, py, sz / 2 + 1, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.shadowBlur = 0

      // Check mouse proximity for hover
      const dx = mouseRef.current.x - px
      const dy = mouseRef.current.y - py
      if (Math.sqrt(dx * dx + dy * dy) < 14) {
        foundHover = em
      }

      // Label
      ctx.font = '7px JetBrains Mono, monospace'
      ctx.fillStyle = `${color}90`
      ctx.textAlign = 'center'
      ctx.fillText(em.emitter_name, px, py - sz - 4)

      // Fix quality indicator
      if (em.fix_quality === '3D') {
        ctx.fillStyle = `${color}50`
        ctx.fillText('+3D', px, py + sz + 9)
      }
    })

    setHoveredEmitter(foundHover)
    frameRef.current = requestAnimationFrame(draw)
  }, [geoData, selectedEmitter])

  useEffect(() => {
    frameRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frameRef.current)
  }, [draw])

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    const scaleX = (canvasRef.current?.width || 0) / rect.width
    const scaleY = (canvasRef.current?.height || 0) / rect.height
    mouseRef.current = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    }
  }

  const handleClick = () => {
    if (hoveredEmitter && onSelectEmitter) {
      onSelectEmitter(hoveredEmitter.emitter_id)
    }
  }

  return (
    <div className="at-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '10px 14px 8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span className="at-label" style={{ color: 'rgba(0,255,65,0.35)', letterSpacing: '0.3em' }}>SIGINT</span>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: '#00ff41', marginTop: 2 }}>
            GEOLOCATION
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className="at-label" style={{ color: 'rgba(0,255,65,0.35)' }}>
            TRACKED: {geoData?.total_tracked || 0}
          </span>
          <div style={{
            width: 6, height: 6,
            background: geoData ? '#00ff41' : 'rgba(0,255,65,0.2)',
            boxShadow: geoData ? '0 0 6px #00ff41' : 'none',
            borderRadius: '50%',
            animation: geoData ? 'at-breathe 2s infinite' : 'none',
          }} />
        </div>
      </div>

      {/* Canvas */}
      <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
        <canvas
          ref={canvasRef}
          width={360}
          height={280}
          onMouseMove={handleMouseMove}
          onClick={handleClick}
          style={{
            width: '100%',
            height: '100%',
            cursor: hoveredEmitter ? 'pointer' : 'crosshair',
          }}
        />

        {/* Hover tooltip */}
        {hoveredEmitter && (
          <div
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              background: 'rgba(4,6,4,0.95)',
              border: `1px solid ${PROFILE_COLORS[hoveredEmitter.profile] || '#00ff41'}30`,
              padding: '8px 12px',
              fontSize: 8,
              pointerEvents: 'none',
              zIndex: 10,
            }}
          >
            <div style={{ fontWeight: 700, color: PROFILE_COLORS[hoveredEmitter.profile] || '#00ff41', letterSpacing: '0.1em', marginBottom: 4, fontSize: 9 }}>
              {hoveredEmitter.emitter_name}
            </div>
            <TipRow label="BEARING" value={`${hoveredEmitter.bearing_deg}\u00b0`} />
            <TipRow label="RANGE" value={`${hoveredEmitter.range_km} km`} />
            <TipRow label="CEP" value={`${hoveredEmitter.cep_meters} m`} />
            <TipRow label="FIX" value={`${hoveredEmitter.fix_quality} (${hoveredEmitter.stations_locked} sta)`} />
            <TipRow label="THREAT" value={`${hoveredEmitter.threat_score}%`} />
            <TipRow label="CONF" value={`${hoveredEmitter.confidence}%`} />
          </div>
        )}
      </div>

      {/* Legend */}
      <div style={{ padding: '6px 14px 8px', display: 'flex', gap: 12, justifyContent: 'center', borderTop: '1px solid rgba(0,255,65,0.04)' }}>
        <LegendItem color="#00ff41" shape="circle" label="FRIENDLY" />
        <LegendItem color="#ffcc00" shape="diamond" label="UNKNOWN" />
        <LegendItem color="#ff2020" shape="triangle" label="HOSTILE" />
      </div>
    </div>
  )
}

function TipRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, color: 'rgba(0,255,65,0.5)', padding: '1px 0' }}>
      <span style={{ letterSpacing: '0.1em' }}>{label}</span>
      <span style={{ color: '#00ff41' }}>{value}</span>
    </div>
  )
}

function LegendItem({ color, shape, label }: { color: string; shape: string; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {shape === 'circle' && (
        <div style={{ width: 6, height: 6, borderRadius: '50%', background: color }} />
      )}
      {shape === 'diamond' && (
        <div style={{ width: 6, height: 6, background: color, transform: 'rotate(45deg)' }} />
      )}
      {shape === 'triangle' && (
        <div style={{
          width: 0, height: 0,
          borderLeft: '4px solid transparent',
          borderRight: '4px solid transparent',
          borderBottom: `6px solid ${color}`,
        }} />
      )}
      <span style={{ fontSize: 7, color: `${color}80`, letterSpacing: '0.12em' }}>{label}</span>
    </div>
  )
}
