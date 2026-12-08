import { InvoiceConnectQr } from '@/components/admin/InvoiceConnectQr'
import { SafeImage } from '@/components/SafeImage'
import { BRAND, formatPrice } from '@/lib/brand'
import { formatCartVariantLabel } from '@/lib/catalog/sizing'
import { orderChannelLabel } from '@/lib/orders/channels'
import { storeStatusLabel } from '@/lib/orders/status-labels'
import type { OrderWithItems } from '@/lib/orders/types'

function paymentLabel(method: string): string {
  switch (method) {
    case 'cod':
      return 'Cash on delivery'
    case 'bkash':
      return 'bKash'
    case 'nagad':
      return 'Nagad'
    case 'card':
      return 'Card'
    default:
      return method.toUpperCase()
  }
}

export async function OrderInvoice({
  order,
  itemImages = {},
}: {
  order: OrderWithItems
  itemImages?: Record<string, string>
}) {
  const address = [
    order.address,
    order.area_name,
    order.zone_name,
    order.city_name,
  ]
    .filter(Boolean)
    .join(', ')

  const issuedAt = new Date(order.created_at).toLocaleString('en-BD', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

  return (
    <article className="mx-auto max-w-[720px] bg-white px-4 py-6 text-[13px] text-ink sm:px-6 print:max-w-none print:px-0 print:py-0">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-cloud pb-5">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-dark.png?v=20261206"
            alt={BRAND.name}
            className="h-9 w-auto"
          />
          <p className="mt-3 max-w-xs text-[12px] leading-relaxed text-mute">
            {BRAND.city}
          </p>
          <p className="mt-1 text-[12px] text-mute">
            {BRAND.phone} · {BRAND.email}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-mute">
            Invoice
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink">
            {order.order_number}
          </h1>
          <p className="mt-2 text-[12px] text-mute">Issued {issuedAt}</p>
          <p className="mt-1 text-[12px] text-mute">
            Status: {storeStatusLabel(order.status)}
          </p>
        </div>
      </header>

      <section className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-mute">
            Bill to
          </h2>
          <p className="mt-2 text-[15px] font-semibold text-ink">
            {order.full_name}
          </p>
          <p className="mt-1 text-[13px] text-ink">{order.phone}</p>
          {order.secondary_phone ? (
            <p className="text-[13px] text-mute">{order.secondary_phone}</p>
          ) : null}
          {order.email ? (
            <p className="text-[13px] text-mute">{order.email}</p>
          ) : null}
          <p className="mt-2 text-[13px] leading-relaxed text-ink">{address}</p>
        </div>
        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-mute">
            Order details
          </h2>
          <dl className="mt-2 space-y-1.5">
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Channel</dt>
              <dd className="font-medium">{orderChannelLabel(order.channel)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Payment</dt>
              <dd className="font-medium">
                {paymentLabel(order.payment_method)}
                {order.is_preorder ? ' · Pre-order' : ''}
              </dd>
            </div>
            {order.payment_trx_id ? (
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Transaction</dt>
                <dd className="font-mono text-[12px] font-medium">
                  {order.payment_trx_id}
                </dd>
              </div>
            ) : null}
            {order.pathao_consignment_id ? (
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Pathao</dt>
                <dd className="font-mono text-[12px] font-medium">
                  {order.pathao_consignment_id}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      </section>

      <section className="mt-8 border-t border-cloud">
        <ul className="divide-y divide-cloud">
          {order.items.map((item) => {
            const sizeEu = item.size_eu != null ? Number(item.size_eu) : 0
            const variantLabel = formatCartVariantLabel(
              sizeEu > 0,
              sizeEu,
              item.color,
            )
            const meta = [item.is_preorder ? 'Pre-order' : null, variantLabel]
              .filter(Boolean)
              .join(' · ')

            return (
              <li
                key={item.id}
                className="flex items-center gap-3 py-3.5 sm:gap-4"
              >
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-mist/60 sm:h-16 sm:w-16">
                  <SafeImage
                    src={itemImages[item.id]}
                    alt={item.product_name}
                    maxWidth={128}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-ink">
                    {item.product_name}
                  </p>
                  {meta ? (
                    <p className="mt-0.5 text-[12px] text-mute">{meta}</p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-[13px] font-medium text-mute">
                    Qty {item.quantity}
                  </span>
                  <p className="min-w-[4.5rem] text-right text-[14px] font-semibold">
                    {formatPrice(Number(item.unit_price) * item.quantity)}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="mt-6 ml-auto w-full max-w-xs space-y-1.5">
        <div className="flex justify-between gap-4">
          <span className="text-mute">Subtotal</span>
          <span className="font-medium">{formatPrice(Number(order.subtotal))}</span>
        </div>
        {Number(order.discount_amount) > 0 ? (
          <div className="flex justify-between gap-4">
            <span className="text-mute">
              Discount{order.promo_code ? ` (${order.promo_code})` : ''}
            </span>
            <span className="font-medium text-navy">
              −{formatPrice(Number(order.discount_amount))}
            </span>
          </div>
        ) : null}
        <div className="flex justify-between gap-4">
          <span className="text-mute">Delivery</span>
          <span className="font-medium">{formatPrice(Number(order.shipping))}</span>
        </div>
        {order.is_preorder ? (
          <>
            <div className="flex justify-between gap-4 border-t border-cloud pt-2">
              <span className="font-semibold">Order total</span>
              <span className="font-semibold">
                {formatPrice(Number(order.total))}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-mute">Advance paid</span>
              <span className="font-medium">
                {formatPrice(Number(order.amount_paid))}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="font-semibold">Balance due</span>
              <span className="font-semibold">
                {formatPrice(Number(order.amount_due))}
              </span>
            </div>
          </>
        ) : (
          <div className="flex justify-between gap-4 border-t border-cloud pt-2">
            <span className="font-semibold">
              {order.payment_method === 'cod' ? 'Amount due' : 'Total paid'}
            </span>
            <span className="font-semibold">
              {formatPrice(Number(order.total))}
            </span>
          </div>
        )}
      </section>

      {order.notes ? (
        <p className="mt-8 rounded-xl bg-mist/70 px-3 py-2 text-[12px] text-mute print:bg-transparent print:px-0">
          Note: {order.notes}
        </p>
      ) : null}

      <footer className="mt-10 border-t border-cloud pt-4 text-[11px] text-mute">
        Thank you for shopping with {BRAND.name}.
      </footer>

      <InvoiceConnectQr />
    </article>
  )
}
