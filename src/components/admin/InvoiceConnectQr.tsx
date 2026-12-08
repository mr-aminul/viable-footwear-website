import { connectPageUrl, connectQrSvg } from '@/lib/orders/connect-qr'

export async function InvoiceConnectQr({
  compact = false,
}: {
  /** Tighter layout for thermal receipts. */
  compact?: boolean
}) {
  const svg = await connectQrSvg(compact ? 96 : 120)
  const url = connectPageUrl()

  return (
    <div
      className={
        compact
          ? 'mt-3 border-t border-dashed border-black/30 pt-3 text-center'
          : 'mt-8 flex flex-col items-center border-t border-cloud pt-6 text-center'
      }
    >
      <div
        className={
          compact
            ? 'mx-auto h-24 w-24 [&_svg]:h-full [&_svg]:w-full'
            : 'h-[7.5rem] w-[7.5rem] [&_svg]:h-full [&_svg]:w-full'
        }
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <p
        className={
          compact
            ? 'mt-1.5 text-[10px] font-semibold'
            : 'mt-3 text-[13px] font-semibold text-ink'
        }
      >
        Scan for more from Viable
      </p>
      <p
        className={
          compact
            ? 'mt-0.5 text-[9px] leading-tight text-black/70'
            : 'mt-1 max-w-xs text-[12px] text-mute'
        }
      >
        Shop · Facebook · Instagram · WhatsApp
      </p>
      {!compact ? (
        <p className="mt-1 break-all text-[11px] text-mute">{url}</p>
      ) : null}
    </div>
  )
}
