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
