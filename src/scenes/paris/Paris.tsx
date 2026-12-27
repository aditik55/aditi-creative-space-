import { useGLTF } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import * as T from 'three'
import { Aditi } from '../../components/Aditi'
import { texture } from '../../lib/surface'
import { city } from './city'

import { frame } from './path'
import type { Route } from '../../hooks/useRoute'
const sky = texture(4, 512, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, '#72bce6')
  g.addColorStop(0.4, '#ffdfb9')
  g.addColorStop(1, '#ffcc96')
  c.fillStyle = g
  c.fillRect(0, 0, 4, 512)
})
let cached: T.Group
export function prepare() {
  return (cached ??= city())
}
export default function Paris({ route, moving }: { route: Route; moving: boolean }) {
  const actor = useRef<T.Group>(null)
  const world = useMemo(prepare, [])
  const { scene } = useGLTF('/models/eiffel.glb')
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)'), [])
  const camera = useThree((s) => s.camera) as T.PerspectiveCamera
  useFrame(({ size }, dt) => {
    if (!actor.current) return
    frame(camera, route.progress, size.width / size.height, actor.current.position)
    const angle = moving ? route.direction * 1.4 : route.progress > 3.5 ? 0.58 : 0
    actor.current.rotation.y = reduced.matches
      ? angle
      : T.MathUtils.damp(actor.current.rotation.y, angle, 11, dt)
  })
  return (
    <>
      <primitive attach="background" object={sky} />
      <fog attach="fog" args={['#ffead2', 24, 77]} />
      <hemisphereLight args={['#fff5e0', '#ffd1b2', 1.83]} />
      <directionalLight
        position={[-10, 16, 9]}
        intensity={2.3}
        color="#ffe8c9"
        castShadow
        shadow-mapSize={[1792, 1792]}
        shadow-camera-left={-23}
        shadow-camera-right={23}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.0003}
        shadow-normalBias={0.026}
      />
      <primitive object={world} />
      <primitive object={scene} position={[0, 0, -28]} rotation={[0, 0.24, 0]} />
      <group ref={actor} scale={0.64}>
        <Aditi pose={moving ? 'walk' : 'stand'} />
      </group>
    </>
  )
}
