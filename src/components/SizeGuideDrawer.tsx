'use client'

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'

type SizeGuideDrawerProps = {
  open: boolean
  onClose: () => void
  /** Size chart image URL for this product (custom) or global fallback. */
  chartImageUrl?: string | null
  title?: string
}

const panelTransition = { duration: 0.12, ease: [0.22, 1, 0.36, 1] as const }
const overlayTransition = { duration: 0.1 }

export function SizeGuideDrawer({
  open,
  onClose,
  chartImageUrl,
  title = 'Size chart',
}: SizeGuideDrawerProps) {
  const reduceMotion = useReducedMotion()
  const imageUrl = chartImageUrl?.trim() || ''

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open ? (
        <>
          <motion.button
            type="button"
            aria-label="Close size chart"
            className="fixed inset-0 z-[80] bg-ink/40 backdrop-blur-sm"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : overlayTransition}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-guide-title"
            className="fixed inset-y-0 right-0 z-[90] flex w-[min(100vw,520px)] flex-col bg-white shadow-lift"
            initial={reduceMotion ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reduceMotion ? undefined : { x: '100%' }}
            transition={reduceMotion ? { duration: 0 } : panelTransition}
          >
            <div className="flex items-center justify-between border-b border-cloud px-5 py-4">
              <h2
                id="size-guide-title"
                className="font-display text-xl font-extrabold tracking-tight text-ink"
              >
                {title}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-mist"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              {imageUrl ? (
                <div className="overflow-hidden rounded-xl border border-cloud bg-mist/30">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt={`${title} for this product`}
                    className="h-auto w-full object-contain"
                  />
                </div>
              ) : (
                <p className="text-[13px] leading-relaxed text-mute">
                  Size chart image is not available for this product yet.
                </p>
              )}
            </div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
