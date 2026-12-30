import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { landerArt } from './rocketArt'

gsap.registerPlugin(ScrollTrigger)

const mix = (start, end, progress) => start + (end - start) * progress
const zoom = (start, end, progress) => start * (end / start) ** progress
const transform = (x, y, scale) => `translate3d(${x}px, ${y}px, 0) scale(${scale})`

export function startRocketEntrance(crew, track, stage) {
  const scene = (name) => crew.querySelector(`[data-scene="${name}"]`)
  const { hull, threshold, landing, opening } = landerArt
  const siteCamera = scene('site-camera')
  const rocket = scene('rocket')
  const exterior = scene('exterior')
  const cabin = scene('cabin')
  const cabinImage = scene('cabin-image')
  const door = scene('door')
  const indicator = scene('indicator')
  const midground = scene('midground')
  const ground = scene('ground')
  const explore = stage.querySelector('.vista button')
  const ridge = stage.querySelector('.vista .ridge')
  const frame = {
    title: 1, slide: 0, terrain: 0, reveal: 0, approach: 0, signal: 0, door: 0, entry: 0, handoff: 0,
  }
  let geometry
  let departingFromStage = false

  function measure() {
    const width = stage.clientWidth
    const height = stage.clientHeight
    const wide = width / height >= 1.2
    const fit = Math.min(height * (wide ? 0.73 : 0.67) / hull.height, width * 0.89 / hull.width)
    const approach = fit * (wide ? 1.66 : 1.39)
    const startY = height * 0.885 + (threshold.y - landing.y) * fit
    // Allow room for the transparent skyline above the visible ridge.
    const horizon = height * (wide ? 0.54 : 0.60)
    const ridgeHeight = ridge.offsetHeight
    const terrainWidth = (width * 1.48) / fit
    const terrainTop = landing.y - (height * 0.885 - horizon - height * 0.16) / fit
    Object.assign(ground.style, {
      left: `${landing.x - terrainWidth * 0.5}px`,
      top: `${terrainTop}px`,
      width: `${terrainWidth}px`,
      height: `${height * 0.64 / fit}px`,
    })
    geometry = {
      width, height, fit, approach, wide, startY,
      startX: width * (wide ? 0.53 : 0.49) + (threshold.x - landing.x) * fit,
      revealTravel: height * 1.025 - (startY + (hull.top - threshold.y) * fit),
      ridgeZoom: (height - ridgeHeight - horizon) / ridgeHeight,
      through: Math.max(width / threshold.width, height / threshold.height) * 1.075,
      travel: track.offsetHeight - height,
    }
  }

  function paint() {
    const { width, height, fit, approach, wide, startX, startY, revealTravel, ridgeZoom, through } = geometry
    const nearScale = zoom(fit, approach, frame.approach)
    const scale = zoom(nearScale, through, frame.entry)
    const aimX = mix(mix(startX, width * (wide ? 0.52 : 0.5), frame.approach), width * 0.5, frame.entry)
    const aimY = mix(mix(startY, height * 0.55, frame.approach), height * 0.5, frame.entry)
    const revealOffset = revealTravel * (1 - frame.reveal)
    const exploreOpacity = Math.max(0, 1 - frame.slide / 0.36)
    const drift = mix(0, wide ? width * -0.045 : width * -0.022, frame.approach)
    const lift = frame.approach + frame.entry * 2
    const interiorBrightness = 1 - frame.approach * 0.14 - frame.entry * 0.52
    siteCamera.style.transform = transform(aimX - threshold.x * scale,
      aimY + revealOffset - threshold.y * scale, scale)
    siteCamera.style.visibility = 'visible'
    stage.style.setProperty('--mars-title-opacity', frame.title)
    stage.style.setProperty('--mars-explore-opacity', exploreOpacity)
    stage.style.setProperty('--mars-title-y', `${frame.slide * height * -0.52}px`)
    stage.style.setProperty('--mars-new-skyline-opacity', frame.terrain)
    stage.style.setProperty('--mars-touchdown-skyline-opacity', frame.terrain < 1 ? 1 : 0)
    stage.style.setProperty('--mars-ridge-x', `${drift * 0.46}px`)
    stage.style.setProperty('--mars-ridge-scale', 1 + frame.slide * 0.03 + lift * 0.036)
    stage.style.setProperty('--mars-ridge-scale-y', 1 + frame.slide * ridgeZoom + lift * 0.036)
    stage.style.setProperty('--mars-terrain-opacity', frame.reveal)
    midground.style.transform = transform(drift * 0.8, revealOffset * 0.24 + lift * height * 0.022,
      1.13 + lift * 0.073)
    door.style.transform = `rotateY(${frame.door}deg)`
    indicator.style.opacity = frame.signal
    rocket.style.setProperty('--mars-activation', frame.signal)
    rocket.style.setProperty('--mars-interior-brightness', interiorBrightness)
    exterior.style.opacity = 1 - frame.handoff

    // The same projection is visible inside the aperture and behind the stage at the threshold.
    if (frame.handoff > 0) {
      const hallScale = through
      cabinImage.style.width = `${opening.width * hallScale}px`
      cabinImage.style.height = `${opening.height * hallScale}px`
      cabinImage.style.transform = `translate3d(${width / 2 + (opening.left - threshold.x) * hallScale}px,
        ${height / 2 + (opening.top - threshold.y) * hallScale}px, 0)`
    }
    cabin.style.opacity = frame.handoff > 0 ? 1 : 0
    cabin.style.setProperty('--mars-cabin-grade', frame.handoff)

    const hideExplore = exploreOpacity < 0.4
    if (explore.inert !== hideExplore) explore.inert = hideExplore
  }

  measure()
  const timeline = gsap.timeline({ paused: true, onUpdate: paint })
    .to(frame, { title: 0, duration: 0.15, ease: 'sine.inOut' }, 0.03)
    .to(frame, { slide: 1, duration: 0.22, ease: 'power1.out' }, 0)
    .to(frame, { terrain: 1, duration: 0.05, ease: 'sine.inOut' }, 0)
    .to(frame, { reveal: 1, duration: 0.17, ease: 'power1.out' }, 0.05)
    .to(frame, { approach: 1, duration: 0.32, ease: 'sine.inOut' }, 0.13)
    .to(frame, { signal: 1, duration: 0.045, ease: 'power1.out' }, 0.43)
    .to(frame, { door: 151, duration: 0.178, ease: 'sine.inOut' }, 0.475)
    .to(frame, { signal: 0.48, duration: 0.13, ease: 'sine.inOut' }, 0.58)
    .to(frame, { entry: 1, duration: 0.255, ease: 'sine.inOut' }, 0.654)
    .to(frame, { handoff: 1, duration: 0.091, ease: 'sine.inOut' }, 0.909)

  const trigger = ScrollTrigger.create({
    trigger: track,
    start: 'top top',
    end: 'bottom bottom',
    animation: timeline,
    scrub: true,
    onRefresh: () => {
      measure()
      paint()
    },
    onUpdate: ({ progress }) => {
      // The shared takeoff resets scroll before its phase renders. Preserve the last pinned frame.
      if (progress > 0) departingFromStage = progress < 1
    },
  })
  timeline.progress(trigger.progress)
  paint()

  const observer = new ResizeObserver(() => {
    if (!crew.isConnected) return
    const { travel, width, height } = geometry
    if (width === stage.clientWidth && height === stage.clientHeight &&
        travel === track.offsetHeight - stage.clientHeight) return
    const progress = trigger.progress
    measure()
    if (progress > 0 && progress < 1 && geometry.travel !== travel) {
      window.scrollTo({ top: trigger.start + geometry.travel * progress, behavior: 'instant' })
    }
    trigger.refresh()
    paint()
  })
  observer.observe(stage)

  return () => {
    crew.dataset.departure = departingFromStage ? 'pinned' : ''
    observer.disconnect()
    trigger.getTween()?.kill()
    trigger.kill(false)
    timeline.kill()
    explore.inert = false
  }
}
