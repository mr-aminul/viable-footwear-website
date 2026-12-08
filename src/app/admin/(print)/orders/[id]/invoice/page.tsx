import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireRole } from '@/lib/auth/session'
import { invoiceDocumentTitle } from '@/lib/orders/invoice-title'
import {
  getOrderById,
  getOrderItemImageUrls,
} from '@/lib/orders/queries'
import { OrderThermalInvoice } from '@/components/admin/OrderThermalInvoice'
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

export default async function OrderThermalInvoicePage({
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
      <style>{`
        @media print {
          @page {
            size: 80mm auto;
            margin: 2mm;
          }
        }
      `}</style>
      <OrderInvoicePrintControls
        documentTitle={documentTitle}
        hint="Thermal receipt ready — print on 80mm paper."
      />
      <OrderThermalInvoice order={order} itemImages={itemImages} />
    </div>
  )
}
