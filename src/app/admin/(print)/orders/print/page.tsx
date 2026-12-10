import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireRole } from '@/lib/auth/session'
import { bulkInvoiceDocumentTitle } from '@/lib/orders/invoice-title'
import {
  getOrderItemImageUrls,
  getOrdersByIds,
} from '@/lib/orders/queries'
import { OrderInvoice } from '@/components/admin/OrderInvoice'
import { OrderThermalInvoice } from '@/components/admin/OrderThermalInvoice'
import { OrderInvoicePrintControls } from '@/components/admin/OrderInvoicePrintControls'

export const metadata: Metadata = {
  title: { absolute: 'Invoices' },
  robots: { index: false, follow: false },
}

function parseIds(raw: string | string[] | undefined): string[] {
  const value = Array.isArray(raw) ? raw.join(',') : (raw ?? '')
  return [
    ...new Set(
      value
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  ]
}

function parseFormat(
  raw: string | string[] | undefined,
): 'thermal' | 'a4' {
  const value = Array.isArray(raw) ? raw[0] : raw
  return value === 'a4' ? 'a4' : 'thermal'
}

export default async function BulkOrderPrintPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string | string[]; format?: string | string[] }>
}) {
  await requireRole(['admin', 'manager'])
  const params = await searchParams
  const ids = parseIds(params.ids)
  if (ids.length === 0) notFound()

  const format = parseFormat(params.format)
  const orders = await getOrdersByIds(ids)
  if (orders.length === 0) notFound()

  const allItems = orders.flatMap((order) => order.items)
  const itemImages = await getOrderItemImageUrls(allItems)
  const documentTitle = bulkInvoiceDocumentTitle(orders)
  const isThermal = format === 'thermal'

  return (
    <div className="invoice-print-root">
      {isThermal ? (
        <style>{`
          @media print {
            @page {
              size: 80mm auto;
              margin: 2mm;
            }
            .bulk-invoice-sheet + .bulk-invoice-sheet {
              break-before: page;
              page-break-before: always;
            }
          }
        `}</style>
      ) : (
        <style>{`
          @media print {
            .bulk-invoice-sheet + .bulk-invoice-sheet {
              break-before: page;
              page-break-before: always;
            }
          }
        `}</style>
      )}
      <OrderInvoicePrintControls
        documentTitle={documentTitle}
        hint={
          isThermal
            ? `${orders.length} thermal receipt${orders.length === 1 ? '' : 's'} ready — print on 80mm paper.`
            : `${orders.length} A4 invoice${orders.length === 1 ? '' : 's'} ready — print or save as PDF.`
        }
      />
      <div className="space-y-10 print:space-y-0">
        {orders.map((order) => (
          <div key={order.id} className="bulk-invoice-sheet">
            {isThermal ? (
              <OrderThermalInvoice order={order} itemImages={itemImages} />
            ) : (
              <OrderInvoice order={order} itemImages={itemImages} />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
