'use client'

import { useCallback, useEffect, useId, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { useSiteSettings } from '@/context/SiteSettingsContext'
import { EASE_OUT } from '@/lib/motion'
import { SafeImage } from '@/components/SafeImage'
import { resolveSiteMediaUrl } from '@/lib/website/media-url'
import {
  isMarketingPopupLive,
  markMarketingPopupDismissed,
  normalizeSiteHref,
  shouldSkipMarketingPopup,
  wasMarketingPopupDismissed,
} from '@/lib/website/marketing-popup'
import type { MarketingPopupContent } from '@/lib/website/types'

function campaignSignature(popups: MarketingPopupContent[]): string {
  return popups
    .map((p) => `${p.id}:${p.campaignKey}:${p.enabled}:${p.image}`)
    .join('|')
}

/**
 * Full-viewport marketing interstitial. When several popups are enabled,
 * visitors see them one after another (next opens after the previous closes).
 */
export function MarketingPopup() {
  const site = useSiteSettings()
  const popups = site.marketingPopups ?? []
  const pathname = usePathname()
  const reduceMotion = useReducedMotion()
  const titleId = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<MarketingPopupContent | null>(null)
  /** Ids closed this page visit so the next enabled popup can follow. */
  const [closedIds, setClosedIds] = useState<string[]>([])

  const dismiss = useCallback(() => {
    if (active) {
      markMarketingPopupDismissed(active.campaignKey, active.frequency)
      setClosedIds((prev) =>
        prev.includes(active.id) ? prev : [...prev, active.id],
      )
    }
    setOpen(false)
  }, [active])

  // Older builds set body.overflow = 'hidden' while the popup was open and
  // could leave the storefront permanently non-scrollable. Clear on mount.
  useEffect(() => {
    document.body.style.removeProperty('overflow')
  }, [])

  const signature = campaignSignature(popups)

  // New page or campaign set → restart the sequence.
  useEffect(() => {
    setOpen(false)
    setActive(null)
    setClosedIds((prev) => (prev.length === 0 ? prev : []))
  }, [pathname, signature])

  useEffect(() => {
    if (shouldSkipMarketingPopup(pathname)) {
      setActive(null)
      setOpen(false)
      return
    }

    const next =
      popups.find(
        (popup) =>
          !closedIds.includes(popup.id) &&
          isMarketingPopupLive(popup) &&
          !wasMarketingPopupDismissed(popup.campaignKey, popup.frequency),
      ) ?? null

    if (!next) {
      setActive(null)
      setOpen(false)
      return
    }

    setActive(next)
    const delayMs = Math.max(0, next.delaySeconds) * 1000
    const timer = window.setTimeout(() => setOpen(true), delayMs)
    return () => window.clearTimeout(timer)
  }, [pathname, signature, closedIds, popups])

  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismiss()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, dismiss])

  const imageUrl = active ? resolveSiteMediaUrl(active.image, '') : ''
  if (!active || !imageUrl) return null

  const href = normalizeSiteHref(active.href)
  const isExternal =
    href.startsWith('http://') || href.startsWith('https://')

  const creative = (
    <SafeImage
      src={imageUrl}
      alt={active.alt || 'Special offer'}
      maxWidth={1200}
      className="max-h-[min(78vh,720px)] w-full object-contain"
      draggable={false}
    />
  )

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key={`marketing-popup-${active.id}`}
          className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE_OUT }}
        >
          {/* Visual dim only — must not capture scroll/touch or the storefront freezes. */}
          <div className="absolute inset-0 bg-ink/70" aria-hidden />

          <motion.div
            className="pointer-events-auto relative z-10 w-full max-w-[min(92vw,420px)]"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.28, ease: EASE_OUT }}
          >
            <h2 id={titleId} className="sr-only">
              {active.alt || 'Special offer'}
            </h2>

            <button
              type="button"
              onClick={dismiss}
              className="absolute -right-2 -top-2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink shadow-lift transition hover:bg-cloud focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:-right-3 sm:-top-3"
              aria-label="Close"
            >
              <X size={18} strokeWidth={2.25} aria-hidden />
            </button>

            <div className="overflow-hidden rounded-2xl bg-transparent shadow-lift">
              {href ? (
                isExternal ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    onClick={dismiss}
                    className="block"
                  >
                    {creative}
                  </a>
                ) : (
                  <Link href={href} onClick={dismiss} className="block">
                    {creative}
                  </Link>
                )
              ) : (
                creative
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
