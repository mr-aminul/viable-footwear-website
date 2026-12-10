'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { EASE_OUT } from '@/lib/motion'

export type ToastMessage = {
  id: string
  title: string
  message?: string
  tone?: 'error' | 'info' | 'success'
}

type Listener = (toast: ToastMessage) => void

const listeners = new Set<Listener>()

export function showToast(input: Omit<ToastMessage, 'id'>) {
  const toast: ToastMessage = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tone: 'error',
    ...input,
  }
  for (const listener of listeners) listener(toast)
}

export function ToastHost({
  placement = 'bottom',
}: {
  /** Storefront uses bottom; admin uses top-center like FN People Performance. */
  placement?: 'bottom' | 'top-center'
}) {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const reduceMotion = useReducedMotion()
  const isTop = placement === 'top-center'

  useEffect(() => {
    const onToast: Listener = (toast) => {
      setToasts((prev) => [...prev.slice(-2), toast])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id))
      }, 4000)
    }
    listeners.add(onToast)
    return () => {
      listeners.delete(onToast)
    }
  }, [])

  const toneClass = (tone: ToastMessage['tone']) => {
    if (tone === 'success') return 'border-navy/20 bg-white text-ink'
    if (tone === 'info') return 'border-navy/20 bg-white text-ink'
    return 'border-spark/30 bg-white text-ink'
  }

  const titleClass = (tone: ToastMessage['tone']) => {
    if (tone === 'success' || tone === 'info') return 'text-navy'
    return 'text-spark'
  }

  return (
    <div
      className={
        isTop
          ? 'pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4'
          : 'pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex flex-col items-center gap-2 px-4 lg:bottom-6'
      }
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: isTop ? -10 : 12 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={
              reduceMotion
                ? undefined
                : { opacity: 0, y: isTop ? -8 : 8 }
            }
            transition={{ duration: 0.25, ease: EASE_OUT }}
            className={[
              'pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-lift',
              isTop ? 'w-auto min-w-[12rem] max-w-md' : 'w-full max-w-md',
              toneClass(toast.tone),
            ].join(' ')}
            role="status"
          >
            <div className="min-w-0 flex-1">
              <p
                className={[
                  'text-[13px] font-semibold',
                  titleClass(toast.tone),
                ].join(' ')}
              >
                {toast.title}
              </p>
              {toast.message ? (
                <p className="mt-0.5 text-[13px] text-ink/80">{toast.message}</p>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Dismiss"
              className="rounded-lg p-1 text-mute hover:bg-mist hover:text-ink"
              onClick={() =>
                setToasts((prev) => prev.filter((t) => t.id !== toast.id))
              }
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
