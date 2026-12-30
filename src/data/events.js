/*
  Original project: ASTRAL by Felipe Henrique — Felipe H Design.
  Source: https://felipehdesign.com/labs/astral/
  Portfolio: https://felipehdesign.com/
*/

export const COMMUNITY_URL = 'https://chat.whatsapp.com/DCksdZE5cH2ChTyDUolMAy' // the WhatsApp community of the club

export const CLUB_EVENTS = [
  {
    id: 'codewars-2027',
    title: 'CodeWars: Team Coding Contest',
    dateLabel: '24 Jan 2027',
    venueOrMode: 'Online',
    topics: ['Coding contest', 'Teams of 1–3', 'Any college'],
    isRecurringOrTba: false,
    dateIST: '2027-02-07T23:59:59+05:30', // the last day, so it stays under Upcoming until the finals are over
    calendarStart: '2027-01-24T11:00:00+05:30',
    calendarEnd: '2027-01-24T13:00:00+05:30',
    venue: 'Online',
    // optional: shown instead once the first round (calendarEnd) is over
    finals: { dateLabel: '7 Feb 2027', venueOrMode: 'Finals at VIT Pune', calendarStart: null, calendarEnd: null },
    registrationUrl: 'https://unstop.com/o/6a13woZ',
    registrationLabel: 'Register on Unstop',
    // optional: until then the event is in the pop-up on the home page, afterwards its registration shows as closed
    registrationCloses: '2027-01-20T18:30:00+05:30',
    description:
      'Solve coding problems in a team of 1 to 3, from any college. The online round on 24 Jan is free. The top 50 teams play the finals at VIT Pune on 7 Feb (₹300 per team) for a ₹10,000 prize pool.',
  },
  {
    id: 'rogue-protocol-2027',
    title: 'Rogue Protocol: Team AI and ML Contest',
    dateLabel: '27 Jan 2027',
    venueOrMode: 'Online',
    topics: ['Machine learning', 'Teams of 2–4', 'Beginner friendly'],
    isRecurringOrTba: false,
    dateIST: '2027-02-07T23:59:59+05:30',
    calendarStart: '2027-01-27T14:30:00+05:30',
    calendarEnd: '2027-01-27T15:40:00+05:30',
    venue: 'Online',
    finals: { dateLabel: '7 Feb 2027', venueOrMode: 'Finals at VIT Pune', calendarStart: null, calendarEnd: null },
    registrationUrl: 'https://unstop.com/o/T4OUJwW',
    registrationLabel: 'Register on Unstop',
    registrationCloses: '2027-01-27T14:30:00+05:30', // the start of the online quiz; Unstop itself takes entries until 4 Feb
    description:
      'A company’s AI agent has gone rogue: train a model that finds its tracks, in a team of 2 to 4. It starts with an online quiz on 27 Jan. The best teams play the finals at VIT Pune on 7 Feb (₹300 per team) for cash prizes.',
  },
  {
    id: 'weekly-aws-workshops',
    title: 'Weekly AWS Builder Workshops',
    dateLabel: 'Every Sunday',
    venueOrMode: 'Online Live',
    topics: ['Lambda', 'S3', 'CloudFront', 'Bedrock'],
    isRecurringOrTba: true,
    dateIST: null,
    registrationUrl: COMMUNITY_URL,
    registrationLabel: 'Join on WhatsApp',
    description:
      'Live hands-on cloud builds from scratch on AWS — serverless APIs with Lambda, S3 + CloudFront hosting, and Bedrock AI workflows.',
  },
  {
    id: 'ai-agentic-hackathon-26',
    title: '26 Roadmap: AI & Agentic AI Hackathon',
    shortTitle: 'AI & Agentic AI Hackathon', // optional: the name used on the 3D campus signs
    dateLabel: 'TBA',
    venueOrMode: 'To Be Announced',
    topics: ['Agentic AI', 'RAG', 'ML on AWS'],
    isRecurringOrTba: true,
    dateIST: null,
    registrationUrl: null,
    registrationLabel: null,
    description:
      'Flagship hackathon focused on autonomous Agentic AI orchestration, Retrieval-Augmented Generation (RAG), and Machine Learning on AWS.',
  },
  {
    id: 'rag-and-roll-2026',
    title: 'RAG & Roll: Intro to AWS and CNCF',
    // optional: the first one is on the event's ticket, all of them take turns on the photo screen in the New Seminar Hall
    photos: ['/images/events/rag-and-roll.webp'],
    dateLabel: '5 Dec 2026',
    venueOrMode: 'New Seminar Hall, VIT Pune', // the 3D campus shows a past event in the room named here
    topics: ['AI chatbot on AWS', 'Cloud Native basics'],
    isRecurringOrTba: false,
    dateIST: '2026-12-05T23:59:59+05:30',
    calendarStart: '2026-12-05T10:00:00+05:30',
    calendarEnd: '2026-12-05T16:00:00+05:30',
    venue: 'New Seminar Hall, VIT Pune',
    registrationUrl: null,
    registrationLabel: null,
    description:
      'Build an AI chatbot on AWS and explore Cloud Native Computing Foundation (CNCF) fundamentals in a practical campus session.',
  },
  {
    id: 'commit-to-git',
    title: 'Commit to Git: Git & GitHub Workshop',
    dateLabel: '12 Oct 2026',
    venueOrMode: 'Classroom, VIT Pune',
    topics: ['Repositories', 'Branching', 'Pull requests'],
    isRecurringOrTba: false,
    dateIST: '2026-10-12T23:59:59+05:30',
    calendarStart: '2026-10-12T10:00:00+05:30',
    calendarEnd: '2026-10-12T16:00:00+05:30',
    venue: 'Classroom, VIT Pune',
    registrationUrl: null,
    registrationLabel: null,
    description:
      'Hands-on Git and GitHub workshop covering repository workflows, branching strategies, and collaborative pull requests.',
  },
]

export const takesSignups = (event, now = new Date()) => Date.parse(event.registrationCloses) > now

const closing = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
})
export const closingTime = (event) => closing.format(new Date(event.registrationCloses)) + ' IST'

/**
 * Returns the current instant compared against IST (Asia/Kolkata) event timestamps.
 * TBA and weekly events always remain under Upcoming.
 */
export function partitionEventsByIST(events = CLUB_EVENTS, now = new Date()) {
  const istNowString = now.toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', 'T') + '+05:30'
  const istNowMs = Date.parse(istNowString)

  const upcoming = []
  const past = []

  for (const ev of events) {
    if (ev.isRecurringOrTba || !ev.dateIST) {
      upcoming.push(ev)
      continue
    }
    const evMs = Date.parse(ev.dateIST)
    if (Number.isNaN(evMs) || evMs >= istNowMs) {
      upcoming.push(ev)
    } else {
      past.push(ev)
    }
  }

  past.sort((a, b) => Date.parse(b.dateIST) - Date.parse(a.dateIST))
  return { upcoming, past }
}
