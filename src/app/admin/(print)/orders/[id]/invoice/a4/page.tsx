import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireRole } from '@/lib/auth/session'
import { invoiceDocumentTitle } from '@/lib/orders/invoice-title'
import {
  getOrderById,
  getOrderItemImageUrls,
} from '@/lib/orders/queries'
import { OrderInvoice } from '@/components/admin/OrderInvoice'
import { OrderInvoicePrintControls } from '@/components/admin/OrderInvoicePrintControls'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const order = await getOrderById(id)
  if (!order) {
    return {
      title: { absolute: 'Invoice' },
      robots: { index: false, follow: false },
    }
  }

  return {
    title: { absolute: invoiceDocumentTitle(order) },
    robots: { index: false, follow: false },
  }
}

export default async function OrderA4InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(['admin', 'manager'])
  const { id } = await params
  const order = await getOrderById(id)
  if (!order) notFound()
  const itemImages = await getOrderItemImageUrls(order.items)
  const documentTitle = invoiceDocumentTitle(order)

  return (
    <div className="invoice-print-root">
      <OrderInvoicePrintControls
        documentTitle={documentTitle}
        hint="A4 invoice ready — print or save as PDF."
      />
      <OrderInvoice order={order} itemImages={itemImages} />
    </div>
  )
}
