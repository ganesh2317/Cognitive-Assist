'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { BackendEmitter, SystemStats } from '@/lib/echosense-store'

export interface WebSocketData {
  timestamp: string
  emitters: BackendEmitter[]
  global_alerts: string[]
  event_log: any[]
  system_stats: SystemStats
}

interface UseEchoSenseWebSocketOptions {
  onData?: (data: WebSocketData) => void
  onError?: (error: Error) => void
  onConnect?: () => void
  onDisconnect?: () => void
  url?: string
}

export function useEchoSenseWebSocket(options: UseEchoSenseWebSocketOptions = {}) {
  const [isConnected, setIsConnected] = useState(false)

  // Keep latest callbacks without re-creating socket effect
  const onDataRef = useRef(options.onData)
  const onErrorRef = useRef(options.onError)
  const onConnectRef = useRef(options.onConnect)
  const onDisconnectRef = useRef(options.onDisconnect)

  onDataRef.current = options.onData
  onErrorRef.current = options.onError
  onConnectRef.current = options.onConnect
  onDisconnectRef.current = options.onDisconnect

  // Build WebSocket URL once per option change
  const wsUrl = useMemo(() => {
    if (options.url) return options.url

    const apiBase = process.env.NEXT_PUBLIC_API_URL || ''
    if (typeof window !== 'undefined') {
      if (apiBase) {
        return apiBase.replace(/^http/, 'ws').replace(/\/$/, '') + '/ws'
      }
      return `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`
    }

    return 'ws://localhost:8000/ws'
  }, [options.url])

  const wsCandidates = useMemo(() => {
    const list = [wsUrl]
    if (!options.url) {
      list.push('ws://127.0.0.1:8000/ws')
      list.push('ws://localhost:8000/ws')
    }
    return Array.from(new Set(list))
  }, [wsUrl, options.url])

  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true

    function clearReconnectTimer() {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
        reconnectTimeoutRef.current = null
      }
    }

    function connect() {
      if (!mountedRef.current) return
      if (wsRef.current?.readyState === WebSocket.OPEN) return
      if (wsRef.current?.readyState === WebSocket.CONNECTING) return

      const targetUrl = wsCandidates[0]
      if (!targetUrl) return

      try {
        const ws = new WebSocket(targetUrl)
        wsRef.current = ws

        ws.onopen = () => {
          if (!mountedRef.current) return
          setIsConnected(true)
          onConnectRef.current?.()
        }

        ws.onmessage = (event: MessageEvent) => {
          if (!mountedRef.current) return
          try {
            const data: WebSocketData = JSON.parse(event.data)
            onDataRef.current?.(data)
          } catch (err) {
            onErrorRef.current?.(
              err instanceof Error ? err : new Error('Failed to parse WebSocket data')
            )
          }
        }

        ws.onerror = () => {
          if (!mountedRef.current) return
          setIsConnected(false)
          onErrorRef.current?.(new Error('WebSocket error'))
        }

        ws.onclose = () => {
          if (!mountedRef.current) return
          setIsConnected(false)
          onDisconnectRef.current?.()
          clearReconnectTimer()
          reconnectTimeoutRef.current = setTimeout(connect, 2000)
        }
      } catch (err) {
        onErrorRef.current?.(
          err instanceof Error ? err : new Error('Failed to connect to WebSocket')
        )

        if (!options.url && wsCandidates.length > 1) {
          const nextUrl = wsCandidates.find((u) => u !== targetUrl)
          if (nextUrl) {
            try {
              const ws = new WebSocket(nextUrl)
              wsRef.current = ws
              ws.onopen = () => {
                if (!mountedRef.current) return
                setIsConnected(true)
                onConnectRef.current?.()
              }
              ws.onmessage = (event: MessageEvent) => {
                if (!mountedRef.current) return
                try {
                  const data: WebSocketData = JSON.parse(event.data)
                  onDataRef.current?.(data)
                } catch (parseErr) {
                  onErrorRef.current?.(
                    parseErr instanceof Error ? parseErr : new Error('Failed to parse WebSocket data')
                  )
                }
              }
              ws.onerror = () => {
                if (!mountedRef.current) return
                setIsConnected(false)
                onErrorRef.current?.(new Error('WebSocket error'))
              }
              ws.onclose = () => {
                if (!mountedRef.current) return
                setIsConnected(false)
                onDisconnectRef.current?.()
                clearReconnectTimer()
                reconnectTimeoutRef.current = setTimeout(connect, 2000)
              }
              return
            } catch {
              // fallback to timer below
            }
          }
        }

        clearReconnectTimer()
        reconnectTimeoutRef.current = setTimeout(connect, 2000)
      }
    }

    connect()

    return () => {
      mountedRef.current = false
      clearReconnectTimer()
      if (wsRef.current) {
        wsRef.current.close()
        wsRef.current = null
      }
      setIsConnected(false)
    }
  }, [wsUrl, wsCandidates, options.url])

  return { isConnected, ws: wsRef.current }
}
