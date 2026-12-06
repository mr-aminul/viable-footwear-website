'use client'

import {
  useEffect,
  useRef,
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

function stripQuery(url: string): string {
  return url.split('?')[0] ?? url
}

/**
 * Prefer pre-built width variants in HTML (fast cards/LCP). If a variant is
 * missing, fall back to the master, then the soft placeholder — never leave
 * the browser broken-image icon.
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
  const preferred = withMediaWidth(master, maxWidth)
  const [current, setCurrent] = useState(preferred)
  const imgRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    setCurrent(withMediaWidth(src || MEDIA_PLACEHOLDER, maxWidth))
  }, [src, maxWidth])

  function fallBackFrom(failedUrl: string) {
    const failedPath = stripQuery(failedUrl)
    const masterPath = stripQuery(master)
    if (failedPath !== masterPath && master !== MEDIA_PLACEHOLDER) {
      setCurrent(master)
      return
    }
    if (failedPath !== MEDIA_PLACEHOLDER) {
      setCurrent(MEDIA_PLACEHOLDER)
    }
  }

  // Image may 404 before React attaches onError (above-the-fold SSR). Recover.
  useEffect(() => {
    const el = imgRef.current
    if (!el) return
    if (el.complete && el.naturalWidth === 0) {
      fallBackFrom(current)
    }
    // fallBackFrom closes over current intentionally for this paint.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])

  function handleError(event: SyntheticEvent<HTMLImageElement>) {
    onError?.(event)
    fallBackFrom(current)
  }

  const isBrandFallback = isBrandFallbackSrc(current)

  return (
    <img
      {...rest}
      ref={imgRef}
      src={current}
      alt={alt}
      loading={loading}
      decoding={decoding}
      className={withBrandFallbackClass(className, isBrandFallback)}
      onError={handleError}
    />
  )
}
