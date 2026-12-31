// Runs the campus tour: the clock, the camera, scroll and touch, and how sharp the picture is.
// React only shows what this reports through onChange.
import { flightSound } from '../../utils/flightSound'
import { makeLive } from './engine/live'
import { LAUNCH_SECONDS } from './engine/launch'
import paths from './paths.json'
import { ARENA, LAST, PINS, SLIDE_SECONDS, STOPS } from './stops'

const FONTS = [
  '40px Bangers',
  '40px "Sedgwick Ave Display"',
  '40px "Rubik Wet Paint"',
  '700 40px "Space Grotesk"',
  '700 40px "JetBrains Mono"',
]
const PHOTOS = [1, 2, 3].map((n) => `/campus/outing-${n}.jpg`)
const PICTURE = [660, 440]
const DIP = 0.28 // seconds the picture takes to go dark, and to open again
const SWAP = 0.58 // seconds into the take off at which its film takes over, just before the engines light
const AFTER_STARS = 34 // tour time at which the star show is over
const spots = Object.fromEntries(paths.map((spot) => [spot.id, spot]))
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

async function loadPhoto(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

export function createTour({ host, pins, arrows, events, reduced, onProgress, onReady, onChange, onEnd, onFail }) {
  const abort = new AbortController()
  const { signal } = abort
  const canvas = document.createElement('canvas')
  host.append(canvas)

  let live = null
  let opened = false // the canvas has a graphics context
  let frameId = 0
  let last = 0
  let running = false
  let clock = STOPS[0].arrive // seconds for people, fans and lights
  let T = STOPS[0].arrive // seconds on the tour clock
  let stop = 0
  let there = false // arrived and its card is open
  let auto = false
  let held = 0
  let boost = 1
  let rush = 1
  let look = [0, 0] // where the visitor dragged the view, on top of the tour camera
  let view = null
  let inside = ''
  let flight = null
  let reported = ''
  let launching = null // the take off that is on screen
  let film = null // of the take off, loaded after the landing
  let paused = false // another page covers the campus
  let guide = null // while the intro is open, scrolls and swipes go there first

  const width = () => host.clientWidth || window.innerWidth
  const height = () => host.clientHeight || window.innerHeight
  const cameraAt = (time) => live.tour(time, width(), height(), reduced ? 0 : 1)
  const moving = () => Boolean(flight) || T < STOPS[stop].arrive || T > STOPS[stop].rest + 0.01

  function report() {
    const state = { stop, there, moving: moving(), auto, launching: Boolean(launching) }
    const key = JSON.stringify(state)
    if (key === reported) return
    reported = key
    onChange(state)
  }

  // ---------- sharpness follows the speed of the device: smooth first, sharp second ----------
  let sharpness = 1
  let average = 33
  let frames = 0
  let slowChecks = 0

  function resize() {
    if (!live) return
    const w = width()
    const h = height()
    const dpr = Math.min(window.devicePixelRatio, 2)
    const top = dpr * Math.min(1, Math.sqrt(2.1e6 / (w * h * dpr * dpr)))
    live.size(w, h, Math.max(0.5, top * sharpness))
  }

  function pace(ms) {
    if (++frames < 60 || ms > 400) return // the first second is still settling
    average += (ms - average) * 0.06
    if (frames % 30) return
    if (average > 40 && sharpness > 0.5) {
      sharpness = Math.max(0.5, sharpness * (average > 60 ? 0.85 : 0.94)) // small steps, so nobody sees it
      resize()
    } else if (average < 21 && sharpness < 1) {
      sharpness = Math.min(1, sharpness * 1.04)
      resize()
    }
    slowChecks = sharpness <= 0.5 && average > 85 ? slowChecks + 1 : 0
    if (slowChecks > 4) fail('This device is a little slow for the 3D campus, so here is the event list.')
  }

  // ---------- moving along the tour ----------
  function tick(ms) {
    const { arrive, card, rest } = STOPS[stop]
    const wasMoving = moving()
    // leaving a stop: hurry through the rest of its pause, so a scroll answers at once
    const idle = STOPS.some((s, i) => i !== stop && T > s.arrive - 0.1 && T < s.rest - 0.15)
    rush += ((idle ? 6 : 1) - rush) * Math.min(1, ms / 160)
    const step = (ms / 1000) * (wasMoving ? rush : 1)
    if (T < arrive) T = Math.min(arrive, T + step * boost)
    else if (T > rest + 0.01) T = Math.max(rest, T - step * boost * 1.15)
    else if (!reduced || T < card) T = Math.min(rest, T + step)

    if (!moving()) {
      boost = 1
      if (T >= card) there = true
      if (auto && T >= rest - 0.02) {
        held += step
        // in the Old Seminar Hall it waits until every event has had its turn
        const slides = stop === ARENA ? events.arena.length * SLIDE_SECONDS - (rest - card) : 0
        if (held > Math.max(0.5, slides)) {
          if (stop < LAST) goTo(stop + 1)
          else auto = false
        }
      }
    }
    if (moving() || auto) look = look.map((v) => v * Math.exp(-ms / 260))
    const camera = cameraAt(T)
    view = { ...camera, yaw: camera.yaw + look[0], pitch: clamp(camera.pitch + look[1], -1.35, 1.45) }
  }

  function nearestSpot() {
    let best = 'ground'
    let shortest = Infinity
    for (const spot of paths) {
      if (spot.room !== inside) continue
      const d = Math.hypot(spot.x - view.x, spot.y - view.y, spot.z - view.z)
      if (d < shortest) {
        shortest = d
        best = spot.id
      }
    }
    return best
  }

  // A jump from the menu flies along the campus paths and through the doors.
  function flyTo(index) {
    const from = nearestSpot()
    stop = index
    T = STOPS[index].arrive
    const start = view
    const end = cameraAt(T)
    const route = live.way(from, STOPS[index].id, start, end, inside)
    const turn = Math.min(0.5, route.turn(start.yaw) * 0.18)
    const seconds = Math.min(8, 0.75 + route.len ** 0.62 * 0.3 + turn)
    let gone = 0
    look = [0, 0]
    flight = {
      speed: 1,
      finish() {
        flight = null
        view = end
      },
      go(ms) {
        gone += (ms / 1000) * this.speed
        const k = Math.min(1, gone / seconds)
        if (k >= 1) return this.finish()
        view = {
          ...route.pose(k, start.yaw, start.pitch, end.yaw, end.pitch),
          fov: start.fov + (end.fov - start.fov) * k,
        }
      },
    }
  }

  function goTo(index, fromMenu = false) {
    if (!running || launching) return
    index = clamp(index, 0, LAST)
    flight?.finish()
    if (index === stop && there) return
    const steps = index - stop
    there = false
    held = 0
    if (reduced) {
      // no camera movement: cut straight to the place
      stop = index
      T = STOPS[index].card
      look = [0, 0]
    } else if (Math.abs(steps) <= 1 && !(index === 0 && fromMenu)) {
      stop = index
      boost = 1
      if (steps < 0 && T < STOPS[index].rest) T = STOPS[index].rest + 0.02
    } else flyTo(index)
    report()
  }

  // One scroll or swipe is one stop. While moving, it speeds up or turns around.
  function step(direction) {
    if (!running || paused || launching || guide?.(direction)) return
    auto = false
    if (flight) {
      flight.speed = 2
      return
    }
    if (!moving()) {
      const index = stop + direction
      if (index > LAST) onEnd()
      else if (index >= 0) goTo(index)
      return
    }
    const forward = T < STOPS[stop].arrive
    if (direction > 0 === forward) {
      boost = Math.min(2.4, boost + 0.35)
      return
    }
    const index = stop + (forward ? -1 : 1)
    if (index < 0 || index > LAST) return
    stop = index
    boost = 1.2
    report()
  }

  function skipFlight() {
    if (flight) flight.finish()
    else if (moving()) T = T < STOPS[stop].arrive ? STOPS[stop].arrive : STOPS[stop].rest
    look = [0, 0]
    report()
  }

  function toggleAuto() {
    auto = !auto
    held = 0
    if (auto && stop === LAST && there) goTo(0, true)
    report()
  }

  // The intro gets each scroll and swipe while it is open. It returns true when it used one up.
  function setGuide(next) {
    guide = next
    if (!next) return
    auto = false
    skipFlight()
  }

  function setPaused(next) {
    paused = next
  }

  // ---------- take off: the club rocket launches and the camera goes up with it ----------
  // Real clouds, air and motion blur are too heavy to draw live, so this part is a film, like the landing.
  // The live campus shows its first moment, and all of it when the film is not there in time.
  const shape = () => (height() > width() ? 'phone' : 'laptop')

  function loadFilm() {
    if (reduced || navigator.connection?.saveData) return
    film = document.createElement('video')
    film.muted = film.playsInline = true
    film.preload = 'auto'
    film.dataset.shape = shape()
    film.src = `/campus/takeoff-${shape()}.mp4`
    host.append(film)
  }

  // Runs the film next to the live view. From SWAP on, the clock is the film's; a film that stops for a second is dropped.
  function roll(job, seconds) {
    const { film } = job
    const drop = () => {
      job.film = null
      film.pause()
      film.style.opacity = 0
    }
    if (!job.rolling) {
      job.rolling = true
      job.seen = -1
      film.play().catch(drop)
    }
    if (job.t < SWAP) return
    const at = film.currentTime
    job.waited = at > job.seen ? 0 : job.waited + seconds
    job.seen = at
    if (job.waited > 1) return drop()
    job.t = Math.max(SWAP, at)
    film.style.opacity = clamp((at - SWAP) / 0.12, 0, 1)
  }

  // Returns false when there is nothing to show, so the visitor leaves at once. A second call skips to the end.
  function launch(done) {
    if (!running || reduced) return false
    if (launching) {
      endLaunch()
      return true
    }
    flight?.finish()
    auto = false
    // from the lawn the camera turns to the rocket, from anywhere else the picture dips to dark and opens there
    const onLawn = stop === 0 && there
    there = false
    launching = {
      t: -DIP,
      from: view,
      onLawn,
      stars: onLawn ? T : AFTER_STARS,
      film: film?.dataset.shape === shape() ? film : null, // the window was turned: the live one fits better
      done,
    }
    flightSound.unlock()
    report()
    return true
  }

  function endLaunch() {
    const { done } = launching
    running = false
    cancelAnimationFrame(frameId)
    host.style.opacity = 0
    flightSound.stop(2) // its end is heard on the way back to orbit
    done()
  }

  function fly(ms) {
    const job = launching
    job.t += ms / 1000
    if (job.film && job.t >= 0) roll(job, ms / 1000)
    const { t } = job
    host.style.opacity = clamp(job.onLawn ? 1 : Math.abs(t) / DIP, 0, 1) * clamp((LAUNCH_SECONDS - t) / 0.5, 0, 1)
    flightSound.takeoff(t)
    if (t < 0 && !job.onLawn) return
    view = live.launch(t, width(), height())
    if (job.onLawn && t < SWAP) {
      const turned = (t + DIP) / (SWAP + DIP)
      const k = 1 - turned * turned * (3 - 2 * turned)
      const turn = Math.atan2(Math.sin(job.from.yaw - view.yaw), Math.cos(job.from.yaw - view.yaw))
      for (const axis of ['x', 'y', 'z', 'pitch', 'fov']) view[axis] += (job.from[axis] - view[axis]) * k
      view.yaw += turn * k
    }
    job.stars = Math.min(AFTER_STARS, job.stars + (ms / 1000) * 16) // the photos scatter before the film takes over
    if (t >= LAUNCH_SECONDS) endLaunch()
  }

  // ---------- buttons that stay at a spot in the 3D view ----------
  function toPage(px, py, pz) {
    const { yaw, pitch, fov, x, y, z } = view
    const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]
    const [dx, dy, dz] = [px - x, py - y, pz - z]
    const depth = dx * sy * cp + dy * sp - dz * cy * cp
    const scale = height() / 2 / Math.tan((fov * Math.PI) / 360) / depth
    return {
      left: width() / 2 + (dx * cy + dz * sy) * scale,
      top: height() / 2 - (-dx * sy * sp + dy * cp + dz * cy * sp) * scale,
      visibility: depth > 0 ? 'visible' : 'hidden',
    }
  }

  // name tags over the whole campus
  function placePins() {
    if (stop !== LAST || !there) return
    PINS.forEach((pin, i) => {
      const el = pins.current[i]
      if (!el) return
      const { left, top, visibility } = toPage(pin.at[0], pin.at[1], -pin.at[2])
      const half = el.offsetWidth / 2 + 6
      el.style.visibility = visibility
      el.style.transform = `translate(${clamp(left, half, width() - half)}px, ${top}px) translate(-50%, -100%)`
    })
  }

  // the box with the arrows lies exactly over the screen in the Old Seminar Hall
  function placeArrows() {
    const box = arrows.current
    if (!box) return
    const [a, b] = live.screen.map(({ x, y, z }) => toPage(x, y, z))
    box.style.visibility = a.visibility === b.visibility ? a.visibility : 'hidden'
    box.style.transform = `translate(${a.left}px, ${b.top}px)`
    box.style.width = `${b.left - a.left}px`
    box.style.height = `${a.top - b.top}px`
  }

  // ---------- one picture ----------
  function frame(now) {
    frameId = requestAnimationFrame(frame)
    const ms = now - last
    last = now
    if (paused) return
    const dt = Math.min(70, ms)
    if (launching) fly(dt)
    else if (flight) flight.go(dt)
    else tick(dt)
    if (!running) return // the take off just ended
    clock += dt / 1000
    if (launching?.film?.style.opacity === '1') return // the film covers the campus
    pace(ms)
    if (!live) return
    const stars = launching ? launching.stars : flight ? AFTER_STARS : T
    const time = { T: clock, dt: dt / 1000, tour: stars, fly: Boolean(flight) }
    inside = live.draw({ ...view, ...time, w: width(), h: height() })
    placePins()
    placeArrows()
    report()
  }

  function enter() {
    if (running || !live) return
    running = true
    if (reduced) T = STOPS[0].card
    frames = 0
    loadFilm()
    last = performance.now()
    frameId = requestAnimationFrame(frame)
  }

  // ---------- mouse, touch and keys ----------
  function attachInput(root) {
    let wheelAt = 0
    let wheelSum = 0
    let stepped = false
    let drag = null
    const on = (target, type, handler, options) =>
      target.addEventListener(type, handler, { signal, ...options })
    // a card that is taller than its box scrolls by itself
    const scrolls = (target) => {
      const card = target.closest?.('.campus-card')
      return card && card.scrollHeight > card.clientHeight + 4
    }

    on(
      root,
      'wheel',
      (e) => {
        if (paused || e.ctrlKey || scrolls(e.target)) return
        e.preventDefault()
        const now = performance.now()
        if (now - wheelAt > 170) {
          wheelSum = 0
          stepped = false
        }
        wheelAt = now
        wheelSum += e.deltaMode ? e.deltaY * 30 : e.deltaY
        if (moving()) {
          stepped = true
          if (Math.abs(e.deltaY) > 2) step(Math.sign(e.deltaY))
        } else if (!stepped && Math.abs(wheelSum) > 24) {
          stepped = true
          step(Math.sign(wheelSum))
        }
      },
      { passive: false },
    )
    on(root, 'pointerdown', (e) => {
      if (paused || !e.isPrimary || scrolls(e.target)) return
      const touch = e.pointerType === 'touch'
      const onView = host.contains(e.target)
      if (!touch && !onView) return
      drag = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, touch, onView }
    })
    on(window, 'pointermove', (e) => {
      if (!drag || !e.isPrimary) return
      const dx = e.clientX - drag.startX
      const dy = e.clientY - drag.startY
      if (drag.touch && Math.abs(dy) > 46 && Math.abs(dy) > 1.3 * Math.abs(dx)) {
        drag = null
        step(dy < 0 ? 1 : -1)
        return
      }
      if (drag.onView && running && !moving() && (!drag.touch || Math.abs(dx) > 12)) {
        const perPixel = (view.fov * Math.PI) / 180 / height()
        look = [
          look[0] - (e.clientX - drag.x) * perPixel,
          clamp(look[1] + (e.clientY - drag.y) * perPixel, -1.2, 1.2),
        ]
      }
      drag.x = e.clientX
      drag.y = e.clientY
    })
    const drop = () => {
      drag = null
    }
    on(window, 'pointerup', drop)
    on(window, 'pointercancel', drop)
    on(window, 'keydown', (e) => {
      if (paused || e.ctrlKey || e.metaKey || e.altKey || !running) return
      if (e.key === ' ' && e.target.closest?.('button, a')) return
      const forward = ['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)
      const back = ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)
      if (!forward && !back) return
      e.preventDefault()
      if (!e.repeat) step(forward ? 1 : -1)
    })
  }

  // ---------- start and stop ----------
  function destroy() {
    if (signal.aborted) return
    abort.abort()
    live = null
    running = false
    cancelAnimationFrame(frameId)
    observer.disconnect()
    canvas.remove()
    if (film) {
      film.remove()
      film.removeAttribute('src')
      film.load() // stops the download
    }
    // gives the graphics memory back at once
    if (opened) canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
  }

  function fail(message) {
    if (signal.aborted) return
    destroy()
    onFail(message)
  }

  const observer = new ResizeObserver(resize)
  observer.observe(host)
  canvas.addEventListener('webglcontextlost', () => fail('The 3D campus stopped, so here is the event list.'), {
    signal,
  })

  async function load() {
    const [photos, hallPhotos] = await Promise.all([
      Promise.all(PHOTOS.map(loadPhoto)),
      Promise.allSettled((events.hall?.photos ?? []).map(loadPhoto)), // a missing one is left out
      Promise.all(FONTS.map((font) => document.fonts.load(font))),
    ])
    signal.throwIfAborted()
    onProgress(0.3)
    const portrait = height() > width()
    const shown = { ...events, hallPhotos: hallPhotos.flatMap(({ value }) => value ?? []) }
    const options = { spots, photos, events: shown, portrait, signal, onProgress }
    opened = true
    const made = await makeLive(canvas, options)
    signal.throwIfAborted()
    live = made
    // draw every place once, small, behind the landing clip, so nothing stutters later
    for (const { arrive } of STOPS) {
      live.draw({ ...cameraAt(arrive), T: 1, dt: 0.01, tour: arrive, w: width(), h: height() })
      await live.settle()
    }
    // a small picture of the place of each event that has no photo, for the all events page
    const { upcoming, past } = events.list
    const [w, h] = PICTURE
    live.size(w, h, 1)
    const taken = {}
    const pictures = {}
    for (const { id, place } of [...upcoming, ...past].filter((ev) => !ev.photos)) {
      const index = Math.max(0, events.arena.findIndex((ev) => ev.id === id))
      const spot = `${place}-${index}`
      if (!taken[spot]) {
        const { rest } = STOPS[place]
        live.slide(index)
        live.draw({ ...live.tour(rest, w, h, 0), T: 1, dt: 1, tour: rest, w, h })
        taken[spot] = canvas.toDataURL('image/webp', 0.86)
      }
      pictures[id] = taken[spot]
    }
    resize()
    live.draw({ ...cameraAt(T), T: 1, dt: 0.01, tour: T, w: width(), h: height() })
    await live.settle()
    view = cameraAt(T)
    onProgress(1)
    onReady(pictures)
  }
  load().catch((error) => {
    if (signal.aborted) return
    console.warn('Campus tour:', error)
    fail('This browser could not open the 3D campus, so here is the event list.')
  })

  // the arrows in the Old Seminar Hall: puts one of its events on the screen
  const slide = (index) => live?.slide(index)

  return { enter, slide, goTo, step, skipFlight, toggleAuto, setGuide, setPaused, launch, attachInput, destroy }
}
