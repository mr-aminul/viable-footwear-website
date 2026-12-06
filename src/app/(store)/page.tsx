import { HomePage } from '@/components/pages/HomePage'
import { toStoreListingProducts } from '@/lib/catalog/listing-product'
import {
  listStoreCategories,
  listStoreProductsByIds,
} from '@/lib/catalog/queries'
import { pickHomeSectionProducts } from '@/lib/website/home-products'
import { getHomePageContent } from '@/lib/website/queries'

export default async function Home() {
  const [categories, content] = await Promise.all([
    listStoreCategories(),
    getHomePageContent(),
  ])

  const homeProductIds = [
    ...new Set([
      ...content.mostPopular.productIds,
      ...content.foamCrocs.productIds,
    ]),
  ]
  const products = toStoreListingProducts(
    await listStoreProductsByIds(homeProductIds),
  )

  const featured = pickHomeSectionProducts(
    products,
    content.mostPopular.productIds,
  )
  const foamPicks = pickHomeSectionProducts(
    products,
    content.foamCrocs.productIds,
  )

  return (
    <HomePage
      content={content}
      categories={categories}
      featured={featured}
      foamPicks={foamPicks}
    />
  )
}
