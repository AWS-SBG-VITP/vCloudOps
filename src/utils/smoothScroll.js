import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const DEFAULT_EASING = (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))

let lenisInstance = null
let tickCallback = null
let scrollHandler = null
let windowScrollHandler = null
const scrollSubscribers = new Set()

function getWindowScrollState() {
  const scroll = window.scrollY || 0
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  return {
    scroll,
    limit: maxScroll,
    progress: maxScroll > 0 ? Math.min(1, Math.max(0, scroll / maxScroll)) : 0,
    velocity: 0,
    direction: 0,
  }
}

function notifySubscribers(state) {
  scrollSubscribers.forEach((callback) => {
    callback(state)
  })
}

function detachWindowFallback() {
  if (windowScrollHandler && typeof window !== 'undefined') {
    window.removeEventListener('scroll', windowScrollHandler)
    windowScrollHandler = null
  }
}

function attachWindowFallback() {
  if (windowScrollHandler || typeof window === 'undefined') return
  let rafPending = false
  windowScrollHandler = () => {
    if (rafPending) return
    rafPending = true
    window.requestAnimationFrame(() => {
      rafPending = false
      if (!lenisInstance) {
        notifySubscribers(getWindowScrollState())
      }
    })
  }
  window.addEventListener('scroll', windowScrollHandler, { passive: true })
}

/**
 * Destroy the active Lenis instance and remove GSAP ticker listeners cleanly
 */
export function destroySmoothScroll() {
  if (tickCallback) {
    gsap.ticker.remove(tickCallback)
    tickCallback = null
  }

  if (lenisInstance) {
    if (scrollHandler) {
      lenisInstance.off('scroll', scrollHandler)
      scrollHandler = null
    }
    lenisInstance.destroy()
    lenisInstance = null
  }

  if (scrollSubscribers.size > 0) {
    attachWindowFallback()
  }
}

/**
 * Initialize Lenis smooth scroll and synchronize with GSAP ScrollTrigger
 */
export function initSmoothScroll() {
  if (typeof window === 'undefined') return null

  destroySmoothScroll()

  // Respect user prefers-reduced-motion
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (prefersReducedMotion) {
    attachWindowFallback()
    notifySubscribers(getWindowScrollState())
    return null
  }

  detachWindowFallback()

  lenisInstance = new Lenis({
    duration: 1.15,
    easing: DEFAULT_EASING,
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
    smoothKeyboard: true,
    syncTouch: false,
    touchMultiplier: 1.0,
    wheelMultiplier: 0.95,
    infinite: false,
    autoToggle: true,
    allowNestedScroll: true,
    stopInertiaOnNavigate: true,
    respectReducedMotion: true,
  })

  // Keep GSAP ScrollTrigger and scroll subscribers locked to Lenis RAF ticks
  scrollHandler = (lenis) => {
    ScrollTrigger.update()
    notifySubscribers({
      scroll: lenis.scroll,
      limit: lenis.limit,
      progress: lenis.progress,
      velocity: lenis.velocity,
      direction: lenis.direction,
    })
  }
  lenisInstance.on('scroll', scrollHandler)

  tickCallback = (time) => {
    if (lenisInstance) {
      lenisInstance.raf(time * 1000)
    }
  }

  gsap.ticker.add(tickCallback)
  // Disable GSAP lag smoothing so Lenis interpolation and ScrollTrigger stay in exact sync
  gsap.ticker.lagSmoothing(0)

  notifySubscribers({
    scroll: lenisInstance.scroll,
    limit: lenisInstance.limit,
    progress: lenisInstance.progress,
    velocity: lenisInstance.velocity,
    direction: lenisInstance.direction,
  })

  return lenisInstance
}

export function getLenis() {
  return lenisInstance
}

/**
 * Pause Lenis smooth scrolling (e.g., while a modal or mobile drawer is open)
 */
export function stopScroll() {
  if (lenisInstance) {
    lenisInstance.stop()
  }
}

/**
 * Resume Lenis smooth scrolling
 */
export function startScroll() {
  if (lenisInstance) {
    lenisInstance.start()
  }
}

/**
 * Subscribe to unified scroll updates (Lenis when active, rAF-throttled window scroll fallback otherwise)
 */
export function subscribeScroll(callback) {
  if (typeof window === 'undefined') return () => {}

  scrollSubscribers.add(callback)
  if (!lenisInstance) {
    attachWindowFallback()
    callback(getWindowScrollState())
  } else {
    callback({
      scroll: lenisInstance.scroll,
      limit: lenisInstance.limit,
      progress: lenisInstance.progress,
      velocity: lenisInstance.velocity,
      direction: lenisInstance.direction,
    })
  }

  return () => {
    scrollSubscribers.delete(callback)
    if (scrollSubscribers.size === 0) {
      detachWindowFallback()
    }
  }
}

/**
 * Smoothly scroll to the top of the current page
 */
export function scrollToTop() {
  if (lenisInstance) {
    lenisInstance.scrollTo(0, {
      duration: 1.2,
      easing: DEFAULT_EASING,
    })
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

/**
 * Smoothly scroll to a specific target (selector or DOM element)
 * Automatically accounts for sticky/fixed navigation offset
 */
export function scrollToTarget(target, customOffset = -80) {
  if (!target) return

  const isHome = target === '#home' || (typeof target === 'object' && target?.id === 'home')
  if (isHome) {
    scrollToTop()
    return
  }

  const isExactSection =
    target === '#about' ||
    target === '#events' ||
    (typeof target === 'object' && (target?.id === 'about' || target?.id === 'events'))

  if (isExactSection) {
    const el = typeof target === 'string' ? document.querySelector(target) : target
    if (el) {
      const targetY = el.getBoundingClientRect().top + window.scrollY
      if (lenisInstance) {
        lenisInstance.scrollTo(targetY, {
          duration: 1.2,
          easing: DEFAULT_EASING,
        })
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' })
      }
      return
    }
  }

  // Uniform offset across standard sections: aligns header directly under the floating navbar
  const effectiveOffset = customOffset === -80 || customOffset === -85 ? 15 : customOffset

  if (lenisInstance) {
    lenisInstance.scrollTo(target, {
      offset: effectiveOffset,
      duration: 1.2,
      easing: DEFAULT_EASING,
    })
  } else {
    // Fallback if Lenis is disabled or reduced motion
    const el = typeof target === 'string' ? document.querySelector(target) : target
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 75
      window.scrollTo({
        top: Math.max(0, top),
        behavior: 'smooth',
      })
    }
  }
}
