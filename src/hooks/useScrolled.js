import { useEffect, useState } from 'react'
import { subscribeScroll } from '../utils/smoothScroll'

/**
 * useScrolled — returns true once scroll position passes `threshold` px.
 * Synced with Lenis smooth scroll when active.
 */
export function useScrolled(threshold = 40) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    return subscribeScroll(({ scroll }) => {
      const next = scroll > threshold
      setScrolled((prev) => (prev === next ? prev : next))
    })
  }, [threshold])

  return scrolled
}
