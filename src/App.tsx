import { useCallback, useEffect, useRef, useState } from 'react'
import { Scene } from './components/Scene'
import { usePortfolio } from './cms/usePortfolio'
import { useRoute } from './hooks/useRoute'
import { findStop, last, places } from './scenes/paris/plan'
import { Controls } from './components/Controls'
import { Portfolio } from './components/Portfolio'
import { RouteBar } from './components/RouteBar'
import { linkedStop, placeOf, useJourney } from './hooks/useJourney'
function supportsWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}
/** Decides between the live scenes and the still images, and comes back from the stills when it can. */
function useRecovery() {
  const [broken, setBroken] = useState(() => !supportsWebGL())
  const [late, setLate] = useState(false)
  const dropped = useRef(false),
    tries = useRef(0),
    seen = useRef(-Infinity)
  const retry = useCallback(() => {
    if (!dropped.current || tries.current >= 3) return
    dropped.current = false
    tries.current++
    setLate(true)
    setBroken(false)
  }, [])
  const failure = useCallback(() => setBroken(true), [])
  // Phones take the graphics away from pages in the background. Start afresh when the visitor returns.
  const lost = useCallback(() => {
    dropped.current = true
    setBroken(true)
    // Some only report it once the page is back in front.
    if (performance.now() - seen.current < 3000) setTimeout(retry, 600)
  }, [retry])
  useEffect(() => {
    const back = () => {
      if (document.visibilityState !== 'visible') return
      seen.current = performance.now()
      retry()
    }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [retry])
  const delayed = useCallback(() => setLate(true), [])
  const arrived = useCallback(() => setLate(false), [])
  return { broken, late, failure, lost, delayed, arrived }
}
export default function App() {
  const profile = usePortfolio()
  const { broken, late, failure, lost, delayed, arrived } = useRecovery()
  // Still images stand in while 3D is broken, and also while it is slow to arrive.
  const fallback = broken || late
  const { stage, trip, start, home, flash, enter, leave, ready, visited, initialStop } = useJourney(fallback)
  const { route, stop, go, moving } = useRoute({
    enabled: placeOf(stage) === 'paris',
    locked: stage === 'entering',
    initialStop,
    stills: fallback,
    flash,
  })
  // Closing a panel means "let me look around", so scrolling on leaves it shut.
  // Choosing somewhere by name or by building opens it again.
  const [open, setOpen] = useState(true)
  const visit = useCallback(
    (to: number) => {
      setOpen(true)
      go(to)
    },
    [go],
  )
  // Keep the address in step with the walk, and let Back and Forward steer it.
  useEffect(() => {
    if (stage !== 'studio' && stage !== 'paris') return
    const linked = linkedStop() >= 0
    if (stage === 'studio') {
      if (linked) history.pushState(null, '', location.pathname + location.search)
      return
    }
    if (linkedStop() === stop) return
    const hash = '#' + places[stop].slug
    if (linked) history.replaceState(null, '', hash)
    else history.pushState(null, '', hash)
  }, [stage, stop])
  const steer = useRef(() => {})
  steer.current = () => {
    const to = linkedStop()
    if (to < 0) home()
    else if (stage === 'paris') visit(to)
    else enter(to)
  }
  useEffect(() => {
    history.scrollRestoration = 'manual'
    const travel = () => steer.current()
    window.addEventListener('popstate', travel)
    return () => window.removeEventListener('popstate', travel)
  }, [])
  const [evening, setEvening] = useState(false)
  const previous = useRef(stage)
  useEffect(() => {
    if (previous.current === stage) return
    previous.current = stage
    const selector = stage === 'studio' ? '.cta' : stage === 'paris' ? 'nav [aria-current]' : '.skip'
    document.querySelector<HTMLButtonElement>(selector)?.focus({ preventScroll: true })
  }, [stage])
  return (
    <>
      {placeOf(stage) === 'paris' && <div style={{ height: last * 85 + 100 + 'dvh' }} />}
      <main>
        <Scene
          enter={start}
          stage={stage}
          trip={trip}
          stop={stop}
          route={route}
          evening={evening}
          reading={!moving && (open || stop === last)}
          visit={visit}
          leave={leave}
          broken={broken}
          late={late}
          failure={failure}
          lost={lost}
          delayed={delayed}
          arrived={arrived}
          ready={ready}
        />
        <Controls
          stage={stage}
          evening={evening}
          toggleEvening={fallback ? undefined : () => setEvening(!evening)}
        />
        <div ref={flash} className="flash" />
        {(stage === 'studio' || stage === 'launch') && (
          <div className={stage === 'launch' ? 'veil departing' : visited ? 'veil returning' : 'veil'} />
        )}
        {stage !== 'studio' && stage !== 'paris' && stage !== 'landing' && (
          <button className="skip tool" onClick={home}>
            Return home
          </button>
        )}
        {stage === 'paris' && (
          <>
            <h1 className="sr-only">{profile.name}</h1>
            <p role="status" className="sr-only">
              {moving ? 'Walking to ' + places[stop].nav : places[stop].nav}
            </p>
            <RouteBar go={visit} stop={stop} home={home} />
            <Portfolio
              data={profile}
              stop={stop}
              open={open}
              moving={moving}
              go={visit}
              setOpen={setOpen}
              leave={leave}
            />
          </>
        )}
        {stage === 'studio' && (
          <>
            <header>
              <div className="logo">
                {profile.name.split(' ')[0]}
                <svg viewBox="0 0 32 32">
                  <path d="M13 28 Q-3 9 6 5 Q12 2 15 13 Q22 -1 28 6 Q34 13 13 28Z" />
                </svg>
              </div>
            </header>
            <section className="intro">
              <h1>
                Hey, I’m
                <br />
                <em>
                  {profile.name}!
                  <svg viewBox="0 0 50 55">
                    <path d="M6 25L14 3M21 34L43 17M26 49L46 48" />
                  </svg>
                </em>
              </h1>
              <p className="welcome">{profile.welcome}</p>
              <p>{profile.introduction}</p>
              <div className="actions">
                <button className="cta" onClick={start}>
                  {visited ? 'Walk with me again' : 'Want to know more?'}
                  <svg viewBox="0 0 24 24">
                    <path d="M2 12H21M14 5L21 12L14 19" />
                  </svg>
                </button>
                <button className="work-link" onClick={() => enter(findStop('design'))}>
                  View my work
                  <svg viewBox="0 0 24 24">
                    <path d="M5 19L19 5M6 5H19V18" />
                  </svg>
                </button>
              </div>
            </section>
          </>
        )}
      </main>
    </>
  )
}
