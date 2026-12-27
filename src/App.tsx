import { useCallback, useEffect, useRef, useState } from 'react'
import { Scene } from './components/Scene'
import { usePortfolio } from './cms/usePortfolio'
import { useRoute } from './hooks/useRoute'
import { Controls } from './components/Controls'
import { Portfolio } from './components/Portfolio'
import { RouteBar } from './components/RouteBar'
import { useJourney } from './hooks/useJourney'
function supportsWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}
export default function App() {
  const profile = usePortfolio()
  const [fallback, setFallback] = useState(() => !supportsWebGL())
  const failure = useCallback(() => setFallback(true), [])
  const { stage, trip, start, home, flash, work, initialStop } = useJourney(fallback)
  const { route, stop, go, moving } = useRoute(stage === 'paris', initialStop)
  const previous = useRef(stage)
  useEffect(() => {
    if (previous.current === stage) return
    previous.current = stage
    const selector = stage === 'studio' ? '.cta' : stage === 'paris' ? 'nav [aria-current]' : '.skip'
    document.querySelector<HTMLButtonElement>(selector)?.focus({ preventScroll: true })
  }, [stage])
  return (
    <>
      {stage === 'paris' && <div style={{ height: '580dvh' }} />}
      <main>
        <Scene
          enter={start}
          stage={stage}
          trip={trip}
          moving={moving}
          stop={stop}
          route={route}
          fallback={fallback}
          failure={failure}
        />
        <Controls stage={stage} />
        <div ref={flash} className="flash" />
        {(stage === 'studio' || stage === 'launch') && (
          <div className={stage === 'launch' ? 'veil departing' : 'veil'} />
        )}
        {(stage === 'launch' || stage === 'flight') && (
          <button className="skip tool" onClick={home}>
            Return home
          </button>
        )}
        {stage === 'paris' && (
          <>
            <RouteBar go={go} stop={stop} home={home} />
            <Portfolio data={profile} stop={stop} go={go} />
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
                  Want to know more?
                  <svg viewBox="0 0 24 24">
                    <path d="M2 12H21M14 5L21 12L14 19" />
                  </svg>
                </button>
                <button className="work-link" onClick={work}>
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
