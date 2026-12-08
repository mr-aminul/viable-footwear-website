'use client'

import { useEffect, useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

export function ProductAccordion({
  title,
  children,
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  id,
  headerEnd,
}: {
  title: string
  children: ReactNode
  defaultOpen?: boolean
  /** Controlled open state. When set, `onOpenChange` should update it. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  id?: string
  /** Extra controls in the header (e.g. radios). Clicks here do not toggle. */
  headerEnd?: ReactNode
}) {
  const reactId = useId()
  const panelId = `accordion-panel-${reactId}`
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isControlled = openProp !== undefined
  const open = isControlled ? openProp : uncontrolledOpen

  const setOpen = (next: boolean) => {
    if (!isControlled) setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  useEffect(() => {
    if (!id || typeof window === 'undefined') return
    if (window.location.hash === `#${id}`) setOpen(true)
    // Intentionally only react to hash / id — not setOpen identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  return (
    <div className="border-b border-cloud" id={id}>
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 py-4">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
        >
          <span className="text-[15px] font-semibold text-ink">{title}</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-mute transition ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
        {headerEnd ? (
          <div
            className="flex shrink-0 flex-wrap items-center gap-3"
            onClick={(event) => event.stopPropagation()}
          >
            {headerEnd}
          </div>
        ) : null}
      </div>
      {open ? (
        <div
          id={panelId}
          className="pb-5 text-[14px] leading-relaxed text-mute"
        >
          {children}
        </div>
      ) : null}
    </div>
  )
}
