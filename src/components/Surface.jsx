import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Socials } from './SpaceHud'
import { opensWithTour } from '../data/worlds'

export default function Surface({ world, takeoff, phase, onArrived, setCovered, setLaunch }) {
  const { Content, loadTour } = world
  // Worlds with a 3D tour show only the tour, from the first moment of the landing.
  // The normal page is its backup: data saver, or 3D that cannot run.
  const [tour, setTour] = useState(() => opensWithTour(world))
  const [Tour, setTourView] = useState(null) // the tour itself, once its code has arrived
  const [list, setList] = useState(false) // the all events page is open over the tour
  const [note, setNote] = useState('')
  const details = useRef(null)
  const jump = useRef(false)
  const ready = phase === 'LANDED'
  const showTour = tour && phase !== 'TAKEOFF'

  useEffect(() => {
    setCovered(showTour && ready)
    return () => setCovered(false)
  }, [showTour, ready, setCovered])

  const openDetails = () => {
    details.current.focus({ preventScroll: true })
    details.current.scrollIntoView()
  }
  const showBackup = useCallback((why) => {
    jump.current = true
    setNote(why)
    setList(false)
    setTour(false)
  }, [])
  // not React.lazy: that would hold the tour back for 0.3 s, and the film must start at the click
  useEffect(() => {
    if (!tour) return
    let here = true
    loadTour().then(
      (code) => here && setTourView(() => code.default),
      () => here && showBackup('The 3D campus could not load, so here is the event list.'),
    )
    return () => {
      here = false
    }
  }, [tour, loadTour, showBackup])
  useEffect(() => {
    if (tour || !ready || !jump.current) return
    jump.current = false
    openDetails()
  }, [tour, ready])

  return (
    <main className="surface" data-station={world.station} data-tour={tour || undefined} inert={!ready}>
      <header>
        <strong>
          AWS <b>SBG</b> × VIT <span>/ {world.planet}</span>
        </strong>
        <div className="surface-actions">
          {loadTour && !tour && (
            <button className="takeoff" onClick={() => setTour(true)}>
              3D campus
            </button>
          )}
          {tour && (
            <button className="takeoff all-events" onClick={() => setList(true)}>
              All events
            </button>
          )}
          <button className="takeoff" onClick={takeoff}>
            {world.station ? 'Undock' : 'Take off'} ↗
          </button>
        </div>
      </header>
      {tour ? (
        <h1 className="sr-only" tabIndex={-1}>
          {world.title}
        </h1>
      ) : (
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
          <button onClick={openDetails}>
            Explore {world.id === 'home' ? 'pillars' : world.id === 'about' ? 'our mission' : world.id} ↓
          </button>
        </section>
      )}
      {showTour && Tour && (
        <Tour
          landing={!ready}
          list={list}
          onList={setList}
          onArrived={onArrived}
          onFail={showBackup}
          setLaunch={setLaunch}
        />
      )}
      {tour && ready && !Tour && (
        <p className="surface-note surface-wait" role="status">
          Starting the landing…
        </p>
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
