import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, ArrowsOutSimple } from '@phosphor-icons/react'
import './GallerySection.css'

const EVENT_PHOTOS = [
  { src: '/gallery/real-1.png', alt: 'Community members at a team event', title: 'Community', subtitle: 'Team Event', log: 'LOG_01 // TEAM EVENT' },
  { src: '/gallery/real-2.png', alt: 'Players celebrating after a match', title: 'Game day', subtitle: 'Sports Event', log: 'LOG_02 // SPORTS EVENT' },
  { src: '/gallery/real-3.png', alt: 'The community gathered for a group photo', title: 'Together', subtitle: 'Team Building', log: 'LOG_03 // TEAM BUILDING' },
  { src: '/gallery/real-4.png', alt: 'A team cheering together', title: 'The big cheer', subtitle: 'Celebration', log: 'LOG_04 // CELEBRATION' },
  { src: '/gallery/real-5.png', alt: 'A team huddled together before an event', title: 'In formation', subtitle: 'Community', log: 'LOG_05 // COMMUNITY' },
]

const lerp = (a, b, t) => a + (b - a) * t

export default function GallerySection() {
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [inView, setInView] = useState(false)

  const sectionRef = useRef(null)
  const listRef = useRef(null)
  const orbitFillRef = useRef(null)
  const cardRefs = useRef([])
  const frameRefs = useRef([])
  const imgRefs = useRef([])
  const modal = useRef(null)

  useEffect(() => {
    if (!selectedPhoto) return
    const el = modal.current
    el?.showModal()
    return () => el?.close()
  }, [selectedPhoto])

  useEffect(() => {
    const smooth = EVENT_PHOTOS.map(() => ({ focus: 0, offset: 0 }))
    let orbitSmooth = 0
    let rafId = 0

    const tick = (now) => {
      const section = sectionRef.current
      const list = listRef.current
      if (section && list) {
        const vh = window.innerHeight
        const sRect = section.getBoundingClientRect()
        setInView(sRect.top < vh * 0.5 && sRect.bottom > vh * 0.5)

        const lRect = list.getBoundingClientRect()
        const targetOrbit = Math.min(Math.max((vh * 0.5 - lRect.top) / lRect.height, 0), 1)
        orbitSmooth = lerp(orbitSmooth, targetOrbit, 0.1)
        if (orbitFillRef.current) orbitFillRef.current.style.transform = `scaleY(${orbitSmooth.toFixed(4)})`

        let closestIdx = 0
        let closestDist = Infinity

        cardRefs.current.forEach((card, idx) => {
          if (!card) return
          const cRect = card.getBoundingClientRect()
          const targetOffset = (cRect.top + cRect.height / 2 - vh / 2) / vh
          const dist = Math.abs(targetOffset)
          if (dist < closestDist) { closestDist = dist; closestIdx = idx }

          const targetFocus = Math.min(Math.max(1 - dist / 0.9, 0), 1)
          const st = smooth[idx]
          st.focus = lerp(st.focus, targetFocus, 0.08)
          st.offset = lerp(st.offset, targetOffset, 0.08)

          const dir = idx % 2 === 0 ? -1 : 1
          const floatY = Math.sin(now * 0.001 + idx * 1.4) * 5
          const tiltY = dir * (1 - st.focus) * 6
          const scale = 0.9 + st.focus * 0.1
          const blur = (1 - st.focus) * 4

          card.style.opacity = (0.4 + st.focus * 0.6).toFixed(3)
          card.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none'
          card.style.transform = `translate3d(0, ${floatY.toFixed(2)}px, 0) perspective(1000px) rotateY(${tiltY.toFixed(2)}deg) scale(${scale.toFixed(3)})`

          const frame = frameRefs.current[idx]
          if (frame) {
            const inset = ((1 - st.focus) * 6).toFixed(2)
            frame.style.clipPath = `inset(${inset}% 0 ${inset}% 0 round 18px)`
          }

          const img = imgRefs.current[idx]
          if (img) {
            const zoom = (1.16 - st.focus * 0.1).toFixed(3)
            img.style.transform = `translate3d(0, ${(st.offset * -18).toFixed(1)}px, 0) scale(${zoom})`
          }
        })

        setActiveIndex((prev) => (prev === closestIdx ? prev : closestIdx))
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [])

  const handleCardMove = (e) => {
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    el.style.setProperty('--mx', `${x}px`)
    el.style.setProperty('--my', `${y}px`)
    el.style.setProperty('--rx', `${((y / r.height - 0.5) * -8).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${((x / r.width - 0.5) * 8).toFixed(2)}deg`)
  }

  const handleCardLeave = (e) => {
    e.currentTarget.style.setProperty('--rx', '0deg')
    e.currentTarget.style.setProperty('--ry', '0deg')
  }

  const scrollToCard = (idx) => cardRefs.current[idx]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  const scrollToTop = () => sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const total = EVENT_PHOTOS.length
  const isLast = activeIndex === total - 1

  return (
    <section id="gallery" ref={sectionRef} className="orbit-gallery-section relative z-10" aria-label="Community Memory Bank">
      <div className="gallery-intro-screen">
        <span className="gallery-eyebrow">— COMMUNITY ARCHIVE</span>
        <h2 className="gallery-title">Moments in<br />Orbit</h2>
      </div>

      <div className="gallery-vertical-list" ref={listRef}>
        <div className="orbit-line" aria-hidden="true">
          <div className="orbit-line-fill" ref={orbitFillRef} />
        </div>

        {EVENT_PHOTOS.map((photo, idx) => (
          <div key={photo.src} className={`gallery-row ${idx % 2 === 0 ? 'row-right' : 'row-left'}`}>
            <span className="ghost-index" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>

            <button
              type="button"
              ref={(el) => (cardRefs.current[idx] = el)}
              onMouseMove={handleCardMove}
              onMouseLeave={handleCardLeave}
              onClick={() => setSelectedPhoto(photo)}
              className="gallery-card group"
              aria-label={`Open ${photo.title}: ${photo.alt}`}
            >
              {/* Ambient Color-Bleed Aura matching this photo */}
              <img src={photo.src} alt="" aria-hidden="true" className="card-aura" />

              <div className="card-header">
                <span className="card-label">{photo.title} <span className="card-sub">({photo.subtitle})</span></span>
                <div className="card-meta">
                  <span className="card-log">{photo.log}</span>
                  <ArrowsOutSimple weight="bold" className="w-4 h-4 text-cyan-300 opacity-70 group-hover:opacity-100 transition-opacity shrink-0" />
                </div>
              </div>

              {/* Frosted Glass Double Frame */}
              <div className="card-frame" ref={(el) => (frameRefs.current[idx] = el)}>
                <div className="card-photo-wrap">
                  <span className="corner c-tl" /><span className="corner c-tr" />
                  <span className="corner c-bl" /><span className="corner c-br" />
                  <img ref={(el) => (imgRefs.current[idx] = el)} src={photo.src} alt={photo.alt} loading="lazy" decoding="async" className="card-photo" />
                  <div className="card-vignette" aria-hidden="true" />
                  <div className="card-sheen" aria-hidden="true" />
                </div>
              </div>
            </button>
          </div>
        ))}
      </div>

      <div className={`gallery-hud ${inView ? 'hud-visible' : ''}`}>
        <div className="gallery-progress">
          <span>{String(activeIndex + 1).padStart(2, '0')}</span>
          <div className="progress-dots">
            {EVENT_PHOTOS.map((p, i) => (
              <button key={p.src} type="button" onClick={() => scrollToCard(i)} className={`progress-dot ${i <= activeIndex ? 'is-active' : ''}`} aria-label={`Jump to photo ${i + 1}: ${p.title}`} />
            ))}
          </div>
          <span>{String(total).padStart(2, '0')}</span>
        </div>

        <button type="button" className="scroll-hint-btn" onClick={isLast ? scrollToTop : () => scrollToCard(activeIndex + 1)}>
          {isLast ? '● BACK TO TOP ↑' : '● SCROLL TO EXPLORE'}
        </button>
      </div>

      {selectedPhoto && typeof document !== 'undefined' && createPortal(
        <dialog
          ref={modal}
          onCancel={() => setSelectedPhoto(null)}
          className="fixed inset-0 max-w-none max-h-none w-full h-full text-white bg-[#020612]/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={selectedPhoto.title || selectedPhoto.alt}
          onClick={() => setSelectedPhoto(null)}
        >
          <button type="button" onClick={() => setSelectedPhoto(null)} aria-label="Close image" className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 border border-white/20 text-white flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer">
            <X weight="bold" className="w-5 h-5" />
          </button>

          <figure className="max-w-4xl w-full rounded-3xl overflow-hidden bg-[#050B18] border border-white/15 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <img src={selectedPhoto.src} alt={selectedPhoto.alt} className="w-full max-h-[75vh] object-contain bg-black" />
            <figcaption className="p-4 sm:p-5 flex items-center justify-between gap-4 border-t border-white/10">
              <div>
                <strong className="font-display text-white text-base block">{selectedPhoto.title}</strong>
                <span className="font-mono text-xs text-slate-400">{selectedPhoto.log}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">ESC to close</span>
            </figcaption>
          </figure>
        </dialog>,
        document.body
      )}
    </section>
  )
}