// Boards and screens on the campus that show the club's events, drawn from the event data.
export const LOGO =
  'M2 0h1v1h1V0h1v1h1V0h1v2H2V0z M2 7h5v2H6V8H5v1H4V8H3v1H2V7z M2 2v5H0V6h1V5H0V4h1V3H0V2h2z M7 2h2v1H8v1h1v1H8v1h1v1H7V2z'
const COMIC = 'Bangers'
const CHALK = '"Sedgwick Ave Display"'
const PLAIN = '"Space Grotesk"'
const MONO = '"JetBrains Mono"'

function sheet(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return [canvas, canvas.getContext('2d', { willReadFrequently: true })]
}

// Writes one line and shrinks it when it is wider than max. Returns the width it took.
function write(x, text, left, y, size, face, color, max = Infinity, weight = 400) {
  x.fillStyle = color
  x.font = `${weight} ${size}px ${face}`
  const width = x.measureText(text).width
  if (width > max) x.font = `${weight} ${(size * max) / width}px ${face}`
  x.fillText(text, left, y)
  return Math.min(width, max)
}

// Splits a title into two lines of about the same length.
function twoLines(text) {
  const words = text.split(' ')
  let best = [text, '']
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    if (Math.max(...pair.map((s) => s.length)) < Math.max(...best.map((s) => s.length))) best = pair
  }
  return best
}

// The big words of the next event on two lines; a name of one word gets its tagline below it.
function nextTitle(event) {
  const [a, b] = twoLines((event?.headline ?? 'Something new').toUpperCase())
  return [a, b || (event?.tagline ?? '').toUpperCase()]
}

function chip(x, left, top, size) {
  x.save()
  x.translate(left, top)
  x.fillStyle = '#161d26'
  x.beginPath()
  x.roundRect(0, 0, size, size, size * 0.12)
  x.fill()
  x.translate(size * 0.14, size * 0.14)
  x.scale(size * 0.08, size * 0.08)
  x.fillStyle = '#42b4ff'
  x.fill(new Path2D(LOGO), 'evenodd')
  x.restore()
}

function pill(x, text, left, top, fill, color) {
  x.font = `700 52px ${MONO}`
  const width = x.measureText(text).width
  x.fillStyle = fill
  x.beginPath()
  x.roundRect(left, top, width + 72, 92, 14)
  x.fill()
  write(x, text, left + 36, top + 65, 52, MONO, color, Infinity, 700)
  return width + 72
}

function gradient(x, w, h, stops) {
  const g = x.createLinearGradient(0, 0, w, h)
  stops.forEach(([at, color]) => g.addColorStop(at, color))
  x.fillStyle = g
  x.fillRect(0, 0, w, h)
}

export const signs = {
  // chalkboard in the classroom
  classroom({ classroom: event, hall }) {
    const [canvas, x] = sheet(2000, 660)
    x.fillStyle = '#1f5a4c'
    x.fillRect(0, 0, 2000, 660)
    for (let i = 0; i < 60; i++) {
      x.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`
      x.beginPath()
      x.ellipse(Math.random() * 2000, Math.random() * 660, 260, 40, Math.random(), 0, 6.3)
      x.fill()
    }
    write(x, "Workshops we've run", 80, 110, 74, CHALK, '#ffe27a')
    if (!event) {
      write(x, 'First one coming soon!', 80, 300, 150, CHALK, '#fff', 1800)
      return canvas
    }
    write(x, event.headline, 80, 270, 150, CHALK, '#fff', 1190)
    write(x, event.tagline, 84, 355, 66, CHALK, '#fff', 1190)
    write(x, event.dateLabel, 84, 440, 66, CHALK, '#c9b6ff', 1190)
    // topics as boxes joined by arrows
    const gap = 76
    const pad = 22
    x.font = `54px ${CHALK}`
    const widths = event.topics.map((topic) => x.measureText(topic).width + pad * 2)
    const room = 1190 - gap * (widths.length - 1)
    const k = Math.min(1, room / widths.reduce((a, b) => a + b, 0))
    let left = 84
    event.topics.forEach((topic, i) => {
      const color = ['#ffb36b', '#7ff0c0', '#8fd0ff', '#ff9ad0'][i % 4]
      const w = widths[i] * k
      x.lineWidth = 6
      x.strokeStyle = color
      x.strokeRect(left, 500, w, 88)
      write(x, topic, left + pad * k, 562, 54, CHALK, color, w - pad * 2 * k)
      left += w
      if (i < widths.length - 1) {
        x.strokeStyle = '#fff'
        x.beginPath()
        x.moveTo(left + 8, 544)
        x.lineTo(left + 66, 544)
        x.lineTo(left + 50, 530)
        x.moveTo(left + 66, 544)
        x.lineTo(left + 50, 558)
        x.stroke()
      }
      left += gap
    })
    if (hall && hall !== event && hall.id !== event.id) {
      x.strokeStyle = '#ffffff66'
      x.beginPath()
      x.moveTo(1330, 60)
      x.lineTo(1330, 600)
      x.stroke()
      write(x, 'Also:', 1390, 130, 60, CHALK, '#ffe27a')
      write(x, hall.headline, 1390, 235, 92, CHALK, '#fff', 540)
      write(x, hall.dateLabel, 1390, 315, 56, CHALK, '#c9b6ff', 540)
    }
    return canvas
  },

  // screen in the New Seminar Hall
  hall({ hall: event }) {
    const [canvas, x] = sheet(1600, 900)
    gradient(x, 1600, 900, [
      [0, '#fff7ea'],
      [1, '#e8dcff'],
    ])
    chip(x, 90, 80, 130)
    write(x, 'AWS SBG × VIT PUNE', 250, 164, 54, PLAIN, '#2a1266', Infinity, 700)
    write(x, (event?.headline ?? 'Workshops').toUpperCase(), 84, 460, 236, COMIC, '#d92f74', 1430)
    if (!event) return canvas
    write(x, event.tagline, 92, 565, 74, PLAIN, '#2a1266', 1420, 700)
    pill(x, event.dateLabel.toUpperCase(), 92, 625, '#5b22c9', '#fff')
    write(x, event.topics.join('  /  '), 92, 815, 58, PLAIN, '#ff7a35', 1420, 700)
    return canvas
  },

  // photo screen next to it. A photo fills the screen; a tall one keeps its upper part, where the faces are
  photo(image) {
    const [canvas, x] = sheet(1024, 768)
    const k = Math.max(1024 / image.width, 768 / image.height)
    x.drawImage(image, (1024 - image.width * k) / 2, (768 - image.height * k) * 0.24, image.width * k, image.height * k)
    return canvas
  },

  // screen in the Old Seminar Hall (Sharad Arena), one for each event
  arena(event) {
    const [canvas, x] = sheet(1600, 900)
    gradient(x, 1600, 900, [
      [0, '#5a22b8'],
      [0.55, '#d8408f'],
      [1, '#ff9a4a'],
    ])
    chip(x, 1390, 70, 130)
    write(x, 'UPCOMING', 90, 150, 54, MONO, '#ffe14d', 1200, 700)
    const [a, b] = nextTitle(event)
    write(x, a, 84, 390, 226, COMIC, '#fff', 1430)
    write(x, b, 84, 600, 226, COMIC, '#fff', 1430)
    if (!event) return canvas
    write(x, event.topics.join('  /  '), 92, 690, 54, PLAIN, '#fff', 1420, 700)
    if (event.finals?.dateLabel && event.calendarStart) {
      const onlineDate = new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      }).format(new Date(event.calendarStart)).toUpperCase()
      const firstWidth = pill(x, `ONLINE: ${onlineDate}`, 92, 735, '#ffe14d', '#2a1033')
      pill(x, `OFFLINE: ${event.finals.dateLabel.toUpperCase()}`, 92 + firstWidth + 24, 735, '#ffe14d', '#2a1033')
    } else {
      pill(x, 'DATE: ' + event.dateLabel.toUpperCase(), 92, 735, '#ffe14d', '#2a1033')
    }
    return canvas
  },

  // LED wall outside the arena
  led({ arena: [event] }) {
    const [canvas, x] = sheet(1280, 834)
    gradient(x, 1280, 834, [
      [0, '#2a1266'],
      [0.6, '#7a1f8e'],
      [1, '#ff7a35'],
    ])
    chip(x, 80, 90, 250)
    write(x, 'AWS SBG', 370, 200, 104, PLAIN, '#fff', Infinity, 700)
    write(x, '× VIT PUNE', 370, 318, 104, PLAIN, '#ffd23f', Infinity, 700)
    const [a, b] = nextTitle(event)
    write(x, a, 80, 530, 118, COMIC, '#fff', 1120)
    write(x, b, 80, 655, 118, COMIC, '#fff', 1120)
    if (!event?.closed) write(x, 'Register: fruit canteen', 80, 760, 52, MONO, '#ffd23f', 1120, 700)
    return canvas
  },

  // menu board on the canteen counter
  menu({ signups }) {
    const [canvas, x] = sheet(1150, 500)
    x.fillStyle = '#251433'
    x.fillRect(0, 0, 1150, 500)
    x.strokeStyle = '#ffd23f'
    x.lineWidth = 10
    x.strokeRect(14, 14, 1122, 472)
    x.textAlign = 'center'
    write(x, "TODAY'S MENU", 575, 112, 92, COMIC, '#ffd23f')
    x.textAlign = 'left'
    const rows = signups.slice(0, 3)
    const step = rows.length > 2 ? 110 : 135
    rows.forEach((event, i) => {
      const y = (rows.length > 2 ? 210 : 225) + i * step
      const open = Boolean(event.registrationUrl)
      write(x, event.headline, 60, y, 54, PLAIN, '#fff', 800, 700)
      x.fillStyle = open ? '#7ff0c0' : '#ff9a5a'
      x.beginPath()
      x.roundRect(900, y - 56, 190, 76, 12)
      x.fill()
      write(x, open ? 'OPEN' : 'SOON', 928, y, 48, PLAIN, '#251433', Infinity, 700)
    })
    return canvas
  },
}
