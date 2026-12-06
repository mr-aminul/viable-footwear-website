'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Heart, ShoppingBag } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import type { Product } from '@/lib/catalog/types'
import { productBadgeClassName } from '@/lib/catalog/badge'
import {
  productColorways,
  productPath,
  variantForColorway,
  type ProductColorwayOption,
} from '@/lib/catalog/product-colorways'
import { formatPrice } from '@/lib/brand'
import { DiscountChip } from '@/components/DiscountChip'
import { SafeImage } from '@/components/SafeImage'
import { enterTransition, springHover } from '@/lib/motion'
import { useCart } from '@/context/CartContext'
import { trackAddToCart, trackAddToWishlist } from '@/lib/analytics/events'
import { isProductPreorderEnabled } from '@/lib/orders/preorder'

interface ProductCardProps {
  product: Product
  index?: number
  /** Featured colorway for this tile (PLP shows one card per color). */
  colorwayKey?: string
  /** Visual-only tile (no cart/wishlist). For admin WYSIWYG previews. */
  preview?: boolean
}

/**
 * Merchandised product tile with wishlist + quick-add.
 */
export function ProductCard({
  product,
  index = 0,
  colorwayKey,
  preview = false,
}: ProductCardProps) {
  if (preview) {
    const colorways = productColorways(product)
    const selected =
      colorways.find((c) => c.key === colorwayKey) ?? colorways[0]
    return (
      <ProductCardView
        product={product}
        index={index}
        colorways={colorways}
        selectedColorKey={selected?.key ?? null}
        displayImage={selected?.imageUrl ?? undefined}
      />
    )
  }
  return (
    <ProductCardInteractive
      product={product}
      index={index}
      colorwayKey={colorwayKey}
    />
  )
}

function ProductCardInteractive({
  product,
  index,
  colorwayKey,
}: {
  product: Product
  index: number
  colorwayKey?: string
}) {
  const { toggleWishlist, isWishlisted, addToCart } = useCart()
  const wished = isWishlisted(product.id)
  const colorways = useMemo(() => productColorways(product), [product])
  const [selectedKey, setSelectedKey] = useState<string | null>(() => {
    if (colorwayKey && colorways.some((c) => c.key === colorwayKey)) {
      return colorwayKey
    }
    return colorways[0]?.key ?? null
  })

  useEffect(() => {
    if (colorways.length === 0) {
      setSelectedKey(null)
      return
    }
    // Listing identity changed — feature this tile’s colorway again.
    if (colorwayKey && colorways.some((c) => c.key === colorwayKey)) {
      setSelectedKey(colorwayKey)
      return
    }
    setSelectedKey((prev) =>
      prev && colorways.some((c) => c.key === prev) ? prev : colorways[0]!.key,
    )
  }, [colorways, colorwayKey])

  const selectedColorway =
    colorways.find((c) => c.key === selectedKey) ?? colorways[0]

  const defaultSize =
    product.sizes[Math.floor(product.sizes.length / 2)] ?? product.sizes[0]

  const preorderEnabled = isProductPreorderEnabled(product.preorderEnabled)
  const defaultVariant = selectedColorway
    ? variantForColorway(product.variants, selectedColorway.key, defaultSize)
    : product.variants.find((v) => v.sizeEu === defaultSize && v.stock > 0) ??
      product.variants.find((v) => v.stock > 0) ??
      (preorderEnabled ? product.variants[0] : undefined)

  const displayImage =
    selectedColorway?.imageUrl ?? product.image

  const href = productPath(product.slug, selectedColorway?.key)
  const canAdd = Boolean(
    defaultVariant &&
      (defaultVariant.stock >= 1 || preorderEnabled),
  )

  return (
    <ProductCardView
      product={product}
      index={index}
      href={href}
      displayImage={displayImage}
      colorways={colorways}
      selectedColorKey={selectedColorway?.key ?? null}
      onSelectColor={setSelectedKey}
      wished={wished}
      canAdd={canAdd}
      onToggleWishlist={() => {
        if (!wished) {
          trackAddToWishlist({
            item_id: product.id,
            item_name: product.name,
            item_category: product.categoryLabel || product.category,
            price: product.price,
            quantity: 1,
          })
        }
        toggleWishlist(product.id)
      }}
      onAddToCart={() => {
        if (!defaultVariant) return
        if (defaultVariant.stock < 1 && !preorderEnabled) return
        addToCart(product, defaultVariant.sizeEu, 1, defaultVariant.id)
        trackAddToCart({
          item_id: product.id,
          item_name: product.name,
          item_category: product.categoryLabel || product.category,
          price: product.price,
          quantity: 1,
          item_variant: product.requiresSize !== false
            ? `EU ${defaultVariant.sizeEu}`
            : defaultVariant.color?.trim() || undefined,
        })
      }}
    />
  )
}

function ProductCardView({
  product,
  index,
  href,
  displayImage,
  colorways = [],
  selectedColorKey = null,
  onSelectColor,
  wished = false,
  canAdd = true,
  onToggleWishlist,
  onAddToCart,
}: {
  product: Product
  index: number
  href?: string
  displayImage?: string
  colorways?: ProductColorwayOption[]
  selectedColorKey?: string | null
  onSelectColor?: (key: string) => void
  wished?: boolean
  canAdd?: boolean
  onToggleWishlist?: () => void
  onAddToCart?: () => void
}) {
  const reduceMotion = useReducedMotion()
  const interactive = Boolean(onToggleWishlist && onAddToCart)
  const imageSrc = displayImage ?? product.image
  const selectedColorway = colorways.find((c) => c.key === selectedColorKey)
  const showSwatches = colorways.length > 1
  const productHref =
    href ?? productPath(product.slug, selectedColorway?.key)
  // Big photo first; tiny color peeks wait so they don't steal bandwidth.
  const [swatchPhotosReady, setSwatchPhotosReady] = useState(false)

  useEffect(() => {
    setSwatchPhotosReady(false)
  }, [imageSrc])

  useEffect(() => {
    if (!showSwatches || swatchPhotosReady) return
    // Safety net if the hero never fires onLoad (cached/error).
    const timer = window.setTimeout(() => setSwatchPhotosReady(true), 1400)
    return () => window.clearTimeout(timer)
  }, [showSwatches, swatchPhotosReady, imageSrc])

  const media = (
    <div className="relative block aspect-square overflow-hidden bg-mist/40">
      <SafeImage
        src={imageSrc}
        alt={
          selectedColorway?.name
            ? `${product.name} — ${selectedColorway.name}`
            : product.name
        }
        maxWidth={640}
        className={[
          'absolute inset-0 h-full w-full object-cover will-change-transform',
          reduceMotion
            ? ''
            : 'transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]',
        ].join(' ')}
        loading={index < 4 ? 'eager' : 'lazy'}
        onLoad={() => setSwatchPhotosReady(true)}
      />
    </div>
  )

  const title = (
    <h3 className="text-[15px] font-semibold leading-snug text-ink transition-colors duration-150 group-hover:text-navy">
      {product.name}
    </h3>
  )

  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      whileHover={springHover(reduceMotion)}
      viewport={{ once: true, margin: '-40px' }}
      transition={enterTransition(reduceMotion, index * 0.04)}
      className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[1.35rem] bg-white shadow-card transition-shadow duration-500 ease-out hover:shadow-lift"
    >
      {product.badge && (
        <span
          className={`absolute left-3 top-3 z-10 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${productBadgeClassName(product.badge)}`}
        >
          {product.badge}
        </span>
      )}

      <button
        type="button"
        aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
        disabled={!interactive}
        onClick={(e) => {
          e.preventDefault()
          onToggleWishlist?.()
        }}
        className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-ink shadow-sm transition-colors duration-150 ease-out hover:bg-white disabled:pointer-events-none"
      >
        <Heart
          className={`h-4 w-4 transition-colors duration-150 ${
            wished ? 'fill-spark text-spark' : ''
          }`}
        />
      </button>

      {interactive ? (
        // Prefetch off: colorway PLP can render 100+ product links; prefetch
        // storms overload the server and soft-nav can leave URL≠page (Shop stuck).
        <Link href={productHref} prefetch={false}>
          {media}
        </Link>
      ) : (
        media
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-1 px-3 pb-3.5 pt-3 sm:px-4 sm:pb-4">
        {interactive ? (
          <Link href={productHref} prefetch={false}>
            {title}
          </Link>
        ) : (
          title
        )}
        <p className="text-[13px] text-mute">
          {product.subtitle?.trim() || product.categoryLabel}
          {selectedColorway?.name ? (
            <span className="text-mute"> {selectedColorway.name}</span>
          ) : null}
        </p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
              <span className="inline-flex max-w-full items-baseline gap-1">
                <span className="shrink-0 text-[15px] font-semibold text-ink">
                  {formatPrice(product.price)}
                </span>
                {product.compareAt ? (
                  <span className="text-[11px] leading-none text-mute line-through sm:text-[13px]">
                    {formatPrice(product.compareAt)}
                  </span>
                ) : null}
              </span>
              <DiscountChip
                price={product.price}
                compareAt={product.compareAt}
              />
            </div>
          </div>

          <button
            type="button"
            aria-label={`Add ${product.name} to cart`}
            disabled={!interactive || !canAdd}
            onClick={() => onAddToCart?.()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy text-white transition-colors duration-150 ease-out hover:bg-navy-deep active:scale-[0.97] disabled:opacity-40"
          >
            <ShoppingBag className="h-4 w-4" />
          </button>
        </div>

        {showSwatches ? (
          <ColorSwatchRow
            colorways={colorways}
            selectedKey={selectedColorKey}
            onSelect={(key) => onSelectColor?.(key)}
            interactive={interactive && Boolean(onSelectColor)}
            loadPhotos={swatchPhotosReady}
          />
        ) : null}
      </div>
    </motion.article>
  )
}

function ColorSwatchRow({
  colorways,
  selectedKey,
  onSelect,
  interactive,
  loadPhotos,
}: {
  colorways: ProductColorwayOption[]
  selectedKey: string | null
  onSelect: (key: string) => void
  interactive: boolean
  /** When false, keep peeks as soft placeholders so the hero can finish first. */
  loadPhotos: boolean
}) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [canScrollMore, setCanScrollMore] = useState(false)

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return

    const update = () => {
      setCanScrollMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => {
      el.removeEventListener('scroll', update)
      observer.disconnect()
    }
  }, [colorways.length])

  return (
    <div className="relative mt-3">
      <div
        ref={scrollerRef}
        className="flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="listbox"
        aria-label="Color options"
      >
        {colorways.map((colorway, index) => {
          const selected = colorway.key === selectedKey
          return (
            <button
              key={colorway.key}
              type="button"
              role="option"
              aria-selected={selected}
              aria-label={
                colorway.name
                  ? `Color ${colorway.name}`
                  : `Color ${index + 1}`
              }
              title={colorway.name ?? undefined}
              disabled={!interactive}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                onSelect(colorway.key)
              }}
              className={[
                'relative h-5 w-5 shrink-0 overflow-hidden rounded-[3px] border transition',
                selected
                  ? 'border-ink'
                  : 'border-black/10 hover:border-black/25',
                interactive ? 'cursor-pointer' : 'pointer-events-none',
              ].join(' ')}
            >
              {colorway.colorHex ? (
                <span
                  className="absolute inset-0"
                  style={{ backgroundColor: colorway.colorHex }}
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-mist text-[7px] font-semibold uppercase text-mute">
                  {(colorway.name ?? '?').slice(0, 1)}
                </span>
              )}
              {loadPhotos && colorway.imageUrl ? (
                <SafeImage
                  src={colorway.imageUrl}
                  alt=""
                  maxWidth={64}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 ease-out"
                  style={{ transitionDelay: `${Math.min(index, 8) * 45}ms` }}
                  onLoad={(event) => {
                    event.currentTarget.style.opacity = '1'
                  }}
                  draggable={false}
                />
              ) : null}
            </button>
          )
        })}
      </div>

      {canScrollMore ? (
        <button
          type="button"
          aria-label="Show more colors"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            scrollerRef.current?.scrollBy({ left: 48, behavior: 'smooth' })
          }}
          className="absolute -right-1 top-0 flex h-5 w-5 items-center justify-center bg-gradient-to-l from-white via-white to-transparent text-mute"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  )
}
