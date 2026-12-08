'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, Printer } from 'lucide-react'
import { adminButtonClassName } from '@/components/admin/ui'

function openInvoice(orderId: string, format: 'thermal' | 'a4') {
  const path =
    format === 'a4'
      ? `/admin/orders/${orderId}/invoice/a4`
      : `/admin/orders/${orderId}/invoice`
  window.open(path, '_blank', 'noopener,noreferrer')
}

export function OrderPrintInvoiceButton({
  orderId,
  compact,
  disabled,
}: {
  orderId: string
  compact?: boolean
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

  const iconClass = compact ? 'h-3.5 w-3.5' : 'h-4 w-4'
  const compactShell =
    'inline-flex h-7 items-stretch overflow-hidden rounded-md border border-cloud bg-white text-ink'
  const fullShell =
    'inline-flex items-stretch overflow-hidden rounded-full border border-cloud bg-white text-ink'
  const mainClass = compact
    ? 'inline-flex h-7 w-7 items-center justify-center transition hover:bg-mist/70 disabled:opacity-50'
    : `${adminButtonClassName('secondary')} rounded-none border-0`
  const chevronClass = compact
    ? 'inline-flex h-7 w-5 items-center justify-center border-l border-cloud transition hover:bg-mist/70 disabled:opacity-50'
    : 'inline-flex items-center justify-center border-l border-cloud px-2 transition hover:bg-mist/70 disabled:opacity-50'

  return (
    <div ref={rootRef} className="relative">
      <div className={compact ? compactShell : fullShell}>
        <button
          type="button"
          className={mainClass}
          disabled={disabled}
          title="Print thermal invoice"
          aria-label="Print thermal invoice"
          onClick={() => {
            setOpen(false)
            openInvoice(orderId, 'thermal')
          }}
        >
          <Printer className={iconClass} />
          {compact ? null : <span className="ml-1.5">Print invoice</span>}
        </button>
        <button
          type="button"
          className={chevronClass}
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
          className="absolute right-0 z-30 mt-1 min-w-[11.5rem] overflow-hidden rounded-xl border border-cloud bg-white py-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            className="flex w-full flex-col items-start px-3 py-2 text-left transition hover:bg-mist/70"
            onClick={() => {
              setOpen(false)
              openInvoice(orderId, 'thermal')
            }}
          >
            <span className="text-[12px] font-semibold text-ink">
              Thermal receipt
            </span>
            <span className="text-[11px] text-mute">Default · with photos</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="flex w-full flex-col items-start px-3 py-2 text-left transition hover:bg-mist/70"
            onClick={() => {
              setOpen(false)
              openInvoice(orderId, 'a4')
            }}
          >
            <span className="text-[12px] font-semibold text-ink">
              A4 invoice
            </span>
            <span className="text-[11px] text-mute">Full page print</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}
