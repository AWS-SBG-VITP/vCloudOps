import { CLUB_EVENTS, partitionEventsByIST } from '../../data/events'

// "RAG & Roll: Intro to AWS and CNCF" becomes big words and small words for the signs and cards.
// An event can set shortTitle in data/events.js when the part before the colon is not the name people know.
function withHeadline(event) {
  if (!event) return null
  const [first, ...rest] = event.title.split(': ')
  return {
    ...event,
    headline: event.shortTitle ?? first,
    tagline: event.shortTitle ? '' : rest.join(': '),
  }
}

// Decides which event is shown in which place on the campus.
export function campusEvents(events = CLUB_EVENTS, now = new Date()) {
  const { upcoming, past } = partitionEventsByIST(events, now)
  const hall = past.find((ev) => /new seminar hall/i.test(ev.venueOrMode)) ?? past[1] ?? past[0]
  const classroom =
    past.find((ev) => /classroom/i.test(ev.venueOrMode)) ?? past.find((ev) => ev !== hall) ?? hall
  const dated = upcoming
    .filter((ev) => ev.dateIST)
    .sort((a, b) => Date.parse(a.dateIST) - Date.parse(b.dateIST))
  const next = dated[0] ?? upcoming.find((ev) => ev.dateLabel === 'TBA') ?? upcoming[0]
  // the stop of the tour where an event is shown (see stops.js); everything you can sign up for is at the canteen
  const stops = new Map([[next?.id, 3], [hall?.id, 2], [classroom?.id, 1]])
  const listed = (events, stop) => events.map((ev) => ({ ...withHeadline(ev), place: stops.get(ev.id) ?? stop }))
  return {
    list: {
      upcoming: listed([...dated, ...upcoming.filter((ev) => !dated.includes(ev))], 4),
      past: listed(past),
    },
    classroom: withHeadline(classroom),
    hall: withHeadline(hall),
    next: withHeadline(next),
    signups: upcoming.map(withHeadline),
  }
}
