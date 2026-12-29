import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ChalkboardTeacher,
  MapTrifold,
  MicrophoneStage,
  Orange,
  Pause,
  PersonSimpleWalk,
  Play,
  Presentation,
  X,
} from '@phosphor-icons/react'
import '@fontsource/bangers/latin-400.css'
import '@fontsource/rubik-wet-paint/latin-400.css'
import '@fontsource/sedgwick-ave-display/latin-400.css'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import EventCalendarButton from '../EventCalendarButton'
import { campusEvents } from './campusEvents'
import { LAST, PINS, STOPS } from './stops'
import { createTour } from './tourController'
import './CampusTour.css'

const ICONS = [PersonSimpleWalk, ChalkboardTeacher, Presentation, MicrophoneStage, Orange, MapTrifold]
const REGISTER = 4

function PastCard({ event }) {
  const [open, setOpen] = useState(false)
  if (!event)
    return (
      <>
        <small>PAST WORKSHOPS</small>
        <h2>Coming soon</h2>
        <p>Our first workshop will show up here.</p>
      </>
    )
  return (
    <>
      <small>PAST WORKSHOP / {event.dateLabel}</small>
      <h2>{event.headline}</h2>
      {event.tagline && <p>{event.tagline}</p>}
      {open && (
        <div className="campus-more">
          <p>{event.description}</p>
          <p>Held at {event.venueOrMode}.</p>
        </div>
      )}
      <button className="campus-btn campus-main" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Hide details' : 'See details'}
      </button>
    </>
  )
}

function NextCard({ event, onRegister }) {
  if (!event)
    return (
      <>
        <small>UPCOMING</small>
        <h2>Nothing planned yet</h2>
        <p>Check back soon.</p>
      </>
    )
  return (
    <>
      <small>UPCOMING / {event.dateLabel === 'TBA' ? 'DATE TBA' : event.dateLabel}</small>
      <h2>{event.headline}</h2>
      <p>{event.description}</p>
      <button className="campus-btn campus-main" onClick={onRegister}>
        Register at the canteen
      </button>
    </>
  )
}

function RegisterCard({ events }) {
  const [picked, setPicked] = useState(null)
  return (
    <>
      <small>REGISTER</small>
      <h2>What are you signing up for?</h2>
      {events.map((event) => (
        <button
          key={event.id}
          className="campus-row"
          aria-pressed={picked?.id === event.id}
          onClick={() => setPicked(event)}
        >
          {event.headline}
          <i data-open={Boolean(event.registrationUrl)}>{event.registrationUrl ? 'OPEN' : 'OPENING SOON'}</i>
        </button>
      ))}
      {picked?.registrationUrl ? (
        <a
          className="campus-btn campus-main"
          href={picked.registrationUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {picked.registrationLabel || 'Register'}
        </a>
      ) : (
        <button className="campus-btn campus-main" disabled>
          {picked ? 'Opening soon' : 'Pick an event'}
        </button>
      )}
      {picked?.calendarStart && <EventCalendarButton event={picked} />}
    </>
  )
}

function Card({ stop, events, onRegister, onList }) {
  if (stop === 0)
    return (
      <>
        <small>THE CLUB</small>
        <h2>Look up.</h2>
        <p>Our outings, drawn in stars over the main building.</p>
      </>
    )
  if (stop === 1) return <PastCard event={events.classroom} />
  if (stop === 2) return <PastCard event={events.hall} />
  if (stop === 3) return <NextCard event={events.next} onRegister={onRegister} />
  if (stop === REGISTER) return <RegisterCard events={events.signups} />
  return (
    <>
      <small>THE WHOLE CAMPUS</small>
      <h2>VIT Pune</h2>
      <p>Tap any place to go there.</p>
      <button className="campus-btn campus-main" onClick={onList}>
        See all events
      </button>
      <p className="campus-credit">
        Map data © OpenStreetMap contributors | Hills: Copernicus DEM via Open-Meteo
      </p>
    </>
  )
}

const cardName = (stop, { classroom, hall, next }) =>
  ['Look up', classroom?.headline, hall?.headline, next?.headline, 'Register', 'VIT Pune'][stop] ?? 'Details'

/** The 3D campus. onList closes it and shows the plain event list, with a reason when it could not run. */
export default function CampusTour({ onList }) {
  const reduced = useReducedMotion()
  const events = useMemo(() => campusEvents(), [])
  const root = useRef(null)
  const host = useRef(null)
  const video = useRef(null)
  const cardBox = useRef(null)
  const pins = useRef([])
  const tour = useRef(null)
  const [progress, setProgress] = useState(0.05)
  const [ready, setReady] = useState(false)
  const [landed, setLanded] = useState(reduced)
  const [state, setState] = useState({ stop: 0, there: false, moving: false, auto: false })
  const [closedAt, setClosedAt] = useState(-1) // stop whose card the visitor closed
  const [shape] = useState(() => (window.innerHeight > window.innerWidth ? 'phone' : 'laptop'))
  const { stop, there, moving, auto } = state
  const started = ready && landed
  const onListRef = useRef(onList)
  useEffect(() => {
    onListRef.current = onList
  }, [onList])

  useEffect(() => {
    const made = createTour({
      host: host.current,
      pins,
      events,
      reduced,
      onProgress: setProgress,
      onReady: () => setReady(true),
      onChange: (next) => {
        setState(next)
        if (!next.there) setClosedAt(-1)
      },
      onFail: (why) => onListRef.current(why),
    })
    made.attachInput(root.current)
    tour.current = made
    return () => {
      made.destroy()
      setReady(false)
    }
  }, [events, reduced])

  // the landing clip plays while the campus loads behind it
  useEffect(() => {
    if (reduced) return
    video.current.play().catch((error) => {
      if (error.name !== 'AbortError') setLanded(true)
    })
  }, [reduced])

  useEffect(() => {
    if (started) tour.current.enter()
  }, [started])

  // a swipe on the card moves the tour, unless the card itself has more to scroll
  useLayoutEffect(() => {
    const box = cardBox.current
    if (!box) return
    const fit = () => {
      box.style.touchAction = box.scrollHeight > box.clientHeight + 4 ? 'pan-y' : 'none'
    }
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    for (const child of box.children) observer.observe(child)
    fit()
    return () => observer.disconnect()
  })

  const showCard = started && there && closedAt !== stop
  let nextLabel = 'See all events ›'
  if (moving) nextLabel = 'Skip flight »'
  else if (stop === 0)
    nextLabel = window.matchMedia('(pointer: coarse)').matches ? 'Swipe up to walk' : 'Scroll to walk'
  else if (stop < LAST)
    nextLabel = (
      <>
        Next: <span className="campus-long">{STOPS[stop + 1].name}</span>
        <span className="campus-short">{STOPS[stop + 1].short}</span> ›
      </>
    )
  const onNext = () => {
    if (moving) tour.current.skipFlight()
    else if (stop < LAST) tour.current.goTo(stop + 1)
    else onList()
  }

  return (
    <section
      ref={root}
      className="campus"
      aria-label="3D campus tour"
      data-stage={started ? 'tour' : landed ? 'waiting' : 'landing'}
      data-stop={STOPS[stop].id}
      data-there={there}
    >
      <div
        ref={host}
        className="campus-view"
        role="img"
        aria-label="Live 3D view of the VIT Pune campus at night"
      />

      {started && (
        <>
          <p className="sr-only" role="status">
            {STOPS[stop].name}
          </p>
          {stop === LAST && there && (
            <div className="campus-pins">
              {PINS.map((pin, i) => (
                <button
                  key={pin.stop}
                  ref={(el) => {
                    pins.current[i] = el
                  }}
                  onClick={() => tour.current.goTo(pin.stop, true)}
                >
                  {STOPS[pin.stop].name}
                </button>
              ))}
            </div>
          )}
          <div className="campus-dock">
            <div className="campus-walk">
              <button
                className="campus-btn campus-play"
                aria-label={auto ? 'Pause the tour' : 'Play the tour by itself'}
                onClick={() => tour.current.toggleAuto()}
              >
                {auto ? <Pause weight="fill" size={18} /> : <Play weight="fill" size={18} />}
              </button>
              <button className="campus-btn campus-next" onClick={onNext}>
                {nextLabel}
              </button>
            </div>
            {showCard && (
              <article ref={cardBox} key={stop} className="campus-panel campus-card">
                <button className="campus-close" aria-label="Close" onClick={() => setClosedAt(stop)}>
                  <X size={18} />
                </button>
                <Card
                  stop={stop}
                  events={events}
                  onList={() => onList()}
                  onRegister={() => tour.current.goTo(REGISTER)}
                />
              </article>
            )}
            {there && !showCard && (
              <button className="campus-btn campus-main campus-reopen" onClick={() => setClosedAt(-1)}>
                {cardName(stop, events)}
              </button>
            )}
            <nav className="campus-panel campus-menu" aria-label="Places on the campus">
              {STOPS.map((place, i) => {
                const Icon = ICONS[i]
                return (
                  <button
                    key={place.id}
                    aria-label={place.name}
                    aria-current={i === stop}
                    onClick={() => tour.current.goTo(i, true)}
                  >
                    <Icon size={22} aria-hidden="true" />
                    <span className="campus-long">{place.name}</span>
                    <span className="campus-short">{place.short}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </>
      )}

      {!reduced && (
        <div className="campus-landing" aria-hidden={started}>
          <video
            ref={video}
            src={`/campus/landing-${shape}.mp4`}
            muted
            playsInline
            preload="auto"
            onEnded={() => setLanded(true)}
            onError={() => setLanded(true)}
          />
          {!landed && (
            <button className="campus-btn campus-skip" onClick={() => setLanded(true)}>
              Skip landing »
            </button>
          )}
        </div>
      )}
      {landed && !ready && (
        <div className="campus-panel campus-busy" role="status">
          Waking up the campus…
          <i style={{ width: `${progress * 100}%` }} />
        </div>
      )}
    </section>
  )
}
