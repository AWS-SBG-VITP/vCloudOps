import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HandPointing, MapPin, MouseScroll, Ticket } from '@phosphor-icons/react'
import { STOPS } from './stops'

// What each step lights up. "beside" puts the text left of it when there is room, otherwise it goes above or below.
const TARGETS = [
  { find: '.campus-walk' },
  { find: '.campus-menu', beside: true },
  { find: '.campus-menu [data-tag="Register"]', beside: true },
]
export const INTRO_STEPS = TARGETS.length

function Walk({ touch }) {
  const Icon = touch ? HandPointing : MouseScroll
  return (
    <>
      <Icon className="campus-intro-move" size={34} aria-hidden="true" />
      <h2 id="campus-intro-title">{touch ? 'Swipe up to walk' : 'Scroll to walk'}</h2>
      <p>
        One {touch ? 'swipe' : 'scroll'} takes you to the next place. {touch ? 'Swipe down' : 'Scroll up'} to go
        back. The buttons here do the same, and play walks for you.
      </p>
    </>
  )
}

function Events({ events }) {
  const rows = [
    [1, events.classroom?.headline],
    [2, events.hall?.headline],
    [3, events.arena.map((event) => event.headline).join(', ')],
  ].filter(([, names]) => names)
  return (
    <>
      <MapPin size={34} aria-hidden="true" />
      <h2 id="campus-intro-title">Every event has a place</h2>
      <ul>
        {rows.map(([stop, names]) => (
          <li key={stop}>
            <small data-tag={STOPS[stop].tagShort}>{STOPS[stop].tag}</small>
            <b>{names}</b>
            {STOPS[stop].name}
          </li>
        ))}
      </ul>
      <p>Pick a place in this menu to go straight there, or open All events at the top.</p>
    </>
  )
}

function Register({ touch }) {
  return (
    <>
      <Ticket size={34} aria-hidden="true" />
      <h2 id="campus-intro-title">Register here</h2>
      <p>
        Sign up for any upcoming event at the Fruit Canteen. That is all: {touch ? 'swipe up' : 'scroll'} to start
        walking.
      </p>
    </>
  )
}

/** The first-visit guide: lights up one part of the screen at a time and says what it is for. */
export default function CampusIntro({ step, touch, events, onStep, onClose }) {
  const dialog = useRef(null)
  const next = useRef(null)
  const [box, setBox] = useState(null) // where the lit part is on the screen
  const target = TARGETS[step]

  useLayoutEffect(() => {
    const el = dialog.current
    el.showModal()
    next.current.focus()
    return () => el.close()
  }, [])

  useEffect(() => {
    const el = document.querySelector(target.find)
    const observer = new ResizeObserver(() => setBox(el.getBoundingClientRect()))
    observer.observe(el)
    observer.observe(dialog.current) // as large as the window
    return () => observer.disconnect()
  }, [target])

  const last = step === INTRO_STEPS - 1
  const onNext = () => (last ? onClose() : onStep(step + 1))
  let place = { opacity: 0 } // not visibility: the button inside must be able to take the focus
  if (box) {
    const { innerWidth, innerHeight } = window
    const width = Math.min(innerHeight > 560 ? 350 : 480, innerWidth - 24) // wide and low on a phone held sideways
    const middle = box.top + box.height / 2
    if (target.beside && box.left > width + 40 && innerHeight - middle > 170)
      place = { width, right: innerWidth - box.left + 22, top: middle, translate: '0 -50%' }
    else {
      const left = box.left + box.width / 2 - width / 2
      place = { width, left: Math.max(12, Math.min(innerWidth - width - 12, left)) }
      if (box.top > innerHeight / 2) place.bottom = innerHeight - box.top + 16
      else place.top = box.bottom + 16
    }
  }

  return (
    <dialog
      ref={dialog}
      className="campus-intro"
      aria-labelledby="campus-intro-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      {box && (
        <span
          className="campus-intro-light"
          style={{ left: box.left - 5, top: box.top - 5, width: box.width + 10, height: box.height + 10 }}
          onClick={onNext}
        />
      )}
      <div className="campus-panel campus-intro-text" style={place}>
        <div key={step} aria-live="polite">
          {step === 0 && <Walk touch={touch} />}
          {step === 1 && <Events events={events} />}
          {step === 2 && <Register touch={touch} />}
        </div>
        <footer>
          <span>
            {step + 1} of {INTRO_STEPS}
          </span>
          {!last && <button onClick={onClose}>Skip</button>}
          {step > 0 && <button onClick={() => onStep(step - 1)}>Back</button>}
          <button ref={next} className="campus-btn campus-main" onClick={onNext}>
            {last ? 'Got it' : 'Next'}
          </button>
        </footer>
      </div>
    </dialog>
  )
}
