'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { whatsappHref } from '@/lib/brand'

type ConnectLinks = {
  facebook: string
  instagram: string
  whatsapp: string
}

const EASE = [0.22, 1, 0.36, 1] as const

const ACTIONS = [
  {
    key: 'shop',
    label: 'Continue to website',
    hint: 'Browse the latest drops',
    logo: '/favicon.png',
    external: false,
  },
  {
    key: 'facebook',
    label: 'Visit Facebook',
    hint: 'Reviews, restocks & community',
    logo: '/icons/channels/facebook.svg',
    external: true,
  },
  {
    key: 'instagram',
    label: 'Visit Instagram',
    hint: 'Fits, reels & new styles',
    logo: '/icons/channels/instagram.png',
    external: true,
  },
  {
    key: 'whatsapp',
    label: 'Message on WhatsApp',
    hint: 'Size help or order updates',
    logo: '/icons/channels/whatsapp.png',
    external: true,
  },
] as const

export function ConnectPage({ links }: { links: ConnectLinks }) {
  const waHref = whatsappHref(
    links.whatsapp,
    'Hi Viable — I scanned the receipt QR.',
  )

  const hrefFor = (key: (typeof ACTIONS)[number]['key']) => {
    switch (key) {
      case 'shop':
        return '/'
      case 'facebook':
        return links.facebook
      case 'instagram':
        return links.instagram
      case 'whatsapp':
        return waHref
    }
  }

  return (
    <main className="relative min-h-[100svh] overflow-hidden bg-navy-deep text-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 50% -10%, rgba(224,242,254,0.22), transparent 55%), radial-gradient(ellipse 60% 40% at 100% 100%, rgba(248,113,113,0.12), transparent 50%)',
        }}
      />
      <div className="relative mx-auto flex min-h-[100svh] w-full max-w-lg flex-col px-5 py-10 sm:px-8 sm:py-14">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="flex flex-1 flex-col"
        >
          <BrandLogo variant="light" heightClassName="h-8" />

          <p className="mt-10 text-[12px] font-semibold uppercase tracking-[0.16em] text-white/55">
            Thanks for the order
          </p>
          <h1 className="mt-3 font-display text-[clamp(2rem,8vw,2.75rem)] font-extrabold leading-[0.95] tracking-tight">
            Stay in the loop
          </h1>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/70">
            Shop more kicks, catch restocks, or message us anytime.
          </p>

          <ul className="mt-10 space-y-3">
            {ACTIONS.map((action, index) => {
              const href = hrefFor(action.key)
              const className =
                'group flex w-full items-center gap-4 rounded-2xl border border-white/15 bg-white/5 px-4 py-4 text-left transition hover:border-white/35 hover:bg-white/10'

              const inner = (
                <>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={action.logo}
                      alt=""
                      width={44}
                      height={44}
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold text-white">
                      {action.label}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-white/55">
                      {action.hint}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white" />
                </>
              )

              return (
                <motion.li
                  key={action.key}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: 0.08 + index * 0.05,
                    ease: EASE,
                  }}
                >
                  {action.external ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={className}
                    >
                      {inner}
                    </a>
                  ) : (
                    <Link href={href} className={className}>
                      {inner}
                    </Link>
                  )}
                </motion.li>
              )
            })}
          </ul>

        </motion.div>
      </div>
    </main>
  )
}
