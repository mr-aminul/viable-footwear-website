'use client'

import { useLayoutEffect } from 'react'

/** Clears the global boot cover immediately — print routes must not show it. */
export function SkipBootSplash() {
  useLayoutEffect(() => {
    const root = document.documentElement
    root.classList.add('booted')
    root.classList.remove('boot')
  }, [])

  return null
}
