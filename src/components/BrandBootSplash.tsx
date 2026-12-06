'use client'

import { useEffect, useRef, useState } from 'react'

const HIDE_AFTER_MS = 2200
const FADE_MS = 420

/**
 * Covers the white flash on first paint with a short Viable logo moment,
 * then fades out once the page is usable (or after a short cap).
 */
export function BrandBootSplash() {
  const [visible, setVisible] = useState(true)
  const [fading, setFading] = useState(false)
  const startedRef = useRef(false)

  useEffect(() => {
    const boot = document.getElementById('viable-boot')
    if (boot) boot.remove()

    let fadeTimer: number | undefined
    let hideTimer: number | undefined
    let readyTimer: number | undefined
    let idleId: number | undefined
    let cancelled = false

    const startFade = () => {
      if (cancelled || startedRef.current) return
      startedRef.current = true
      setFading(true)
      fadeTimer = window.setTimeout(() => {
        if (!cancelled) setVisible(false)
      }, FADE_MS)
    }

    const onReady = () => {
      readyTimer = window.setTimeout(startFade, 180)
    }

    if (document.readyState === 'complete') {
      onReady()
    } else {
      window.addEventListener('load', onReady, { once: true })
    }

    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(() => onReady(), { timeout: 1200 })
    }

    hideTimer = window.setTimeout(startFade, HIDE_AFTER_MS)

    return () => {
      cancelled = true
      window.removeEventListener('load', onReady)
      if (fadeTimer) window.clearTimeout(fadeTimer)
      if (hideTimer) window.clearTimeout(hideTimer)
      if (readyTimer) window.clearTimeout(readyTimer)
      if (
        idleId != null &&
        typeof window.cancelIdleCallback === 'function'
      ) {
        window.cancelIdleCallback(idleId)
      }
    }
  }, [])

  if (!visible) return null

  return (
    <div
      aria-hidden
      className={[
        'pointer-events-none fixed inset-0 z-[9999] flex items-center justify-center bg-navy-deep transition-opacity ease-out',
        fading ? 'opacity-0' : 'opacity-100',
      ].join(' ')}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      <img
        src="/logo.png?v=20261206"
        alt=""
        width={200}
        height={52}
        className="h-10 w-auto animate-pulse md:h-12"
        decoding="async"
        fetchPriority="high"
      />
    </div>
  )
}
