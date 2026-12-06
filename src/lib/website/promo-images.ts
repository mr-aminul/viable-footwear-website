/** Heavy default PNG promos → compressed WebP siblings (same basename). */
const STATIC_PROMO_WEBP: Record<string, string> = {
  '/images/hero.png': '/images/hero.webp',
  '/images/promo-autumn.png': '/images/promo-autumn.webp',
  '/images/promo-summer.png': '/images/promo-summer.webp',
  '/images/promo-summer-sale.png': '/images/promo-summer-sale.webp',
  '/images/promos/promo-crocs-navy.png': '/images/promos/promo-crocs-navy.webp',
  '/images/promos/promo-sneaker-red.png':
    '/images/promos/promo-sneaker-red.webp',
}

/** Prefer WebP when CMS/defaults still point at the old PNG path. */
export function preferCompressedPromoImage(path: string): string {
  const cleaned = path.trim()
  return STATIC_PROMO_WEBP[cleaned] ?? cleaned
}
