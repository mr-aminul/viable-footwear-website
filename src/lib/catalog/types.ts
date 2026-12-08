import type { ProductBadge } from '@/lib/catalog/constants'
import type { SizeChartTable } from '@/lib/catalog/size-chart-table'

/** Storefront gallery image; `color` tags a colorway name (null = shared). */
export type ProductImage = {
  url: string
  /** Colorway name (matches variant.color). Null = shared / unassigned. */
  color: string | null
  colorHex: string | null
}

/** Storefront-facing product (cart + cards + PDP). */
export type Product = {
  id: string
  name: string
  slug: string
  category: string
  categoryLabel: string
  price: number
  compareAt?: number
  image: string
  images: ProductImage[]
  videoUrl?: string
  colors: string[]
  sizes: number[]
  /**
   * When true (default), shoppers pick an EU size.
   * When false, product is one-size (bags, accessories) — no size UI.
   */
  requiresSize: boolean
  /**
   * When true (default), sold-out sizes can be pre-ordered.
   * Admin can turn this off per product.
   */
  preorderEnabled: boolean
  /** Active variants for stock-aware add-to-cart. */
  variants: ProductVariantView[]
  badge: ProductBadge
  description: string
  /** Material/style line under the title (e.g. “suede”). */
  subtitle?: string
  /**
   * Special instructions text (e.g. sizing tip).
   * Shown on the PDP only when `specialInstructionsEnabled` is true.
   */
  note?: string
  /** When true, show `note` below size selection / buy actions. */
  specialInstructionsEnabled: boolean
  /**
   * Product-specific size chart table. When set, overrides the global site chart.
   * When null/undefined, shoppers see the global chart.
   */
  sizeChartTable?: SizeChartTable | null
  /** @deprecated Prefer `sizeChartTable`. Kept for older uploaded chart images. */
  sizeChartUrl?: string
  /** @deprecated Prefer `sizeChartTable`. */
  sizeChartPath?: string
  /** Materials accordion body. */
  materials?: string
  /** Care / manufacturer accordion body. */
  careInfo?: string
  featured?: boolean
  weightKg: number
  seoTitle?: string
  seoDescription?: string
}

export type ProductVariantView = {
  id: string
  sizeEu: number
  color: string | null
  colorHex: string | null
  /** Gallery image assigned to this variant (color photo). */
  imageUrl: string | null
  stock: number
  sku: string | null
}

export type CategoryView = {
  id: string
  name: string
  slug: string
  image: string
  count: number
  seoTitle?: string
  seoDescription?: string
}

export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string }

/** Admin picker row for You May Also Like. */
export type RelatedProductOption = {
  id: string
  name: string
  slug: string
  active: boolean
}

/** Flat variant row for the admin Inventory page. */
export type AdminInventoryRow = {
  variantId: string
  productId: string
  productName: string
  productSlug: string
  productActive: boolean
  sizeEu: number
  color: string | null
  colorHex: string | null
  sku: string | null
  stock: number
  variantActive: boolean
}
