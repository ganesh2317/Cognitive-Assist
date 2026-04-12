'use client'

import { useState, useCallback } from 'react'
import {
  XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, Area, AreaChart, Line,
} from 'recharts'

interface ThreatData {
  time: number
  score: number
  hostile: number
  unknown: number
}

interface ThreatTimelineProps {
  data: ThreatData[]
  injectedHostile: boolean
  onSelectTimePoint?: (index: number, score: number) => void
  highlightedEmitterId?: string
}

const ATTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div
      style={{
        background: 'rgba(4,6,4,0.97)',
        border: '1px solid rgba(0,255,65,0.25)',
        padding: '8px 12px',
        fontFamily: 'JetBrains Mono, monospace',
      }}
    >
      <div style={{ fontSize: 7, letterSpacing: '0.2em', color: 'rgba(0,255,65,0.35)', marginBottom: 5 }}>
        T-{60 - (label ?? 0)}s
      </div>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, marginBottom: 3 }}>
          <span style={{ fontSize: 8, letterSpacing: '0.18em', color: 'rgba(0,255,65,0.4)' }}>{p.name}</span>
          <span style={{ fontSize: 9, fontWeight: 700, color: p.color }}>{p.value?.toFixed(1)}%</span>
        </div>
      ))}
    </div>
  )
}

// Custom active dot that responds to clicks
const ClickableDot = (props: any) => {
  const { cx, cy, payload, onClick, stroke } = props
  if (!cx || !cy) return null
  return (
    <circle
      cx={cx} cy={cy} r={4}
      fill={stroke}
      stroke="rgba(4,6,4,0.8)"
      strokeWidth={1}
      style={{ cursor: 'none' }}
      onClick={() => onClick?.(payload)}
    />
  )
}

export default function ThreatTimeline({
  data,
  injectedHostile,
  onSelectTimePoint,
  highlightedEmitterId,
}: ThreatTimelineProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)

  const handleChartClick = useCallback((chartData: any) => {
    if (!chartData?.activePayload?.length) return
    const payload = chartData.activePayload[0].payload as ThreatData
    const score   = payload.score
    const idx     = data.findIndex(d => d.time === payload.time)
    setSelectedIdx(idx)
    onSelectTimePoint?.(idx, score)
  }, [data, onSelectTimePoint])

  const peak = Math.max(...data.map(d => d.score), 10)

  return (
    <div className="at-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 14px',
          borderBottom: '1px solid rgba(0,255,65,0.065)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div
            style={{
              width: 5, height: 5,
              background: injectedHostile ? '#ff2020' : '#ffcc00',
              boxShadow: `0 0 6px ${injectedHostile ? '#ff2020' : '#ffcc00'}`,
              flexShrink: 0,
            }}
          />
          <span className="at-label" style={{ color: '#00ff41', fontSize: 8.5, letterSpacing: '0.25em' }}>BEHAVIORAL THREAT ANALYSIS</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          {/* Big peak stat — AT hero number style */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
            <span
              style={{
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: peak > 75 ? '#ff2020' : peak > 40 ? '#ffcc00' : '#00ff41',
                textShadow: `0 0 16px ${peak > 75 ? 'rgba(255,32,32,0.4)' : peak > 40 ? 'rgba(255,204,0,0.4)' : 'rgba(0,255,65,0.35)'}`,
                lineHeight: 1,
              }}
            >
              {Math.round(peak)}
            </span>
            <span className="at-label">% PEAK</span>
          </div>

          {injectedHostile && (
            <span
              className="at-hostile"
              style={{ fontSize: 8, letterSpacing: '0.22em', fontWeight: 700, color: '#ff2020' }}
            >
              FHSS DETECTED
            </span>
          )}

          {/* Highlighted emitter badge */}
          {highlightedEmitterId && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '2px 7px',
              border: '1px solid rgba(0,255,65,0.3)',
              background: 'rgba(0,255,65,0.04)',
            }}>
              <div style={{ width: 4, height: 4, borderRadius: '50%', background: '#00ff41', boxShadow: '0 0 5px #00ff41' }} />
              <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: '0.15em', color: '#00ff41' }}>
                {highlightedEmitterId}
              </span>
            </div>
          )}

          {selectedIdx !== null && (
            <span className="at-label" style={{ color: 'rgba(0,255,65,0.4)' }}>
              T-{60 - (data[selectedIdx]?.time ?? 0)}s SELECTED
            </span>
          )}

          {/* Legend inline */}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <LegendLine color="#ff2020" label="THREAT" />
            <LegendLine color="#ffcc00" label="UNKNOWN" dashed />
            <LegendLine color="#ff7700" label="HOSTILE" />
          </div>

          <span className="at-label">60s — CLICK TO SELECT</span>
        </div>
      </div>

      {/* Chart */}
      <div style={{ flex: 1, padding: '4px 6px 2px 0' }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 6, right: 10, left: -22, bottom: 0 }}
            onClick={handleChartClick}
            style={{ cursor: 'none' }}
          >
            <defs>
              <linearGradient id="gradThreat" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#ff2020" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#ff2020" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradUnknown" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#ffcc00" stopOpacity={0.1} />
                <stop offset="95%" stopColor="#ffcc00" stopOpacity={0} />
              </linearGradient>
              <filter id="glow-red">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>

            <CartesianGrid
              strokeDasharray="1 5"
              stroke="rgba(0,255,65,0.055)"
              vertical={false}
            />
            <XAxis
              dataKey="time"
              tick={{ fill: 'rgba(0,255,65,0.25)', fontSize: 7, fontFamily: 'JetBrains Mono' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `-${60 - v}s`}
              interval={11}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fill: 'rgba(0,255,65,0.25)', fontSize: 7, fontFamily: 'JetBrains Mono' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={v => `${v}%`}
              ticks={[0, 25, 50, 75, 100]}
            />
            <Tooltip content={<ATTooltip />} />

            <ReferenceLine
              y={75}
              stroke="rgba(255,32,32,0.22)"
              strokeDasharray="3 4"
              label={{ value: 'CRITICAL', fill: 'rgba(255,32,32,0.35)', fontSize: 6.5, fontFamily: 'JetBrains Mono', position: 'insideTopRight' }}
            />
            <ReferenceLine
              y={40}
              stroke="rgba(255,204,0,0.15)"
              strokeDasharray="3 4"
              label={{ value: 'WARNING', fill: 'rgba(255,204,0,0.3)', fontSize: 6.5, fontFamily: 'JetBrains Mono', position: 'insideTopRight' }}
            />

            <Area
              type="monotone"
              dataKey="score"
              name="THREAT"
              stroke="#ff2020"
              strokeWidth={1.5}
              fill="url(#gradThreat)"
              dot={false}
              activeDot={{ r: 3, fill: '#ff2020', strokeWidth: 0 }}
              filter="url(#glow-red)"
            />
            <Area
              type="monotone"
              dataKey="unknown"
              name="UNKNOWN"
              stroke="#ffcc00"
              strokeWidth={1}
              fill="url(#gradUnknown)"
              strokeDasharray="3 3"
              dot={false}
              activeDot={{ r: 3, fill: '#ffcc00', strokeWidth: 0 }}
            />
            <Line
              type="monotone"
              dataKey="hostile"
              name="HOSTILE"
              stroke="#ff7700"
              strokeWidth={1}
              dot={false}
              activeDot={{ r: 3, fill: '#ff7700', strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function LegendLine({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      <svg width={14} height={6}>
        <line x1={0} y1={3} x2={14} y2={3} stroke={color} strokeWidth={1.5} strokeDasharray={dashed ? '3 2' : undefined} />
      </svg>
      <span className="at-label" style={{ fontSize: 7, color }}>{label}</span>
    </div>
  )
}
