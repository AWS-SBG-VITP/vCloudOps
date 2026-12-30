import { useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { startRocketEntrance } from './rocketMotion'
import { landerArt, rocketImages } from './rocketArt'
import { crewChapters } from './crewChapters'
import basinRidge from './assets/basin-ridge.webp'
import basinFoothills from './assets/basin-foothills.webp'
import basinGround from './assets/basin-ground.webp'
import './mars.css'

const [core] = crewChapters

function Rocket({ onAssetError }) {
  const { hull, opening, door, railing, lamp, contactShadows } = landerArt

  return (
    <div className="mars-launch-site" aria-hidden="true">
      <img className="ridge mars-launch-ridge" src={basinRidge} alt="" data-terrain
        fetchPriority="high" onError={onAssetError} />
      <img className="mars-midground" src={basinFoothills} alt="" data-scene="midground" data-terrain
        onError={onAssetError} />
      <div className="mars-site-camera" data-scene="site-camera">
        <img className="mars-ground" src={basinGround} alt="" data-scene="ground" data-terrain
          onError={onAssetError} />
        <div className="mars-rocket" data-scene="rocket">
          <span className="mars-hull-shadow" />
          {contactShadows.map((shadow) => (
            <span className="mars-contact-shadow" key={shadow.left} style={shadow} />
          ))}
          <div className="mars-aperture" style={opening}>
            <img src={rocketImages.interior} alt="" onError={onAssetError} />
          </div>
          <img className="mars-sprite mars-hull" style={hull} src={rocketImages.hull} alt=""
            fetchPriority="high" onError={onAssetError} />
          <span className="mars-airlock-light" style={lamp} data-scene="indicator" />
          <div className="mars-hinge-space">
            <div className="mars-door" style={door} data-scene="door">
              <img className="mars-door-face" src={rocketImages.doorFront} alt="" onError={onAssetError} />
              <img className="mars-door-face mars-door-back" src={rocketImages.doorBack} alt=""
                onError={onAssetError} />
            </div>
          </div>
          <img className="mars-sprite mars-railing" style={railing} src={rocketImages.railing} alt=""
            onError={onAssetError} />
        </div>
      </div>
    </div>
  )
}

function CoreEntry({ cinematic }) {
  return (
    <section className="mars-core" id={core.id} aria-labelledby="mars-core-title">
      <h2 id={cinematic ? 'mars-core-title' : 'details'} tabIndex={-1}>
        {cinematic ? core.title : <span id="mars-core-title">{core.title}</span>}
      </h2>
    </section>
  )
}

export default function MarsCrew({ vista, footer, ready }) {
  const reduced = useReducedMotion()
  const [assetFailed, setAssetFailed] = useState(false)
  const cinematic = !assetFailed && !reduced
  const crew = useRef(null)
  const track = useRef(null)
  const stage = useRef(null)

  useLayoutEffect(() => {
    if (!cinematic || !ready) return
    const view = stage.current
    const terrain = [...view.querySelectorAll('[data-terrain]')]
    let cancelled = false
    let stop

    Promise.all(terrain.map((image) => image.decode())).then(() => {
      if (!cancelled) stop = startRocketEntrance(crew.current, track.current, view)
    }, () => {
      if (!cancelled) setAssetFailed(true)
    })

    return () => {
      cancelled = true
      stop?.()
    }
  }, [cinematic, ready])

  return (
    <div className="mars-crew" data-cinematic={cinematic} ref={crew}>
      <div className="mars-journey">
        {cinematic && (
          <div className="mars-cabin" aria-hidden="true">
            <div className="mars-cabin-window" data-scene="cabin">
              <img src={rocketImages.interior} alt="" data-scene="cabin-image" />
            </div>
          </div>
        )}
        <div className="mars-track" ref={track}>
          <div className="mars-stage" ref={stage} key={cinematic ? 'cinematic' : 'still'}>
            <div className="mars-exterior" data-scene="exterior">
              {vista}
              {cinematic && <Rocket onAssetError={() => setAssetFailed(true)} />}
            </div>
          </div>
          {cinematic && (
            <div id="details" className="mars-approach-anchor" tabIndex={-1} aria-label="Rocket approach" />
          )}
        </div>
        <CoreEntry cinematic={cinematic} />
      </div>
      <div className="mars-footer">{footer}</div>
    </div>
  )
}
