import { useLayoutEffect, useRef } from 'react'
import { ArrowLeft, ArrowCounterClockwise } from '@phosphor-icons/react'
import EventsSection from '../EventsSection'

/** The all events page, opened over the campus. */
export default function AllEvents({ pictures, onVisit, onClose }) {
  const dialog = useRef(null)
  useLayoutEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="campus-events"
      aria-labelledby="events-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <header>
        <button className="campus-btn" onClick={onClose}>
          <ArrowLeft weight="bold" size={18} aria-hidden="true" />
          Back to campus
        </button>
      </header>
      <EventsSection pictures={pictures} onVisit={onVisit} />
      <footer>
        <button className="campus-btn" onClick={() => onVisit(0)}>
          <ArrowCounterClockwise weight="bold" size={18} aria-hidden="true" />
          Start the tour again
        </button>
      </footer>
    </dialog>
  )
}
