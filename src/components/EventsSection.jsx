import { useMemo } from 'react'
import { ArrowRight, ArrowUpRight, MapPin } from '@phosphor-icons/react'
import '@fontsource/bangers/latin-400.css'
import { closingTime } from '../data/events'
import { getCalendarTimes } from '../utils/eventCalendar'
import { campusEvents } from './campus/campusEvents'
import { STOPS } from './campus/stops'
import EventCalendarButton from './EventCalendarButton'
import './EventsSection.css'

const clock = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })

// The big and the small words on the date part of a ticket.
function ticketDate(label) {
  const weekly = /^every (\w{3})/i.exec(label)
  if (weekly) return [weekly[1], 'Every week']
  if (label === 'TBA') return ['TBA', 'No date yet']
  const [day, ...month] = label.split(' ')
  return [day, month.join(' ')]
}

function Ticket({ event, past, picture, onVisit }) {
  const [day, month] = ticketDate(event.dateLabel)
  const times = !past && getCalendarTimes(event)
  const open = !past && event.registrationUrl
  const image = event.photos?.[0] ?? picture
  return (
    <article className="event-ticket" data-past={past}>
      <p className="event-date">
        <b>{day}</b> {month}
      </p>
      <div className="event-info">
        {!past && (
          <small className="event-status" data-open={Boolean(open)}>
            {open
              ? 'Registration open' + (event.registrationCloses ? ` until ${closingTime(event)}` : '')
              : `Registration ${event.closed ? 'closed' : 'opens soon'}`}
          </small>
        )}
        <h4>{event.headline}</h4>
        {event.tagline && <p className="event-tagline">{event.tagline}</p>}
        <p className="event-venue">
          <MapPin weight="fill" size={17} aria-hidden="true" />
          {/to be announced/i.test(event.venueOrMode) ? 'Venue to be announced' : event.venueOrMode}
          {times && `, ${clock.formatRange(times.start, times.end)} IST`}
        </p>
        <p>{event.description}</p>
        <ul className="event-topics" aria-label="Topics">
          {event.topics.map((topic) => (
            <li key={topic}>{topic}</li>
          ))}
        </ul>
        {(open || times) && (
          <div className="event-actions">
            {open && (
              <a href={event.registrationUrl} target="_blank" rel="noopener noreferrer">
                {event.registrationLabel || 'Register'}
                <ArrowUpRight weight="bold" size={17} aria-hidden="true" />
              </a>
            )}
            {times && <EventCalendarButton event={event} />}
          </div>
        )}
      </div>
      {image && onVisit && event.place && (
        <button className="event-picture" onClick={() => onVisit(event.place)}>
          <img src={image} alt="" />
          <span>
            3D tour: {STOPS[event.place].name}
            <ArrowRight weight="bold" size={16} aria-hidden="true" />
          </span>
        </button>
      )}
      {image && !(onVisit && event.place) && (
        <div className="event-picture">
          <img src={image} alt={`A moment from ${event.headline}`} loading="lazy" />
        </div>
      )}
    </article>
  )
}

/**
 * All events as tickets. Over the 3D campus it gets pictures of the stops and onVisit, which flies to one.
 * On its own it is the backup page for visitors without the 3D campus.
 */
export default function EventsSection({ pictures = [], onVisit }) {
  const { upcoming, past } = useMemo(() => campusEvents().list, [])
  const tickets = (events, isPast) =>
    events.map((event) => (
      <Ticket key={event.id} event={event} past={isPast} picture={pictures[event.place]} onVisit={onVisit} />
    ))
  return (
    <section id="events" className="events" aria-labelledby="events-title">
      <h2 id="events-title">All events</h2>
      <p>Join what is coming up, or look back at what we have done.</p>
      <h3>Coming up</h3>
      {upcoming.length ? tickets(upcoming, false) : <p>Nothing planned yet. Check back soon.</p>}
      {past.length > 0 && <h3>Past events</h3>}
      {tickets(past, true)}
    </section>
  )
}
