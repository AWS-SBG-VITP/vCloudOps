import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowsOutSimple, CaretLeft, CaretRight, X } from '@phosphor-icons/react'
import './GallerySection.css'

const EVENT_PHOTOS = [
  { src: '/gallery/real-1.png', alt: 'Community members at a team event', title: 'Community', subtitle: 'Team Event' },
  { src: '/gallery/real-2.png', alt: 'Players celebrating after a match', title: 'Game day', subtitle: 'Sports Event' },
  { src: '/gallery/real-3.png', alt: 'The community gathered for a group photo', title: 'Together', subtitle: 'Team Building' },
  { src: '/gallery/real-4.png', alt: 'A team cheering together', title: 'The big cheer', subtitle: 'Celebration' },
  { src: '/gallery/real-5.png', alt: 'A team huddled together before an event', title: 'In formation', subtitle: 'Community' },
]

const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
const modulo = (v, n) => ((v % n) + n) % n
// Two rounds keep the alternating left and right positions continuous.
const CYCLE_SLOTS = EVENT_PHOTOS.length * 2
const LOOP_SLOTS = Array.from({ length: CYCLE_SLOTS + 4 }, (_, i) => i - 2)
const smooth = (v, start, end) => {
  const t = clamp((v - start) / (end - start), 0, 1)
  return t * t * (3 - 2 * t)
}
const number = (n) => String(n).padStart(2, '0')
function ranges(section, viewport) {
  const range = Math.max(1, section.offsetHeight - viewport)
  const titleRange = Math.min(viewport * 1.25, range * 0.28)
  const gap = Math.min(viewport * 0.45, range * 0.10)
  const photoRange = Math.min(viewport * 0.6, range * 0.13)
  const revealStart = titleRange + gap
  const intro = revealStart + photoRange
  const cycle = Math.max(1, range - intro - viewport * 0.35)
  return { range, intro, cycle, titleRange, revealStart, photoRange }
}

export default function GallerySection() {
  const sectionRef = useRef(null)
  const sceneRef = useRef(null)
  const dialogRef = useRef(null)
  const [position, setPosition] = useState({ entry: 0, titlePhase: 0, approachPhase: 0, photoPhase: 0, progress: 0 })
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [selected, setSelected] = useState(0)
  const exitingRef = useRef(false)
  const exitTargetRef = useRef(null)
  const wrapsRef = useRef(0)
  const { entry, titlePhase, approachPhase, photoPhase, progress } = position
  const loopProgress = modulo(progress, CYCLE_SLOTS)
  const active = modulo(Math.round(loopProgress), EVENT_PHOTOS.length)
  const titleEntry = smooth(entry, 0, 0.7)
  const titlePass = smooth(titlePhase, 0.15, 0.90)
  const titleOpacity = titleEntry * (1 - smooth(titlePhase, 0.78, 1))
  const titleScale = 0.76 + 0.24 * titleEntry
  const reveal = smooth(photoPhase, 0, 1)
  const firstApproach = smooth(approachPhase, 0.05, 1)
  const firstOpacity = smooth(approachPhase, 0.06, 0.78)

  // Move the site's existing sky as one layer while the gallery scrolls.
  useLayoutEffect(() => {
    const flight = sectionRef.current?.closest('.flight')
    if (!flight) return
    const enter = reduced ? 0 : smooth(entry, 0.2, 1)
    const angle = progress / CYCLE_SLOTS * Math.PI * 2
    const travel = (1 - Math.cos(angle)) / 2
    flight.style.setProperty('--gallery-sky-scale', String(1 + enter * (0.32 - 0.28 * travel)))
    flight.style.setProperty('--gallery-sky-x', `${-enter * Math.sin(angle) * 1.1}%`)
    flight.style.setProperty('--gallery-sky-y', `${enter * travel * 0.7}%`)
  }, [entry, progress, reduced])

  useLayoutEffect(() => {
    const flight = sectionRef.current?.closest('.flight')
    return () => {
      if (!flight) return
      for (const key of ['--gallery-sky-scale', '--gallery-sky-x', '--gallery-sky-y']) {
        flight.style.removeProperty(key)
      }
    }
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, last = 0, current = null, target = null, lastY = window.scrollY
    const measure = () => {
      const rect = section.getBoundingClientRect()
      const viewport = section.querySelector('.orbit-gallery-sticky')?.offsetHeight || window.innerHeight
      const { range, intro, cycle, titleRange, revealStart, photoRange } = ranges(section, viewport)
      const offset = clamp(-rect.top, 0, range)
      return {
        entry: clamp((viewport - rect.top) / viewport, 0, 1),
        titlePhase: clamp(offset / Math.max(1, titleRange), 0, 1),
        approachPhase: clamp((offset - titleRange) / Math.max(1, intro - titleRange), 0, 1),
        photoPhase: clamp((offset - revealStart) / Math.max(1, photoRange), 0, 1),
        progress: clamp((offset - intro) / cycle * CYCLE_SLOTS, 0, CYCLE_SLOTS),
      }
    }
    const tick = (time) => {
      frame = 0
      const blend = 1 - Math.exp(-(last ? Math.min(50, time - last) : 16) / 115)
      last = time
      const next = { ...current }
      let moving = false
      for (const key of ['entry', 'titlePhase', 'approachPhase', 'photoPhase', 'progress']) {
        const delta = target[key] - current[key]
        next[key] = Math.abs(delta) < 0.0005 ? target[key] : current[key] + delta * blend
        if (next[key] !== target[key]) moving = true
      }
      current = next
      setPosition(next)
      if (moving) frame = window.requestAnimationFrame(tick)
      else last = 0
    }
    const update = () => {
      const y = window.scrollY
      const direction = Math.sign(y - lastY)
      if (exitingRef.current && Math.abs(y - exitTargetRef.current) < 3) {
        exitingRef.current = false
        exitTargetRef.current = null
      }
      if (!media.matches && !exitingRef.current && current && direction) {
        const rect = section.getBoundingClientRect()
        const viewport = section.querySelector('.orbit-gallery-sticky')?.offsetHeight || window.innerHeight
        const { intro, cycle } = ranges(section, viewport)
        const offset = -rect.top
        const end = intro + cycle
        let nextOffset = null
        let turn = 0
        if (direction > 0 && offset >= end) {
          nextOffset = intro + modulo(offset - end, cycle)
          turn = 1
        } else if (direction < 0 && wrapsRef.current > 0 && offset < intro) {
          nextOffset = end - Math.min(cycle - 1, intro - offset)
          turn = -1
        }
        if (nextOffset !== null) {
          wrapsRef.current += turn
          current = { ...current, progress: current.progress - turn * CYCLE_SLOTS }
          setPosition(current)
          window.scrollTo({ top: y + rect.top + nextOffset, behavior: 'instant' })
        }
      }
      lastY = window.scrollY
      target = measure()
      if (!current || media.matches) {
        current = target
        setPosition(current)
        if (frame) window.cancelAnimationFrame(frame)
        frame = 0
        last = 0
      } else if (!frame && Object.keys(target).some((key) => target[key] !== current[key])) {
        frame = window.requestAnimationFrame(tick)
      }
    }
    const updateMotion = () => { setReduced(media.matches); update() }
    const cancelExit = () => { exitingRef.current = false; exitTargetRef.current = null }
    updateMotion()
    media.addEventListener('change', updateMotion)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    window.addEventListener('wheel', cancelExit, { passive: true })
    window.addEventListener('touchstart', cancelExit, { passive: true })
    return () => {
      media.removeEventListener('change', updateMotion)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      window.removeEventListener('wheel', cancelExit)
      window.removeEventListener('touchstart', cancelExit)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  const goTo = (index) => {
    const section = sectionRef.current
    if (!section) return
    const next = clamp(index, 0, EVENT_PHOTOS.length - 1)
    if (reduced) {
      section.querySelectorAll('.orbit-gallery-photo')[next]?.scrollIntoView({ block: 'center' })
      return
    }
    const viewport = section.querySelector('.orbit-gallery-sticky')?.offsetHeight || window.innerHeight
    const { intro, cycle } = ranges(section, viewport)
    const start = section.getBoundingClientRect().top + window.scrollY
    const candidates = [next, next + EVENT_PHOTOS.length, next + CYCLE_SLOTS]
    const slot = candidates.reduce((best, candidate) =>
      Math.abs(candidate - loopProgress) < Math.abs(best - loopProgress) ? candidate : best)
    window.scrollTo({ top: start + intro + cycle * slot / CYCLE_SLOTS, behavior: 'smooth' })
  }
  const exitGallery = () => {
    const section = sectionRef.current
    if (!section) return
    exitingRef.current = true
    wrapsRef.current = 0
    const viewport = section.querySelector('.orbit-gallery-sticky')?.offsetHeight || window.innerHeight
    const { titleRange } = ranges(section, viewport)
    const start = section.getBoundingClientRect().top + window.scrollY
    // Stop before the title moves toward the camera so every letter stays visible.
    const top = Math.max(0, start + titleRange * 0.08)
    exitTargetRef.current = top
    window.scrollTo({ top, behavior: 'smooth' })
  }
  const openPhoto = (index) => {
    setSelected(index)
    dialogRef.current?.showModal()
  }
  const stepDialog = (direction) => setSelected((i) => (i + direction + EVENT_PHOTOS.length) % EVENT_PHOTOS.length)
  const photo = EVENT_PHOTOS[selected]
  const movePointer = (event) => {
    if (event.pointerType !== 'mouse' || reduced || !sceneRef.current) return
    const rect = event.currentTarget.getBoundingClientRect()
    sceneRef.current.style.setProperty('--tilt-y', `${((event.clientX - rect.left) / rect.width - 0.5) * 3}deg`)
    sceneRef.current.style.setProperty('--tilt-x', `${((event.clientY - rect.top) / rect.height - 0.5) * -2}deg`)
  }
  const resetPointer = () => {
    sceneRef.current?.style.removeProperty('--tilt-y')
    sceneRef.current?.style.removeProperty('--tilt-x')
  }

  return (
    <section id="gallery" ref={sectionRef} className="orbit-gallery" aria-label="Community memory bank">
      <div className="orbit-gallery-sticky" onPointerMove={movePointer} onPointerLeave={resetPointer}>
        <div className="orbit-gallery-atmosphere" aria-hidden="true" />
        <div className={`orbit-gallery-title ${titleEntry === 1 && titlePass === 0 ? 'is-settled' : ''}`} style={{
          opacity: titleOpacity,
          visibility: titleOpacity > 0 ? 'visible' : 'hidden',
          '--title-scale': titleScale,
          '--title-z': `${-120 * (1 - titleEntry) + 1050 * titlePass}px`,
          '--title-y': `${-4 * titlePass}vh`,
          '--title-shift': `${(1 - titleEntry) * 6}vw`,
        }}>
          <div className="orbit-gallery-title-content">
            <p className="orbit-gallery-kicker"><span /> SECTOR 06 / MEMORY BANK <span /></p>
            <div className="orbit-gallery-title-stage">
              <h2 aria-label="Moments in Orbit">
                <span className="orbit-gallery-title-first">Moments <span className="orbit-gallery-title-in">in</span></span>
                <span className="orbit-gallery-title-orbit">Orbit</span>
              </h2>
            </div>
            <p className="orbit-gallery-subtitle">The people, ideas, and memories that bring our community together.</p>
          </div>
        </div>

        <div className="orbit-gallery-tunnel">
          <div className="orbit-gallery-depth" ref={sceneRef}>
            {(reduced ? EVENT_PHOTOS.map((_, i) => i) : LOOP_SLOTS).map((slot) => {
              const index = modulo(slot, EVENT_PHOTOS.length)
              const item = EVENT_PHOTOS[index]
              const distance = slot - loopProgress
              const leaving = Math.max(0, -distance)
              const side = slot % 2 === 0 ? 1 : -1
              // A continuous camera path lets the next image arrive while the
              // current one passes the viewer. The same path works in reverse.
              const baseZ = distance >= 0
                ? -distance * 1450
                : 1080 * (1 - Math.exp(-leaving * 1.35))
              const z = baseZ + (slot === 0 ? -1900 * (1 - firstApproach) : 0)
              const arrival = 1 - smooth(distance, 0.65, 1.5)
              const departure = 1 - smooth(leaving, 0.15, 0.98)
              const opacity = arrival * departure * (slot === 0 ? firstOpacity : reveal)
              const lateralTravel = side * 22 * smooth(leaving, 0, 0.9)
              const travel = Math.sin(Math.PI * clamp(Math.abs(distance), 0, 1))
              const strength = Math.max(travel * reveal, slot === 0 ? 4 * firstOpacity * (1 - firstOpacity) : 0)
              const sweep = distance >= 0 ? clamp(1 - distance, 0, 1) : clamp(-distance, 0, 1)
              const isActive = slot === Math.round(loopProgress)
              return (
                <figure key={slot} className={`orbit-gallery-photo ${side === 1 ? 'is-right' : 'is-left'}`}
                  aria-hidden={!reduced && (!isActive || reveal < 0.5)}
                  style={{
                    pointerEvents: reduced || (isActive && reveal >= 0.5) ? 'auto' : 'none',
                    '--photo-z': `${z}px`, '--photo-x': `${lateralTravel}vw`,
                    '--photo-opacity': opacity, '--photo-blur': `${distance > 0 ? Math.min(7, distance * 1.8) : 0}px`,
                    '--transition-strength': strength, '--sweep-position': `${side === 1 ? 100 * (1 - sweep) : 100 * sweep}%`,
                  }}>
                  <figcaption>{item.title} <span>({item.subtitle})</span></figcaption>
                  <button type="button" className="orbit-gallery-image" onClick={() => openPhoto(index)}
                    tabIndex={reduced || (isActive && reveal >= 0.5) ? 0 : -1}
                    aria-label={`Open ${item.title}: ${item.alt}`}>
                    <img src={item.src} alt={item.alt} loading="eager" decoding="async" draggable="false" />
                    <ArrowsOutSimple className="orbit-gallery-expand" weight="bold" aria-hidden="true" />
                  </button>
                </figure>
              )
            })}
          </div>
        </div>
        <div className="orbit-gallery-controls" style={{ opacity: reveal, visibility: reveal >= 0.5 ? 'visible' : 'hidden' }}>
          <div className="orbit-gallery-count" aria-live="polite">{number(active + 1)} <span /> {number(EVENT_PHOTOS.length)}</div>
          <div className="orbit-gallery-steps">
            {EVENT_PHOTOS.map((item, i) => (
              <button key={item.src} type="button" onClick={() => goTo(i)} aria-label={`Go to ${item.title}`}
                aria-current={i === active ? 'true' : undefined}><span /></button>
            ))}
          </div>
          {!reduced && <button type="button" className="orbit-gallery-exit" onClick={exitGallery}>Exit gallery ↑</button>}
        </div>
        <p className="orbit-gallery-hint"><span aria-hidden="true">&#8595;</span> Scroll to explore</p>
      </div>

      <dialog className="orbit-gallery-dialog" ref={dialogRef}
        aria-label="Community photo viewer"
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault()
            stepDialog(e.key === 'ArrowLeft' ? -1 : 1)
          }
        }}>
        <button className="orbit-gallery-close" type="button" aria-label="Close image" onClick={() => dialogRef.current.close()}><X weight="bold" /></button>
        <figure>
          <img src={photo.src} alt={photo.alt} />
          <figcaption>
            <div><strong>{photo.title}</strong><span>{photo.subtitle}</span></div>
            <div className="orbit-gallery-dialog-nav">
              <button type="button" aria-label="Previous photo" onClick={() => stepDialog(-1)}><CaretLeft weight="bold" /></button>
              <button type="button" aria-label="Next photo" onClick={() => stepDialog(1)}><CaretRight weight="bold" /></button>
            </div>
          </figcaption>
        </figure>
      </dialog>
    </section>
  )
}
