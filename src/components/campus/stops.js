// The six stops of the campus tour. Times are seconds on the tour clock (see engine/route.js):
// the camera arrives, its card opens, and it rests there until the visitor scrolls on.
// The tag says what a visitor finds there; tagShort is for phones and picks the colour.
export const STOPS = [
  { id: 'ground', name: 'Ground', short: 'Ground', tag: 'The club', tagShort: 'Club', arrive: 12.6, card: 16.2, rest: 19.8 },
  { id: 'class1', name: 'Classroom', short: 'Class', tag: 'Past event', tagShort: 'Past', arrive: 24.5, card: 24.6, rest: 29.3 },
  { id: 'hall1', name: 'New Seminar Hall', short: 'New hall', tag: 'Past event', tagShort: 'Past', arrive: 39, card: 39.2, rest: 43.6 },
  { id: 'old1', name: 'Old Seminar Hall', short: 'Old hall', tag: 'Upcoming events', tagShort: 'Upcoming', arrive: 50.6, card: 50.8, rest: 54.5 },
  { id: 'canteen', name: 'Fruit Canteen', short: 'Canteen', tag: 'Register here', tagShort: 'Register', arrive: 60.8, card: 61, rest: 64.9 },
  { id: 'sky', name: 'Whole campus', short: 'Map', tag: 'All places', tagShort: 'All', arrive: 69, card: 69.1, rest: 75.9 },
]
export const LAST = STOPS.length - 1
export const ARENA = 3 // the Old Seminar Hall, which shows the upcoming events in turn
export const SLIDE_SECONDS = 2 // how long it shows each one

// Name tags shown over the campus at the last stop: stop number and [east, up, north] in metres.
export const PINS = [
  { stop: 0, at: [-20, 1, 57] },
  { stop: 1, at: [-26, 8, 84] },
  { stop: 2, at: [-9, 5, 37] },
  { stop: 3, at: [14, 13, 72] },
  { stop: 4, at: [24, 6, 51] },
]
