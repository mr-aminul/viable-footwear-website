'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition, type ReactNode } from 'react'
import { Banknote, Percent } from 'lucide-react'
import { AdminActionButton } from '@/components/admin/AdminActionButton'
import { AdminDateTimePicker } from '@/components/admin/AdminDateTimePicker'
import { PromoProductPicker } from '@/components/admin/PromoProductPicker'
import { useUnsavedChanges } from '@/components/admin/unsaved-changes'
import {
  Field,
  FieldInfo,
  FormError,
  softFieldClassName,
} from '@/components/admin/ui'
import { showToast } from '@/components/ToastHost'
import type { RelatedPickerProduct } from '@/lib/catalog/queries'
import { offerPromoPath } from '@/lib/offers/paths'
import {
  createPromotion,
  updatePromotion,
} from '@/lib/promotions/actions'
import {
  normalizePromoCode,
  type PromoDiscountType,
} from '@/lib/promotions/rules'

type PromoFormValues = {
  id?: string
  title: string
  code: string
  description: string
  active: boolean
  starts_at: string
  ends_at: string
  never_expires: boolean
  discount_type: PromoDiscountType
  discount_value: number
  product_ids: string[]
}

function toDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function Section({
  title,
  info,
  children,
}: {
  title: string
  info?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-2xl border border-cloud bg-white p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-1.5">
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {info ? <FieldInfo text={info} /> : null}
      </div>
      {children}
    </section>
  )
}

export function PromoForm({
  catalog,
  initial,
}: {
  catalog: RelatedPickerProduct[]
  initial?: PromoFormValues
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [title, setTitle] = useState(initial?.title ?? '')
  const [code, setCode] = useState(initial?.code ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [active, setActive] = useState(initial?.active ?? true)
  const [startsAt, setStartsAt] = useState(
    toDatetimeLocal(initial?.starts_at || null),
  )
  const [endsAt, setEndsAt] = useState(toDatetimeLocal(initial?.ends_at || null))
  const [neverExpires, setNeverExpires] = useState(
    initial?.never_expires ?? !initial?.ends_at,
  )
  const [discountType, setDiscountType] = useState<PromoDiscountType>(
    initial?.discount_type ?? 'percent',
  )
  const [discountValue, setDiscountValue] = useState(
    String(initial?.discount_value ?? 10),
  )
  const [productIds, setProductIds] = useState<string[]>(
    initial?.product_ids ?? [],
  )
  /** Empty product_ids means all products (including ones added later). */
  const [appliesToAll, setAppliesToAll] = useState(
    () => !initial || initial.product_ids.length === 0,
  )

  const isEdit = Boolean(initial?.id)

  const draft = useMemo(
    () => ({
      title,
      code,
      description,
      active,
      startsAt,
      endsAt,
      neverExpires,
      discountType,
      discountValue,
      appliesToAll,
      productIds,
    }),
    [
      title,
      code,
      description,
      active,
      startsAt,
      endsAt,
      neverExpires,
      discountType,
      discountValue,
      appliesToAll,
      productIds,
    ],
  )
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(draft),
  )
  const isDirty = JSON.stringify(draft) !== savedSnapshot

  const performSave = async (): Promise<boolean> => {
    setError(null)
    const fd = new FormData()
    fd.set('title', title)
    fd.set('code', normalizePromoCode(code))
    fd.set('description', description)
    if (active) fd.set('active', 'on')
    if (startsAt) fd.set('starts_at', new Date(startsAt).toISOString())
    if (neverExpires) {
      fd.set('never_expires', 'on')
    } else if (endsAt) {
      fd.set('ends_at', new Date(endsAt).toISOString())
    }
    fd.set('discount_type', discountType)
    fd.set('discount_value', discountValue)
    if (appliesToAll) {
      fd.set('applies_to_all', 'on')
      fd.set('product_ids', JSON.stringify([]))
    } else {
      fd.set('product_ids', JSON.stringify(productIds))
    }

    const result = isEdit
      ? await updatePromotion(initial!.id!, fd)
      : await createPromotion(fd)
    if (!result.ok) {
      setError(result.error)
      return false
    }
    setSavedSnapshot(JSON.stringify(draft))
    showToast({ title: 'Saved.', tone: 'success' })
    if (!isEdit && result.data?.id) {
      router.push(offerPromoPath(result.data.id))
      router.refresh()
      return true
    }
    router.refresh()
    return true
  }

  useUnsavedChanges(isDirty, performSave)

  const save = () => {
    startTransition(async () => {
      await performSave()
    })
  }

  const summaryParts = [
    code.trim() ? code.trim().toUpperCase() : null,
    discountType === 'percent'
      ? `${discountValue || '0'}% off`
      : `৳${discountValue || '0'} off`,
    appliesToAll
      ? 'All products'
      : `${productIds.length} product${productIds.length === 1 ? '' : 's'}`,
    neverExpires ? 'No end date' : endsAt ? 'Ends set' : 'End date missing',
  ].filter(Boolean)

  return (
    <div className="mt-6 space-y-5">
      {/* Sticky status + save — always visible */}
      <div className="sticky top-0 z-20 -mx-1 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cloud bg-white px-4 py-3 sm:px-5">
        <p className="min-w-0 truncate text-[13px] text-mute">
          {summaryParts.join(' · ')}
        </p>
        <div className="flex items-center gap-2">
          {isDirty ? (
            <span className="hidden text-[12px] text-mute sm:inline">
              Unsaved
            </span>
          ) : null}
          <button
            type="button"
            role="switch"
            aria-checked={active}
            aria-label={active ? 'Promo is live' : 'Promo is off'}
            disabled={pending}
            onClick={() => setActive((v) => !v)}
            className={[
              'inline-flex items-center gap-2.5 rounded-full border bg-white px-3 py-2 text-[12px] font-medium disabled:opacity-60',
              active ? 'border-emerald-500 text-ink' : 'border-cloud text-ink',
            ].join(' ')}
          >
            <span className={active ? 'text-emerald-700' : 'text-mute'}>
              {active ? 'Live' : 'Off'}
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
          <AdminActionButton
            type="button"
            disabled={pending || !isDirty}
            onClick={save}
          >
            {pending
              ? 'Saving…'
              : isEdit
                ? 'Save promo'
                : 'Create promo'}
          </AdminActionButton>
        </div>
      </div>

      <FormError message={error} />

      {/* At-a-glance: two columns on wide screens */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Basics">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title">
                <input
                  className={softFieldClassName}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Spring launch sale"
                  disabled={pending}
                />
              </Field>
              <Field
                label="Promo code"
                info="Customers type this at checkout."
              >
                <input
                  className={`${softFieldClassName} font-semibold tracking-wide`}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="SPRING20"
                  disabled={pending}
                  autoCapitalize="characters"
                />
              </Field>
            </div>
            <Field label="Notes" info="Internal only — customers never see this.">
              <textarea
                className={`${softFieldClassName} min-h-[4.5rem] resize-y`}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="16% off website and shop for Bijoy"
                disabled={pending}
              />
            </Field>
          </div>
        </Section>

        <Section title="Discount & schedule">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Type">
                <div
                  className="flex overflow-hidden rounded-2xl bg-ink/[0.045] p-1"
                  role="group"
                  aria-label="Discount type"
                >
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setDiscountType('percent')}
                    className={[
                      'inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition',
                      discountType === 'percent'
                        ? 'bg-navy text-white'
                        : 'text-mute hover:text-ink',
                    ].join(' ')}
                  >
                    <Percent size={16} strokeWidth={2.25} aria-hidden />
                    Percent
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setDiscountType('flat')}
                    className={[
                      'inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition',
                      discountType === 'flat'
                        ? 'bg-navy text-white'
                        : 'text-mute hover:text-ink',
                    ].join(' ')}
                  >
                    <Banknote size={16} strokeWidth={2.25} aria-hidden />
                    Flat ৳
                  </button>
                </div>
              </Field>
              <Field
                label={discountType === 'percent' ? 'Percent' : 'Amount (৳)'}
              >
                <input
                  className={softFieldClassName}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  inputMode="decimal"
                  disabled={pending}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Starts">
                <AdminDateTimePicker
                  value={startsAt}
                  onChange={setStartsAt}
                  disabled={pending}
                  placeholder="No start date"
                />
              </Field>
              <Field label="Ends">
                {neverExpires ? (
                  <div className="flex items-center gap-2">
                    <div
                      className={`${softFieldClassName} flex flex-1 items-center text-mute`}
                    >
                      Never expires
                    </div>
                    <button
                      type="button"
                      className="shrink-0 rounded-full border border-cloud bg-white px-3 py-2 text-[12px] font-semibold text-ink transition hover:border-navy/30"
                      onClick={() => setNeverExpires(false)}
                      disabled={pending}
                    >
                      Set date
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <AdminDateTimePicker
                      value={endsAt}
                      onChange={setEndsAt}
                      disabled={pending}
                      placeholder="Pick end date"
                    />
                    <button
                      type="button"
                      className="text-[12px] font-semibold text-navy hover:underline"
                      onClick={() => {
                        setNeverExpires(true)
                        setEndsAt('')
                      }}
                      disabled={pending}
                    >
                      Never expire instead
                    </button>
                  </div>
                )}
              </Field>
            </div>
          </div>
        </Section>
      </div>

      <Section
        title="Applies to"
        info="Discount only counts on matching items in the cart. All products includes anything added later."
      >
        <div
          className="grid gap-2 sm:grid-cols-2"
          role="radiogroup"
          aria-label="Product scope"
        >
          <button
            type="button"
            role="radio"
            aria-checked={appliesToAll}
            disabled={pending}
            onClick={() => setAppliesToAll(true)}
            className={[
              'rounded-2xl px-4 py-3 text-[14px] font-semibold transition',
              appliesToAll
                ? 'bg-navy text-white'
                : 'bg-white text-ink ring-1 ring-cloud hover:ring-navy/25',
            ].join(' ')}
          >
            All products
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={!appliesToAll}
            disabled={pending}
            onClick={() => setAppliesToAll(false)}
            className={[
              'rounded-2xl px-4 py-3 text-[14px] font-semibold transition',
              !appliesToAll
                ? 'bg-navy text-white'
                : 'bg-white text-ink ring-1 ring-cloud hover:ring-navy/25',
            ].join(' ')}
          >
            Selected products
          </button>
        </div>

        {!appliesToAll ? (
          <div className="mt-4">
            <PromoProductPicker
              catalog={catalog}
              selectedIds={productIds}
              onChange={setProductIds}
              disabled={pending}
            />
          </div>
        ) : null}
      </Section>
    </div>
  )
}
