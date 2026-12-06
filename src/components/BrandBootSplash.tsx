'use client'

import { useEffect, useRef } from 'react'

const MAX_BOOT_MS = 900
const FADE_MS = 350

/**
 * Clears the CSS `html.boot` cover quickly after first paint.
 * Does not wait for full window load (that kept the logo up for many seconds).
 */
export function BrandBootSplash() {
  const doneRef = useRef(false)

  useEffect(() => {
    let startTimer: number | undefined
    let removeTimer: number | undefined
    let capTimer: number | undefined
    let cancelled = false

    const finish = () => {
      if (cancelled || doneRef.current) return
      doneRef.current = true
      document.documentElement.classList.add('booted')
      removeTimer = window.setTimeout(() => {
        document.documentElement.classList.remove('boot')
      }, FADE_MS)
    }

    startTimer = window.setTimeout(finish, 420)
    capTimer = window.setTimeout(finish, MAX_BOOT_MS)

    return () => {
      cancelled = true
      if (startTimer) window.clearTimeout(startTimer)
      if (removeTimer) window.clearTimeout(removeTimer)
      if (capTimer) window.clearTimeout(capTimer)
    }
  }, [])

  return null
}
