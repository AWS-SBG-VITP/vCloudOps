import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { crewChapters } from './crewChapters'
import { crewMembers } from './crewRoster'
import coreOrbit from './assets/crew/core-orbits.svg?raw'
import cloudSchematic from './assets/crew/cloud-schematic.svg?raw'
import appWireframe from './assets/crew/app-wireframe.svg?raw'
import operationsPlanning from './assets/crew/operations-planning.svg?raw'
import pnoCampaign from './assets/crew/pno-campaign.svg?raw'
import aimlNetwork from './assets/crew/aiml-network.svg?raw'
import './crewExperience.css'

gsap.registerPlugin(ScrollTrigger)

const chapterArt = { core: coreOrbit, cloud: cloudSchematic, app: appWireframe, operations: operationsPlanning, pno: pnoCampaign, aiml: aimlNetwork }
const chapterCopy = {
  core: { eyebrow: 'MISSION / 01', heading: 'CORE', deck: 'The people at the heart of the mission.' },
  cloud: { eyebrow: 'MISSION / 02', heading: 'CLOUD', deck: 'The infrastructure team keeping the mission connected.' },
  app: { eyebrow: 'MISSION / 03', heading: 'APP DEVELOPMENT', deck: 'From first sketch to a finished product.' },
  operations: { eyebrow: 'MISSION / 04', heading: 'OPERATIONS', deck: 'The people coordinating every part of the mission.' },
  pno: { eyebrow: 'MISSION / 05', heading: 'PUBLICITY & OUTREACH', deck: 'Bringing the mission into focus, one connection at a time.' },
  aiml: { eyebrow: 'MISSION / 06', heading: 'AI/ML', deck: 'Turning patterns, signals and ideas into intelligence.' },
}

function Artwork({ kind }) {
  return (
    <div
      className={`crew-art crew-art--${kind}`}
      aria-hidden="true"
      data-illustration
      dangerouslySetInnerHTML={{ __html: chapterArt[kind] }}
    />
  )
}

function Nameplate({ member }) {
  return (
    <figcaption className="crew-nameplate" data-nameplate>
      <strong>{member.name}</strong>
      <span>{member.role}</span>
    </figcaption>
  )
}

function Photo({ member, priority = false }) {
  if (member.cutoutImage) {
    return (
      <span className="crew-photo crew-photo--cutout" data-photo-window>
        <span className="crew-cutout-mat" aria-hidden="true" />
        <img
          className="crew-cutout"
          src={member.cutoutImage}
          style={{ '--portrait-face': member.facePosition, '--portrait-scale': member.cutoutScale }}
          alt={`${member.name}, ${member.role}`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          data-portrait
        />
      </span>
    )
  }
  return (
    <span className="crew-photo" data-photo-window>
      <img
        src={member.frameImage}
        style={{ '--portrait-face': member.facePosition, '--portrait-scale': member.portraitScale }}
        alt={`${member.name}, ${member.role}`}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        data-portrait
      />
    </span>
  )
}

function Portrait({ member, index, className = '', galleryItem = false }) {
  return (
    <figure className={`crew-person ${className}`} data-member={member.id} data-order={index} data-gallery-item={galleryItem ? member.id : undefined}>
      <span className="crew-photo-backplate" aria-hidden="true" />
      <Photo member={member} priority={index === 0} />
      <Nameplate member={member} />
    </figure>
  )
}

function ChapterIntro({ chapter, kind }) {
  const copy = chapterCopy[kind]
  return (
    <div className={`crew-intro crew-intro--${kind}`} data-chapter-intro>
      <p className="crew-eyebrow">{copy.eyebrow} <span>/ 15</span></p>
      <h2 id={`mars-${chapter.id}-title`} data-chapter-heading>
        {kind === 'app' ? <><span>APP</span><span>DEVELOPMENT</span></>
          : kind === 'pno' ? <><span>PUBLICITY</span><span>&amp; OUTREACH</span></>
            : copy.heading}
      </h2>
      <p className="crew-deck">{copy.deck}</p>
    </div>
  )
}

function CoreComposition({ chapter }) {
  const members = crewMembers.core
  return (
    <section className="crew-chapter crew-chapter--core" id={chapter.id} aria-labelledby={`mars-${chapter.id}-title`} data-chapter="core">
      <div className="crew-chapter__stage">
        <Artwork kind="core" />
        <div className="crew-layout crew-layout--core">
          <ChapterIntro chapter={chapter} kind="core" />
          <div className="crew-core-composition">
            <Portrait member={members[2]} index={2} className="crew-core-person crew-core-person--sarthak" />
            <Portrait member={members[3]} index={3} className="crew-core-person crew-core-person--ruturaj" />
            <Portrait member={members[0]} index={0} className="crew-core-person crew-core-person--president" />
            <Portrait member={members[1]} index={1} className="crew-core-person crew-core-person--vice" />
            <Portrait member={members[4]} index={4} className="crew-core-person crew-core-person--mayank" />
            <Portrait member={members[5]} index={5} className="crew-core-person crew-core-person--aryan" />
          </div>
        </div>
      </div>
    </section>
  )
}

function CloudComposition({ chapter }) {
  const members = crewMembers.cloud
  return (
    <section className="crew-chapter crew-chapter--cloud" id={chapter.id} aria-labelledby={`mars-${chapter.id}-title`} data-chapter="cloud">
      <div className="crew-chapter__stage">
        <Artwork kind="cloud" />
        <div className="crew-layout crew-layout--cloud">
          <ChapterIntro chapter={chapter} kind="cloud" />
          <div className="crew-cloud-composition">
            <Portrait member={members[1]} index={1} className="crew-cloud-person crew-cloud-person--prayag" />
            <Portrait member={members[0]} index={0} className="crew-cloud-person crew-cloud-person--mrugesh" />
            <Portrait member={members[2]} index={2} className="crew-cloud-person crew-cloud-person--pruthvi" />
          </div>
        </div>
      </div>
    </section>
  )
}

function Phone({ member, index, className }) {
  return (
    <figure className={`crew-phone ${className}`} data-phone={member.id} data-member={member.id} data-order={index}>
      <div className="crew-phone__frame" data-phone-frame>
        <span className="crew-phone__speaker" aria-hidden="true" />
        <div className="crew-phone__screen">
          <span className="crew-phone__status" aria-hidden="true">MARS / 01</span>
          <Photo member={member} priority={index === 0} />
          <Nameplate member={member} />
        </div>
        <span className="crew-phone__home" aria-hidden="true" />
      </div>
    </figure>
  )
}

function AppComposition({ chapter }) {
  const members = crewMembers.app
  return (
    <section className="crew-chapter crew-chapter--app" id={chapter.id} aria-labelledby={`mars-${chapter.id}-title`} data-chapter="app">
      <div className="crew-chapter__stage">
        <Artwork kind="app" />
        <div className="crew-layout crew-layout--app">
          <ChapterIntro chapter={chapter} kind="app" />
          <div className="crew-app-composition">
            <Phone member={members[1]} index={1} className="crew-phone--sara" />
            <Phone member={members[0]} index={0} className="crew-phone--sanskar" />
            <Phone member={members[2]} index={2} className="crew-phone--arnav" />
          </div>
        </div>
      </div>
    </section>
  )
}

function GalleryComposition({ chapter, kind }) {
  const members = crewMembers[kind]
  return (
    <section className={`crew-chapter crew-chapter--${kind}`} id={chapter.id} aria-labelledby={`mars-${chapter.id}-title`} data-chapter={kind}>
      <div className="crew-chapter__stage">
        <Artwork kind={kind} />
        <div className={`crew-layout crew-layout--${kind}`}>
          <ChapterIntro chapter={chapter} kind={kind} />
          <p className="crew-gallery-note" aria-hidden="true">
            {kind === 'operations' ? 'MISSION CONTROL / PEOPLE & PROCESS' : kind === 'pno' ? 'CAMPAIGN ARCHIVE / 05' : 'PATTERN / MODEL / SIGNAL'}
          </p>
          <div className={`crew-gallery crew-gallery--${kind}`} data-gallery>
            {members.map((member, index) => (
              <Portrait key={member.id} member={member} index={index}
                className={`crew-gallery-person crew-gallery-person--${index}`}
                galleryItem />
            ))}
          </div>
          <p className="crew-gallery-instruction" aria-hidden="true">SCROLL TO MEET THE TEAM <span>↓</span></p>
        </div>
      </div>
    </section>
  )
}

const compositions = {
  core: CoreComposition,
  cloud: CloudComposition,
  app: AppComposition,
  operations: (props) => <GalleryComposition {...props} kind="operations" />,
  pno: (props) => <GalleryComposition {...props} kind="pno" />,
  aiml: (props) => <GalleryComposition {...props} kind="aiml" />,
}

function prepareDrawingPaths(section) {
  const drawable = [...section.querySelectorAll('.crew-art [data-draw]')]
  for (const path of drawable) {
    try {
      const length = path.getTotalLength()
      path.style.strokeDasharray = `${length}`
      path.style.strokeDashoffset = `${length}`
    } catch {
      // Point and shape artwork stays static where path measurement is unavailable.
    }
  }
  return drawable.filter((path) => !path.hasAttribute('data-network-path'))
}

function revealPerson(timeline, section, id, at, duration = .1) {
  const person = section.querySelector(`[data-member="${id}"]`)
  if (!person) return
  timeline.fromTo(person,
    { y: 28, opacity: 0, scale: .97 },
    { y: 0, opacity: 1, scale: 1, duration, ease: 'power2.out' }, at)
  const nameplate = person.querySelector('[data-nameplate]')
  if (nameplate) timeline.fromTo(nameplate,
    { y: 10, opacity: 0 },
    { y: 0, opacity: 1, duration: .07, ease: 'power2.out' }, at + duration * .45)
  const cutout = person.querySelector('.crew-cutout')
  if (cutout) timeline.fromTo(cutout,
    { y: 18, scale: .96 },
    { y: 0, scale: 1, duration: duration + .04, ease: 'power2.out' }, at + .015)
}

function timelineFor(section, kind) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.set(section.querySelectorAll('[data-member], [data-nameplate], [data-chapter-heading]'), { clearProps: 'opacity,transform,clipPath' })
    return null
  }
  const heading = section.querySelector('[data-chapter-heading]')
  const paths = prepareDrawingPaths(section)
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      invalidateOnRefresh: true,
    },
  })

  timeline.fromTo(heading,
    { y: 26, opacity: 0, clipPath: 'inset(0 0 100% 0)' },
    { y: 0, opacity: 1, clipPath: 'inset(0 0 0% 0)', duration: .13, ease: 'power2.out' }, 0)
  if (paths.length) timeline.to(paths, { strokeDashoffset: 0, duration: .22, stagger: .008, ease: 'none' }, .07)

  if (['operations', 'pno', 'aiml'].includes(kind)) {
    const items = [...section.querySelectorAll('[data-gallery-item]')]
    const labels = items.map((item) => item.querySelector('[data-nameplate]')).filter(Boolean)
    const ornaments = [...section.querySelectorAll('.crew-art [data-graphic]')]
    const ribbon = section.querySelector('.crew-art [data-graphic="ribbon"]')

    if (ornaments.length) timeline.fromTo(ornaments,
      { opacity: 0.18, scale: 0.94, rotation: -1.5 },
      { opacity: 1, scale: 1, rotation: 0, duration: 0.2, stagger: 0.035, ease: 'power2.out' }, 0.12)
    if (ribbon) timeline.fromTo(ribbon,
      { opacity: 0, y: -30, rotation: -2, transformOrigin: '50% 50%' },
      { opacity: 1, y: -12, rotation: 0, duration: 0.17, ease: 'power2.out' }, 0.16)

    const step = () => window.innerWidth < 701 ? Math.min(window.innerWidth * 0.72, 264) : Math.min(window.innerWidth * 0.265, 390)
    const state = (index, active) => {
      const distance = index - active
      const absoluteDistance = Math.abs(distance)
      return {
        xPercent: -50,
        yPercent: -50,
        x: distance * step(),
        y: kind === 'aiml' ? absoluteDistance * -17 : kind === 'operations' ? absoluteDistance * 18 : distance * 8,
        rotation: kind === 'pno' ? distance * 3.3 : kind === 'aiml' ? distance * -2.5 : 0,
        scale: absoluteDistance === 0 ? 1 : absoluteDistance === 1 ? 0.78 : 0.64,
        opacity: absoluteDistance === 0 ? 1 : absoluteDistance === 1 ? 0.68 : 0.34,
        zIndex: 20 - absoluteDistance,
      }
    }
    const first = items.map((_, index) => state(index, 0))
    timeline.fromTo(items,
      { xPercent: -50, yPercent: -50, opacity: 0, y: 18, scale: 0.93 },
      { x: (index) => first[index].x, y: (index) => first[index].y, rotation: (index) => first[index].rotation,
        scale: (index) => first[index].scale, opacity: (index) => first[index].opacity,
        zIndex: (index) => first[index].zIndex, duration: 0.16, stagger: 0.018, ease: 'power2.out' }, 0.22)
    if (labels.length) timeline.fromTo(labels,
      { y: 14, opacity: 0 },
      { y: 0, opacity: (index) => index === 0 ? 1 : 0.72, duration: 0.11, stagger: 0.018, ease: 'power2.out' }, 0.28)

    const firstChange = 0.47
    const spacing = kind === 'pno' ? 0.42 : 0.34
    for (let active = 1; active < items.length; active += 1) {
      const at = firstChange + (active - 1) * spacing
      items.forEach((item, index) => timeline.to(item, { ...state(index, active), duration: 0.16, ease: 'power2.inOut' }, at))
      labels.forEach((label, index) => timeline.to(label, { opacity: index === active ? 1 : 0.68, duration: 0.12, ease: 'power1.out' }, at + 0.025))
    }
    timeline.to({}, { duration: 0.34 }, firstChange + (items.length - 1) * spacing)
    return timeline
  }

  const stickerSelector = kind === 'core'
    ? '[data-graphic="mars"], [data-graphic="compass"], [data-graphic="film"], [data-graphic="arrow"]'
    : kind === 'cloud'
      ? '[data-graphic="left-server"], [data-graphic="right-database"], [data-graphic="dish"]'
      : '[data-graphic="pixel-cursor"], [data-graphic="app-icons"], [data-graphic="interface-components"]'
  const stickers = [...section.querySelectorAll(`.crew-art ${stickerSelector}`)]
  if (stickers.length) timeline.fromTo(stickers,
    { opacity: .3, scale: .78, rotation: -5 },
    { opacity: 1, scale: 1, rotation: 0, duration: .23, stagger: .035, ease: 'back.out(1.35)' }, .13)

  if (kind === 'core') {
    revealPerson(timeline, section, 'aditya-katare', .24, .12)
    revealPerson(timeline, section, 'aryan-khade', .275, .12)
    revealPerson(timeline, section, 'sarthak-gapate', .43, .1)
    revealPerson(timeline, section, 'ruturaj', .43, .1)
    revealPerson(timeline, section, 'mayank-anand', .55, .1)
    revealPerson(timeline, section, 'aryan-durgude', .55, .1)
  } else if (kind === 'cloud') {
    const network = [
      ['head', 'mrugesh-kulkarni', .28],
      ['left', 'prayag-lohakare', .43],
      ['right', 'pruthvi-gangapure', .56],
    ]
    network.forEach(([name, member, at]) => {
      const line = section.querySelector(`[data-network-path="${name}"]`)
      const node = section.querySelector(`[data-signal="${name}"]`)
      if (line) timeline.to(line, { strokeDashoffset: 0, duration: .11, ease: 'none' }, at)
      if (node) timeline.fromTo(node,
        { opacity: .25, scale: .5 },
        { opacity: 1, scale: 1.6, duration: .08, yoyo: true, repeat: 1, ease: 'power2.out' }, at + .06)
      revealPerson(timeline, section, member, at + .09, .1)
    })
  } else {
    const phones = [...section.querySelectorAll('[data-phone-frame]')]
    timeline.fromTo(phones,
      { scaleY: .86, opacity: .5, transformOrigin: '50% 100%' },
      { scaleY: 1, opacity: 1, duration: .18, stagger: .045, ease: 'power2.out' }, .2)
    const order = [
      ['sanskar-dhonde', .34],
      ['sara-tamboli', .47],
      ['arnav-agarwal', .57],
    ]
    order.forEach(([id, at]) => {
      const phone = section.querySelector(`[data-phone="${id}"]`)
      if (!phone) return
      timeline.fromTo(phone, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .11, ease: 'power2.out' }, at)
      const photo = phone.querySelector('[data-photo-window]')
      if (photo) timeline.fromTo(photo,
        { clipPath: 'inset(100% 0 0 0)' },
        { clipPath: 'inset(0% 0 0 0)', duration: .13, ease: 'power2.inOut' }, at + .045)
      const plate = phone.querySelector('[data-nameplate]')
      if (plate) timeline.fromTo(plate,
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: .07, ease: 'power2.out' }, at + .11)
    })
  }

  timeline.to({}, { duration: .25 }, .75)
  return timeline
}

export default function CrewExperience({ animate }) {
  const root = useRef(null)

  useLayoutEffect(() => {
    if (!animate || !root.current) return undefined
    const context = gsap.context(() => {
      const sections = [...root.current.querySelectorAll('[data-chapter]')]
      sections.forEach((section) => timelineFor(section, section.dataset.chapter))
      const refreshAfterAssets = Promise.allSettled(
        [...root.current.querySelectorAll('img')].map((image) => image.decode()),
      )
      refreshAfterAssets.then(() => requestAnimationFrame(() => ScrollTrigger.refresh()))
      document.fonts?.ready?.then(() => ScrollTrigger.refresh())
    }, root.current)
    return () => context.revert()
  }, [animate])

  return (
    <div className={`mars-crew-experience${animate ? ' is-animated' : ''}`} ref={root}>
      {crewChapters.slice(0, 6).map((chapter) => {
        const Composition = compositions[chapter.design]
        return <Composition key={chapter.id} chapter={chapter} />
      })}
    </div>
  )
}
