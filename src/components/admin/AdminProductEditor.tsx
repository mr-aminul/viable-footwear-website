'use client'

import { useMemo, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Heart,
  ImagePlus,
  Info,
  Loader2,
  RotateCcw,
  Star,
  Truck,
  X,
} from 'lucide-react'
import { SizeOptionButton } from '@/components/SizeOptionButton'
import {
  saveProductVariants,
  saveRelatedProducts,
  updateProduct,
} from '@/lib/catalog/actions/products'
import {
  clearProductSizeChart,
  uploadProductSizeChart,
} from '@/lib/catalog/actions/media'
import { prepareMediaFileForUpload } from '@/lib/catalog/compress-image-client'
import { slugify } from '@/lib/catalog/slug'
import { adminProductPath } from '@/lib/admin/paths'
import type { AdminProductView, RelatedPickerProduct } from '@/lib/catalog/queries'
import { normalizeProductBadge } from '@/lib/catalog/badge'
import type { ProductBadge } from '@/lib/catalog/constants'
import {
  AdminProductGallery,
  type GalleryMedia,
} from '@/components/admin/AdminProductGallery'
import { resolveMediaUrl } from '@/lib/catalog/media-url'
import { colorwayKey } from '@/lib/catalog/colorway'
import {
  VariantsEditor,
  buildVariantsPayload,
  collapseToOneSizePerColor,
  createEmptyVariantDraft,
  expandFromOneSize,
  validateVariantDrafts,
  type VariantDraft,
} from '@/components/admin/VariantsEditor'
import { RelatedProductsPicker } from '@/components/admin/RelatedProductsPicker'
import { AdminActionButton } from '@/components/admin/AdminActionButton'
import { DiscountChip } from '@/components/DiscountChip'
import { ProductAccordion } from '@/components/ProductAccordion'
import {
  FormError,
  FormSuccess,
  softFieldClassName,
} from '@/components/admin/ui'
import { useUnsavedChanges } from '@/components/admin/unsaved-changes'
import { DEFAULT_SITE_CONTENT } from '@/lib/website/defaults'
import { resolveSiteMediaUrl } from '@/lib/website/media-url'

const productPromises = DEFAULT_SITE_CONTENT.productPromises

/** Compact soft fields — match storefront PDP rhythm (not the padded form fields). */
const pdpFieldClassName =
  'w-full rounded-lg border-0 bg-ink/[0.045] px-2 py-1 text-[14px] text-ink outline-none transition placeholder:text-mute focus:bg-ink/[0.07]'

const pdpTitleClassName =
  'w-full rounded-lg border-0 bg-ink/[0.045] px-2 py-0.5 font-display text-4xl font-extrabold leading-tight tracking-tight text-ink outline-none transition placeholder:text-mute focus:bg-ink/[0.07] md:text-5xl'

type CategoryOption = { id: string; name: string }

type AdminProductEditorProps = {
  product: AdminProductView
  categories: CategoryOption[]
  media: GalleryMedia[]
  initialVariants: VariantDraft[]
  relatedCatalog: RelatedPickerProduct[]
  initialRelatedIds: string[]
  /** Global size chart image URL (site media). */
  globalSizeChartUrl?: string
  /** Fresh draft from “New product” — keep slug in sync until they edit it. */
  freshDraft?: boolean
}

/**
 * Visual PDP editor — layout matches the public product page, fields are editable.
 * One Save product persists details, variants, and related picks together.
 */
export function AdminProductEditor({
  product,
  categories,
  media,
  initialVariants,
  relatedCatalog,
  initialRelatedIds,
  globalSizeChartUrl = '',
  freshDraft = false,
}: AdminProductEditorProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [uploadingChart, startChartUpload] = useTransition()
  const sizeChartInputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(() => {
    if (!product.active) return null
    return validateVariantDrafts(
      initialVariants.length > 0 ? initialVariants : [createEmptyVariantDraft()],
      { requiresSize: product.requiresSize !== false, forPublish: true },
    )
  })
  const [success, setSuccess] = useState<string | null>(null)

  const [name, setName] = useState(freshDraft ? '' : product.name)
  const [slug, setSlug] = useState(product.slug)
  const [slugTouched, setSlugTouched] = useState(!freshDraft)
  const [description, setDescription] = useState(product.description)
  const [subtitle, setSubtitle] = useState(product.subtitle ?? '')
  const [note, setNote] = useState(product.note ?? '')
  const [specialInstructionsEnabled, setSpecialInstructionsEnabled] = useState(
    Boolean(product.specialInstructionsEnabled),
  )
  const [useCustomSizeChart, setUseCustomSizeChart] = useState(
    Boolean(product.sizeChartPath),
  )
  const [sizeChartOpen, setSizeChartOpen] = useState(
    Boolean(product.sizeChartPath),
  )
  const [specialInstructionsOpen, setSpecialInstructionsOpen] = useState(
    Boolean(product.specialInstructionsEnabled),
  )
  const [sizeChartPath, setSizeChartPath] = useState(product.sizeChartPath ?? '')
  const [sizeChartUrl, setSizeChartUrl] = useState(product.sizeChartUrl ?? '')
  const [materials, setMaterials] = useState(product.materials ?? '')
  const [careInfo, setCareInfo] = useState(product.careInfo ?? '')
  const [price, setPrice] = useState(String(product.price))
  const [compareAt, setCompareAt] = useState(
    product.compareAt != null ? String(product.compareAt) : '',
  )
  const [badge, setBadge] = useState<ProductBadge>(
    normalizeProductBadge(product.badge),
  )
  const [categoryId, setCategoryId] = useState(product.categoryId ?? '')
  const [featured, setFeatured] = useState(Boolean(product.featured))
  const [active, setActive] = useState(product.active)
  const [weightKg, setWeightKg] = useState(String(product.weightKg || 0.5))
  const [seoTitle, setSeoTitle] = useState(product.seoTitle ?? '')
  const [seoDescription, setSeoDescription] = useState(
    product.seoDescription ?? '',
  )
  const [variantRows, setVariantRows] = useState<VariantDraft[]>(
    initialVariants.length > 0 ? initialVariants : [createEmptyVariantDraft()],
  )
  const [requiresSize, setRequiresSize] = useState(
    product.requiresSize !== false,
  )
  const [preorderEnabled, setPreorderEnabled] = useState(
    product.preorderEnabled !== false,
  )
  const [relatedIds, setRelatedIds] = useState<string[]>(initialRelatedIds)

  const [size, setSize] = useState<number | null>(null)
  const [colorIndex, setColorIndex] = useState<number | null>(0)

  const draft = useMemo(
    () => ({
      name,
      slug,
      description,
      subtitle,
      note,
      specialInstructionsEnabled,
      useCustomSizeChart,
      sizeChartPath,
      materials,
      careInfo,
      price,
      compareAt,
      badge,
      categoryId,
      featured,
      active,
      weightKg,
      seoTitle,
      seoDescription,
      requiresSize,
      preorderEnabled,
      variantRows,
      relatedIds,
    }),
    [
      name,
      slug,
      description,
      subtitle,
      note,
      specialInstructionsEnabled,
      useCustomSizeChart,
      sizeChartPath,
      materials,
      careInfo,
      price,
      compareAt,
      badge,
      categoryId,
      featured,
      active,
      weightKg,
      seoTitle,
      seoDescription,
      requiresSize,
      preorderEnabled,
      variantRows,
      relatedIds,
    ],
  )
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(draft),
  )
  const isDirty = JSON.stringify(draft) !== savedSnapshot

  const categoryLabel =
    categories.find((c) => c.id === categoryId)?.name ?? product.categoryLabel

  const variantImageOptions = useMemo(
    () =>
      [...media]
        .filter((m) => m.media_type === 'image')
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((m) => ({
          id: m.id,
          url: resolveMediaUrl(m.storage_path, 'image'),
          color: m.color?.trim() || null,
        })),
    [media],
  )

  const colorOptions = useMemo(() => {
    const unique = new Map<
      string,
      { name: string | null; thumb: string | null }
    >()
    for (const row of variantRows) {
      if (!row.active) continue
      const key = colorwayKey(row.color)
      const fromTagged = variantImageOptions.find(
        (img) => colorwayKey(img.color) === key,
      )?.url
      const thumb =
        fromTagged ??
        variantImageOptions.find((img) => img.id === row.media_id)?.url ??
        null
      const existing = unique.get(key)
      if (!existing) {
        unique.set(key, {
          name: row.color?.trim() || null,
          thumb,
        })
      } else if (!existing.thumb && thumb) {
        existing.thumb = thumb
      }
    }
    return [...unique.entries()].map(([key, value]) => ({
      key,
      name: value.name,
      thumb: value.thumb,
    }))
  }, [variantRows, variantImageOptions])

  const colorwayNames = useMemo(
    () =>
      colorOptions
        .map((c) => c.name)
        .filter((name): name is string => Boolean(name)),
    [colorOptions],
  )

  const selectedColor =
    colorIndex != null ? colorOptions[colorIndex] : undefined
  // Include zero-stock sizes so the preview matches the storefront.
  const sizesForColor = useMemo(() => {
    if (!selectedColor) {
      return [
        ...new Set(
          variantRows
            .filter((r) => r.active)
            .map((r) => Number(r.size_eu))
            .filter((n) => Number.isFinite(n) && n > 0),
        ),
      ].sort((a, b) => a - b)
    }
    const matched = variantRows
      .filter(
        (r) => r.active && colorwayKey(r.color) === selectedColor.key,
      )
      .map((r) => Number(r.size_eu))
      .filter((n) => Number.isFinite(n) && n > 0)
    return matched.length > 0
      ? [...new Set(matched)].sort((a, b) => a - b)
      : product.sizes
  }, [variantRows, selectedColor, product.sizes])

  const inStockSizesForColor = useMemo(() => {
    const matched = variantRows
      .filter((r) => {
        if (!r.active || Number(r.stock) < 1) return false
        const sizeEu = Number(r.size_eu)
        if (!Number.isFinite(sizeEu) || sizeEu <= 0) return false
        if (!selectedColor) return true
        return colorwayKey(r.color) === selectedColor.key
      })
      .map((r) => Number(r.size_eu))
    return [...new Set(matched)].sort((a, b) => a - b)
  }, [variantRows, selectedColor])

  const performSave = async (): Promise<boolean> => {
    setError(null)
    setSuccess(null)

    if (!name.trim()) {
      setError('Name is required.')
      return false
    }

    const nextSlug = slugTouched
      ? slug
      : slugify(name.trim()) || product.slug
    if (!slugTouched && nextSlug !== slug) {
      setSlug(nextSlug)
    }

    const variantError = validateVariantDrafts(variantRows, {
      requiresSize,
      forPublish: active,
    })
    if (variantError) {
      setError(variantError)
      return false
    }

    const formData = new FormData()
    formData.set('name', name.trim())
    formData.set('slug', nextSlug)
    formData.set('description', description)
    formData.set('subtitle', subtitle)
    formData.set('note', note)
    formData.set(
      'special_instructions_enabled',
      specialInstructionsEnabled ? 'true' : 'false',
    )
    formData.set(
      'use_custom_size_chart',
      useCustomSizeChart ? 'true' : 'false',
    )
    formData.set('materials', materials)
    formData.set('care_info', careInfo)
    formData.set('price', price)
    formData.set('compare_at', compareAt)
    formData.set('weight_kg', weightKg)
    formData.set('category_id', categoryId)
    formData.set('badge', badge)
    formData.set('seo_title', seoTitle)
    formData.set('seo_description', seoDescription)
    formData.set('requires_size', requiresSize ? 'true' : 'false')
    formData.set('preorder_enabled', preorderEnabled ? 'true' : 'false')
    if (featured) formData.set('featured', 'on')
    if (active) formData.set('active', 'on')

    const variantsData = new FormData()
    variantsData.set('variants_json', buildVariantsPayload(variantRows))
    variantsData.set('requires_size', requiresSize ? 'true' : 'false')

    const relatedData = new FormData()
    relatedData.set('related_ids_json', JSON.stringify(relatedIds))

    const variantsResult = await saveProductVariants(product.id, variantsData)
    if (!variantsResult.ok) {
      setError(variantsResult.error)
      return false
    }

    const detailsResult = await updateProduct(product.id, formData)
    if (!detailsResult.ok) {
      setError(detailsResult.error)
      return false
    }

    const relatedResult = await saveRelatedProducts(product.id, relatedData)
    if (!relatedResult.ok) {
      setError(relatedResult.error)
      return false
    }

    setSavedSnapshot(
      JSON.stringify({
        ...draft,
        name: name.trim(),
        slug: nextSlug,
      }),
    )
    setSuccess('Product saved.')
    if (nextSlug !== product.slug || freshDraft) {
      router.replace(adminProductPath(nextSlug))
    } else {
      router.refresh()
    }
    return true
  }

  useUnsavedChanges(isDirty, performSave)

  const save = () => {
    startTransition(async () => {
      await performSave()
    })
  }

  const setSizeChartMode = (custom: boolean) => {
    setUseCustomSizeChart(custom)
    setSizeChartOpen(true)
  }

  const setSpecialInstructionsMode = (enabled: boolean) => {
    setSpecialInstructionsEnabled(enabled)
    setSpecialInstructionsOpen(enabled)
  }

  const onPickSizeChart = (file: File | undefined) => {
    if (!file) return
    setError(null)
    startChartUpload(async () => {
      try {
        const prepared = await prepareMediaFileForUpload(file)
        const formData = new FormData()
        formData.set('file', prepared.file)
        const result = await uploadProductSizeChart(product.id, formData)
        if (!result.ok) {
          setError(result.error)
          return
        }
        const path = result.data!.path
        setSizeChartPath(path)
        setSizeChartUrl(resolveMediaUrl(path, 'image'))
        setUseCustomSizeChart(true)
        setSuccess('Size chart uploaded.')
        router.refresh()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed.')
      }
    })
  }

  const onClearSizeChart = () => {
    setError(null)
    startChartUpload(async () => {
      const result = await clearProductSizeChart(product.id)
      if (!result.ok) {
        setError(result.error)
        return
      }
      setSizeChartPath('')
      setSizeChartUrl('')
      setSuccess('Size chart removed.')
      router.refresh()
    })
  }

  const toggleLive = () => {
    if (active) {
      setActive(false)
      setError(null)
      return
    }

    const publishError = validateVariantDrafts(variantRows, {
      requiresSize,
      forPublish: true,
    })
    if (publishError) {
      setError(publishError)
      return
    }
    setError(null)
    setActive(true)
  }

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/catalog"
          className="inline-flex items-center gap-2 text-[13px] font-medium text-mute transition hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to products
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 rounded-full border border-cloud bg-white px-3 py-2 text-[12px] font-medium text-ink">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-3.5 w-3.5"
            />
            Featured
          </label>
          <button
            type="button"
            role="switch"
            aria-checked={preorderEnabled}
            aria-label="Pre-order when sold out"
            disabled={pending}
            onClick={() => setPreorderEnabled((prev) => !prev)}
            className={[
              'inline-flex items-center gap-2.5 rounded-full border bg-white px-3 py-2 text-[12px] font-medium disabled:opacity-60',
              preorderEnabled
                ? 'border-navy text-ink'
                : 'border-cloud text-ink',
            ].join(' ')}
            title="When on, sold-out sizes can be pre-ordered for ৳500 advance"
          >
            <span className={preorderEnabled ? 'text-navy' : 'text-mute'}>
              Pre-order
            </span>
            <span
              className={[
                'relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200',
                preorderEnabled ? 'bg-navy' : 'bg-cloud',
              ].join(' ')}
            >
              <span
                className={[
                  'absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200',
                  preorderEnabled ? 'translate-x-4' : 'translate-x-0',
                ].join(' ')}
              />
            </span>
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={active}
            disabled={pending}
            onClick={toggleLive}
            className={[
              'inline-flex items-center gap-2.5 rounded-full border bg-white px-3 py-2 text-[12px] font-medium disabled:opacity-60',
              active
                ? 'border-emerald-500 text-ink'
                : 'border-cloud text-ink',
            ].join(' ')}
          >
            <span className={active ? 'text-emerald-700' : 'text-mute'}>
              {active ? 'Live' : 'Draft'}
            </span>
            <span
              className={[
                'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200',
                active ? 'bg-emerald-600' : 'bg-cloud',
              ].join(' ')}
            >
              <span
                className={[
                  'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200',
                  active ? 'translate-x-5' : 'translate-x-0',
                ].join(' ')}
              />
            </span>
          </button>
          <AdminActionButton type="button" disabled={pending} onClick={save}>
            {pending ? 'Saving…' : 'Save product'}
          </AdminActionButton>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <FormError message={error} />
        <FormSuccess message={success} />
      </div>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-14">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45 }}
          className="space-y-8"
        >
          <AdminProductGallery
            productId={product.id}
            productName={name || product.name}
            badge={badge || null}
            onBadgeChange={setBadge}
            isDraft={!active}
            media={media}
            colorways={colorwayNames}
            previewColorKey={selectedColor?.key ?? null}
          />

          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-mute">
              SEO title
            </span>
            <input
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className={`${softFieldClassName} mt-1.5`}
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-mute">
              SEO description
            </span>
            <textarea
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              rows={3}
              className={`${softFieldClassName} mt-1.5 resize-y`}
            />
          </label>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
        >
          <label className="block max-w-xs">
            <span className="sr-only">Category</span>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={`${pdpFieldClassName} text-[13px] font-medium text-mute`}
            >
              <option value="">Uncategorized</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <p className="sr-only">{categoryLabel}</p>

          <input
            value={name}
            onChange={(e) => {
              const next = e.target.value
              setName(next)
              if (!slugTouched) {
                setSlug(slugify(next) || product.slug)
              }
            }}
            className={`${pdpTitleClassName} mt-2`}
            placeholder="Product name"
          />

          <input
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className={`${pdpFieldClassName} mt-1 text-[15px] text-mute`}
            placeholder="Subtitle (e.g. suede)"
          />

          <div className="mt-2 flex min-w-0 items-center gap-1.5">
            <span className="shrink-0 text-[12px] text-mute">/</span>
            <input
              value={slug}
              onChange={(e) => {
                setSlugTouched(true)
                setSlug(e.target.value)
              }}
              className={`${pdpFieldClassName} text-[13px] text-mute`}
              placeholder="slug"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <label className="flex items-baseline gap-1 rounded-lg bg-ink/[0.045] px-2 py-1 transition focus-within:bg-ink/[0.07]">
              <span className="text-[14px] text-mute">৳</span>
              <input
                type="number"
                min={0}
                step={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-28 border-0 bg-transparent p-0 text-2xl font-semibold leading-none text-ink outline-none"
              />
            </label>
            <label className="flex items-baseline gap-1 rounded-lg bg-ink/[0.045] px-2 py-1 text-mute transition focus-within:bg-ink/[0.07]">
              <span className="text-[13px]">was ৳</span>
              <input
                type="number"
                min={0}
                step={1}
                value={compareAt}
                onChange={(e) => setCompareAt(e.target.value)}
                placeholder="—"
                className="w-24 border-0 bg-transparent p-0 text-[16px] leading-none text-mute line-through outline-none"
              />
            </label>
            <DiscountChip
              price={Number(price)}
              compareAt={compareAt.trim() === '' ? null : Number(compareAt)}
            />
          </div>
          <p className="mt-1 text-[12px] text-mute">
            Prices in BDT · Delivery calculated at checkout
          </p>

          {colorOptions.length > 0 ? (
            <div className="mt-8">
              <p className="text-[13px] font-semibold text-ink">
                Color
                {selectedColor?.name ? (
                  <span className="font-normal text-mute">
                    : {selectedColor.name}
                  </span>
                ) : null}
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {colorOptions.map((c, i) => (
                  <button
                    key={c.key}
                    type="button"
                    aria-label={c.name ? `Color ${c.name}` : `Color ${i + 1}`}
                    title={c.name ?? undefined}
                    onClick={() => {
                      setColorIndex((prev) => (prev === i ? null : i))
                      setSize(null)
                    }}
                    className={`h-12 w-12 shrink-0 overflow-hidden rounded-xl border bg-white transition ${
                      colorIndex === i
                        ? 'border-navy'
                        : 'border-cloud hover:border-navy/40'
                    }`}
                    aria-pressed={colorIndex === i}
                  >
                    {c.thumb ? (
                      <img
                        src={c.thumb}
                        alt=""
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-mist text-[10px] font-semibold uppercase text-mute">
                        {(c.name ?? '?').slice(0, 2)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-7">
            {requiresSize ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13px] font-semibold text-ink">Size (EU)</p>
                  <span className="text-[12px] font-medium text-navy">
                    Size chart
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(sizesForColor.length > 0 ? sizesForColor : product.sizes)
                    .filter((s) => s > 0)
                    .map((s) => {
                      const available = inStockSizesForColor.includes(s)
                      return (
                        <SizeOptionButton
                          key={s}
                          label={String(s)}
                          available={available}
                          selected={size === s}
                          onSelect={() =>
                            setSize((prev) => (prev === s ? null : s))
                          }
                        />
                      )
                    })}
                  {product.sizes.length === 0 &&
                  sizesForColor.filter((s) => s > 0).length === 0 ? (
                    <p className="text-[13px] text-mute">
                      Add sizes in Colors & sizes below.
                    </p>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="text-[13px] text-mute">
                One size — shoppers won’t pick a size on the product page.
              </p>
            )}

            <div className="mt-4 border-t border-cloud">
              <ProductAccordion
                title="Size chart"
                open={sizeChartOpen}
                onOpenChange={setSizeChartOpen}
                headerEnd={
                  <div className="flex flex-wrap items-center gap-3">
                    {!useCustomSizeChart ? (
                      <Link
                        href="/admin/website/size-chart"
                        className="rounded-full border border-cloud bg-white px-2.5 py-1 text-[11px] font-semibold text-navy transition hover:border-navy/30"
                      >
                        Edit global size chart
                      </Link>
                    ) : null}
                    <div
                      role="radiogroup"
                      aria-label="Size chart"
                      className="flex flex-wrap gap-3"
                    >
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-ink">
                        <input
                          type="radio"
                          name="size-chart-mode"
                          checked={!useCustomSizeChart}
                          disabled={pending}
                          onChange={() => setSizeChartMode(false)}
                          className="h-3.5 w-3.5 accent-navy"
                        />
                        Global
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-ink">
                        <input
                          type="radio"
                          name="size-chart-mode"
                          checked={useCustomSizeChart}
                          disabled={pending}
                          onChange={() => setSizeChartMode(true)}
                          className="h-3.5 w-3.5 accent-navy"
                        />
                        Custom
                      </label>
                    </div>
                  </div>
                }
              >
                {useCustomSizeChart ? (
                  <div className="group/media relative overflow-hidden rounded-xl border border-cloud bg-mist/40">
                    {sizeChartUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={sizeChartUrl}
                        alt="Custom size chart"
                        className="mx-auto max-h-72 w-full object-contain"
                      />
                    ) : (
                      <div className="flex min-h-40 items-center justify-center px-4 py-8 text-[13px] text-mute">
                        Upload a size chart image for this product
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center gap-2 p-3 opacity-0 transition-opacity duration-200 group-hover/media:pointer-events-auto group-hover/media:opacity-100 group-focus-within/media:pointer-events-auto group-focus-within/media:opacity-100">
                      <button
                        type="button"
                        disabled={uploadingChart || pending}
                        onClick={() => sizeChartInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-semibold text-ink shadow-soft transition hover:bg-white disabled:opacity-60"
                      >
                        {uploadingChart ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ImagePlus className="h-3.5 w-3.5" />
                        )}
                        {uploadingChart
                          ? 'Uploading…'
                          : sizeChartPath
                            ? 'Replace'
                            : 'Upload'}
                      </button>
                      {sizeChartPath ? (
                        <button
                          type="button"
                          disabled={uploadingChart || pending}
                          onClick={onClearSizeChart}
                          className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1.5 text-[12px] font-semibold text-ink shadow-soft transition hover:bg-white disabled:opacity-60"
                          aria-label="Remove size chart"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                    <input
                      ref={sizeChartInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        onPickSizeChart(e.target.files?.[0])
                        e.target.value = ''
                      }}
                    />
                  </div>
                ) : globalSizeChartUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={globalSizeChartUrl}
                    alt="Global size chart"
                    className="mx-auto max-h-72 w-full rounded-xl border border-cloud object-contain"
                  />
                ) : (
                  <p className="text-[13px] text-mute">
                    No global size chart image yet.
                  </p>
                )}
              </ProductAccordion>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <span className="inline-flex h-[50px] w-[50px] items-center justify-center rounded-full border border-cloud">
              <Heart className="h-[18px] w-[18px]" />
            </span>
            <span className="inline-flex min-w-[180px] flex-1 items-center justify-center gap-2 rounded-full bg-navy/90 px-6 py-3.5 text-[14px] font-semibold text-white sm:flex-none">
              Add to bag
            </span>
          </div>

          <div className="mt-5 border-t border-cloud">
            <ProductAccordion
              title="Special instructions"
              open={specialInstructionsOpen}
              onOpenChange={setSpecialInstructionsOpen}
              headerEnd={
                <div
                  role="radiogroup"
                  aria-label="Special instructions"
                  className="flex flex-wrap gap-3"
                >
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-ink">
                    <input
                      type="radio"
                      name="special-instructions-mode"
                      checked={!specialInstructionsEnabled}
                      disabled={pending}
                      onChange={() => setSpecialInstructionsMode(false)}
                      className="h-3.5 w-3.5 accent-navy"
                    />
                    Off
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-ink">
                    <input
                      type="radio"
                      name="special-instructions-mode"
                      checked={specialInstructionsEnabled}
                      disabled={pending}
                      onChange={() => setSpecialInstructionsMode(true)}
                      className="h-3.5 w-3.5 accent-navy"
                    />
                    On
                  </label>
                </div>
              }
            >
              {specialInstructionsEnabled ? (
                <div className="flex items-start gap-2.5 rounded-xl bg-sky-50 px-3.5 py-3">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={2}
                    placeholder="e.g. We recommend choosing one size bigger for a better fit."
                    className="w-full resize-y border-0 bg-transparent p-0 text-[13px] text-ink outline-none placeholder:text-mute"
                  />
                </div>
              ) : null}
            </ProductAccordion>
          </div>

          <ul className="mt-8 space-y-3">
            <li className="flex items-start gap-3 text-[13px] leading-relaxed text-mute">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
              <span>
                <span className="font-semibold text-ink">
                  {productPromises.deliveryLabel}{' '}
                </span>
                {productPromises.deliveryText}
              </span>
            </li>
            {productPromises.returnsLabel || productPromises.returnsText ? (
              <li className="flex items-start gap-3 text-[13px] leading-relaxed text-mute">
                <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
                <span>
                  <span className="font-semibold text-ink">
                    {productPromises.returnsLabel}{' '}
                  </span>
                  {productPromises.returnsText}
                </span>
              </li>
            ) : null}
            <li className="flex items-start gap-3 text-[13px] leading-relaxed text-mute">
              <Star className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
              <span>
                <span className="font-semibold text-ink">
                  {productPromises.authenticLabel}{' '}
                </span>
                {productPromises.authenticText}
              </span>
            </li>
          </ul>

          <div className="mt-10 border-t border-cloud">
            <ProductAccordion title="Product description" defaultOpen>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Product description"
                className={`${pdpFieldClassName} resize-y text-[14px] leading-relaxed text-mute focus:text-ink`}
              />
            </ProductAccordion>
            <ProductAccordion title="Materials">
              <textarea
                value={materials}
                onChange={(e) => setMaterials(e.target.value)}
                rows={3}
                placeholder="Upper, footbed, sole materials…"
                className={`${pdpFieldClassName} resize-y text-[14px] leading-relaxed text-mute focus:text-ink`}
              />
            </ProductAccordion>
            <ProductAccordion title="Care & safety">
              <textarea
                value={careInfo}
                onChange={(e) => setCareInfo(e.target.value)}
                rows={3}
                placeholder="Care instructions, manufacturer notes…"
                className={`${pdpFieldClassName} resize-y text-[14px] leading-relaxed text-mute focus:text-ink`}
              />
            </ProductAccordion>
          </div>

          <p className="mt-6 text-[13px] text-mute">
            More from:{' '}
            <span className="font-medium text-navy">{categoryLabel}</span>
          </p>

          <label className="mt-6 block max-w-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-mute">
              Shipping weight (kg)
            </span>
            <input
              type="number"
              min={0.01}
              step={0.01}
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className={`${pdpFieldClassName} mt-1.5`}
            />
          </label>
        </motion.div>
      </div>

      <section className="mt-14">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">
              {requiresSize ? 'Colors & sizes' : 'Colors'}
            </h2>
            <p className="mt-1 text-[13px] text-mute">
              {requiresSize
                ? 'Each color can have multiple EU sizes with their own stock.'
                : 'One stock row per color — for bags and other one-size items.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={requiresSize}
            aria-label="Size variation"
            onClick={() => {
              setRequiresSize((prev) => {
                const next = !prev
                setVariantRows((rows) =>
                  next
                    ? expandFromOneSize(rows)
                    : collapseToOneSizePerColor(rows),
                )
                setSize(null)
                return next
              })
            }}
            className={[
              'inline-flex items-center gap-2.5 rounded-full border bg-white px-3 py-2 text-[12px] font-medium',
              requiresSize ? 'border-navy text-ink' : 'border-cloud text-ink',
            ].join(' ')}
          >
            <span className={requiresSize ? 'text-navy' : 'text-mute'}>
              Size variation
            </span>
            <span
              className={[
                'relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200',
                requiresSize ? 'bg-navy' : 'bg-cloud',
              ].join(' ')}
            >
              <span
                className={[
                  'absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200',
                  requiresSize ? 'translate-x-4' : 'translate-x-0',
                ].join(' ')}
              />
            </span>
          </button>
        </div>
        <div className="mt-4">
          <VariantsEditor
            productId={product.id}
            rows={variantRows}
            onChange={setVariantRows}
            images={variantImageOptions}
            requiresSize={requiresSize}
          />
        </div>
      </section>

      <section className="mt-20 border-t border-cloud pt-14">
        <h2 className="font-display text-3xl font-extrabold tracking-tight">
          You may also like
        </h2>
        <div className="mt-6">
          <RelatedProductsPicker
            catalog={relatedCatalog}
            selectedIds={relatedIds}
            onChange={setRelatedIds}
          />
        </div>
      </section>
    </div>
  )
}
