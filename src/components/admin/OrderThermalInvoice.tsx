import { InvoiceConnectQr } from '@/components/admin/InvoiceConnectQr'
import { SafeImage } from '@/components/SafeImage'
import { BRAND, formatPrice } from '@/lib/brand'
import { orderChannelLabel } from '@/lib/orders/channels'
import type { OrderWithItems } from '@/lib/orders/types'

function paymentLabel(method: string): string {
  switch (method) {
    case 'cod':
      return 'COD'
    case 'bkash':
      return 'bKash'
    case 'nagad':
      return 'Nagad'
    default:
      return method.toUpperCase()
  }
}

export async function OrderThermalInvoice({
  order,
  itemImages = {},
}: {
  order: OrderWithItems
  itemImages?: Record<string, string>
}) {
  const issuedAt = new Date(order.created_at).toLocaleString('en-BD', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
  const address = [
    order.address,
    order.area_name,
    order.zone_name,
    order.city_name,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <article className="thermal-invoice mx-auto w-[80mm] max-w-full bg-white px-2 py-3 text-[11px] leading-snug text-black print:mx-0 print:w-full print:max-w-none print:px-0 print:py-0">
      <header className="border-b border-dashed border-black/30 pb-2 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo-dark.png?v=20261206"
          alt={BRAND.name}
          className="mx-auto h-8 w-auto"
        />
        <p className="mt-1 text-[10px] leading-tight">{BRAND.city}</p>
        <p className="mt-0.5 text-[10px]">
          {BRAND.phone}
          {BRAND.email ? ` · ${BRAND.email}` : ''}
        </p>
      </header>

      <section className="mt-2 space-y-0.5 border-b border-dashed border-black/30 pb-2">
        <p className="text-center text-[13px] font-bold tracking-wide">
          {order.order_number}
        </p>
        <p className="text-center text-[10px]">{issuedAt}</p>
        <div className="mt-1.5 flex justify-between gap-2">
          <span>Channel</span>
          <span className="text-right font-medium">
            {orderChannelLabel(order.channel)}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Payment</span>
          <span className="text-right font-medium">
            {paymentLabel(order.payment_method)}
            {order.is_preorder ? ' · Pre-order' : ''}
          </span>
        </div>
      </section>

      <section className="mt-2 space-y-0.5 border-b border-dashed border-black/30 pb-2">
        <p className="font-bold">{order.full_name}</p>
        <p>{order.phone}</p>
        {order.secondary_phone ? <p>{order.secondary_phone}</p> : null}
        <p className="text-[10px] leading-tight">{address}</p>
      </section>

      <section className="mt-2 border-b border-dashed border-black/30 pb-2">
        <ul className="space-y-2">
          {order.items.map((item) => {
            const sizeEu = item.size_eu != null ? Number(item.size_eu) : 0
            const metaLines = [
              item.is_preorder ? 'Pre-order' : null,
              sizeEu > 0 ? `Size EU ${sizeEu}` : null,
              item.color?.trim() || null,
            ].filter(Boolean) as string[]

            return (
              <li key={item.id} className="flex gap-2">
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded border border-black/15 bg-white">
                  <SafeImage
                    src={itemImages[item.id]}
                    alt={item.product_name}
                    maxWidth={96}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold leading-tight">{item.product_name}</p>
                  {metaLines.map((line) => (
                    <p key={line} className="text-[10px]">
                      {line}
                    </p>
                  ))}
                  <div className="mt-0.5 flex justify-between gap-2">
                    <span>
                      {item.quantity} × {formatPrice(Number(item.unit_price))}
                    </span>
                    <span className="font-semibold">
                      {formatPrice(Number(item.unit_price) * item.quantity)}
                    </span>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="mt-2 space-y-0.5">
        <div className="flex justify-between gap-2">
          <span>Subtotal</span>
          <span>{formatPrice(Number(order.subtotal))}</span>
        </div>
        {Number(order.discount_amount) > 0 ? (
          <div className="flex justify-between gap-2">
            <span>
              Discount{order.promo_code ? ` (${order.promo_code})` : ''}
            </span>
            <span>−{formatPrice(Number(order.discount_amount))}</span>
          </div>
        ) : null}
        <div className="flex justify-between gap-2">
          <span>Delivery</span>
          <span>{formatPrice(Number(order.shipping))}</span>
        </div>
        {order.is_preorder ? (
          <>
            <div className="flex justify-between gap-2 border-t border-dashed border-black/30 pt-1 font-bold">
              <span>Total</span>
              <span>{formatPrice(Number(order.total))}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Paid</span>
              <span>{formatPrice(Number(order.amount_paid))}</span>
            </div>
            <div className="flex justify-between gap-2 font-bold">
              <span>Due</span>
              <span>{formatPrice(Number(order.amount_due))}</span>
            </div>
          </>
        ) : (
          <div className="flex justify-between gap-2 border-t border-dashed border-black/30 pt-1 text-[12px] font-bold">
            <span>Total</span>
            <span>{formatPrice(Number(order.total))}</span>
          </div>
        )}
      </section>

      {order.notes ? (
        <p className="mt-2 border-t border-dashed border-black/30 pt-2 text-[10px]">
          Note: {order.notes}
        </p>
      ) : null}

      <footer className="mt-3 border-t border-dashed border-black/30 pt-2 text-center text-[10px]">
        Thank you for shopping with {BRAND.name}.
      </footer>

      <InvoiceConnectQr compact />
    </article>
  )
}
