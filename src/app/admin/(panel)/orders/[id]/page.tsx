import { notFound } from 'next/navigation'
import { ExternalLink } from 'lucide-react'
import { requireRole } from '@/lib/auth/session'
import { formatPrice } from '@/lib/brand'
import {
  getCampaignNameById,
  getOrderById,
  getOrderItemImageUrls,
  getPaymentAttemptsForOrder,
} from '@/lib/orders/queries'
import { SafeImage } from '@/components/SafeImage'
import { formatCartVariantLabel } from '@/lib/catalog/sizing'
import { pathaoTrackingUrl } from '@/lib/orders/pathao-tracking'
import { parsePathaoHistory } from '@/lib/orders/pathao-history'
import { orderChannelLabel } from '@/lib/orders/channels'
import {
  isPathaoShipmentStranded,
  pathaoStatusLabel,
  storeStatusLabel,
} from '@/lib/orders/status-labels'
import { AdminPageHeader } from '@/components/admin/ui'
import { OrderAdminActions } from '@/components/admin/OrderAdminActions'

export const metadata = {
  title: 'Order detail',
  robots: { index: false, follow: false },
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireRole(['admin', 'manager'])
  const { id } = await params
  const order = await getOrderById(id)
  if (!order) notFound()

  const [campaignName, paymentAttempts, itemImages] = await Promise.all([
    getCampaignNameById(order.campaign_id),
    getPaymentAttemptsForOrder(order.id),
    getOrderItemImageUrls(order.items),
  ])

  const stranded = isPathaoShipmentStranded(order)
  const pathaoHistory = parsePathaoHistory(order.pathao_history)
  const trackingUrl = order.pathao_consignment_id
    ? pathaoTrackingUrl(order.pathao_consignment_id, order.phone)
    : null
  const address = [
    order.address,
    order.area_name,
    order.zone_name,
    order.city_name,
  ]
    .filter(Boolean)
    .join(', ')

  const pathaoBase =
    order.pathao_delivery_fee != null ? Number(order.pathao_delivery_fee) : null
  const customerShipping = Number(order.shipping)
  const codFeePortion =
    pathaoBase != null ? Math.max(0, customerShipping - pathaoBase) : null
  const completedAttempt = paymentAttempts.find((a) => a.status === 'completed')

  return (
    <>
      <AdminPageHeader
        title={order.order_number}
        description={`${order.full_name} · ${orderChannelLabel(order.channel)} · ${order.payment_method.toUpperCase()}`}
        backHref="/admin/orders"
        backLabel="Back to orders"
        actions={<OrderAdminActions order={order} showSync />}
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-cloud bg-white p-5">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-mute">
            Customer
          </h2>
          <dl className="mt-4 space-y-2 text-[14px]">
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Channel</dt>
              <dd className="font-medium text-ink">
                {orderChannelLabel(order.channel)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Name</dt>
              <dd className="font-medium text-ink">{order.full_name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Phone</dt>
              <dd className="font-medium text-ink">{order.phone}</dd>
            </div>
            {order.secondary_phone ? (
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Secondary</dt>
                <dd className="font-medium text-ink">{order.secondary_phone}</dd>
              </div>
            ) : null}
            {order.email ? (
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Email</dt>
                <dd className="font-medium text-ink">{order.email}</dd>
              </div>
            ) : null}
            <div className="pt-2">
              <dt className="text-mute">Address</dt>
              <dd className="mt-1 font-medium text-ink">{address}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-cloud bg-white p-5">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-mute">
            Payment & shipping
          </h2>
          <dl className="mt-4 space-y-2 text-[14px]">
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Order status</dt>
              <dd className="font-medium text-ink">
                {storeStatusLabel(order.status)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Payment</dt>
              <dd className="font-medium uppercase text-ink">
                {order.payment_method}
                {order.is_preorder ? ' · Pre-order' : ''}
              </dd>
            </div>
            {order.paid_at ? (
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Paid at</dt>
                <dd className="font-medium text-ink">
                  {new Date(order.paid_at).toLocaleString('en-BD')}
                </dd>
              </div>
            ) : null}
            {order.payment_trx_id || completedAttempt?.trx_id ? (
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Transaction ID</dt>
                <dd className="font-mono text-[13px] font-medium text-ink">
                  {order.payment_trx_id || completedAttempt?.trx_id}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Pathao status</dt>
              <dd className="font-medium text-ink">
                {stranded
                  ? 'Still active — cancel Pathao'
                  : order.pathao_consignment_id
                    ? pathaoStatusLabel(order.pathao_status)
                    : 'Not sent'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Subtotal</dt>
              <dd className="font-medium text-ink">
                {formatPrice(Number(order.subtotal))}
              </dd>
            </div>
            {Number(order.discount_amount) > 0 ? (
              <div className="flex justify-between gap-4">
                <dt className="text-mute">
                  Promo
                  {order.promo_code ? ` (${order.promo_code})` : ''}
                </dt>
                <dd className="font-medium text-navy">
                  −{formatPrice(Number(order.discount_amount))}
                </dd>
              </div>
            ) : null}
            {pathaoBase != null ? (
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Pathao delivery (base)</dt>
                <dd className="font-medium text-ink">
                  {formatPrice(pathaoBase)}
                </dd>
              </div>
            ) : null}
            {campaignName ? (
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Campaign</dt>
                <dd className="font-medium text-ink">{campaignName}</dd>
              </div>
            ) : order.campaign_id ? (
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Campaign</dt>
                <dd className="font-mono text-[12px] text-mute">
                  {order.campaign_id}
                </dd>
              </div>
            ) : null}
            {order.payment_method === 'cod' && codFeePortion != null ? (
              <div className="flex justify-between gap-4">
                <dt className="text-mute">COD fee (in delivery)</dt>
                <dd className="font-medium text-ink">
                  {formatPrice(codFeePortion)}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Customer delivery charge</dt>
              <dd className="font-medium text-ink">
                {formatPrice(customerShipping)}
              </dd>
            </div>
            {order.is_preorder ? (
              <>
                <div className="flex justify-between gap-4">
                  <dt className="text-mute">Advance paid</dt>
                  <dd className="font-medium text-ink">
                    {formatPrice(Number(order.amount_paid))}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-mute">Balance due</dt>
                  <dd className="font-medium text-ink">
                    {formatPrice(Number(order.amount_due))}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-cloud pt-2">
                  <dt className="font-semibold text-ink">Order total</dt>
                  <dd className="font-semibold text-ink">
                    {formatPrice(Number(order.total))}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-mute">Pathao collect</dt>
                  <dd className="font-medium text-ink">
                    {formatPrice(Number(order.amount_due))}
                  </dd>
                </div>
              </>
            ) : (
              <div className="flex justify-between gap-4 border-t border-cloud pt-2">
                <dt className="font-semibold text-ink">
                  {order.payment_method === 'cod'
                    ? 'Amount to collect'
                    : 'Order total'}
                </dt>
                <dd className="font-semibold text-ink">
                  {formatPrice(Number(order.total))}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4 pt-2">
              <dt className="text-mute">Pathao consignment</dt>
              <dd className="font-mono text-[13px] font-medium text-ink">
                {order.pathao_consignment_id || '—'}
              </dd>
            </div>
            {trackingUrl ? (
              <div className="pt-1">
                <a
                  href={trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-navy hover:underline"
                >
                  Open Pathao tracking
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              </div>
            ) : null}
            {order.pathao_cancelled_at ? (
              <div className="flex justify-between gap-4">
                <dt className="text-mute">Pathao cancelled</dt>
                <dd className="font-medium text-ink">
                  {new Date(order.pathao_cancelled_at).toLocaleString('en-BD')}
                </dd>
              </div>
            ) : null}
            {order.pathao_error ? (
              <p className="mt-2 rounded-xl bg-spark/5 px-3 py-2 text-[12px] text-spark">
                {order.pathao_error}
              </p>
            ) : null}
            {pathaoHistory.length > 0 ? (
              <div className="mt-4 border-t border-cloud pt-3">
                <dt className="text-mute">Previous Pathao consignments</dt>
                <dd className="mt-2 space-y-2">
                  {[...pathaoHistory].reverse().map((entry) => {
                    const pastTracking = pathaoTrackingUrl(
                      entry.consignment_id,
                      order.phone,
                    )
                    return (
                      <div
                        key={`${entry.consignment_id}-${entry.archived_at}`}
                        className="rounded-xl bg-mist/60 px-3 py-2 text-[12px]"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-mono font-medium text-ink">
                            {entry.consignment_id}
                          </span>
                          <span className="text-mute">
                            {pathaoStatusLabel(entry.status)}
                          </span>
                        </div>
                        <p className="mt-1 text-mute">
                          Archived{' '}
                          {new Date(entry.archived_at).toLocaleString('en-BD')}
                          {entry.cancelled_at
                            ? ` · Cancelled ${new Date(entry.cancelled_at).toLocaleString('en-BD')}`
                            : ''}
                        </p>
                        {entry.error ? (
                          <p className="mt-1 text-spark">{entry.error}</p>
                        ) : null}
                        {pastTracking ? (
                          <a
                            href={pastTracking}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-flex items-center gap-1 font-semibold text-navy hover:underline"
                          >
                            Open tracking
                            <ExternalLink className="h-3 w-3" aria-hidden />
                          </a>
                        ) : null}
                      </div>
                    )
                  })}
                </dd>
              </div>
            ) : null}
            {order.notes ? (
              <p className="mt-2 text-[12px] text-mute">{order.notes}</p>
            ) : null}
          </dl>
        </section>
      </div>

      {paymentAttempts.length > 0 ? (
        <section className="mt-6 overflow-x-auto rounded-2xl border border-cloud bg-white">
          <div className="border-b border-cloud px-4 py-3">
            <h2 className="text-[13px] font-semibold uppercase tracking-wider text-mute">
              Payment attempts
            </h2>
          </div>
          <table className="w-full min-w-[520px] text-left text-[13px]">
            <thead className="border-b border-navy bg-navy text-[11px] uppercase tracking-wider text-white">
              <tr>
                <th className="px-3 py-2 font-semibold">Gateway</th>
                <th className="px-3 py-2 font-semibold">Status</th>
                <th className="px-3 py-2 font-semibold">Trx / external</th>
                <th className="px-3 py-2 font-semibold">Amount</th>
                <th className="px-3 py-2 font-semibold">When</th>
              </tr>
            </thead>
            <tbody>
              {paymentAttempts.map((attempt) => (
                <tr
                  key={attempt.id}
                  className="border-b border-cloud last:border-0"
                >
                  <td className="px-3 py-2 uppercase">{attempt.gateway}</td>
                  <td className="px-3 py-2">{attempt.status}</td>
                  <td className="px-3 py-2 font-mono text-[12px]">
                    {attempt.trx_id || attempt.external_id || '—'}
                  </td>
                  <td className="px-3 py-2">
                    {formatPrice(Number(attempt.amount))}
                  </td>
                  <td className="px-3 py-2 text-mute">
                    {new Date(attempt.created_at).toLocaleString('en-BD')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      <section className="mt-6 rounded-2xl border border-cloud bg-white px-4 sm:px-5">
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
                className="flex items-center gap-3 py-4 sm:gap-5"
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-mist/60 sm:h-20 sm:w-20">
                  <SafeImage
                    src={itemImages[item.id]}
                    alt={item.product_name}
                    maxWidth={128}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-ink sm:text-[15px]">
                    {item.product_name}
                  </p>
                  {meta ? (
                    <p className="mt-0.5 text-[12px] text-mute sm:text-[13px]">
                      {meta}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-3 sm:gap-4">
                  <span className="inline-flex min-w-8 items-center justify-center rounded-full border border-cloud px-2.5 py-1 text-[13px] font-medium text-ink">
                    ×{item.quantity}
                  </span>
                  <p className="min-w-[4.5rem] text-right text-[14px] font-semibold sm:min-w-[5.5rem] sm:text-[15px]">
                    {formatPrice(Number(item.unit_price) * item.quantity)}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
