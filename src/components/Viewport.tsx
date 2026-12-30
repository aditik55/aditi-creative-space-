import { lazy, Suspense, useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Sharpness } from './Sharpness'
import { phone, struggling } from '../lib/tier'
import { Workspace } from '../scenes/landing/Workspace'
import { Travel, homeward, outbound, wormhole, type Trip } from '../scenes/Travel'
import { placeOf, type Place, type Stage } from '../hooks/useJourney'
import type { Route } from '../hooks/useRoute'

const loadParis = () => import('../scenes/paris/Paris')
const Paris = lazy(loadParis)
export interface ViewportProps {
  stage: Stage
  trip: Trip
  route: Route
  stop: number
  evening: boolean
  reading: boolean
  visit: (stop: number) => void
  leave: () => void
  failure: () => void
  /** The device has taken the graphics context away. */
  lost: () => void
  enter: () => void
  ready: (place: Place) => void
}
// Resolve each cached GLB in the DOM renderer before the R3F root tries
// to consume it. Fetch/parse errors then reach the page recovery boundary.
function Model({ path }: { path: string }) {
  useGLTF(path)
  return null
}
function Loaded({ ready, stage, stop }: { ready?: ViewportProps['ready'] } & Pick<ViewportProps, 'stage' | 'stop'>) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [invalidate, stop])
  const place = placeOf(stage)
  useEffect(() => ready?.(place), [ready, place])
  return null
}
// Compile the tunnel while the visitor is still reading the introduction.
function Prepare() {
  const { gl, camera } = useThree()
  useEffect(() => {
    const timer = setTimeout(() => void gl.compileAsync(wormhole().group, camera).catch(() => {}), 1400)
    return () => clearTimeout(timer)
  }, [gl, camera])
  return null
}
export default function Viewport({
  stage,
  trip,
  route,
  lost,
  enter,
  ready,
  stop,
  evening,
  reading,
  visit,
  leave,
}: ViewportProps) {
  const place = placeOf(stage)
  // Start crisp, then trade pixels for smoothness only on devices that need it.
  const [sharpness, setSharpness] = useState(1)
  // Two tiers of detail. A device that falls to the simpler one stays there: nothing flickers in and out.
  const [rich, setRich] = useState(!phone)
  const adjust = (level: number) => {
    setSharpness(level)
    if (level < struggling) setRich(false)
  }
  const best = Math.min(devicePixelRatio, innerWidth < 680 ? 1.35 : 1.5)
  const dpr = Math.max(0.75, best * (0.65 + 0.35 * sharpness))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (place === 'paris') return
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
  }, [stage, place])
  return (
    <>
      <Model path="/models/aditi.glb" />
      {place === 'paris' && <Model path="/models/eiffel.glb" />}
      <Canvas
        frameloop={reduced ? 'demand' : 'always'}
        shadows="percentage"
        dpr={dpr}
        gl={{ antialias: true, alpha: false }}
        onCreated={({ gl }) =>
          gl.domElement.addEventListener('webglcontextlost', lost, { once: true })
        }
      >
        <color attach="background" args={['#ffdcad']} />

        {!reduced && (
          <Sharpness place={place} level={sharpness} change={adjust} />
        )}
        {!reduced && place === 'studio' && <Prepare />}
        <Suspense fallback={null}>
          {place === 'tunnel' ? (
            <Travel key={stage} trip={trip} exit={stage === 'homeward' ? homeward : outbound} />
          ) : place === 'studio' ? (
            <Workspace
              enter={enter}
              trip={trip}
              launch={stage === 'launch'}
              landing={stage === 'landing'}
              rich={rich}
            />
          ) : (
            <Paris
              route={route}
              trip={trip}
              rich={rich}
              stop={stop}
              evening={evening}
              reading={reading}
              visit={visit}
              leave={stage === 'paris' ? leave : undefined}
              ready={ready}
            />
          )}
          {/* Paris reports for itself, once its shaders have compiled. */}
          <Loaded stop={stop} ready={place === 'paris' ? undefined : ready} stage={stage} />
        </Suspense>
      </Canvas>
    </>
  )
}
