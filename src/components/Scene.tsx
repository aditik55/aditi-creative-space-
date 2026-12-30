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

export function Scene({ fallback, ...props }: ViewportProps & { fallback: boolean }) {
  const [loaded, mark] = useState<Place>()
  const { stage, stop, failure } = props
  const { ready } = props
  const place = placeOf(stage)
  const waiting = !fallback && place !== 'tunnel' && place !== loaded
  const drawn = useCallback(
    (place: Place) => {
      mark(place)
      ready(place)
    },
    [ready],
  )
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(failure, 12000)
    return () => clearTimeout(timer)
  }, [waiting, failure])
  return (
    <>
      {!fallback && (
        <Recovery onFailure={failure}>
          <Suspense fallback={null}>
            <Viewport {...props} ready={drawn} />
          </Suspense>
        </Recovery>
      )}
      {(fallback || waiting) && <Still stage={stage} stop={stop} />}
      {waiting && (
        <div role="status" className="loading">
          Opening {place === 'paris' ? 'Paris' : 'the studio'}…
        </div>
      )}
    </>
  )
}
