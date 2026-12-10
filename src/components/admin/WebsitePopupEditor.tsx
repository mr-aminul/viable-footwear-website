'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react'
import { AdminActionButton } from '@/components/admin/AdminActionButton'
import { useUnsavedChanges } from '@/components/admin/unsaved-changes'
import {
  Field,
  FormError,
  FormSuccess,
  softFieldClassName,
} from '@/components/admin/ui'
import { SiteMediaPicker } from '@/components/website/SiteMediaPicker'
import { saveSiteContent } from '@/lib/website/actions'
import {
  MARKETING_POPUP_DELAY_MAX,
  MARKETING_POPUP_DELAY_MIN,
  MAX_MARKETING_POPUPS,
} from '@/lib/website/constants'
import {
  createMarketingPopup,
  fromDatetimeLocalValue,
  normalizeSiteHref,
  toDatetimeLocalValue,
} from '@/lib/website/marketing-popup'
import type {
  MarketingPopupContent,
  MarketingPopupFrequency,
  SiteContent,
} from '@/lib/website/types'

function newCampaignKey() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID().slice(0, 8)
  }
  return String(Date.now())
}

function popupLabel(popup: MarketingPopupContent, index: number) {
  const name = popup.alt.trim() || `Popup ${index + 1}`
  return name
}

export function WebsitePopupEditor({
  initial,
}: {
  initial: SiteContent
}) {
  const [content, setContent] = useState(initial)
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(initial),
  )
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(
    () => initial.marketingPopups[0]?.id ?? null,
  )

  const popups = content.marketingPopups
  const isDirty = JSON.stringify(content) !== savedSnapshot
  const enabledCount = popups.filter((p) => p.enabled).length

  const setPopups = (next: MarketingPopupContent[]) => {
    setContent((prev) => ({ ...prev, marketingPopups: next }))
  }

  const updatePopup = <K extends keyof MarketingPopupContent>(
    id: string,
    key: K,
    value: MarketingPopupContent[K],
  ) => {
    setPopups(
      popups.map((popup) =>
        popup.id === id ? { ...popup, [key]: value } : popup,
      ),
    )
  }

  const onImageChange = (id: string, path: string) => {
    setPopups(
      popups.map((popup) =>
        popup.id === id
          ? {
              ...popup,
              image: path,
              // New creative → reset dismiss so returning shoppers see it.
              campaignKey: newCampaignKey(),
            }
          : popup,
      ),
    )
  }

  const addPopup = () => {
    if (popups.length >= MAX_MARKETING_POPUPS) {
      setError(`You can keep up to ${MAX_MARKETING_POPUPS} popups.`)
      return
    }
    const created = createMarketingPopup()
    setPopups([...popups, created])
    setExpandedId(created.id)
    setError(null)
  }

  const removePopup = (id: string) => {
    const next = popups.filter((popup) => popup.id !== id)
    setPopups(next)
    if (expandedId === id) {
      setExpandedId(next[0]?.id ?? null)
    }
  }

  const movePopup = (id: string, direction: -1 | 1) => {
    const index = popups.findIndex((popup) => popup.id === id)
    if (index < 0) return
    const target = index + direction
    if (target < 0 || target >= popups.length) return
    const next = [...popups]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    setPopups(next)
  }

  const performSave = async (): Promise<boolean> => {
    setError(null)
    setSuccess(null)

    const missingImage = content.marketingPopups.find(
      (popup) => popup.enabled && !popup.image.trim(),
    )
    if (missingImage) {
      setError(
        `Upload an image for “${popupLabel(missingImage, content.marketingPopups.indexOf(missingImage))}” before enabling it.`,
      )
      return false
    }

    const result = await saveSiteContent(content)
    if (!result.ok) {
      setError(result.error)
      return false
    }
    setSavedSnapshot(JSON.stringify(content))
    const on = content.marketingPopups.filter((p) => p.enabled).length
    setSuccess(
      on === 0
        ? 'Popups saved. All are currently off.'
        : on === 1
          ? 'Popups saved. 1 is on for the storefront.'
          : `Popups saved. ${on} are on — visitors see them one after another.`,
    )
    return true
  }

  useUnsavedChanges(isDirty, performSave)

  const onSave = () => {
    startTransition(async () => {
      await performSave()
    })
  }

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-30 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-cloud bg-paper/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/website"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-white transition hover:bg-navy-deep"
            aria-label="Back to Website Modifier"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <p className="text-[14px] font-semibold text-ink">Marketing popups</p>
            <p className="text-[12px] text-mute">
              Add several offers — turn each on or off; visitors see them one after
              another
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isDirty ? (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-900">
              Unsaved changes
            </span>
          ) : null}
          <AdminActionButton onClick={onSave} disabled={pending || !isDirty}>
            {pending ? 'Saving…' : 'Save popups'}
          </AdminActionButton>
        </div>
      </div>

      <FormError message={error} />
      <FormSuccess message={success} />

      <section className="rounded-2xl border border-cloud bg-white p-5 shadow-soft md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-ink">
              Your popups
            </h2>
            <p className="mt-1 max-w-xl text-[13px] text-mute">
              List order is show order. If two or three are on at once, the next
              one appears after the shopper closes the previous. Checkout and
              order tracking stay clear.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-paper px-3 py-1 text-[11px] font-semibold text-mute">
              {enabledCount} on · {popups.length} total
            </span>
            <AdminActionButton
              onClick={addPopup}
              disabled={pending || popups.length >= MAX_MARKETING_POPUPS}
            >
              <span className="inline-flex items-center gap-1.5">
                <Plus size={14} strokeWidth={2.25} aria-hidden />
                Add popup
              </span>
            </AdminActionButton>
          </div>
        </div>
      </section>

      {popups.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-cloud bg-white px-5 py-12 text-center shadow-soft">
          <p className="font-display text-lg font-extrabold text-ink">
            No popups yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-[13px] text-mute">
            Add a popup, upload the offer image, then turn it on when you are
            ready.
          </p>
          <div className="mt-5 flex justify-center">
            <AdminActionButton onClick={addPopup} disabled={pending}>
              <span className="inline-flex items-center gap-1.5">
                <Plus size={14} strokeWidth={2.25} aria-hidden />
                Add popup
              </span>
            </AdminActionButton>
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          {popups.map((popup, index) => {
            const expanded = expandedId === popup.id
            return (
              <section
                key={popup.id}
                className="rounded-2xl border border-cloud bg-white p-5 shadow-soft md:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={() =>
                      setExpandedId(expanded ? null : popup.id)
                    }
                  >
                    <p className="font-display text-lg font-extrabold tracking-tight text-ink">
                      {popupLabel(popup, index)}
                    </p>
                    <p className="mt-0.5 text-[12px] text-mute">
                      {popup.image ? 'Image set' : 'No image yet'}
                      {' · '}
                      Delay {popup.delaySeconds}s
                      {' · '}
                      Show #{index + 1}
                    </p>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-cloud text-mute transition hover:bg-paper hover:text-ink disabled:opacity-40"
                      onClick={() => movePopup(popup.id, -1)}
                      disabled={pending || index === 0}
                      aria-label="Move up"
                      title="Move up (shows earlier)"
                    >
                      <ArrowUp size={16} />
                    </button>
                    <button
                      type="button"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-cloud text-mute transition hover:bg-paper hover:text-ink disabled:opacity-40"
                      onClick={() => movePopup(popup.id, 1)}
                      disabled={pending || index === popups.length - 1}
                      aria-label="Move down"
                      title="Move down (shows later)"
                    >
                      <ArrowDown size={16} />
                    </button>
                    <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-cloud bg-paper px-3 py-2 text-[13px] font-semibold text-ink">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-navy"
                        checked={popup.enabled}
                        onChange={(e) =>
                          updatePopup(popup.id, 'enabled', e.target.checked)
                        }
                        disabled={pending}
                      />
                      {popup.enabled ? 'Enabled' : 'Disabled'}
                    </label>
                    <button
                      type="button"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-cloud text-mute transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      onClick={() => removePopup(popup.id)}
                      disabled={pending}
                      aria-label="Delete popup"
                      title="Delete popup"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {expanded ? (
                  <div className="mt-5 grid gap-6 border-t border-cloud pt-5 md:grid-cols-[minmax(0,280px)_1fr]">
                    <div>
                      <SiteMediaPicker
                        pageKey="site"
                        value={popup.image}
                        onChange={(path) => onImageChange(popup.id, path)}
                        accept="image"
                        label={popup.image ? 'Replace image' : 'Upload image'}
                        aspectClassName="aspect-[3/4]"
                        fallback="/images/promo-autumn.webp"
                        className={[
                          'rounded-2xl border border-cloud',
                          !popup.image ? 'border-dashed' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      />
                      {!popup.image ? (
                        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-mute">
                          <ImageIcon size={14} strokeWidth={2} aria-hidden />
                          Hover the preview and tap Upload image
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-4">
                      <Field label="Alt text" hint="Read aloud for accessibility">
                        <input
                          className={softFieldClassName}
                          value={popup.alt}
                          onChange={(e) =>
                            updatePopup(popup.id, 'alt', e.target.value)
                          }
                          disabled={pending}
                          placeholder="Special deal — 12% off"
                        />
                      </Field>

                      <Field
                        label="Click-through link"
                        hint="Paste /shop, or a full Viable URL. Other http(s) links stay external. Leave empty to only dismiss."
                      >
                        <input
                          className={softFieldClassName}
                          value={popup.href}
                          onChange={(e) =>
                            updatePopup(popup.id, 'href', e.target.value)
                          }
                          onBlur={(e) =>
                            updatePopup(
                              popup.id,
                              'href',
                              normalizeSiteHref(e.target.value),
                            )
                          }
                          disabled={pending}
                          placeholder="/shop or https://viable.inventivelab.bd/test"
                        />
                      </Field>

                      <Field
                        label="Delay before showing (seconds)"
                        hint={`0–${MARKETING_POPUP_DELAY_MAX}. For the first popup this is after landing; for the next ones it is after the previous closes.`}
                      >
                        <input
                          type="number"
                          min={MARKETING_POPUP_DELAY_MIN}
                          max={MARKETING_POPUP_DELAY_MAX}
                          className={softFieldClassName}
                          value={popup.delaySeconds}
                          onChange={(e) =>
                            updatePopup(
                              popup.id,
                              'delaySeconds',
                              Math.min(
                                MARKETING_POPUP_DELAY_MAX,
                                Math.max(
                                  MARKETING_POPUP_DELAY_MIN,
                                  Number(e.target.value) || 0,
                                ),
                              ),
                            )
                          }
                          disabled={pending}
                        />
                      </Field>

                      <Field
                        label="Show again after dismiss"
                        hint="“Once” is recommended so shoppers are not interrupted every visit."
                      >
                        <select
                          className={softFieldClassName}
                          value={popup.frequency}
                          onChange={(e) =>
                            updatePopup(
                              popup.id,
                              'frequency',
                              e.target.value as MarketingPopupFrequency,
                            )
                          }
                          disabled={pending}
                        >
                          <option value="once">
                            Once (until you post a new image)
                          </option>
                          <option value="session">
                            Once per browser session
                          </option>
                          <option value="always">Every page load</option>
                        </select>
                      </Field>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                          label="Start (optional)"
                          hint="Leave blank to go live immediately when enabled."
                        >
                          <input
                            type="datetime-local"
                            className={softFieldClassName}
                            value={toDatetimeLocalValue(popup.startsAt)}
                            onChange={(e) =>
                              updatePopup(
                                popup.id,
                                'startsAt',
                                fromDatetimeLocalValue(e.target.value),
                              )
                            }
                            disabled={pending}
                          />
                        </Field>
                        <Field
                          label="End (optional)"
                          hint="Leave blank to keep running until you turn it off."
                        >
                          <input
                            type="datetime-local"
                            className={softFieldClassName}
                            value={toDatetimeLocalValue(popup.endsAt)}
                            onChange={(e) =>
                              updatePopup(
                                popup.id,
                                'endsAt',
                                fromDatetimeLocalValue(e.target.value),
                              )
                            }
                            disabled={pending}
                          />
                        </Field>
                      </div>

                      <p className="text-[12px] text-mute">
                        Campaign id:{' '}
                        <code className="rounded bg-paper px-1.5 py-0.5 text-[11px]">
                          {popup.campaignKey}
                        </code>
                        {' · '}
                        changes automatically when you replace the image so
                        previous dismissals do not hide the new offer.
                      </p>
                    </div>
                  </div>
                ) : null}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
