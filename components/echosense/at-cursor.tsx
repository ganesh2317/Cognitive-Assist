'use client'

import { useEffect, useRef, useState } from 'react'

export default function ATCursor() {
  const dotRef  = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const posRef  = useRef({ x: -100, y: -100 })
  const ringPos = useRef({ x: -100, y: -100 })
  const rafRef  = useRef(0)
  const [clicking, setClicking] = useState(false)

  useEffect(() => {
    const move = (e: MouseEvent) => {
      posRef.current = { x: e.clientX, y: e.clientY }
      if (dotRef.current) {
        dotRef.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`
      }
    }

    // Laggy ring follows dot
    const animateRing = () => {
      ringPos.current.x += (posRef.current.x - ringPos.current.x) * 0.12
      ringPos.current.y += (posRef.current.y - ringPos.current.y) * 0.12
      if (ringRef.current) {
        ringRef.current.style.transform = `translate(${ringPos.current.x}px, ${ringPos.current.y}px)`
      }
      rafRef.current = requestAnimationFrame(animateRing)
    }

    const down = () => setClicking(true)
    const up   = () => setClicking(false)

    window.addEventListener('mousemove', move, { passive: true })
    window.addEventListener('mousedown', down)
    window.addEventListener('mouseup', up)
    rafRef.current = requestAnimationFrame(animateRing)

    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mousedown', down)
      window.removeEventListener('mouseup', up)
      cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <>
      {/* Dot — sharp, instant */}
      <div
        ref={dotRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: clicking ? 3 : 4,
          height: clicking ? 3 : 4,
          background: '#00ff41',
          boxShadow: '0 0 6px #00ff41, 0 0 14px rgba(0,255,65,0.5)',
          borderRadius: '50%',
          pointerEvents: 'none',
          zIndex: 99999,
          willChange: 'transform',
          marginTop: clicking ? '-1.5px' : '-2px',
          marginLeft: clicking ? '-1.5px' : '-2px',
          transition: 'width 0.1s, height 0.1s, margin 0.1s',
        }}
      />

      {/* Ring — lagged, AT-style */}
      <div
        ref={ringRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: clicking ? 18 : 28,
          height: clicking ? 18 : 28,
          border: `1px solid ${clicking ? 'rgba(0,255,65,0.9)' : 'rgba(0,255,65,0.45)'}`,
          borderRadius: '50%',
          pointerEvents: 'none',
          zIndex: 99998,
          willChange: 'transform',
          marginTop: clicking ? '-9px' : '-14px',
          marginLeft: clicking ? '-9px' : '-14px',
          transition: 'width 0.18s, height 0.18s, margin 0.18s, border-color 0.18s, border-width 0.18s',
        }}
      />
    </>
  )
}
