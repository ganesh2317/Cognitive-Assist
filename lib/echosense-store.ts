'use client'

export type EmitterProfile = 'Friendly' | 'Unknown' | 'Hostile' | 'Spoofed'
export type EmitterType = 'friendly' | 'unknown' | 'hostile' | 'spoofed'

export interface SpectralData {
  xf: number[]
  yf: number[]
}

export interface BackendEmitter {
  emitter_id: string
  emitter_name: string
  profile: EmitterProfile
  modulation: string
  threat_score: number
  confidence: number
  anomaly_score: number
  spectral_data: SpectralData
  alerts: string[]
}

export interface Emitter {
  id: string
  emitter_name: string
  profile: EmitterProfile
  type: EmitterType
  modulation: string
  threat_score: number
  confidence: number
  anomaly_score: number
  angle: number
  distance: number
  breached?: boolean
  label?: string
}

export interface SystemStats {
  total_signals_processed: number
  classification_accuracy: string
  uptime_seconds: number
  emcon_active: boolean
  emcon_duration: number
  active_alerts: number
}

export interface Alert {
  id: string
  timestamp: Date
  level: 'info' | 'warning' | 'critical'
  message: string
}

export interface DashboardState {
  isEmconActive: boolean
  uptime: number
  wsStatus: 'connected' | 'disconnected' | 'demo'
  emitters: Emitter[]
  alerts: Alert[]
  threatHistory: { time: number; score: number; hostile: number; unknown: number }[]
  spectrumData: number[][]
}

export const INITIAL_EMITTERS: Emitter[] = [
  {
    id: 'UNIT-01',
    emitter_name: 'Unit Alpha',
    profile: 'Friendly',
    type: 'friendly',
    modulation: 'AM',
    threat_score: 2,
    confidence: 92,
    anomaly_score: 0.02,
    angle: 45,
    distance: 0.35,
    label: 'ALPHA',
  },
  {
    id: 'UNIT-02',
    emitter_name: 'Unit Bravo',
    profile: 'Friendly',
    type: 'friendly',
    modulation: 'FM',
    threat_score: 5,
    confidence: 89,
    anomaly_score: 0.03,
    angle: 160,
    distance: 0.55,
    label: 'BRAVO',
  },
  {
    id: 'UNIT-03',
    emitter_name: 'Unit Charlie',
    profile: 'Friendly',
    type: 'friendly',
    modulation: 'PSK',
    threat_score: 3,
    confidence: 94,
    anomaly_score: 0.01,
    angle: 270,
    distance: 0.45,
    label: 'CHARLIE',
  },
]

export function generateSpectrumRow(prevRow?: number[]): number[] {
  const len = 64
  const row: number[] = []
  for (let i = 0; i < len; i++) {
    const prev = prevRow?.[i] ?? Math.random() * 30
    const noise = (Math.random() - 0.5) * 20
    const val = Math.max(0, Math.min(255, prev * 0.8 + noise + 10))
    // Add signal peaks at certain freq bands
    const peakBoost =
      (i > 12 && i < 16) ? 80 + Math.random() * 60 :
      (i > 32 && i < 36) ? 60 + Math.random() * 80 :
      (i > 50 && i < 54) ? 40 + Math.random() * 50 : 0
    row.push(Math.min(255, val + peakBoost))
  }
  return row
}

export function scoreToColor(score: number): string {
  if (score > 75) return '#ff3131'
  if (score > 40) return '#ffd700'
  return '#00ff41'
}

export function alertLevel(level: Alert['level']) {
  if (level === 'critical') return '#ff3131'
  if (level === 'warning') return '#ffd700'
  return '#00ff41'
}

export function profileToType(profile: EmitterProfile): EmitterType {
  switch (profile) {
    case 'Friendly': return 'friendly'
    case 'Unknown': return 'unknown'
    case 'Hostile': return 'hostile'
    case 'Spoofed': return 'spoofed'
    default: return 'friendly'
  }
}

// Stable position cache to prevent emitter jitter on radar
const emitterPositionCache: Record<string, { angle: number; distance: number }> = {}

export function backendEmitterToEmitter(be: BackendEmitter, index: number): Emitter {
  const type = profileToType(be.profile)

  // Use cached position or generate a stable one based on emitter ID
  if (!emitterPositionCache[be.emitter_id]) {
    // Deterministic position based on emitter ID hash
    let hash = 0
    for (let i = 0; i < be.emitter_id.length; i++) {
      hash = ((hash << 5) - hash) + be.emitter_id.charCodeAt(i)
      hash |= 0
    }
    const angle = ((Math.abs(hash) % 360) + index * 90) % 360
    const distance = 0.25 + (Math.abs(hash >> 8) % 50) / 100
    emitterPositionCache[be.emitter_id] = { angle, distance }
  }

  const pos = emitterPositionCache[be.emitter_id]

  return {
    id: be.emitter_id,
    emitter_name: be.emitter_name,
    profile: be.profile,
    type,
    modulation: be.modulation,
    threat_score: be.threat_score,
    confidence: be.confidence,
    anomaly_score: be.anomaly_score,
    angle: pos.angle,
    distance: pos.distance,
    label: be.emitter_name.split(' ').pop() || be.emitter_id,
  }
}

export function clearPositionCache() {
  for (const key of Object.keys(emitterPositionCache)) {
    delete emitterPositionCache[key]
  }
}
