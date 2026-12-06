'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const SHOW_MS = 1600
const FADE_MS = 480
const MAX_BOOT_MS = 2400

const ORBS = [
  { x: '12%', y: '22%', size: 180, delay: 0, color: 'rgba(227,28,35,0.22)' },
  { x: '78%', y: '18%', size: 220, delay: 0.15, color: 'rgba(42,74,122,0.55)' },
  { x: '70%', y: '72%', size: 260, delay: 0.28, color: 'rgba(227,28,35,0.14)' },
  { x: '18%', y: '68%', size: 200, delay: 0.4, color: 'rgba(255,255,255,0.08)' },
  { x: '48%', y: '40%', size: 320, delay: 0.1, color: 'rgba(26,54,104,0.45)' },
] as const

/**
 * Stage-lit boot moment: moving lights behind the Viable mark, then a clean exit.
 * Clears `html.boot` so admin + store never stay stuck on the cover.
 */
export function BrandBootSplash() {
  const reduceMotion = useReducedMotion()
  const [visible, setVisible] = useState(true)
  const [fading, setFading] = useState(false)
  const doneRef = useRef(false)

  useEffect(() => {
    let fadeTimer: number | undefined
    let removeTimer: number | undefined
    let showTimer: number | undefined
    let capTimer: number | undefined
    let cancelled = false

    const finish = () => {
      if (cancelled || doneRef.current) return
      doneRef.current = true
      setFading(true)
      document.documentElement.classList.add('booted')
      fadeTimer = window.setTimeout(() => {
        if (!cancelled) setVisible(false)
        document.documentElement.classList.remove('boot')
      }, FADE_MS)
    }

    showTimer = window.setTimeout(finish, reduceMotion ? 400 : SHOW_MS)
    capTimer = window.setTimeout(finish, reduceMotion ? 700 : MAX_BOOT_MS)

    return () => {
      cancelled = true
      if (showTimer) window.clearTimeout(showTimer)
      if (capTimer) window.clearTimeout(capTimer)
      if (fadeTimer) window.clearTimeout(fadeTimer)
      if (removeTimer) window.clearTimeout(removeTimer)
    }
  }, [reduceMotion])

  if (!visible) return null

  return (
    <div
      aria-hidden
      className={[
        'pointer-events-none fixed inset-0 z-[9999] overflow-hidden bg-navy-deep transition-opacity ease-out',
        fading ? 'opacity-0' : 'opacity-100',
      ].join(' ')}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      {/* Stage floor glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_115%,rgba(227,28,35,0.28)_0%,transparent_55%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_-10%,rgba(255,255,255,0.12)_0%,transparent_45%)]" />

      {!reduceMotion ? (
        <>
          {/* Sweeping stage beams */}
          <motion.div
            className="absolute left-1/2 top-[-20%] h-[140%] w-[38%] origin-top -translate-x-1/2 bg-[linear-gradient(180deg,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0.03)_42%,transparent_70%)] blur-2xl"
            initial={{ rotate: -18, opacity: 0.35 }}
            animate={{ rotate: [-18, 16, -12], opacity: [0.25, 0.55, 0.3] }}
            transition={{ duration: 2.4, ease: 'easeInOut', repeat: Infinity }}
          />
          <motion.div
            className="absolute left-1/2 top-[-25%] h-[140%] w-[28%] origin-top -translate-x-1/2 bg-[linear-gradient(180deg,rgba(227,28,35,0.22)_0%,rgba(227,28,35,0.05)_40%,transparent_68%)] blur-xl"
            initial={{ rotate: 14, opacity: 0.3 }}
            animate={{ rotate: [14, -20, 10], opacity: [0.2, 0.45, 0.25] }}
            transition={{
              duration: 2.8,
              ease: 'easeInOut',
              repeat: Infinity,
              delay: 0.2,
            }}
          />

          {/* Floating light orbs */}
          {ORBS.map((orb, i) => (
            <motion.span
              key={i}
              className="absolute rounded-full blur-3xl"
              style={{
                left: orb.x,
                top: orb.y,
                width: orb.size,
                height: orb.size,
                marginLeft: -orb.size / 2,
                marginTop: -orb.size / 2,
                background: orb.color,
              }}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{
                opacity: [0.35, 0.85, 0.4],
                scale: [0.85, 1.15, 0.95],
                x: [0, i % 2 === 0 ? 18 : -16, 0],
                y: [0, i % 2 === 0 ? -14 : 12, 0],
              }}
              transition={{
                duration: 2.6 + i * 0.15,
                delay: orb.delay,
                ease: 'easeInOut',
                repeat: Infinity,
              }}
            />
          ))}

          {/* Soft spark particles */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <motion.span
              key={`spark-${i}`}
              className="absolute h-1 w-1 rounded-full bg-white/80"
              style={{
                left: `${18 + i * 12}%`,
                top: `${30 + (i % 3) * 16}%`,
              }}
              animate={{
                opacity: [0, 1, 0],
                y: [10, -28],
                scale: [0.6, 1.2, 0.4],
              }}
              transition={{
                duration: 1.8,
                delay: 0.2 + i * 0.18,
                ease: 'easeOut',
                repeat: Infinity,
              }}
            />
          ))}
        </>
      ) : null}

      {/* Center stage mark */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.div
          className="relative flex flex-col items-center"
          initial={reduceMotion ? false : { opacity: 0, scale: 0.88, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          {!reduceMotion ? (
            <motion.span
              className="pointer-events-none absolute -inset-10 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.2)_0%,transparent_70%)]"
              animate={{ opacity: [0.25, 0.7, 0.3], scale: [0.92, 1.08, 1] }}
              transition={{ duration: 1.8, ease: 'easeInOut', repeat: Infinity }}
            />
          ) : null}
          <img
            src="/logo.png?v=20261206"
            alt=""
            width={220}
            height={56}
            className="relative z-10 h-11 w-auto drop-shadow-[0_0_28px_rgba(255,255,255,0.25)] md:h-14"
            decoding="async"
            fetchPriority="high"
          />
          {!reduceMotion ? (
            <motion.span
              className="mt-5 h-px w-16 origin-center bg-gradient-to-r from-transparent via-white/70 to-transparent"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: [0, 1, 0.65] }}
              transition={{ delay: 0.35, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            />
          ) : null}
        </motion.div>
      </div>

      {/* Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(8,16,36,0.55)_100%)]" />
    </div>
  )
}
