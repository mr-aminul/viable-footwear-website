import { SITE_MEDIA_BUCKET } from '@/lib/website/constants'
import { toProxiedMediaUrl } from '@/lib/media/storage-proxy'
import { preferCompressedPromoImage } from '@/lib/website/promo-images'

/**
 * Resolve a site media path (public `/…`, absolute URL, or storage object path).
 * Storage objects use `/api/media/…` (Caddy → MinIO in production).
 */
export function resolveSiteMediaUrl(
  path: string | null | undefined,
  fallback = '/images/hero.webp',
): string {
  const resolved = toProxiedMediaUrl(path, SITE_MEDIA_BUCKET, fallback)
  return preferCompressedPromoImage(resolved)
}
