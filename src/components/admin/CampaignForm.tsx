'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition, type ReactNode } from 'react'
import { Banknote, Percent, Truck } from 'lucide-react'
import { AdminActionButton } from '@/components/admin/AdminActionButton'
import { AdminDateTimePicker } from '@/components/admin/AdminDateTimePicker'
import { PathaoCityMultiSelect } from '@/components/admin/PathaoCityMultiSelect'
import { useUnsavedChanges } from '@/components/admin/unsaved-changes'
import {
  Field,
  FieldInfo,
  FormError,
  softFieldClassName,
} from '@/components/admin/ui'
import { showToast } from '@/components/ToastHost'
import {
  createCampaign,
  updateCampaign,
} from '@/lib/campaigns/actions'
import {
  parseCampaignRules,
  ruleTypeLabel,
  type CampaignRuleType,
} from '@/lib/campaigns/rules'
import { offerDeliveryPath } from '@/lib/offers/paths'
import type { Json } from '@/lib/db/database.types'

type CampaignFormValues = {
  id?: string
  name: string
  active: boolean
  starts_at: string
  ends_at: string
  rules: Json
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

const RULE_OPTIONS: Array<{
  value: CampaignRuleType
  label: string
  icon: typeof Truck
}> = [
  {
    value: 'free_shipping_min_subtotal',
    label: 'Free shipping',
    icon: Truck,
  },
  {
    value: 'delivery_percent_off',
    label: 'Percent off',
    icon: Percent,
  },
  {
    value: 'delivery_fixed',
    label: 'Fixed fee',
    icon: Banknote,
  },
]

export function CampaignForm({ initial }: { initial?: CampaignFormValues }) {
  const router = useRouter()
  const parsed = initial ? parseCampaignRules(initial.rules) : null
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState(initial?.name ?? '')
  const [active, setActive] = useState(initial?.active ?? true)
  const [startsAt, setStartsAt] = useState(
    toDatetimeLocal(initial?.starts_at || null),
  )
  const [endsAt, setEndsAt] = useState(toDatetimeLocal(initial?.ends_at || null))
  const [neverExpires, setNeverExpires] = useState(
    () => !initial?.ends_at,
  )
  const [ruleType, setRuleType] = useState<CampaignRuleType>(
    parsed?.type ?? 'free_shipping_min_subtotal',
  )
  const [minSubtotal, setMinSubtotal] = useState(
    String(parsed?.min_subtotal ?? 3000),
  )
  const [percentOff, setPercentOff] = useState(
    String(parsed?.percent_off ?? 50),
  )
  const [fixedDelivery, setFixedDelivery] = useState(
    String(parsed?.fixed_delivery ?? 0),
  )
  const [cityAllow, setCityAllow] = useState<number[]>(
    parsed?.city_ids_allow ?? [],
  )
  const [cityDeny, setCityDeny] = useState<number[]>(
    parsed?.city_ids_deny ?? [],
  )

  const isEdit = Boolean(initial?.id)

  const draft = useMemo(
    () => ({
      name,
      active,
      startsAt,
      endsAt,
      neverExpires,
      ruleType,
      minSubtotal,
      percentOff,
      fixedDelivery,
      cityAllow,
      cityDeny,
    }),
    [
      name,
      active,
      startsAt,
      endsAt,
      neverExpires,
      ruleType,
      minSubtotal,
      percentOff,
      fixedDelivery,
      cityAllow,
      cityDeny,
    ],
  )

  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify({
      name: initial?.name ?? '',
      active: initial?.active ?? true,
      startsAt: toDatetimeLocal(initial?.starts_at || null),
      endsAt: toDatetimeLocal(initial?.ends_at || null),
      neverExpires: !initial?.ends_at,
      ruleType: parsed?.type ?? 'free_shipping_min_subtotal',
      minSubtotal: String(parsed?.min_subtotal ?? 3000),
      percentOff: String(parsed?.percent_off ?? 50),
      fixedDelivery: String(parsed?.fixed_delivery ?? 0),
      cityAllow: parsed?.city_ids_allow ?? [],
      cityDeny: parsed?.city_ids_deny ?? [],
    }),
  )
  const isDirty = JSON.stringify(draft) !== savedSnapshot

  const performSave = async (): Promise<boolean> => {
    setError(null)
    const fd = new FormData()
    fd.set('name', name)
    if (active) fd.set('active', 'on')
    if (startsAt) fd.set('starts_at', new Date(startsAt).toISOString())
    if (!neverExpires && endsAt) {
      fd.set('ends_at', new Date(endsAt).toISOString())
    }
    fd.set('rule_type', ruleType)
    fd.set('min_subtotal', minSubtotal)
    fd.set('percent_off', percentOff)
    fd.set('fixed_delivery', fixedDelivery)
    fd.set('city_ids_allow', cityAllow.join(','))
    fd.set('city_ids_deny', cityDeny.join(','))

    const result = isEdit
      ? await updateCampaign(initial!.id!, fd)
      : await createCampaign(fd)
    if (!result.ok) {
      setError(result.error)
      return false
    }
    setSavedSnapshot(JSON.stringify(draft))
    showToast({ title: 'Saved.', tone: 'success' })
    if (!isEdit && result.data?.id) {
      router.push(offerDeliveryPath(result.data.id))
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

  const ruleDetail =
    ruleType === 'free_shipping_min_subtotal'
      ? `Free over ৳${minSubtotal || '0'}`
      : ruleType === 'delivery_percent_off'
        ? `${percentOff || '0'}% off delivery`
        : `৳${fixedDelivery || '0'} delivery`

  const summaryParts = [
    name.trim() || null,
    ruleDetail,
    neverExpires ? 'No end date' : endsAt ? 'Ends set' : 'End date missing',
  ].filter(Boolean)

  return (
    <div className="mt-6 space-y-5">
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
            aria-label={active ? 'Offer is live' : 'Offer is off'}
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
                ? 'Save offer'
                : 'Create offer'}
          </AdminActionButton>
        </div>
      </div>

      <FormError message={error} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Basics">
          <div className="space-y-4">
            <Field
              label="Name"
              info="Shows on the sliding banner at the top of the website, and on WhatsApp."
            >
              <input
                className={softFieldClassName}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Free delivery over ৳3,000"
                disabled={pending}
              />
            </Field>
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

        <Section
          title="Delivery rule"
          info="Applies to the whole cart — every product on the site, including ones you add later."
        >
          <div className="space-y-4">
            <Field label="Type">
              <div
                className="grid grid-cols-3 gap-1 rounded-2xl bg-ink/[0.045] p-1"
                role="group"
                aria-label="Delivery rule type"
              >
                {RULE_OPTIONS.map((option) => {
                  const Icon = option.icon
                  const selected = ruleType === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      disabled={pending}
                      onClick={() => setRuleType(option.value)}
                      className={[
                        'inline-flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 text-center transition',
                        selected
                          ? 'bg-navy text-white'
                          : 'text-mute hover:text-ink',
                      ].join(' ')}
                      title={ruleTypeLabel(option.value)}
                    >
                      <Icon size={16} strokeWidth={2.25} aria-hidden />
                      <span className="text-[12px] font-semibold leading-tight">
                        {option.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </Field>

            {ruleType === 'free_shipping_min_subtotal' ? (
              <Field label="Min cart total (৳)">
                <input
                  className={softFieldClassName}
                  value={minSubtotal}
                  onChange={(e) => setMinSubtotal(e.target.value)}
                  inputMode="numeric"
                  disabled={pending}
                />
              </Field>
            ) : null}

            {ruleType === 'delivery_percent_off' ? (
              <Field label="Percent off delivery">
                <input
                  className={softFieldClassName}
                  value={percentOff}
                  onChange={(e) => setPercentOff(e.target.value)}
                  inputMode="numeric"
                  disabled={pending}
                />
              </Field>
            ) : null}

            {ruleType === 'delivery_fixed' ? (
              <Field
                label="Fixed delivery (৳)"
                info="Cash on delivery fee is added after this."
              >
                <input
                  className={softFieldClassName}
                  value={fixedDelivery}
                  onChange={(e) => setFixedDelivery(e.target.value)}
                  inputMode="numeric"
                  disabled={pending}
                />
              </Field>
            ) : null}
          </div>
        </Section>
      </div>

      <Section title="Cities">
        <div className="grid gap-4 lg:grid-cols-2">
          <Field
            label="Allow"
            info="Only these cities get the offer. Leave empty for everywhere."
          >
            <PathaoCityMultiSelect
              selectedIds={cityAllow}
              onChange={setCityAllow}
              disabled={pending}
              placeholder="All cities"
            />
          </Field>
          <Field
            label="Block"
            info="These cities never get the offer, even if Allow is empty."
          >
            <PathaoCityMultiSelect
              selectedIds={cityDeny}
              onChange={setCityDeny}
              disabled={pending}
              placeholder="None blocked"
            />
          </Field>
        </div>
      </Section>
    </div>
  )
}
