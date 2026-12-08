'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useTransition } from 'react'
import { Plus } from 'lucide-react'
import {
  ORDER_CHANNELS,
  orderChannelLabel,
} from '@/lib/orders/channels'
import { storeStatusLabel } from '@/lib/orders/status-labels'
import type {
  OrderChannel,
  OrderStatus,
  PaymentMethod,
} from '@/lib/db/database.types'

const STATUS_OPTIONS: OrderStatus[] = [
  'pending_payment',
  'paid',
  'awaiting_fulfillment',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
]

const PAYMENT_OPTIONS: PaymentMethod[] = ['cod', 'bkash', 'nagad']

const fieldClassName =
  'h-8 shrink-0 rounded-lg border border-cloud bg-white px-2.5 text-[12px] text-ink outline-none transition placeholder:text-mute focus:border-navy'

export type OrdersFilterValues = {
  q?: string
  status?: string
  payment?: string
  channel?: string
  city?: string
  from?: string
  to?: string
}

function buildOrdersHref(form: HTMLFormElement) {
  const data = new FormData(form)
  const params = new URLSearchParams()
  for (const [key, value] of data.entries()) {
    const text = String(value).trim()
    if (text) params.set(key, text)
  }
  const query = params.toString()
  return query ? `/admin/orders?${query}` : '/admin/orders'
}

export function OrdersFilters({
  values,
  cities,
}: {
  values: OrdersFilterValues
  cities: string[]
}) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const hasFilters = Boolean(
    values.q ||
      values.status ||
      values.payment ||
      values.channel ||
      values.city ||
      values.from ||
      values.to,
  )

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    }
  }, [])

  function applyFilters() {
    const form = formRef.current
    if (!form) return
    startTransition(() => {
      router.push(buildOrdersHref(form))
    })
  }

  function onImmediateChange() {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    applyFilters()
  }

  function onSearchChange() {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => {
      applyFilters()
    }, 300)
  }

  return (
    <div className="mt-4 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1">
      <form
        ref={formRef}
        method="get"
        onSubmit={(event) => {
          event.preventDefault()
          if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
          applyFilters()
        }}
        className="flex flex-nowrap items-center gap-2"
      >
        <input
          name="q"
          defaultValue={values.q ?? ''}
          placeholder="Search order #, name, phone"
          aria-label="Search"
          onChange={onSearchChange}
          className={`${fieldClassName} w-52`}
        />
        <select
          name="channel"
          defaultValue={values.channel ?? ''}
          aria-label="Channel"
          onChange={onImmediateChange}
          className={`${fieldClassName} w-28`}
        >
          <option value="">Channel</option>
          {ORDER_CHANNELS.map((channel) => (
            <option key={channel} value={channel}>
              {orderChannelLabel(channel as OrderChannel)}
            </option>
          ))}
        </select>
        <select
          name="status"
          defaultValue={values.status ?? ''}
          aria-label="Status"
          onChange={onImmediateChange}
          className={`${fieldClassName} w-32`}
        >
          <option value="">Status</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {storeStatusLabel(status)}
            </option>
          ))}
        </select>
        <select
          name="payment"
          defaultValue={values.payment ?? ''}
          aria-label="Payment"
          onChange={onImmediateChange}
          className={`${fieldClassName} w-24`}
        >
          <option value="">Payment</option>
          {PAYMENT_OPTIONS.map((method) => (
            <option key={method} value={method}>
              {method.toUpperCase()}
            </option>
          ))}
        </select>
        <select
          name="city"
          defaultValue={values.city ?? ''}
          aria-label="City"
          onChange={onImmediateChange}
          className={`${fieldClassName} w-28`}
        >
          <option value="">City</option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
        <input
          type="date"
          name="from"
          defaultValue={values.from ?? ''}
          aria-label="From date"
          onChange={onImmediateChange}
          className={`${fieldClassName} w-32`}
        />
        <input
          type="date"
          name="to"
          defaultValue={values.to ?? ''}
          aria-label="To date"
          onChange={onImmediateChange}
          className={`${fieldClassName} w-32`}
        />
        {hasFilters ? (
          <Link
            href="/admin/orders"
            className="shrink-0 text-[12px] font-semibold text-navy hover:underline"
          >
            Clear
          </Link>
        ) : null}
      </form>

      <Link
        href="/admin/orders/import"
        className="ml-auto inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-navy px-3 text-[12px] font-semibold text-white transition hover:bg-navy-deep"
      >
        <Plus size={14} strokeWidth={2.5} aria-hidden />
        Add Order
      </Link>
    </div>
  )
}
