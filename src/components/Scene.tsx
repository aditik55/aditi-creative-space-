import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import type { Stage } from '../hooks/useJourney'
import type { ViewportProps } from './Viewport'

const Viewport = lazy(() => import('./Viewport'))
const destinations = ['river', 'cafe', 'atelier', 'hotel', 'quay']
const descriptions = [
  'Paris and the Eiffel Tower',
  'Café des Fleurs',
  'Atelier Lumière',
  'Hôtel Étoile',
  'The Seine',
]

function Still({ stage, stop }: { stage: Stage; stop: number }) {
  const studio = stage !== 'paris'
  const src = '/images/' + (studio ? 'studio' : destinations[stop])
  return (
    <picture className="scene-art">
      <source media="(max-aspect-ratio:92/100)" srcSet={src + '-phone.webp'} />
      <img
        className="still"
        src={src + '.webp'}
        alt={studio ? 'Aditi at her desk' : descriptions[stop]}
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

export function Scene({ fallback, ...props }: Omit<ViewportProps, 'ready'> & { fallback: boolean }) {
  const [loaded, mark] = useState<Stage>()
  const { stage, stop, failure } = props
  const waiting = !fallback && (stage === 'studio' || stage === 'paris') && stage !== loaded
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
            <Viewport {...props} ready={mark} />
          </Suspense>
        </Recovery>
      )}
      {(fallback || waiting) && <Still stage={stage} stop={stop} />}
      {waiting && (
        <div role="status" className="loading">
          Opening {stage === 'paris' ? 'Paris' : 'the studio'}…
        </div>
      )}
    </>
  )
}
