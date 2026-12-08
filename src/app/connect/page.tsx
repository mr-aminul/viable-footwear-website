import { getSiteContent } from '@/lib/website/queries'
import { ConnectPage } from '@/components/pages/ConnectPage'

export const metadata = {
  title: 'Stay connected',
  description:
    'Continue shopping with Viable, or jump to Facebook, Instagram, or WhatsApp.',
  robots: { index: false, follow: false },
}

export default async function Connect() {
  const site = await getSiteContent()
  return (
    <ConnectPage
      links={{
        facebook: site.brand.facebook,
        instagram: site.brand.instagram,
        whatsapp: site.brand.whatsapp,
      }}
    />
  )
}
