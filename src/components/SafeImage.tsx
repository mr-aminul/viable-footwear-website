'use client'

import {
  useEffect,
  useState,
  type ImgHTMLAttributes,
  type SyntheticEvent,
} from 'react'
import { MEDIA_FALLBACK } from '@/lib/catalog/media-url'
import { withMediaWidth } from '@/lib/media/storage-proxy'
import type { MediaWidth } from '@/lib/media/widths'

/** Soft storefront placeholder when product/site media fails to load. */
export const MEDIA_PLACEHOLDER = '/images/media-placeholder.svg'

type SafeImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src: string | null | undefined
  /**
   * Longest edge for pre-built storage variants (`….w{N}.webp`).
   * Use small values for thumbs/swatches, mid for cards, omit for hero/PDP.
   */
  maxWidth?: MediaWidth
}

function isBrandFallbackSrc(url: string): boolean {
  const path = url.split('?')[0] ?? url
  return path === MEDIA_FALLBACK || path.endsWith('/favicon.png')
}

/**
 * Brand logo fallback should sit small and centered — not fill the tile
 * like a product photo (`object-cover`).
 */
function withBrandFallbackClass(
  className: string | undefined,
  isBrandFallback: boolean,
): string | undefined {
  if (!isBrandFallback) return className
  const base = (className ?? '')
    .replace(/\bobject-cover\b/g, 'object-contain')
    .trim()
  return [base, 'object-contain p-[34%]'].filter(Boolean).join(' ')
}

/**
 * Always paints a working master URL first (SSR + first paint), then upgrades
 * to a width variant only after a silent probe succeeds. Missing variants never
 * flash the browser’s broken-image icon while JS is still loading.
 */
export function SafeImage({
  src,
  alt = '',
  maxWidth,
  onError,
  loading,
  decoding = 'async',
  className,
  ...rest
}: SafeImageProps) {
  const master = src || MEDIA_PLACEHOLDER
  const variant = withMediaWidth(master, maxWidth)
  const [current, setCurrent] = useState(master)

  useEffect(() => {
    const nextMaster = src || MEDIA_PLACEHOLDER
    const nextVariant = withMediaWidth(nextMaster, maxWidth)
    setCurrent(nextMaster)

    if (nextVariant === nextMaster || nextMaster === MEDIA_PLACEHOLDER) {
      return
    }

    let cancelled = false
    const probe = new window.Image()
    probe.onload = () => {
      if (!cancelled) setCurrent(nextVariant)
    }
    probe.onerror = () => {
      // Keep the master — do not touch the visible <img> with a 404 URL.
    }
    probe.src = nextVariant

    return () => {
      cancelled = true
      probe.onload = null
      probe.onerror = null
    }
  }, [src, maxWidth])

  function handleError(event: SyntheticEvent<HTMLImageElement>) {
    onError?.(event)
    if (current !== master && master !== MEDIA_PLACEHOLDER) {
      setCurrent(master)
      return
    }
    if (current !== MEDIA_PLACEHOLDER) {
      setCurrent(MEDIA_PLACEHOLDER)
    }
  }

  const isBrandFallback = isBrandFallbackSrc(current)

  return (
    <img
      {...rest}
      src={current}
      alt={alt}
      loading={loading}
      decoding={decoding}
      className={withBrandFallbackClass(className, isBrandFallback)}
      onError={handleError}
    />
  )
}
