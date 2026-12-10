import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { createServiceClient } from '@/lib/db/admin'
import {
  pickAnnouncementCampaign,
  type CampaignRow,
} from '@/lib/campaigns/rules'
import { getSiteContent } from '@/lib/website/queries'

export const CAMPAIGNS_ANNOUNCEMENT_TAG = 'campaigns-announcement'

export async function listActiveCampaignsForCheckout(): Promise<CampaignRow[]> {
  const db = createServiceClient()
  const { data, error } = await db
    .from('campaigns')
    .select('id, name, priority, active, starts_at, ends_at, rules, updated_at')
    .eq('active', true)
    .order('updated_at', { ascending: false })

  if (error || !data) {
    console.error('[campaigns] list active', error)
    return []
  }
  return data
}

async function fetchAnnouncementCampaign(): Promise<CampaignRow | null> {
  try {
    const campaigns = await listActiveCampaignsForCheckout()
    return pickAnnouncementCampaign(campaigns)
  } catch (error) {
    console.error('[campaigns] announcement', error)
    return null
  }
}

const getAnnouncementCached = unstable_cache(
  async (): Promise<string | null> => {
    const [campaign, site] = await Promise.all([
      fetchAnnouncementCampaign(),
      getSiteContent(),
    ])
    if (!campaign?.name.trim()) return null
    return `${campaign.name.trim()} · WhatsApp ${site.brand.phone}`
  },
  ['campaigns-announcement'],
  // Indefinite until campaign/website admin saves purge the tag.
  { tags: [CAMPAIGNS_ANNOUNCEMENT_TAG], revalidate: false },
)

/** Storefront top ribbon copy from the newest live campaign. */
export const getStorefrontAnnouncement = cache(
  async (): Promise<string | null> => getAnnouncementCached(),
)

export async function listCampaignsAdmin(): Promise<
  Array<CampaignRow & { created_at: string; updated_at: string }>
> {
  const { createClient } = await import('@/lib/db/server')
  const db = await createClient()
  const { data, error } = await db
    .from('campaigns')
    .select(
      'id, name, priority, active, starts_at, ends_at, rules, created_at, updated_at',
    )
    .order('updated_at', { ascending: false })

  if (error || !data) {
    console.error('[campaigns] list admin', error)
    return []
  }
  return data
}

export async function getCampaignById(
  id: string,
): Promise<(CampaignRow & { created_at: string; updated_at: string }) | null> {
  const { createClient } = await import('@/lib/db/server')
  const db = await createClient()
  const { data, error } = await db
    .from('campaigns')
    .select(
      'id, name, priority, active, starts_at, ends_at, rules, created_at, updated_at',
    )
    .eq('id', id)
    .maybeSingle()

  if (error || !data) return null
  return data
}
