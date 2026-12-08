import type { Product } from '@/lib/catalog/types'

/**
 * Drop PDP-only fields before shipping products to shop/home/wishlist
 * client trees — keeps cards working without megabytes of copy/SEO/video.
 */
export function toStoreListingProduct(product: Product): Product {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    category: product.category,
    categoryLabel: product.categoryLabel,
    price: product.price,
    compareAt: product.compareAt,
    image: product.image,
    images: product.images,
    colors: product.colors,
    sizes: product.sizes,
    requiresSize: product.requiresSize,
    preorderEnabled: product.preorderEnabled,
    variants: product.variants,
    badge: product.badge,
    description: '',
    subtitle: product.subtitle,
    specialInstructionsEnabled: false,
    featured: product.featured,
    weightKg: product.weightKg,
  }
}

export function toStoreListingProducts(products: Product[]): Product[] {
  return products.map(toStoreListingProduct)
}
