import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
  CaretLeft,
  CaretRight,
  ChalkboardTeacher,
  CaretLeft,
  CaretRight,
  MapTrifold,
  MicrophoneStage,
  Orange,
  Pause,
  PersonSimpleWalk,
  Play,
  Presentation,
  Question,
  SpeakerHigh,
  SpeakerSlash,
  X,
} from '@phosphor-icons/react'
import '@fontsource/bangers/latin-400.css'
import '@fontsource/rubik-wet-paint/latin-400.css'
import '@fontsource/sedgwick-ave-display/latin-400.css'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { flightSound } from '../../utils/flightSound'
import EventCalendarButton from '../EventCalendarButton'
import { campusEvents } from './campusEvents'
import AllEvents from './AllEvents'
import CampusIntro, { INTRO_STEPS } from './CampusIntro'
import { ARENA, LAST, PINS, SLIDE_SECONDS, STOPS } from './stops'
import { createTour } from './tourController'
import './CampusTour.css'

const ICONS = [PersonSimpleWalk, ChalkboardTeacher, Presentation, MicrophoneStage, Orange, MapTrifold]
const REGISTER = 4
const SEEN = 'campus-intro-seen'

function introSeen() {
  try {
    return Boolean(localStorage.getItem(SEEN))
  } catch {
    return false // storage is blocked: show it again
  }
}
function rememberIntro() {
  try {
    localStorage.setItem(SEEN, '1')
  } catch {
    // storage is blocked: the intro opens again on the next visit
  }
}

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
          <p>Venue: {event.venueOrMode}</p>
        </div>
      )}
      <button className="campus-btn campus-main" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Hide details' : 'See details'}
      </button>
    </>
  )
}

function NextCard({ event, onRegister, eventPosition, eventCount, onCycleEvent }) {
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
      {eventCount > 1 && (
        <nav className="campus-event-switcher" aria-label="Choose upcoming event">
          <button className="campus-btn" aria-label="Previous event" onClick={() => onCycleEvent(-1)}>
            <CaretLeft size={18} aria-hidden="true" />
          </button>
          <span aria-live="polite">
            Event {eventPosition} of {eventCount}
          </span>
          <button className="campus-btn" aria-label="Next event" onClick={() => onCycleEvent(1)}>
            <CaretRight size={18} aria-hidden="true" />
          </button>
        </nav>
      )}
      <h2>{event.headline}</h2>
      <p>{event.description}</p>
      {!event.closed && (
        <button className="campus-btn campus-main" onClick={onRegister}>
          Register at the canteen
        </button>
      )}
    </>
  )
}

function RegisterCard({ events, wanted }) {
  const [picked, setPicked] = useState(() => events.find((event) => event.id === wanted))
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
      {picked?.calendarStart && (
        <div className="event-actions">
          <EventCalendarButton event={picked} />
        </div>
      )}
    </>
  )
}

function Card({ stop, events, onRegister, arenaEvent, eventPosition, onCycleEvent }) {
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
  if (stop === 3)
    return (
      <NextCard
        event={arenaEvent}
        onRegister={onRegister}
        eventPosition={eventPosition}
        eventCount={events.list.upcoming.filter((event) => event.finals).length}
        onCycleEvent={onCycleEvent}
      />
    )
  if (stop === REGISTER) return <RegisterCard events={events.signups} />
  return (
    <>
      <small>THE WHOLE CAMPUS</small>
      <h2>VIT Pune</h2>
      <p>Tap any place to go there.</p>
      <p className="campus-credit">
        Map data © OpenStreetMap contributors | Hills: Copernicus DEM via Open-Meteo | Satellite pictures:
        NASA EOSDIS GIBS
      </p>
    </>
  )
}

const cardName = (stop, { classroom, hall, arena }, shown) =>
  ['Look up', classroom?.headline, hall?.headline, arena[shown]?.headline, 'Register', 'VIT Pune'][stop] ?? 'Details'

function SoundButton() {
  const on = useSyncExternalStore(flightSound.subscribe, flightSound.audible)
  const Icon = on ? SpeakerHigh : SpeakerSlash
  return (
    <button
      className="campus-btn campus-play"
      aria-label={on ? 'Turn the sound off' : 'Turn the sound on'}
      onClick={flightSound.toggle}
    >
      <Icon weight="fill" size={20} />
    </button>
  )
}

function Tag({ place }) {
  return (
    <small className="campus-tag" data-tag={place.tagShort}>
      <span className="campus-long">{place.tag}</span>
      <span className="campus-short">{place.tagShort}</span>
    </small>
  )
}

/** The 3D campus. During a landing it stays clear until the film has a picture; onArrived tells when it covers the page.
 * list: the all events page is open over the campus. onList opens and closes it.
 * onFail gets the reason when it cannot run, so the page can show the plain event list. */
export default function CampusTour({ landing, list, onList, onArrived, onFail, setLaunch }) {
  const reduced = useReducedMotion()
  const events = useMemo(() => campusEvents(), [])
  const arenaEvents = useMemo(() => events.list.upcoming.filter((event) => event.finals), [events])
  const [arenaEventId, setArenaEventId] = useState(events.next?.id)
  const arenaEvent = arenaEvents.find((event) => event.id === arenaEventId) ?? arenaEvents[0] ?? events.next
  const eventPosition = Math.max(0, arenaEvents.findIndex((event) => event.id === arenaEvent?.id)) + 1
  const root = useRef(null)
  const host = useRef(null)
  const video = useRef(null)
  const cardBox = useRef(null)
  const pins = useRef([])
  const arrows = useRef(null)
  const tour = useRef(null)
  const [progress, setProgress] = useState(0.05)
  const [pictures, setPictures] = useState(null) // of the events, for the all events page, once the campus is ready
  const ready = Boolean(pictures)
  const [landed, setLanded] = useState(reduced)
  const [film, setFilm] = useState(false) // the landing film has its first picture
  const [state, setState] = useState({ stop: 0, there: false, moving: false, auto: false, launching: false })
  const [closedAt, setClosedAt] = useState(-1) // stop whose card the visitor closed
  const [shown, setShown] = useState(0) // which event the Old Seminar Hall shows
  const [picked, setPicked] = useState(false) // the visitor chose that event, so the slideshow stops until the next visit
  const [wanted, setWanted] = useState(null) // the event to register for, already picked at the canteen
  const idle = useRef(0) // seconds since the slide changed or the card or the arrows were touched
  const [intro, setIntro] = useState(-1) // open step of the first-visit guide, -1 when closed
  const firstVisit = useRef(!introSeen())
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches)
  const [shape] = useState(() => (window.innerHeight > window.innerWidth ? 'phone' : 'laptop'))
  const { stop, there, moving, auto, launching } = state
  const started = ready && landed
  const onFailRef = useRef(onFail)
  useEffect(() => {
    onFailRef.current = onFail
  }, [onFail])

  // the campus is built once the film covers the page, so the film starts smoothly
  useEffect(() => {
    if (landing) return
    const made = createTour({
      host: host.current,
      pins,
      arrows,
      events,
      reduced,
      onProgress: setProgress,
      onReady: setPictures,
      onEnd: () => onList(true),
      onChange: (next) => {
        setState(next)
        if (!next.there) setClosedAt(-1)
        if (next.stop !== ARENA) setPicked(false)
        if (next.there && firstVisit.current) {
          firstVisit.current = false
          setIntro(0)
          rememberIntro()
        }
      },
      onFail: (why) => onFailRef.current(why),
    })
    made.attachInput(root.current)
    tour.current = made
    setLaunch(made.launch)
    return () => {
      setLaunch(null)
      made.destroy()
      setPictures(null)
    }
  }, [landing, events, reduced, onList, setLaunch])

  // the landing clip plays while the campus loads behind it
  useEffect(() => {
    if (reduced) return
    video.current.play().catch((error) => {
      if (error.name !== 'AbortError') setLanded(true)
    })
  }, [reduced])

  // the sound of the landing follows the film
  useEffect(() => {
    if (landed) return
    const clip = video.current
    if (navigator.userActivation?.hasBeenActive) flightSound.unlock()
    let frame = requestAnimationFrame(function follow() {
      flightSound.landing(clip.currentTime)
      frame = requestAnimationFrame(follow)
    })
    return () => {
      cancelAnimationFrame(frame)
      flightSound.stop(clip.ended ? 4 : 0.8)
    }
  }, [landed])

  useEffect(() => {
    if (started) tour.current.enter()
  }, [started])

  useEffect(() => {
    if (ready && arenaEvent) tour.current?.setArenaEvent(arenaEvent)
  }, [ready, arenaEvent])

  useEffect(() => {
    tour.current?.setPaused(list)
  }, [list])

  // a scroll turns the pages of the guide; the last one closes it and starts the walk
  useEffect(() => {
    if (intro < 0) return
    const controller = tour.current
    controller.setGuide((direction) => {
      const last = intro + direction === INTRO_STEPS
      setIntro(last ? -1 : Math.max(0, intro + direction))
      return !last
    })
    return () => controller.setGuide(null)
  }, [intro])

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
  let nextLabel = 'All events ›'
  if (moving) nextLabel = 'Skip flight »'
  else if (stop === 0) nextLabel = touch ? 'Swipe up to walk' : 'Scroll to walk'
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
    else onList(true)
  }
  const wait = () => {
    idle.current = 0
  }
  const pick = (index) => {
    setShown((index + events.arena.length) % events.arena.length)
    setPicked(true)
  }
  const onVisit = (index, id) => {
    const inArena = events.arena.findIndex((event) => event.id === id)
    if (inArena >= 0) pick(inArena)
    onList(false)
    setClosedAt(-1)
    tour.current.goTo(index, true)
  }
  const onCycleEvent = (direction) => {
    if (arenaEvents.length < 2) return
    const current = arenaEvents.findIndex((event) => event.id === arenaEvent?.id)
    const next = (Math.max(0, current) + direction + arenaEvents.length) % arenaEvents.length
    setArenaEventId(arenaEvents[next].id)
  }

  return (
    <section
      ref={root}
      className="campus"
      aria-label="3D campus tour"
      data-stage={started ? 'tour' : landed ? 'waiting' : 'landing'}
      data-stop={STOPS[stop].id}
      data-there={there}
      data-launching={launching}
      data-hold={landing && !film && !landed}
      onAnimationEnd={(event) => event.target === event.currentTarget && onArrived()}
    >
      <div
        ref={host}
        className="campus-view"
        role="img"
        aria-label="Live 3D view of the VIT Pune campus at night"
      />

      {launching && (
        <div className="campus-flight">
          <SoundButton />
          <button autoFocus className="campus-btn campus-skip" onClick={() => tour.current.launch()}>
            Skip takeoff »
          </button>
        </div>
      )}
      {started && !launching && (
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
                  <Tag place={STOPS[pin.stop]} />
                </button>
              ))}
            </div>
          )}
          {stop === ARENA && there && events.arena.length > 1 && (
            <div ref={arrows} className="campus-arrows" onPointerMove={wait} onPointerDown={wait}>
              <button aria-label="Previous event" onClick={() => pick(shown - 1)}>
                <CaretLeft weight="bold" size={24} />
              </button>
              <button aria-label="Next event" onClick={() => pick(shown + 1)}>
                <CaretRight weight="bold" size={24} />
              </button>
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
              <button className="campus-btn campus-play" aria-label="How this works" onClick={() => setIntro(0)}>
                <Question weight="bold" size={20} />
              </button>
            </div>
            {showCard && (
              <article
                ref={cardBox}
                key={stop}
                className="campus-panel campus-card"
                data-tag={STOPS[stop].tagShort}
                onPointerMove={wait}
                onPointerDown={wait}
              >
                <button className="campus-close" aria-label="Close" onClick={() => setClosedAt(stop)}>
                  <X size={18} />
                </button>
                <Card
                  stop={stop}
                  events={events}
                  arenaEvent={arenaEvent}
                  eventPosition={eventPosition}
                  onCycleEvent={onCycleEvent}
                  onRegister={() => tour.current.goTo(REGISTER)}
                />
              </article>
            )}
            {there && !showCard && (
              <button className="campus-btn campus-main campus-reopen" onClick={() => setClosedAt(-1)}>
                {cardName(stop, events, shown)}
              </button>
            )}
            <nav className="campus-panel campus-menu" aria-label="Places on the campus">
              {STOPS.map((place, i) => {
                const Icon = ICONS[i]
                return (
                  <button
                    key={place.id}
                    data-tag={place.tagShort}
                    aria-label={`${place.name}, ${place.tag}`}
                    aria-current={i === stop}
                    onClick={() => tour.current.goTo(i, true)}
                  >
                    <Icon size={22} aria-hidden="true" />
                    <span>
                      <span className="campus-long">{place.name}</span>
                      <span className="campus-short">{place.short}</span>
                      <Tag place={place} />
                    </span>
                  </button>
                )
              })}
            </nav>
          </div>
          {list && <AllEvents pictures={pictures} onVisit={onVisit} onClose={() => onList(false)} />}
          {intro >= 0 && (
            <CampusIntro step={intro} touch={touch} events={events} onStep={setIntro} onClose={() => setIntro(-1)} />
          )}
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
            onLoadedData={() => setFilm(true)}
            onEnded={() => setLanded(true)}
            onError={() => setLanded(true)}
          />
          {!landed && !landing && (
            <div className="campus-flight">
              <SoundButton />
              <button className="campus-btn campus-skip" onClick={() => setLanded(true)}>
                Skip landing »
              </button>
            </div>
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
