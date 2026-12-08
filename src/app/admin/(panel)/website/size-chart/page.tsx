import { WebsiteSizeChartEditor } from '@/components/admin/WebsiteSizeChartEditor'
import { getSiteContentFresh } from '@/lib/website/queries'

export const metadata = {
  title: 'Size chart · Website Modifier',
  robots: { index: false, follow: false },
}

export default async function WebsiteSizeChartAdminPage() {
  const content = await getSiteContentFresh()
  return <WebsiteSizeChartEditor initial={content} />
}
