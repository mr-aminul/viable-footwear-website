import { requireRole } from '@/lib/auth/session'
import { SkipBootSplash } from '@/components/admin/SkipBootSplash'

export const metadata = {
  robots: { index: false, follow: false },
}

/** Auth-only shell for print views — no admin sidebar, no boot splash. */
export default async function AdminPrintLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireRole(['admin', 'manager'])
  return (
    <div className="min-h-screen bg-white text-ink antialiased">
      {/* Clear boot before paint so print never captures the splash. */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            "document.documentElement.classList.add('booted');document.documentElement.classList.remove('boot');",
        }}
      />
      <SkipBootSplash />
      <style>{`
        /* Never show or print the site boot cover on invoice pages. */
        html.boot::before,
        html.boot::after,
        html.boot .boot-racers,
        .boot-racers {
          display: none !important;
          opacity: 0 !important;
          visibility: hidden !important;
        }
        html.boot,
        html.boot body {
          background: white !important;
        }
        @media print {
          .no-print { display: none !important; }
          .boot-racers,
          html.boot::before,
          html.boot::after {
            display: none !important;
          }
          body { background: white !important; }
          @page { margin: 12mm; }
        }
      `}</style>
      {children}
    </div>
  )
}
