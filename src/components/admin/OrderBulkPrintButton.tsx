'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, Printer } from 'lucide-react'
import { adminButtonClassName } from '@/components/admin/ui'

function openBulkInvoices(orderIds: string[], format: 'thermal' | 'a4') {
  if (orderIds.length === 0) return
  const params = new URLSearchParams({
    ids: orderIds.join(','),
    format,
  })
  window.open(
    `/admin/orders/print?${params.toString()}`,
    '_blank',
    'noopener,noreferrer',
  )
}

export function OrderBulkPrintButton({
  orderIds,
  disabled,
}: {
  orderIds: string[]
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return

    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (orderIds.length === 0) return null

  return (
    <div ref={rootRef} className="relative">
      <div className="inline-flex items-stretch overflow-hidden rounded-full border border-cloud bg-white text-ink">
        <button
          type="button"
          className={`${adminButtonClassName('secondary')} rounded-none border-0`}
          disabled={disabled}
          title="Print thermal invoices"
          aria-label="Print thermal invoices"
          onClick={() => {
            setOpen(false)
            openBulkInvoices(orderIds, 'thermal')
          }}
        >
          <Printer className="h-4 w-4" />
          <span className="ml-1.5">Print {orderIds.length}</span>
        </button>
        <button
          type="button"
          className="inline-flex items-center justify-center border-l border-cloud px-2 transition hover:bg-mist/70 disabled:opacity-50"
          disabled={disabled}
          title="Invoice format"
          aria-label="Invoice format"
          aria-expanded={open}
          aria-haspopup="menu"
          aria-controls={open ? menuId : undefined}
          onClick={() => setOpen((current) => !current)}
        >
          <ChevronDown
            className={`h-3.5 w-3.5 transition ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute left-0 z-30 mt-1 min-w-[12rem] overflow-hidden rounded-xl border border-cloud bg-white py-1 shadow-lg sm:left-auto sm:right-0"
        >
          <button
            type="button"
            role="menuitem"
            className="flex w-full flex-col items-start px-3 py-2 text-left transition hover:bg-mist/70"
            onClick={() => {
              setOpen(false)
              openBulkInvoices(orderIds, 'thermal')
            }}
          >
            <span className="text-[12px] font-semibold text-ink">
              Thermal receipts
            </span>
            <span className="text-[11px] text-mute">Default · with photos</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="flex w-full flex-col items-start px-3 py-2 text-left transition hover:bg-mist/70"
            onClick={() => {
              setOpen(false)
              openBulkInvoices(orderIds, 'a4')
            }}
          >
            <span className="text-[12px] font-semibold text-ink">
              A4 invoices
            </span>
            <span className="text-[11px] text-mute">Full page print</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}
