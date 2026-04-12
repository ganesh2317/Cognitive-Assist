'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import ATCursor from '@/components/echosense/at-cursor'
import ATIntro from '@/components/echosense/at-intro'
import AlertConsole from '@/components/echosense/alert-console'
import DemoControls from '@/components/echosense/demo-controls'
import EmitterStatus from '@/components/echosense/emitter-status'
import EchoSenseHeader from '@/components/echosense/header'
import IQConstellation from '@/components/echosense/iq-constellation'
import SpectrumWaterfall from '@/components/echosense/spectrum-waterfall'
import TacticalRadar from '@/components/echosense/tactical-radar'
import ThreatTimeline from '@/components/echosense/threat-timeline'
import GeolocationPanel from '@/components/echosense/geolocation-panel'
import SignalConfidence from '@/components/echosense/signal-confidence'
import ShortcutOverlay, { useKeyboardShortcuts } from '@/components/echosense/keyboard-shortcuts'
import type { ShortcutAction } from '@/components/echosense/keyboard-shortcuts'
import AboutModal from '@/components/echosense/about-modal'
import ToastContainer, { useToastSystem } from '@/components/echosense/toast-notifications'
import ThreatBanner from '@/components/echosense/threat-banner'
import NetworkTopology from '@/components/echosense/network-topology'
import SignalEventLog from '@/components/echosense/signal-event-log'
import SignalWaveform from '@/components/echosense/signal-waveform'
import MLPerformance from '@/components/echosense/ml-performance'
import ThreatHeatmap from '@/components/echosense/threat-heatmap'
import FrequencyAnalyzer from '@/components/echosense/frequency-analyzer'
import MissionTimer from '@/components/echosense/mission-timer'
import JudgeWalkthrough from '@/components/echosense/judge-walkthrough'
import DemoNarration from '@/components/echosense/demo-narration'
import ThreatIntelSummary from '@/components/echosense/threat-intel-summary'
import { useEchoSenseWebSocket } from '@/hooks/useEchoSenseWebSocket'
import type { Alert, Emitter, SystemStats } from '@/lib/echosense-store'
import {
  INITIAL_EMITTERS,
  backendEmitterToEmitter,
  clearPositionCache,
} from '@/lib/echosense-store'

const MAX_HIST = 60
const API_BASE = process.env.NEXT_PUBLIC_API_URL || ''
const API_FALLBACKS = [API_BASE, 'http://127.0.0.1:8000', 'http://localhost:8000'].filter(Boolean)

function uid() {
  return Math.random().toString(36).slice(2, 9)
}
function mkAlert(level: Alert['level'], message: string): Alert {
  return { id: uid(), timestamp: new Date(), level, message }
}

async function postWithFallback(path: string): Promise<Response> {
  let lastError: unknown
  for (const base of API_FALLBACKS) {
    try {
      const res = await fetch(`${base}${path}`, { method: 'POST' })
      if (res.ok) return res
      lastError = new Error(`HTTP ${res.status}`)
    } catch (err) {
      lastError = err
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Request failed')
}

async function getJsonWithFallback(path: string): Promise<any> {
  let lastError: unknown
  for (const base of API_FALLBACKS) {
    try {
      const res = await fetch(`${base}${path}`)
      if (res.ok) return await res.json()
      lastError = new Error(`HTTP ${res.status}`)
    } catch (err) {
      lastError = err
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Request failed')
}

class AudioAlertSystem {
  private ctx: AudioContext | null = null
  private lastAlertTime = 0
  private cooldown = 2000

  private getContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      try {
        this.ctx = new AudioContext()
      } catch {
        return null
      }
    }
    return this.ctx
  }

  playTone(
    frequency: number,
    duration: number,
    type: OscillatorType = 'sine',
    gain = 0.15
  ) {
    const now = Date.now()
    if (now - this.lastAlertTime < this.cooldown) return
    this.lastAlertTime = now

    const ctx = this.getContext()
    if (!ctx) return
    if (ctx.state === 'suspended') ctx.resume()

    const osc = ctx.createOscillator()
    const vol = ctx.createGain()
    osc.type = type
    osc.frequency.value = frequency
    vol.gain.value = gain
    vol.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
    osc.connect(vol)
    vol.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + duration)
  }

  warning() {
    this.playTone(880, 0.25, 'triangle', 0.12)
  }

  critical() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = Date.now()
    if (now - this.lastAlertTime < this.cooldown) return
    this.lastAlertTime = now
    if (ctx.state === 'suspended') ctx.resume()

    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator()
      const vol = ctx.createGain()
      osc.type = 'square'
      osc.frequency.value = 1200
      vol.gain.value = 0.1
      vol.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.2 + 0.15)
      osc.connect(vol)
      vol.connect(ctx.destination)
      osc.start(ctx.currentTime + i * 0.2)
      osc.stop(ctx.currentTime + i * 0.2 + 0.15)
    }
  }
}

const audioAlerts = new AudioAlertSystem()

export default function EchoSenseDashboard() {
  const [booted, setBooted] = useState(false)
  const [visible, setVisible] = useState(false)
  const [isEmconActive, setIsEmconActive] = useState(false)
  const [emitters, setEmitters] = useState<Emitter[]>(INITIAL_EMITTERS)
  const [breachId, setBreachId] = useState<string | undefined>()
  const [highlightedEmitterId, setHighlightedEmitterId] = useState<string | undefined>()
  const [alerts, setAlerts] = useState<Alert[]>([
    mkAlert('info', 'SYS BOOT: EchoSense v3.0.0 initialized. RF modules online.'),
    mkAlert('info', 'SCAN STARTED: Frequency sweep 400MHz–4.0GHz active.'),
  ])
  const [threatHistory, setThreatHistory] = useState<
    { time: number; score: number; hostile: number; unknown: number }[]
  >([])
  const [systemStats, setSystemStats] = useState<SystemStats | null>(null)
  const [wsConnected, setWsConnected] = useState(false)
  const [autoDemoActive, setAutoDemoActive] = useState(false)
  const [constellationData, setConstellationData] = useState<{ i: number[]; q: number[] } | null>(null)
  const [constellationLabel, setConstellationLabel] = useState('—')
  const [audioEnabled, setAudioEnabled] = useState(true)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [showAbout, setShowAbout] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showJudgeWalkthrough, setShowJudgeWalkthrough] = useState(false)

  const { toasts, addToast, dismissToast } = useToastSystem()
  const lastAlertRef = useRef<Set<string>>(new Set())
  const lastEventRef = useRef<Set<string>>(new Set())

  const handleBootComplete = useCallback(() => {
    setBooted(true)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setVisible(true))
    })
  }, [])

  useEchoSenseWebSocket({
    onData: (data: any) => {
      const backendEmitters = data.emitters || []
      const newEmitters = backendEmitters.map((be: any, idx: number) =>
        backendEmitterToEmitter(be, idx)
      )
      setEmitters(newEmitters)

      if (data.auto_demo_active !== undefined) {
        setAutoDemoActive(data.auto_demo_active)
      }

      const targetEmitter =
        backendEmitters.find((em: any) => em.profile === 'Hostile') ||
        backendEmitters.find((em: any) => em.profile === 'Unknown') ||
        backendEmitters[0]
      if (targetEmitter?.iq_constellation) {
        setConstellationData(targetEmitter.iq_constellation)
        setConstellationLabel(`${targetEmitter.emitter_name} [${targetEmitter.modulation}]`)
      }

      setThreatHistory((prev) => {
        const score = backendEmitters.reduce(
          (max: number, em: any) => Math.max(max, em.threat_score),
          0
        )
        const hostile = backendEmitters
          .filter((em: any) => em.profile === 'Hostile')
          .reduce((max: number, em: any) => Math.max(max, em.threat_score), 0)
        const unknown = backendEmitters
          .filter((em: any) => em.profile === 'Unknown')
          .reduce((max: number, em: any) => Math.max(max, em.threat_score), 0)

        const newEntry = { time: prev.length, score, hostile, unknown }
        const updated = [...prev, newEntry]
        if (updated.length > MAX_HIST) return updated.slice(1).map((d, i) => ({ ...d, time: i }))
        return updated
      })

      if (data.system_stats) {
        setSystemStats(data.system_stats)
        setIsEmconActive(data.system_stats.emcon_active)
      }

      const backendAlerts = data.global_alerts || []
      backendAlerts.forEach((alertMsg: string) => {
        if (!lastAlertRef.current.has(alertMsg)) {
          lastAlertRef.current.add(alertMsg)
          let level: Alert['level'] = 'info'
          if (alertMsg.includes('CRITICAL')) level = 'critical'
          else if (alertMsg.includes('WARNING') || alertMsg.includes('AMBER')) level = 'warning'
          setAlerts((prev) => [...prev, mkAlert(level, alertMsg)])

          if (audioEnabled) {
            if (level === 'critical') audioAlerts.critical()
            else if (level === 'warning') audioAlerts.warning()
          }

          // Toast notifications for important alerts
          if (level === 'critical') {
            addToast('critical', 'THREAT ALERT', alertMsg)
          } else if (level === 'warning') {
            addToast('warning', 'WARNING', alertMsg)
          }
        }
      })

      const eventLog = data.event_log || []
      eventLog.forEach((evt: any) => {
        const key = `${evt.timestamp}-${evt.event}-${evt.emitter || ''}`
        if (lastEventRef.current.has(key)) return
        lastEventRef.current.add(key)
        const msg = evt.message || `${evt.event}${evt.emitter ? ` (${evt.emitter})` : ''}`
        let level: Alert['level'] = 'info'
        if (evt.severity === 'CRITICAL') level = 'critical'
        else if (evt.severity === 'HIGH' || evt.severity === 'MODERATE') level = 'warning'
        setAlerts((prev) => [...prev, mkAlert(level, msg)])
      })
    },
    onConnect: () => {
      setWsConnected(true)
      setAlerts((prev) => [...prev, mkAlert('info', 'WebSocket connected to backend.')])
    },
    onDisconnect: () => {
      setWsConnected(false)
      setAlerts((prev) => [
        ...prev,
        mkAlert('warning', 'WebSocket disconnected. Attempting to reconnect...'),
      ])
    },
  })

  const handleInjectUnknown = useCallback(async () => {
    try {
      await postWithFallback('/inject/unknown')
    } catch (err) {
      console.error('Error injecting unknown:', err)
    }
  }, [])

  const handleInjectHostile = useCallback(async () => {
    try {
      await postWithFallback('/inject/hostile')
    } catch (err) {
      console.error('Error injecting hostile:', err)
    }
  }, [])

  const handleInjectSpoofed = useCallback(async () => {
    try {
      await postWithFallback('/inject/spoofed')
    } catch (err) {
      console.error('Error injecting spoofed:', err)
    }
  }, [])

  const handleToggleEmcon = useCallback(async () => {
    try {
      await postWithFallback('/trigger-emcon')
    } catch (err) {
      console.error('Error toggling EMCON:', err)
    }
  }, [])

  const handleTriggerBreach = useCallback(() => {
    const friendlies = emitters.filter((e) => e.type === 'friendly')
    if (!friendlies.length) return
    const unit = friendlies[Math.floor(Math.random() * friendlies.length)]
    setBreachId(unit.id)
    setEmitters((prev) => prev.map((e) => (e.id === unit.id ? { ...e, breached: true } : e)))
    setAlerts((prev) => [
      ...prev,
      mkAlert(
        'critical',
        `!!! EMCON BREACH: ${unit.id} [${unit.label ?? ''}] — Unauthorized transmission detected. Position compromised.`
      ),
    ])
    if (audioEnabled) audioAlerts.critical()

    setTimeout(() => {
      setBreachId(undefined)
      setEmitters((prev) => prev.map((e) => (e.id === unit.id ? { ...e, breached: false } : e)))
      setAlerts((a) => [...a, mkAlert('warning', `BREACH RESOLVED: ${unit.id} returned to silence.`)])
    }, 8000)
  }, [emitters, audioEnabled])

  const handleReset = useCallback(async () => {
    try {
      const response = await postWithFallback('/reset')
      if (response.ok) {
        clearPositionCache()
        setEmitters(INITIAL_EMITTERS)
        setThreatHistory([])
        setAlerts((prev) => [
          ...prev,
          mkAlert('info', 'SYSTEM RESET: Dashboard cleared. Ready for new scan.'),
        ])
        lastAlertRef.current.clear()
        lastEventRef.current.clear()
        setAutoDemoActive(false)
      }
    } catch (err) {
      console.error('Error resetting system:', err)
    }
  }, [])

  const handleAutoDemo = useCallback(async () => {
    try {
      if (autoDemoActive) {
        await postWithFallback('/auto-demo/stop')
        setAutoDemoActive(false)
      } else {
        await postWithFallback('/reset')
        clearPositionCache()
        lastAlertRef.current.clear()
        lastEventRef.current.clear()
        setThreatHistory([])
        await postWithFallback('/auto-demo/start')
        setAutoDemoActive(true)
        setAlerts((prev) => [
          ...prev,
          mkAlert('info', 'AUTO-DEMO: 90-second guided demonstration initiated.'),
        ])
      }
    } catch (err) {
      console.error('Error toggling auto-demo:', err)
    }
  }, [autoDemoActive])

  const handleDownloadReport = useCallback(async () => {
    try {
      const report = await getJsonWithFallback('/report')
      const reportText = generateReportText(report)
      const blob = new Blob([reportText], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${report.report_id}.txt`
      a.click()
      URL.revokeObjectURL(url)
      setAlerts((prev) => [
        ...prev,
        mkAlert('info', `SIGINT Report ${report.report_id} generated and downloaded.`),
      ])
    } catch (err) {
      console.error('Error downloading report:', err)
    }
  }, [])

  const handleSelectTimePoint = useCallback(
    (_idx: number, score: number) => {
      if (!emitters.length) return
      const closest = emitters.reduce((best, em) =>
        Math.abs(em.threat_score - score) < Math.abs(best.threat_score - score) ? em : best
      )
      setHighlightedEmitterId(closest.id)
      setTimeout(() => setHighlightedEmitterId(undefined), 4000)
    },
    [emitters]
  )

  const threatLevel = threatHistory.length > 0 ? Math.max(...threatHistory.slice(-5).map((d) => d.score)) : 0
  const injectedHostile = emitters.some((e) => e.type === 'hostile')
  const injectedUnknown = emitters.some((e) => e.type === 'unknown')
  const wsStatus = wsConnected ? 'connected' : 'disconnected'

  // Resolve a working API base for fetch calls
  const resolvedApiBase = API_FALLBACKS[0] || 'http://localhost:8000'

  // Keyboard shortcuts
  const shortcuts: ShortcutAction[] = useMemo(() => [
    { key: 'u', label: 'INJECT UNKNOWN', description: 'Insert unknown signal emitter', action: handleInjectUnknown, color: '#ffcc00' },
    { key: 'h', label: 'INJECT HOSTILE', description: 'Insert hostile signal emitter', action: handleInjectHostile, color: '#ff2020' },
    { key: 's', label: 'INJECT SPOOFED', description: 'Insert spoofed signal emitter', action: handleInjectSpoofed, color: '#ff6600' },
    { key: 'e', label: 'TOGGLE EMCON', description: 'Toggle Emission Control mode', action: handleToggleEmcon, color: '#ffcc00' },
    { key: 'b', label: 'TRIGGER BREACH', description: 'Simulate EMCON breach event', action: handleTriggerBreach, color: '#ff2020' },
    { key: 'd', label: 'AUTO-DEMO', description: 'Start/stop 90-second demo sequence', action: handleAutoDemo, color: '#00ff41' },
    { key: 'r', label: 'DOWNLOAD REPORT', description: 'Generate SIGINT intelligence report', action: handleDownloadReport, color: '#00ff41' },
    { key: 'a', label: 'TOGGLE AUDIO', description: 'Enable/disable audio alerts', action: () => setAudioEnabled(v => !v), color: '#00ff41' },
    { key: 'x', label: 'RESET SYSTEM', description: 'Clear all data and reset dashboard', action: handleReset, color: '#ff2020' },
    { key: 'i', label: 'ABOUT / INFO', description: 'Show system capabilities & architecture', action: () => setShowAbout(true), color: '#00ff41' },
    { key: 'f', label: 'FULLSCREEN', description: 'Toggle fullscreen presentation mode', action: () => setIsFullscreen(v => !v), color: '#00ff41' },
    { key: 'j', label: 'JUDGE WALKTHROUGH', description: 'Open guided presentation for judges', action: () => setShowJudgeWalkthrough(true), color: '#00b7ff' },
    { key: '?', label: 'SHORTCUTS', description: 'Show this keyboard shortcuts overlay', action: () => setShowShortcuts(true), color: '#00ff41' },
  ], [handleInjectUnknown, handleInjectHostile, handleInjectSpoofed, handleToggleEmcon, handleTriggerBreach, handleAutoDemo, handleDownloadReport, handleReset])

  useKeyboardShortcuts({ shortcuts, enabled: booted && !showShortcuts && !showAbout && !showJudgeWalkthrough })

  const shellStyle: React.CSSProperties = {
    position: 'fixed',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    background: '#040604',
    opacity: visible ? 1 : 0,
    transition: 'opacity 0.7s cubic-bezier(0.4,0,0.2,1)',
    border: isEmconActive
      ? '1px solid rgba(255,204,0,0.22)'
      : injectedHostile
      ? '1px solid rgba(255,32,32,0.22)'
      : '1px solid transparent',
  }

  return (
    <>
      <ATCursor />
      {!booted && <ATIntro onComplete={handleBootComplete} />}
      <ShortcutOverlay visible={showShortcuts} onClose={() => setShowShortcuts(false)} shortcuts={shortcuts} />
      <AboutModal visible={showAbout} onClose={() => setShowAbout(false)} apiBase={resolvedApiBase} />
      <JudgeWalkthrough visible={showJudgeWalkthrough} onClose={() => setShowJudgeWalkthrough(false)} onStartDemo={handleAutoDemo} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <DemoNarration autoDemoActive={autoDemoActive} />

      <div
        style={shellStyle}
        className={[
          'crt-scanline tactical-grid',
          isEmconActive ? 'shell-emcon' : injectedHostile ? 'shell-hostile' : '',
          threatLevel > 75 ? 'screen-pulse-critical' : '',
          isFullscreen ? 'fullscreen-mode' : '',
        ].filter(Boolean).join(' ')}
      >
        {/* Threat Banner */}
        <ThreatBanner
          threatLevel={threatLevel}
          hostileCount={emitters.filter(e => e.type === 'hostile').length}
          unknownCount={emitters.filter(e => e.type === 'unknown').length}
          isEmconActive={isEmconActive}
          autoDemoActive={autoDemoActive}
        />

        <EchoSenseHeader
          isEmconActive={isEmconActive}
          wsStatus={wsStatus}
          threatLevel={threatLevel}
          injectedHostile={injectedHostile}
          onPitchMode={() => setShowJudgeWalkthrough(true)}
        />

        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: '240px 1fr 248px',
            gridTemplateRows: '1fr',
            gap: 1,
            background: 'rgba(0,255,65,0.04)',
            overflow: 'hidden',
            minHeight: 0,
          }}
        >
          {/* LEFT COLUMN: Radar + Emitter Status + Network Topology + Heatmap */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1, overflow: 'hidden' }}>
            <div style={{ flex: '1 1 0', minHeight: 0, overflow: 'hidden' }}>
              <TacticalRadar emitters={emitters} isEmconActive={isEmconActive} breachId={breachId} />
            </div>
            <div style={{ flexShrink: 0, height: 110, overflow: 'hidden' }}>
              <EmitterStatus emitters={emitters} breachId={breachId} highlightedId={highlightedEmitterId} />
            </div>
            <div style={{ flexShrink: 0, height: 110, overflow: 'hidden' }}>
              <NetworkTopology emitters={emitters} selectedEmitter={highlightedEmitterId} />
            </div>
            <div style={{ flexShrink: 0, height: 100, overflow: 'hidden' }}>
              <ThreatHeatmap emitters={emitters} isEmconActive={isEmconActive} />
            </div>
          </div>

          {/* CENTER COLUMN: Waterfall + Waveform + FFT + IQ + Geolocation + ML */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1, overflow: 'hidden' }}>
            <div style={{ flex: '1 1 0', overflow: 'hidden', minHeight: 0 }}>
              <SpectrumWaterfall injectedHostile={injectedHostile} injectedUnknown={injectedUnknown} />
            </div>
            <div style={{ display: 'flex', gap: 1, flexShrink: 0, height: 60, overflow: 'hidden' }}>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <SignalWaveform injectedHostile={injectedHostile} injectedUnknown={injectedUnknown} isEmconActive={isEmconActive} />
              </div>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <FrequencyAnalyzer injectedHostile={injectedHostile} injectedUnknown={injectedUnknown} isEmconActive={isEmconActive} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 1, flexShrink: 0, height: 150, overflow: 'hidden' }}>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <IQConstellation data={constellationData} label={constellationLabel} />
              </div>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <GeolocationPanel
                  apiBase={resolvedApiBase}
                  selectedEmitter={highlightedEmitterId}
                  onSelectEmitter={setHighlightedEmitterId}
                />
              </div>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <MLPerformance emitters={emitters} />
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Alert Console + Signal Confidence + Event Log + System Metrics */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1, overflow: 'hidden' }}>
            <div style={{ flex: '1 1 0', minHeight: 0, overflow: 'hidden' }}>
              <AlertConsole alerts={alerts} isEmconActive={isEmconActive} onToggleEmcon={handleToggleEmcon} />
            </div>
            <div style={{ flexShrink: 0, height: 100, overflow: 'hidden' }}>
              <SignalConfidence emitters={emitters} selectedEmitter={highlightedEmitterId} />
            </div>
            <div style={{ flexShrink: 0, height: 120, overflow: 'hidden' }}>
              <SignalEventLog
                emitters={emitters}
                alerts={alerts.map(a => ({ ts: a.timestamp.getTime(), msg: a.message, level: a.level }))}
                isEmconActive={isEmconActive}
              />
            </div>
            <div style={{ flexShrink: 0, height: 90, overflow: 'hidden' }}>
              <ThreatIntelSummary emitters={emitters} threatLevel={threatLevel} isEmconActive={isEmconActive} />
            </div>
            <div style={{ flexShrink: 0, height: 100, overflow: 'hidden' }}>
              <SystemMetrics
                emitters={emitters}
                injectedHostile={injectedHostile}
                injectedUnknown={injectedUnknown}
                systemStats={systemStats}
              />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 1, flexShrink: 0, borderTop: '1px solid rgba(0,255,65,0.065)' }}>
          <div style={{ flex: 1, height: 100 }}>
            <ThreatTimeline
              data={threatHistory}
              injectedHostile={injectedHostile}
              onSelectTimePoint={handleSelectTimePoint}
              highlightedEmitterId={highlightedEmitterId}
            />
          </div>
          <div style={{ width: 280, height: 100 }}>
            <MissionTimer
              autoDemoActive={autoDemoActive}
              isEmconActive={isEmconActive}
              threatLevel={threatLevel}
            />
          </div>
        </div>

        <DemoControls
          className="demo-controls-bar"
          onInjectUnknown={handleInjectUnknown}
          onInjectHostile={handleInjectHostile}
          onInjectSpoofed={handleInjectSpoofed}
          onToggleEmcon={handleToggleEmcon}
          onTriggerBreach={handleTriggerBreach}
          onReset={handleReset}
          onAutoDemo={handleAutoDemo}
          onDownloadReport={handleDownloadReport}
          onToggleAudio={() => setAudioEnabled((v) => !v)}
          isEmconActive={isEmconActive}
          hasHostile={injectedHostile}
          hasUnknown={injectedUnknown}
          autoDemoActive={autoDemoActive}
          audioEnabled={audioEnabled}
        />

        {/* Shortcut hint */}
        <button
          className="shortcut-hint"
          onClick={() => setShowShortcuts(true)}
          style={{
            position: 'fixed',
            bottom: 8,
            right: 12,
            background: 'rgba(0,255,65,0.06)',
            border: '1px solid rgba(0,255,65,0.12)',
            color: 'rgba(0,255,65,0.4)',
            padding: '3px 10px',
            cursor: 'pointer',
            fontSize: 8,
            letterSpacing: '0.15em',
            zIndex: 100,
            fontFamily: 'inherit',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = '#00ff41'; e.currentTarget.style.borderColor = 'rgba(0,255,65,0.3)' }}
          onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(0,255,65,0.4)'; e.currentTarget.style.borderColor = 'rgba(0,255,65,0.12)' }}
        >
          PRESS J FOR JUDGES &middot; ? FOR SHORTCUTS
        </button>
      </div>
    </>
  )
}

function generateReportText(report: any): string {
  const lines: string[] = []
  lines.push('='.repeat(72))
  lines.push('  SIGNAL INTELLIGENCE (SIGINT) REPORT')
  lines.push('  EchoSense Battlefield Communication Analyzer')
  lines.push('='.repeat(72))
  lines.push('')
  lines.push(`Report ID:      ${report.report_id}`)
  lines.push(`Generated:      ${report.generated_at}`)
  lines.push(`Classification: ${report.classification}`)
  lines.push('')
  lines.push('-'.repeat(72))
  lines.push('  EXECUTIVE SUMMARY')
  lines.push('-'.repeat(72))
  const s = report.summary
  lines.push(`Threat Level:         ${s.overall_threat_level}`)
  lines.push(`Total Emitters:       ${s.total_emitters_tracked}`)
  lines.push(`  Friendly:           ${s.friendly_count}`)
  lines.push(`  Unknown:            ${s.unknown_count}`)
  lines.push(`  Hostile:            ${s.hostile_count}`)
  lines.push(`EMCON Active:         ${s.emcon_active ? 'YES' : 'NO'}`)
  lines.push(`Signals Processed:    ${s.total_signals_processed}`)
  lines.push(`Classification Acc:   ${s.classification_accuracy}`)
  lines.push(`System Uptime:        ${s.uptime_seconds}s`)
  lines.push('')
  lines.push('-'.repeat(72))
  lines.push('  EMITTER DETAILS')
  lines.push('-'.repeat(72))
  for (const em of report.emitters) {
    lines.push(`  [${em.profile.toUpperCase()}] ${em.name} (${em.id})`)
    lines.push(
      `    Modulation: ${em.modulation} | Threat: ${em.threat_score}% | Confidence: ${em.confidence}% | Anomaly: ${em.anomaly_score}`
    )
  }
  lines.push('')
  lines.push('-'.repeat(72))
  lines.push('  ACTIVE ALERTS')
  lines.push('-'.repeat(72))
  for (const alert of report.alerts) {
    lines.push(`  * ${alert}`)
  }
  lines.push('')
  lines.push('-'.repeat(72))
  lines.push('  RECOMMENDATIONS')
  lines.push('-'.repeat(72))
  for (const rec of report.recommendations) {
    lines.push(`  > ${rec}`)
  }
  lines.push('')
  lines.push('='.repeat(72))
  lines.push('  END OF REPORT')
  lines.push('='.repeat(72))
  return lines.join('\n')
}

function SystemMetrics({
  emitters,
  injectedHostile,
  injectedUnknown,
  systemStats,
}: {
  emitters: Emitter[]
  injectedHostile: boolean
  injectedUnknown: boolean
  systemStats: SystemStats | null
}) {
  const status = injectedHostile ? 'RED' : injectedUnknown ? 'AMBER' : 'GREEN'
  const statusColor = injectedHostile ? '#ff2020' : injectedUnknown ? '#ffcc00' : '#00ff41'
  const hostile = emitters.filter((e) => e.type === 'hostile').length
  const unknown = emitters.filter((e) => e.type === 'unknown').length
  const friendly = emitters.filter((e) => e.type === 'friendly').length

  return (
    <div className="at-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      <div className="at-corner" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }} />

      <div style={{ padding: '8px 12px', borderBottom: '1px solid rgba(0,255,65,0.065)', flexShrink: 0 }}>
        <span className="at-label" style={{ color: '#00ff41', fontSize: 8.5, letterSpacing: '0.25em' }}>SYSTEM METRICS</span>
      </div>

      <div style={{ flex: 1, padding: '10px 12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ marginBottom: 10 }}>
          <div className="at-label" style={{ marginBottom: 4 }}>OPERATIONAL STATUS</div>
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: statusColor,
              textShadow: `0 0 18px ${statusColor}55`,
              lineHeight: 1,
            }}
            className={injectedHostile ? 'at-hostile' : undefined}
          >
            {status}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 10px' }}>
          <Metric label="SIGNALS" value={systemStats?.total_signals_processed.toLocaleString() || '0'} color="#00ff41" />
          <Metric label="ACCURACY" value={systemStats?.classification_accuracy || '0%'} color="rgba(0,255,65,0.45)" />
          <Metric label="FRIENDLY" value={String(friendly)} color="#00ff41" />
          <Metric label="UNKNOWN" value={String(unknown)} color={unknown > 0 ? '#ffcc00' : 'rgba(0,255,65,0.3)'} />
          <Metric label="HOSTILE" value={String(hostile)} color={hostile > 0 ? '#ff2020' : 'rgba(0,255,65,0.3)'} />
          <Metric label="UPTIME" value={`${systemStats?.uptime_seconds || 0}s`} color="rgba(0,255,65,0.4)" />
        </div>
      </div>
    </div>
  )
}

function Metric({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div>
      <div className="at-label" style={{ marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 10.5, fontWeight: 700, color, letterSpacing: '0.04em' }}>{value}</div>
    </div>
  )
}
