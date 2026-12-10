import type { SitePageKey } from '@/lib/website/constants'

export type CtaLink = {
  label: string
  href: string
}

export type HeroSlide = {
  id: string
  src: string
  alt: string
}

export type HeroMediaMode = 'image' | 'video' | 'slideshow'

export type HomeHeroContent = {
  mediaMode: HeroMediaMode
  image: string
  video: string
  slides: HeroSlide[]
  slideIntervalMs: number
  logoSrc: string
  headlineBefore: string
  headlineEm: string
  subcopy: string
  primaryCta: CtaLink
  secondaryCta: CtaLink
  usps: string[]
}

export type PromoCardContent = {
  eyebrow: string
  title: string
  cta: CtaLink
  image: string
  bgColor: string
}

export type SaleBannerContent = {
  eyebrow: string
  title: string
  bodyBefore: string
  highlight: string
  bodyAfter: string
  cta: CtaLink
  image: string
  bigText: string
}

export type TrustItemContent = {
  title: string
  text: string
}

/** Homepage blocks that can be shown or hidden from the storefront. */
export type HomeSectionKey =
  | 'hero'
  | 'categories'
  | 'promoDual'
  | 'mostPopular'
  | 'foamCrocs'
  | 'saleBanner'
  | 'whatsapp'
  | 'brandStrip'
  | 'trust'

export type HomeSectionsVisibility = Record<HomeSectionKey, boolean>

export type HomePageContent = {
  sections: HomeSectionsVisibility
  hero: HomeHeroContent
  categories: { title: string; subtitle: string }
  promoDual: { left: PromoCardContent; right: PromoCardContent }
  mostPopular: {
    title: string
    subtitle: string
    /** Explicit picks for the grid; empty = legacy featured/fallback. */
    productIds: string[]
  }
  foamCrocs: {
    title: string
    subtitle: string
    /** Explicit picks for the grid; empty = legacy category fallback. */
    productIds: string[]
  }
  saleBanner: SaleBannerContent
  whatsapp: {
    title: string
    body: string
    primaryCtaLabel: string
    secondaryCta: CtaLink
  }
  brandStrip: {
    eyebrow: string
    title: string
    body: string
    cta: CtaLink
    image: string
  }
  trust: TrustItemContent[]
}

export type AboutStatContent = {
  value: string
  label: string
}

export type AboutPageContent = {
  hero: {
    image: string
    eyebrow: string
    title: string
    subcopy: string
  }
  whoWeAre: {
    title: string
    body1: string
    body2: string
    stats: AboutStatContent[]
  }
  sizeGuide: {
    title: string
    subtitle: string
  }
  contact: {
    title: string
  }
}

/**
 * Full-screen marketing interstitial (image popup) shown after a short delay
 * on any storefront landing. Controlled from Website → Marketing popup.
 * Multiple popups can be enabled; visitors see them one after another.
 */
export type MarketingPopupFrequency = 'once' | 'session' | 'always'

export type MarketingPopupContent = {
  /** Stable id for list editing (not the dismiss key). */
  id: string
  enabled: boolean
  image: string
  alt: string
  /** Optional click-through path or URL. Empty = image is not a link. */
  href: string
  /** Seconds to wait before showing this popup (first, or after the previous closes). */
  delaySeconds: number
  /** ISO datetime (local from admin) or empty — live only after this. */
  startsAt: string
  /** ISO datetime or empty — live only before this. */
  endsAt: string
  /**
   * How often to re-show after the shopper dismisses.
   * `once` = until campaignKey changes; `session` = once per tab session;
   * `always` = every visit (use sparingly).
   */
  frequency: MarketingPopupFrequency
  /**
   * Identity for dismiss persistence. Change when posting a new creative so
   * shoppers who dismissed the previous popup see the new one.
   */
  campaignKey: string
}

/** Global brand, footer, and product-page promises (Website → Site settings). */
export type SiteContent = {
  brand: {
    name: string
    tagline: string
    phone: string
    /** E.164 / wa.me digits, e.g. +8801805215181 */
    whatsapp: string
    email: string
    instagram: string
    /** Display handle, e.g. @viable.bd */
    instagramHandle: string
    facebook: string
    city: string
    /** Google Maps (or similar) link for the storefront address. */
    mapsUrl: string
    /** Google Maps iframe `src` for the About page embed. */
    mapsEmbedUrl: string
    followers: string
    recommend: string
  }
  footer: {
    blurb: string
    dropsTitle: string
    dropsBody: string
    dropsCtaLabel: string
    dropsPrefill: string
    /** Use {year} for the current year. */
    copyright: string
  }
  productPromises: {
    deliveryLabel: string
    deliveryText: string
    returnsLabel: string
    returnsText: string
    authenticLabel: string
    authenticText: string
  }
  /** Global size chart image path (site-media). Products may override. */
  sizeChartImage: string
  /** Ordered list; enabled + live popups show one after another for visitors. */
  marketingPopups: MarketingPopupContent[]
}

export type SitePageContentMap = {
  home: HomePageContent
  about: AboutPageContent
  site: SiteContent
}

export type SitePageContent<K extends SitePageKey = SitePageKey> =
  SitePageContentMap[K]
