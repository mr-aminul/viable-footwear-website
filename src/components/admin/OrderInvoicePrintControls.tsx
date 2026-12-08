'use client'

import { useEffect, useRef } from 'react'
import { Printer } from 'lucide-react'
import { adminButtonClassName } from '@/components/admin/ui'

async function waitForInvoiceReady() {
  // Ensure boot cover is gone before printing.
  document.documentElement.classList.add('booted')
  document.documentElement.classList.remove('boot')

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready
    } catch {
      // Ignore font wait failures.
    }
  }

  const images = Array.from(
    document.querySelectorAll<HTMLImageElement>('.invoice-print-root img'),
  )
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve()
            return
          }
          img.addEventListener('load', () => resolve(), { once: true })
          img.addEventListener('error', () => resolve(), { once: true })
        }),
    ),
  )

  // Let the browser paint the invoice before opening the dialog.
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  })
}

export function OrderInvoicePrintControls({
  autoPrint = true,
  documentTitle,
  hint = 'Review the invoice, then print or save as PDF.',
}: {
  autoPrint?: boolean
  /** Suggested “Save as PDF” filename (browser uses document.title). */
  documentTitle?: string
  hint?: string
}) {
  const printedRef = useRef(false)

  useEffect(() => {
    if (documentTitle) {
      document.title = documentTitle
    }
  }, [documentTitle])

  useEffect(() => {
    if (!autoPrint || printedRef.current) return
    let cancelled = false

    void (async () => {
      await waitForInvoiceReady()
      if (cancelled || printedRef.current) return
      if (documentTitle) document.title = documentTitle
      printedRef.current = true
      window.print()
    })()

    return () => {
      cancelled = true
    }
  }, [autoPrint, documentTitle])

  return (
    <div className="no-print mx-auto flex w-full max-w-[720px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
      <p className="text-[13px] text-mute">{hint}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={adminButtonClassName('secondary')}
          onClick={() => window.close()}
        >
          Close
        </button>
        <button
          type="button"
          className={adminButtonClassName('primary')}
          onClick={() => {
            void waitForInvoiceReady().then(() => {
              if (documentTitle) document.title = documentTitle
              window.print()
            })
          }}
        >
          <Printer className="mr-1.5 h-4 w-4" aria-hidden />
          Print
        </button>
      </div>
    </div>
  )
}
