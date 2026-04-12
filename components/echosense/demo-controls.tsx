'use client'

import { useState } from 'react'

interface DemoControlsProps {
  className?: string
  onInjectUnknown: () => void
  onInjectHostile: () => void
  onInjectSpoofed: () => void
  onToggleEmcon: () => void
  onTriggerBreach: () => void
  onReset: () => void
  onAutoDemo: () => void
  onDownloadReport: () => void
  onToggleAudio: () => void
  isEmconActive: boolean
  hasHostile: boolean
  hasUnknown: boolean
  autoDemoActive: boolean
  audioEnabled: boolean
}

interface ATButtonProps {
  label: string
  sub: string
  onClick: () => void
  active?: boolean
  color: string
  index: number
}

function ATButton({ label, sub, onClick, active, color, index }: ATButtonProps) {
  const [pressing, setPressing] = useState(false)

  return (
    <button
      onClick={onClick}
      onMouseDown={() => setPressing(true)}
      onMouseUp={() => setPressing(false)}
      onMouseLeave={() => setPressing(false)}
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        padding: '10px 14px',
        background: active
          ? `rgba(${color === '#ff2020' ? '255,32,32' : color === '#ffcc00' ? '255,204,0' : '0,255,65'},0.07)`
          : pressing
          ? `rgba(${color === '#ff2020' ? '255,32,32' : color === '#ffcc00' ? '255,204,0' : '0,255,65'},0.04)`
          : 'transparent',
        border: `1px solid ${active ? color + '55' : color + '1a'}`,
        boxShadow: active ? `0 0 16px ${color}22, inset 0 0 20px ${color}08` : 'none',
        cursor: 'none',
        transition: 'all 0.2s ease',
        transform: pressing ? 'scaleY(0.97)' : 'scaleY(1)',
        position: 'relative',
        overflow: 'hidden',
        minWidth: 0,
      }}
    >
      {active && (
        <svg
          style={{ position: 'absolute', inset: -1, width: 'calc(100% + 2px)', height: 'calc(100% + 2px)', pointerEvents: 'none' }}
        >
          <rect
            className={color === '#ff2020' ? 'at-march-rect-hostile' : 'at-march-rect'}
            x={0.5} y={0.5}
            width="calc(100% - 1px)"
            height="calc(100% - 1px)"
          />
        </svg>
      )}

      <div
        style={{
          position: 'absolute',
          top: 6,
          right: 10,
          fontSize: 22,
          fontWeight: 700,
          color: color,
          opacity: active ? 0.12 : 0.05,
          letterSpacing: '-0.03em',
          lineHeight: 1,
          transition: 'opacity 0.3s',
          userSelect: 'none',
        }}
      >
        {String(index + 1).padStart(2, '0')}
      </div>

      <div style={{ position: 'relative', zIndex: 1 }}>
        <div
          style={{
            fontSize: 9.5,
            fontWeight: 700,
            letterSpacing: '0.18em',
            color,
            textShadow: active ? `0 0 12px ${color}` : 'none',
            marginBottom: 4,
            transition: 'text-shadow 0.3s',
          }}
        >
          {label}
        </div>
        <div className="at-label" style={{ fontSize: 7, color: color + '88' }}>{sub}</div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 0, left: 0, right: 0,
          height: active ? 2 : 1,
          background: color,
          opacity: active ? 0.8 : 0.15,
          boxShadow: active ? `0 0 8px ${color}` : 'none',
          transition: 'all 0.25s',
        }}
      />
    </button>
  )
}

export default function DemoControls({
  className,
  onInjectUnknown,
  onInjectHostile,
  onInjectSpoofed,
  onToggleEmcon,
  onTriggerBreach,
  onReset,
  onAutoDemo,
  onDownloadReport,
  onToggleAudio,
  isEmconActive,
  hasHostile,
  hasUnknown,
  autoDemoActive,
  audioEnabled,
}: DemoControlsProps) {
  const buttons = [
    { label: 'INJECT UNKNOWN', sub: 'DSSS SIGNAL BURST', onClick: onInjectUnknown, active: hasUnknown, color: '#ffcc00' },
    { label: 'INJECT HOSTILE', sub: 'FHSS HOPPING PATTERN', onClick: onInjectHostile, active: hasHostile, color: '#ff2020' },
    { label: 'INJECT SPOOFED', sub: 'ANOMALY DETECTION', onClick: onInjectSpoofed, active: false, color: '#ff7700' },
    { label: 'TOGGLE EMCON', sub: 'RADIO SILENCE PROTO', onClick: onToggleEmcon, active: isEmconActive, color: '#ffcc00' },
    { label: 'TRIGGER BREACH', sub: 'EMCON VIOLATION SIM', onClick: onTriggerBreach, active: false, color: '#ff2020' },
    { label: autoDemoActive ? 'STOP AUTO-DEMO' : 'START AUTO-DEMO', sub: '90 SEC JUDGE FLOW', onClick: onAutoDemo, active: autoDemoActive, color: '#00b7ff' },
    { label: 'DOWNLOAD REPORT', sub: 'SIGINT TXT EXPORT', onClick: onDownloadReport, active: false, color: '#7cff9b' },
    { label: audioEnabled ? 'AUDIO ON' : 'AUDIO OFF', sub: 'ALERT BEEPS', onClick: onToggleAudio, active: audioEnabled, color: '#a8ff00' },
    { label: 'RESET SYSTEM', sub: 'CLEAR ALL DATA', onClick: onReset, active: false, color: '#00ff41' },
  ]

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'stretch',
        height: 64,
        borderTop: '1px solid rgba(0,255,65,0.07)',
        background: 'rgba(4,6,4,0.97)',
        flexShrink: 0,
        overflowX: 'auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 16px',
          borderRight: '1px solid rgba(0,255,65,0.07)',
          flexShrink: 0,
          gap: 3,
        }}
      >
        <div className="at-label" style={{ color: '#00ff41', fontSize: 7.5 }}>DEMO</div>
        <div className="at-label" style={{ fontSize: 6.5 }}>JUDGE MODE</div>
      </div>

      {buttons.map((b, i) => (
        <ATButton
          key={b.label}
          label={b.label}
          sub={b.sub}
          onClick={b.onClick}
          active={b.active}
          color={b.color}
          index={i}
        />
      ))}
    </div>
  )
}
