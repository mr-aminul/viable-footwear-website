/**
 * Fixed storefront delivery charges.
 * Pathao’s price-plan quote helps tell suburb vs outside — but ISD is
 * Dhaka city only. Pathao often prices Narayanganj / other suburbs like
 * ISD, which wrongly undercharged customers when we trusted fee alone.
 */
export type DeliveryRegion = 'ISD' | 'SUBURB' | 'OSD'

/** Pathao api-hermes city_id for Dhaka. */
export const PATHAO_DHAKA_CITY_ID = 1

export const WEBSITE_DELIVERY_RATES = {
  ISD: 80,
  SUBURB: 100,
  OSD: 150,
} as const satisfies Record<DeliveryRegion, number>

/** Standard weight for Pathao classification so fee bands stay stable. */
export const DELIVERY_REGION_PROBE_WEIGHT_KG = 0.5

/**
 * Pathao fee bands observed at 0.5kg from a Dhaka pickup store:
 * ISD ~60, Suburb ~80 (sometimes ~60 too), OSD ~110+.
 *
 * Rule: only Dhaka city is ISD. Any other city is at least SUBURB,
 * even when Pathao’s number looks like an inside-Dhaka quote.
 */
export function classifyDeliveryRegion(
  pathaoFee: number,
  cityId?: number | null,
): DeliveryRegion {
  const fee = Math.max(0, Number(pathaoFee) || 0)
  const city = cityId == null ? null : Number(cityId)

  if (city === PATHAO_DHAKA_CITY_ID) return 'ISD'

  // Non-Dhaka (or unknown city): never charge the inside-Dhaka rate.
  if (fee <= 95) return 'SUBURB'
  return 'OSD'
}

export function websiteDeliveryFromPathaoQuote(
  pathaoFee: number,
  cityId?: number | null,
): {
  region: DeliveryRegion
  pathaoQuotedFee: number
  websiteFee: number
} {
  const pathaoQuotedFee = Math.max(0, Number(pathaoFee) || 0)
  const region = classifyDeliveryRegion(pathaoQuotedFee, cityId)
  return {
    region,
    pathaoQuotedFee,
    websiteFee: WEBSITE_DELIVERY_RATES[region],
  }
}
