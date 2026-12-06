'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Keep heavy below-the-fold blocks out of the first paint until near the viewport.
 */
export function DeferWhenVisible({
  children,
  rootMargin = '280px',
  minHeight = 240,
  className,
}: {
  children: ReactNode
  rootMargin?: string
  minHeight?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [show, setShow] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || show) return

    if (typeof IntersectionObserver === 'undefined') {
      setShow(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShow(true)
          observer.disconnect()
        }
      },
      { rootMargin, threshold: 0.01 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [rootMargin, show])

  return (
    <div
      ref={ref}
      className={className}
      style={show ? undefined : { minHeight }}
    >
      {show ? children : null}
    </div>
  )
}
