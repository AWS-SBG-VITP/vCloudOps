import { Suspense, useEffect, useRef, useState } from 'react'
import { Socials } from './SpaceHud'

const startsWithList = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(navigator.connection?.saveData)

export default function Surface({ world, takeoff, ready, setCovered }) {
  const { Content, Tour, loadTour } = world
  // Worlds with a 3D tour open it first. The normal page below is its "Skip 3D" list.
  const [tour, setTour] = useState(() => Boolean(Tour) && !startsWithList())
  const [note, setNote] = useState('')
  const details = useRef(null)
  const jump = useRef(false)
  const showTour = tour && ready

  useEffect(() => {
    if (tour) loadTour().catch(() => {})
  }, [tour, loadTour])

  useEffect(() => {
    setCovered(showTour)
    return () => setCovered(false)
  }, [showTour, setCovered])

  const openDetails = () => {
    details.current.focus({ preventScroll: true })
    details.current.scrollIntoView()
  }
  const showList = (why = '') => {
    jump.current = true
    setNote(why)
    setTour(false)
  }
  useEffect(() => {
    if (tour || !jump.current) return
    jump.current = false
    openDetails()
  }, [tour])

  return (
    <main className="surface" data-station={world.station} inert={!ready}>
      <header>
        <strong>
          AWS <b>SBG</b> × VIT <span>/ {world.planet}</span>
        </strong>
        <div className="surface-actions">
          {Tour && (
            <button className="takeoff" onClick={() => (tour ? showList() : setTour(true))}>
              {tour ? 'Skip 3D' : '3D campus'}
            </button>
          )}
          <button className="takeoff" onClick={takeoff}>
            {world.station ? 'Undock' : 'Take off'} ↗
          </button>
        </div>
      </header>
      <section className="vista">
        {world.station && (
          <div className="station-view" aria-hidden="true">
            <span className="globe" data-rings={!!world.rings}>
              <span className="backup-globe" style={{ '--map': 'url(' + world.texture + ')' }} />
            </span>
          </div>
        )}
        <img className="ridge" src={world.horizon} alt="" />
        <div className="arrival">
          <div className="caption">
            {world.planet} / {world.station || world.id}
          </div>
          <h1 tabIndex={-1}>{world.title}</h1>
          <p>{world.intro}</p>
        </div>
        {!tour && (
          <button onClick={openDetails}>
            Explore {world.id === 'home' ? 'pillars' : world.id === 'about' ? 'our mission' : world.id} ↓
          </button>
        )}
      </section>
      {showTour && (
        <Suspense fallback={null}>
          <Tour onList={showList} />
        </Suspense>
      )}
      {!tour && (
        <div id="details" ref={details} tabIndex={-1}>
          {note && (
            <p className="surface-note" role="status">
              {note}
            </p>
          )}
          <Suspense fallback={<p role="status">Loading {world.id}…</p>}>
            <Content world={world} />
          </Suspense>
          <footer>
            <a href="mailto:vcloudops@vit.edu">vcloudops@vit.edu</a>
            <Socials />
          </footer>
        </div>
      )}
    </main>
  )
}
