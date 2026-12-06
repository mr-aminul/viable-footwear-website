'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search } from 'lucide-react'
import type { CategoryView, Product } from '@/lib/catalog/types'
import {
  expandProductsByColorway,
  productColorways,
} from '@/lib/catalog/product-colorways'
import { ProductCard } from '@/components/ProductCard'
import { DeferWhenVisible } from '@/components/DeferWhenVisible'
import { trackSearch } from '@/lib/analytics/events'
import { isPreorderOnlyListing } from '@/lib/orders/preorder'

/** First grid rows mount immediately; the rest wait until near the viewport. */
const EAGER_SHOP_CARDS = 8
/** Only render this many cards at first; “Show more” reveals the next batch. */
const SHOP_PAGE_SIZE = 24

export function ShopPage({
  products,
  categories,
}: {
  products: Product[]
  categories: CategoryView[]
}) {
  const router = useRouter()
  const params = useSearchParams()
  const category = params.get('category') ?? 'all'
  const saleOnly = params.get('sale') === '1'
  const preorderOnly = params.get('preorder') === '1'
  const queryParam = params.get('q') ?? ''
  const focusSearch = params.get('focus') === 'search'
  const [sort, setSort] = useState('featured')
  const [query, setQuery] = useState(queryParam)
  const [visibleCount, setVisibleCount] = useState(SHOP_PAGE_SIZE)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setQuery(queryParam)
  }, [queryParam])

  useEffect(() => {
    if (!focusSearch) return
    searchRef.current?.focus()
  }, [focusSearch])

  // New filter/sort/search → show the first batch again.
  useEffect(() => {
    setVisibleCount(SHOP_PAGE_SIZE)
  }, [category, saleOnly, preorderOnly, sort, queryParam, products])

  const filtered = useMemo(() => {
    let list =
      category === 'all'
        ? products
        : products.filter((p) => p.category === category)
    if (saleOnly) list = list.filter((p) => p.badge === 'Sale' || p.compareAt)

    let listings = expandProductsByColorway(list)

    if (preorderOnly) {
      listings = listings.filter(({ product, colorwayKey }) =>
        isPreorderOnlyListing(product, colorwayKey),
      )
    }

    const needle = query.trim().toLowerCase()
    if (needle) {
      listings = listings.filter(({ product, colorwayKey }) => {
        const colorName =
          productColorways(product).find((c) => c.key === colorwayKey)?.name ??
          ''
        return (
          product.name.toLowerCase().includes(needle) ||
          product.categoryLabel.toLowerCase().includes(needle) ||
          (product.subtitle?.toLowerCase().includes(needle) ?? false) ||
          colorName.toLowerCase().includes(needle)
        )
      })
    }

    if (sort === 'price-asc') {
      listings = [...listings].sort(
        (a, b) => a.product.price - b.product.price,
      )
    }
    if (sort === 'price-desc') {
      listings = [...listings].sort(
        (a, b) => b.product.price - a.product.price,
      )
    }
    if (sort === 'featured') {
      listings = [...listings].sort(
        (a, b) => Number(b.product.featured) - Number(a.product.featured),
      )
    }
    return listings
  }, [category, saleOnly, preorderOnly, sort, products, query])

  const setParams = (next: URLSearchParams | Record<string, string>) => {
    const qs =
      next instanceof URLSearchParams
        ? next.toString()
        : new URLSearchParams(next).toString()
    router.push(qs ? `/shop?${qs}` : '/shop')
  }

  const setCategory = (id: string) => {
    const next = new URLSearchParams(params.toString())
    next.delete('sale')
    next.delete('focus')
    if (id === 'all') next.delete('category')
    else next.set('category', id)
    setParams(next)
  }

  const setPreorderOnly = () => {
    const next = new URLSearchParams(params.toString())
    next.delete('sale')
    next.delete('focus')
    if (preorderOnly) next.delete('preorder')
    else next.set('preorder', '1')
    setParams(next)
  }

  const commitSearch = (value: string) => {
    const next = new URLSearchParams(params.toString())
    next.delete('focus')
    const trimmed = value.trim()
    if (trimmed) {
      next.set('q', trimmed)
      if (trimmed !== queryParam.trim()) trackSearch(trimmed)
    } else next.delete('q')
    setParams(next)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-14 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink md:text-5xl">
          {saleOnly ? 'Sale' : preorderOnly ? 'Pre-order' : 'Shop'}
        </h1>
        <p className="mt-2 text-[15px] text-mute">
          {saleOnly
            ? 'Limited deals on foam, crocs & kicks.'
            : preorderOnly
              ? 'Sold-out styles you can book now — ৳500 advance via bKash.'
              : 'Casual footwear for every Dhaka day.'}
        </p>
      </div>

      <label className="mt-6 flex max-w-md items-center gap-2 rounded-full border border-cloud bg-white px-4 py-2.5 focus-within:border-navy/40">
        <Search className="h-4 w-4 shrink-0 text-mute" aria-hidden />
        <input
          ref={searchRef}
          id="shop-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commitSearch(query)
            }
          }}
          onBlur={() => {
            if (query.trim() !== queryParam.trim()) commitSearch(query)
          }}
          placeholder="Search styles…"
          className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-mute"
        />
      </label>

      <div className="mt-6 flex flex-col gap-4 border-b border-cloud pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <FilterChip
            active={category === 'all' && !saleOnly && !preorderOnly}
            onClick={() => {
              setParams({})
            }}
            label="All"
          />
          <FilterChip
            active={preorderOnly}
            onClick={setPreorderOnly}
            label="Pre-order"
          />
          {categories.map((c) => (
            <FilterChip
              key={c.id}
              active={category === c.slug}
              onClick={() => setCategory(c.slug)}
              label={c.name}
            />
          ))}
        </div>
        <label className="flex items-center gap-2 text-[13px] text-mute">
          Sort
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-lg border border-cloud bg-white px-3 py-2 text-[13px] font-medium text-ink outline-none focus:border-navy"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low–High</option>
            <option value="price-desc">Price: High–Low</option>
          </select>
        </label>
      </div>

      <p className="mt-6 text-[13px] text-mute">
        {filtered.length}{' '}
        {filtered.length === 1 ? 'style' : 'styles'}
        {query.trim() ? ` matching “${query.trim()}”` : ''}
        {filtered.length > visibleCount
          ? ` · showing ${visibleCount}`
          : ''}
      </p>

      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
        {filtered.slice(0, visibleCount).map((listing, i) => {
          const card = (
            <ProductCard
              product={listing.product}
              colorwayKey={listing.colorwayKey}
              index={i}
            />
          )
          if (i < EAGER_SHOP_CARDS) {
            return <div key={listing.listingKey}>{card}</div>
          }
          return (
            <DeferWhenVisible
              key={listing.listingKey}
              minHeight={420}
              rootMargin="400px"
            >
              {card}
            </DeferWhenVisible>
          )
        })}
      </div>

      {filtered.length > visibleCount ? (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() =>
              setVisibleCount((n) =>
                Math.min(n + SHOP_PAGE_SIZE, filtered.length),
              )
            }
            className="rounded-full bg-navy px-6 py-3 text-[14px] font-semibold text-white transition hover:bg-navy-deep"
          >
            Show more styles
          </button>
        </div>
      ) : null}

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-cloud bg-white px-6 py-16 text-center">
          <p className="text-[15px] font-semibold text-ink">No styles match</p>
          <p className="mt-2 text-[14px] text-mute">
            Try another category, clear search, or clear filters.
          </p>
          <button
            type="button"
            onClick={() => setParams({})}
            className="mt-6 text-[14px] font-semibold text-navy hover:underline"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  )
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-medium transition ${
        active
          ? 'bg-navy text-white'
          : 'bg-white text-ink ring-1 ring-cloud hover:ring-navy/30'
      }`}
    >
      {label}
    </button>
  )
}
