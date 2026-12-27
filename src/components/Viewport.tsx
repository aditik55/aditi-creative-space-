import { lazy, Suspense, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Workspace } from '../scenes/landing/Workspace'
import { Travel, type Trip } from '../scenes/Travel'
import type { Stage } from '../hooks/useJourney'
import type { Route } from '../hooks/useRoute'

const loadParis = () => import('../scenes/paris/Paris')
const Paris = lazy(loadParis)
export interface ViewportProps {
  stage: Stage
  trip: Trip
  route: Route
  moving: boolean
  stop: number
  failure: () => void
  enter: () => void
  ready: (stage: Stage) => void
}
// Resolve each cached GLB in the DOM renderer before the R3F root tries
// to consume it. Fetch/parse errors then reach the page recovery boundary.
function Model({ path }: { path: string }) {
  useGLTF(path)
  return null
}
function Loaded({ ready, stage, stop }: Pick<ViewportProps, 'ready' | 'stage' | 'stop'>) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [invalidate, stop])
  useEffect(() => ready(stage), [ready, stage])
  return null
}
export default function Viewport({
  stage,
  trip,
  route,
  moving,
  failure,
  enter,
  ready,
  stop,
}: ViewportProps) {
  useEffect(() => {
    if (stage === 'paris') return
    const timer = setTimeout(
      () => {
        void loadParis()
          .then((m) => m.prepare())
          .catch(() => {})
        useGLTF.preload('/models/eiffel.glb')
      },
      stage === 'studio' ? 900 : 0,
    )
    return () => clearTimeout(timer)
  }, [stage])
  return (
    <>
      <Model path="/models/aditi.glb" />
      {stage === 'paris' && <Model path="/models/eiffel.glb" />}
      <Canvas
        frameloop={matchMedia('(prefers-reduced-motion: reduce)').matches ? 'demand' : 'always'}
        shadows="percentage"
        dpr={[1, innerWidth < 680 ? 1.35 : 1.5]}
        gl={{ antialias: true, alpha: false }}
        onCreated={({ gl }) =>
          gl.domElement.addEventListener('webglcontextlost', failure, { once: true })
        }
      >
        <color attach="background" args={['#ffdcad']} />

        <Suspense fallback={null}>
          {stage === 'flight' ? (
            <Travel trip={trip} />
          ) : stage !== 'paris' ? (
            <Workspace enter={enter} trip={trip} launch={stage === 'launch'} />
          ) : (
            <Paris route={route} moving={moving} />
          )}
          <Loaded stop={stop} ready={ready} stage={stage} />
        </Suspense>
      </Canvas>
    </>
  )
}
