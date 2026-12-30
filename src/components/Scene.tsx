import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import { placeOf, type Place, type Stage } from '../hooks/useJourney'
import type { ViewportProps } from './Viewport'
import { places } from '../scenes/paris/plan'

const Viewport = lazy(() => import('./Viewport'))

function Still({ stage, stop }: { stage: Stage; stop: number }) {
  const studio = placeOf(stage) !== 'paris'
  const src = '/images/' + (studio ? 'studio' : 'city/' + places[stop].slug)
  return (
    <picture className="scene-art">
      <source media="(max-aspect-ratio:92/100)" srcSet={src + '-phone.webp'} />
      <img
        className="still"
        src={src + '.webp'}
        alt={studio ? 'Aditi at her desk' : stop ? places[stop].name : 'Aditi’s neighbourhood in Paris'}
        onError={(event) => {
          event.currentTarget.hidden = true
        }}
        onLoad={(event) => {
          event.currentTarget.hidden = false
        }}
      />
    </picture>
  )
}

class Recovery extends Component<{ children: ReactNode; onFailure: () => void }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  componentDidCatch() {
    this.props.onFailure()
  }
  render() {
    return this.state.error ? null : this.props.children
  }
}

interface SceneProps extends ViewportProps {
  /** 3D is not available. */
  broken: boolean
  /** 3D is still on its way, and still images are in use until it arrives. */
  late: boolean
  delayed: () => void
  arrived: () => void
}
export function Scene({ broken, late, delayed, arrived, ...props }: SceneProps) {
  const [loaded, mark] = useState<Place>()
  const { stage, stop, failure } = props
  const { ready } = props
  const place = placeOf(stage)
  const waiting = !broken && place !== 'tunnel' && place !== loaded
  const drawn = useCallback(
    (place: Place) => {
      mark(place)
      arrived()
      ready(place)
    },
    [ready, arrived],
  )
  useEffect(() => {
    if (broken) mark(undefined)
  }, [broken])
  // Slow connections keep loading behind the still images instead of giving up on 3D.
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(delayed, 12000)
    return () => clearTimeout(timer)
  }, [waiting, delayed])
  return (
    <>
      {!broken && (
        <Recovery onFailure={failure}>
          <Suspense fallback={null}>
            <Viewport {...props} ready={drawn} />
          </Suspense>
        </Recovery>
      )}
      {(broken || waiting) && <Still stage={stage} stop={stop} />}
      {waiting && !late && (
        <div role="status" className="loading">
          Opening {place === 'paris' ? 'Paris' : 'the studio'}…
        </div>
      )}
    </>
  )
}
