import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, X } from '@phosphor-icons/react'
import { CLUB_EVENTS, closingTime, takesSignups } from '../data/events'
import './EventPopup.css'

const SEEN = 'event-popup-seen'
let closed = '' // for browsers that block storage

function lastClosed() {
  try {
    return sessionStorage.getItem(SEEN) ?? closed
  } catch {
    return closed
  }
}

/** The pop-up on the home page: every event with an open registrationCloses date, once per visit. */
export default function EventPopup() {
  const [events] = useState(() => CLUB_EVENTS.filter((event) => takesSignups(event)))
  const dialog = useRef(null)
  const ids = events.map((event) => event.id).join()

  useEffect(() => {
    if (lastClosed() === ids) return // also when no event takes sign-ups
    const timer = setTimeout(() => {
      dialog.current.showModal()
      dialog.current.focus()
    }, 1200) // the first planet gets its moment
    return () => clearTimeout(timer)
  }, [ids])

  const remember = () => {
    closed = ids
    try {
      sessionStorage.setItem(SEEN, ids)
    } catch {
      // storage is blocked: closed still knows it until the next reload
    }
  }

  return (
    <dialog
      ref={dialog}
      className="event-popup"
      aria-labelledby="event-popup-title"
      tabIndex={-1}
      onClose={remember}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div className="event-popup-box">
        <header>
          <h2 id="event-popup-title">Registrations are open</h2>
          <button aria-label="Close" onClick={() => dialog.current.close()}>
            <X weight="bold" size={20} aria-hidden="true" />
          </button>
        </header>
        {events.map((event) => {
          const [name, kind] = event.title.split(': ')
          return (
            <article key={event.id}>
              <h3>{name}</h3>
              {kind && <p className="event-popup-kind">{kind}</p>}
              <p>{event.description}</p>
              <p className="event-popup-closes">Register by {closingTime(event)}</p>
              <a href={event.registrationUrl} target="_blank" rel="noopener noreferrer">
                {event.registrationLabel}
                <ArrowUpRight weight="bold" size={17} aria-hidden="true" />
              </a>
            </article>
          )
        })}
      </div>
    </dialog>
  )
}
