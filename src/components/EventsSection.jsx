import { useRef, useState, useEffect, useMemo } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ArrowSquareOut, MapPin } from '@phosphor-icons/react'
import MobileUfoEvents, { UfoBeamProjection } from './MobileUfoEvents'
import { getEventTheme } from '../utils/eventThemes'
import { subscribeScroll } from '../utils/smoothScroll'
import './EventsSection.css'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/* ────────────────────────────────────────────────────────
   Active Events (can be freely added, removed, or fetched)
──────────────────────────────────────────────────────── */
const INITIAL_ACTIVE_EVENTS = [
  {
    id: 'rag-and-roll',
    isPast: true,
    recapImage: '/images/events/rag-and-roll.webp',
    recapAlt: 'Speaker presenting the RAG & Roll PartyRock AI chatbot demo on stage at VIT Pune',
    title: 'RAG & Roll: Intro to AWS and CNCF',
    collapsedTitle: 'RAG & Roll',
    collapsedMeta: 'Completed · Dec 2026',
    mode: 'Completed',
    dateDay: '05',
    dateMonth: 'DEC',
    dateYear: '2026',
    date: '5 Dec 2026',
    locationCode: 'VIT PUNE',
    venue: 'Vishwakarma Institute of Technology, Bibwewadi, Pune',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Vishwakarma+Institute+of+Technology+Bibwewadi+Pune',
    lead: 'Build your own AI chatbot on AWS and get started with Cloud Native & CNCF.',
    desc: 'An interactive session (3:00 PM – 7:45 PM IST) in two parts. Part 1 introduces CNCF, the Cloud Native ecosystem and the open-source technologies behind modern infrastructure. Part 2 covers LLMs, RAG, embeddings & vector databases and AI agents, then you build an AI-powered chatbot with AWS tools and services. Open to anyone curious about cloud and AI, no prior experience needed. Come curious, leave with something built!',
    src: '/images/events/rag-and-roll.webp',
    fallbackSrc: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop',
    category: 'Hands-on Workshop',
    actionLabel: 'RSVP on Meetup',
    actionUrl: 'https://www.meetup.com/aws-sbg-at-vishwakarma-inst-of-technology-bibwewadi-campus/events/317583173/',
  },
  {
    id: 'commit-to-git',
    title: 'Commit to Git: Hands-On Git & GitHub Workshop',
    collapsedTitle: 'Commit to Git',
    collapsedMeta: 'Hands-On Workshop',
    mode: 'In-Person',
    dateDay: '12',
    dateMonth: 'OCT',
    dateYear: '2026',
    date: '12 Oct 2026',
    locationCode: 'VIT PUNE',
    venue: 'New Seminar Hall, VIT Pune',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Vishwakarma+Institute+of+Technology+Bibwewadi+Pune',
    lead: 'From Your First Commit to Your First Pull Request — Learn Git, collaborate, build & deploy.',
    desc: 'An interactive hands-on masterclass taking you through repository management, branching, and real-world team pull requests with on-ground mentor support. Features a live jamming break, an introduction to Cloud & DevOps, and an interactive quiz with exciting prizes!',
    src: '/images/events/github-basics.webp',
    fallbackSrc: 'https://images.unsplash.com/photo-1556075798-4825dfaaf498?q=80&w=2076&auto=format&fit=crop',
    category: 'Hands-on Workshop',
  },
  {
    id: 'weekly-aws-workshops',
    title: 'Weekly AWS Builder Workshops',
    collapsedTitle: 'AWS Builder Workshops',
    collapsedMeta: 'Every Sunday',
    mode: 'Online Live',
    dateDay: 'SUN',
    dateMonth: 'EVERY',
    dateYear: 'WEEK',
    date: 'Every Sunday',
    locationCode: null,
    venue: null,
    mapsUrl: null,
    lead: '100% interactive cloud builds deployed live from scratch on AWS.',
    desc: 'Architect serverless APIs with AWS Lambda, connect cloud databases, configure Amazon S3 static hosting with CloudFront CDN, and explore Generative AI deployments on Amazon Bedrock.',
    src: '/images/events/aws-builder.webp',
    fallbackSrc: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop',
    category: 'Weekly Sprint',
    actionLabel: 'Join Discord Lab',
    actionUrl: 'https://discord.gg/yMZhKMhc2n',
  },
]

export default function EventsSection({ customEvents }) {
  const sectionRef = useRef(null)
  const streamRef = useRef(null)
  const chapterRefs = useRef([])
  const activeIndexRef = useRef(0)
  const tiltTimerRef = useRef(null)

  const events = useMemo(() => {
    return customEvents || INITIAL_ACTIVE_EVENTS
  }, [customEvents])

  const totalEvents = events.length
  const [activeIndex, setActiveIndex] = useState(0)
  const [tiltAngle, setTiltAngle] = useState(0)
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  )

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const sync = (event) => {
      setIsDesktop(event.matches)
      window.requestAnimationFrame(() => ScrollTrigger.refresh())
    }
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    return () => {
      if (tiltTimerRef.current !== null) window.clearTimeout(tiltTimerRef.current)
    }
  }, [])

  // Desktop: native position: sticky UFO on the left + Lenis-style scrubbed editorial stream on the right
  useGSAP(
    () => {
      if (!isDesktop) return
      const section = sectionRef.current
      if (!section) return

      const media = gsap.matchMedia()

      media.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const chapterElements = chapterRefs.current.filter(Boolean)

        const activateEvent = (index) => {
          if (activeIndexRef.current === index || index < 0 || index >= totalEvents) return
          const direction = index > activeIndexRef.current ? 1 : -1
          activeIndexRef.current = index
          setActiveIndex(index)
          setTiltAngle(direction * 7)
          if (tiltTimerRef.current !== null) window.clearTimeout(tiltTimerRef.current)
          tiltTimerRef.current = window.setTimeout(() => {
            setTiltAngle(0)
            tiltTimerRef.current = null
          }, 420)
        }

        const updateChapterFocus = (el, index, progress) => {
          // Sharp reading focus across the center window (0.30 -> 0.70) matching lenis.dev
          let focus
          if (progress < 0.3) {
            focus = progress / 0.3
          } else if (progress <= 0.7) {
            focus = 1
          } else {
            focus = Math.max(0, 1 - (progress - 0.7) / 0.3)
          }

          const eased = 1 - (1 - Math.max(0, Math.min(1, focus))) ** 2
          const opacity = 0.22 + eased * 0.78
          const driftY = progress < 0.5 ? (1 - eased) * 32 : -(1 - eased) * 24
          const scale = 0.965 + eased * 0.035

          el.style.opacity = opacity.toFixed(3)
          el.style.transform = `translate3d(0, ${driftY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
          el.style.setProperty('--event-progress', Math.min(1, Math.max(0, progress / 0.58)).toFixed(3))

          if (progress >= 0.26 && progress <= 0.74) {
            activateEvent(index)
          }
        }

        chapterElements.forEach((el, index) => {
          updateChapterFocus(el, index, index === 0 ? 0.5 : 0)

          ScrollTrigger.create({
            trigger: el,
            start: 'top 88%',
            end: 'bottom 12%',
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: (self) => updateChapterFocus(el, index, self.progress),
          })
        })

        // Subtle Lenis velocity inertia drift on the right-column event stream
        if (!streamRef.current) return undefined
        const yTo = gsap.quickTo(streamRef.current, 'y', { duration: 0.55, ease: 'power3.out' })
        const skewTo = gsap.quickTo(streamRef.current, 'skewY', { duration: 0.6, ease: 'power3.out' })
        let resetTimer = null

        const unsubscribe = subscribeScroll(({ velocity }) => {
          const rect = section.getBoundingClientRect()
          if (rect.bottom < 0 || rect.top > window.innerHeight) {
            yTo(0)
            skewTo(0)
            return
          }
          yTo(gsap.utils.clamp(-14, 14, -velocity * 0.35))
          skewTo(gsap.utils.clamp(-1.1, 1.1, velocity * 0.028))

          if (resetTimer !== null) window.clearTimeout(resetTimer)
          resetTimer = window.setTimeout(() => {
            yTo(0)
            skewTo(0)
            resetTimer = null
          }, 90)
        })

        return () => {
          if (resetTimer !== null) window.clearTimeout(resetTimer)
          unsubscribe()
          if (streamRef.current) {
            gsap.set(streamRef.current, { clearProps: 'transform' })
          }
        }
      })

      media.add('(prefers-reduced-motion: reduce)', () => {
        chapterRefs.current.forEach((el) => {
          if (!el) return
          el.style.opacity = '1'
          el.style.transform = 'none'
          el.style.setProperty('--event-progress', '1')
        })
      })

      return () => media.revert()
    },
    { scope: sectionRef, dependencies: [isDesktop, totalEvents], revertOnUpdate: true }
  )

  const activeItem = events[activeIndex] || events[0]
  const activeTheme = getEventTheme(activeItem, activeIndex)

  return (
    <section
      id="events"
      ref={sectionRef}
      className="events-split-section"
      aria-label="Events and Workshops Section"
    >
      {/* Isolated ambient glows */}
      <div className="events-backdrop" aria-hidden="true">
        <div className="events-backdrop__orb events-backdrop__orb--primary" />
        <div className="events-backdrop__orb events-backdrop__orb--secondary" />
      </div>

      {isDesktop ? (
        <div className="events-desktop-layout">
          {/* ── Left Column: Sticky UFO + Holographic Beam Projection ── */}
          <div className="events-sticky-col">
            <div className="events-sticky-header">
              <h2>
                <span className="text-white">Level Up Your </span>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-sky-400 to-sky-600 drop-shadow-[0_0_24px_rgba(56,189,248,0.3)]">
                  Cloud Craft
                </span>
              </h2>
            </div>

            <div className="events-ufo-stage-wrap">
              <UfoBeamProjection
                item={activeItem}
                activeKey={activeIndex}
                theme={activeTheme}
                tiltAngle={tiltAngle}
                compact
                actionSlot={
                  <span
                    className="beam-desktop-counter"
                    style={{
                      color: activeTheme.accent,
                      textShadow: `0 0 12px ${activeTheme.textGlow}`,
                    }}
                  >
                    {String(activeIndex + 1).padStart(2, '0')} / {String(totalEvents).padStart(2, '0')}
                  </span>
                }
              />
            </div>
          </div>

          {/* ── Right Column: Lenis-Style Editorial Event Details Stream ── */}
          <div className="events-stream-col">
            <div ref={streamRef} className="events-stream">
              {events.map((event, idx) => {
                const theme = getEventTheme(event, idx)
                return (
                  <article
                    key={event.id || idx}
                    ref={(el) => {
                      chapterRefs.current[idx] = el
                    }}
                    className="event-chapter"
                    style={{
                      '--event-accent': theme.accent,
                      '--event-rgb': theme.beamColor,
                    }}
                  >
                    {event.isPast && event.recapImage ? (
                      <div className="event-chapter__photo-wrap">
                        <div className="event-chapter__photo-frame">
                          <img
                            src={event.recapImage}
                            alt={event.recapAlt || event.title}
                            loading="lazy"
                            decoding="async"
                            width="900"
                            height="1200"
                            className="event-chapter__photo"
                          />
                        </div>
                        <div className="event-chapter__meta event-chapter__photo-caption">
                          <span
                            className="event-chapter__index"
                            style={{ color: theme.accent }}
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span
                            className="event-chapter__dot"
                            style={{ backgroundColor: theme.accent }}
                            aria-hidden="true"
                          />
                          <span style={{ color: theme.badgeText }}>
                            {event.collapsedTitle || event.title}
                          </span>
                          <span
                            className="event-chapter__dot"
                            style={{ backgroundColor: theme.accent }}
                            aria-hidden="true"
                          />
                          <span>{event.date}</span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="event-chapter__meta">
                          <span
                            className="event-chapter__index"
                            style={{ color: theme.accent }}
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span
                            className="event-chapter__dot"
                            style={{ backgroundColor: theme.accent }}
                            aria-hidden="true"
                          />
                          <span style={{ color: theme.badgeText }}>
                            {event.mode || event.category}
                          </span>
                          <span
                            className="event-chapter__dot"
                            style={{ backgroundColor: theme.accent }}
                            aria-hidden="true"
                          />
                          <span>{event.date}</span>
                        </div>

                        <h3
                          className="event-chapter__title"
                          style={{
                            background: `linear-gradient(92deg, #ffffff 0%, ${theme.badgeText} 42%, ${theme.accent} 100%)`,
                            WebkitBackgroundClip: 'text',
                            backgroundClip: 'text',
                            color: 'transparent',
                          }}
                        >
                          {event.title}
                        </h3>

                        {event.lead && (
                          <p className="event-chapter__lead">{event.lead}</p>
                        )}

                        <p className="event-chapter__desc">{event.desc}</p>

                        {(event.actionUrl || event.mapsUrl) && (
                          <div className="event-chapter__actions">
                            {event.actionUrl && (
                              <a
                                href={event.actionUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="event-chapter__btn"
                              >
                                <span>{event.actionLabel || 'Learn More'}</span>
                                <ArrowSquareOut weight="bold" className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                              </a>
                            )}

                            {event.mapsUrl && (
                              <a
                                href={event.mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="event-chapter__btn event-chapter__btn--ghost"
                              >
                                <MapPin weight="bold" className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                                <span>{event.locationCode || 'Open in Maps'}</span>
                                <ArrowSquareOut weight="bold" className="w-3 h-3 opacity-80" />
                              </a>
                            )}
                          </div>
                        )}
                      </>
                    )}

                    <div className="event-chapter__rule" aria-hidden="true">
                      <div
                        className="event-chapter__rule-fill"
                        style={{
                          background: `linear-gradient(90deg, ${theme.accent} 0%, rgba(${theme.beamColor}, 0.5) 70%, transparent 100%)`,
                        }}
                      />
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </div>
      ) : (
        /* ── Mobile / Tablet (< 1024px): Interactive Swipeable UFO Showcase ── */
        <div className="events-mobile-wrap">
          <div className="events-mobile-header">
            <h2>
              <span className="text-white">Level Up Your </span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-sky-400 to-sky-600 drop-shadow-[0_0_24px_rgba(56,189,248,0.3)]">
                Cloud Craft
              </span>
            </h2>
            <p>
              Don&apos;t just learn the cloud — code it live. From hands-on Git essentials at VIT campus to weekly cloud builds and hackathon sprints.
            </p>
          </div>

          <MobileUfoEvents
            items={events}
            activeIndex={activeIndex}
            onSelect={(idx) => setActiveIndex(idx)}
          />
        </div>
      )}
    </section>
  )
}
