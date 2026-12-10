/** Suggested browser “Save as PDF” filename from document.title. */
export function invoiceDocumentTitle(order: {
  order_number: string
  full_name: string
  phone: string
}): string {
  const name = order.full_name.trim().replace(/[\\/:*?"<>|]+/g, ' ').trim()
  const phone = order.phone.trim().replace(/[\\/:*?"<>|]+/g, ' ').trim()
  return `${order.order_number} · ${name} · ${phone}`
}

/** Filename for a multi-order print batch. */
export function bulkInvoiceDocumentTitle(
  orders: { order_number: string }[],
): string {
  if (orders.length === 0) return 'Invoices'
  if (orders.length === 1) return orders[0].order_number
  const preview = orders
    .slice(0, 3)
    .map((order) => order.order_number)
    .join(', ')
  const more = orders.length > 3 ? ` +${orders.length - 3}` : ''
  return `${orders.length} invoices · ${preview}${more}`
}
