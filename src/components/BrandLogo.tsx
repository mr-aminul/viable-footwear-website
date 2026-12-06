'use client'

import { useState } from 'react'
import Link from 'next/link'

type BrandLogoProps = {
  className?: string
  /** `dark` = navy mark for light backgrounds; `light` = white mark for dark backgrounds */
  variant?: 'dark' | 'light'
  heightClassName?: string
}

const LOGO_SRC = {
  // Cache-bust so browsers that cached a failed load pick up a fresh file.
  dark: '/logo-dark.png?v=20261206',
  light: '/logo.png?v=20261206',
  darkFallback: '/brand/viable-logo-master.png?v=20261206',
  lightFallback: '/images/logo.png?v=20261206',
} as const

/**
 * Site brand mark using the Viable wordmark image.
 * Falls back to a second file, then a text mark, so the nav never shows a broken icon.
 */
export function BrandLogo({
  className = '',
  variant = 'dark',
  heightClassName = 'h-8 md:h-9',
}: BrandLogoProps) {
  const primary = variant === 'light' ? LOGO_SRC.light : LOGO_SRC.dark
  const secondary =
    variant === 'light' ? LOGO_SRC.lightFallback : LOGO_SRC.darkFallback
  const [src, setSrc] = useState<string | null>(primary)

  return (
    <Link
      href="/"
      className={`inline-flex items-center ${className}`}
      aria-label="Viable home"
      prefetch={false}
    >
      {src ? (
        <img
          src={src}
          alt="Viable"
          className={`w-auto ${heightClassName}`}
          width={1600}
          height={410}
          decoding="async"
          fetchPriority="high"
          onError={() => {
            if (src === primary) setSrc(secondary)
            else setSrc(null)
          }}
        />
      ) : (
        <span
          className={[
            'font-display flex items-center font-extrabold tracking-tight text-[1.35rem] md:text-[1.5rem]',
            heightClassName,
            variant === 'light' ? 'text-white' : 'text-navy',
          ].join(' ')}
        >
          Viable
        </span>
      )}
    </Link>
  )
}
