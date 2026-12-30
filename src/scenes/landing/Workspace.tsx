import { useMemo, useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { studio } from './studio'
import { Aditi } from '../../components/Aditi'
import * as T from 'three'
import { surround } from '../../lib/pbr'
import type { Trip } from '../Travel'
let cached: T.Group
const endPoint = new T.Vector3(-0.34, 0.907, 0.88)
export function Workspace({ trip, launch, landing, enter }: { trip: Trip; launch: boolean; landing: boolean; enter: () => void }) {
  const room = useMemo(() => (cached ??= studio()), [])
  const portal = useMemo(
    () =>
      room.children.find((o) => o instanceof T.Mesh && o.material.name === 'Portal') as T.Mesh<
        T.BufferGeometry,
        T.MeshBasicMaterial
      >,
    [room],
  )
  const { size, camera, gl } = useThree()
  useMemo(() => surround(gl), [gl])
  const hover = useRef(false)
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)'), [])
  function highlight(on: boolean) {
    hover.current = on
    gl.domElement.style.cursor = on ? 'pointer' : ''
  }
  useEffect(() => {
    gl.domElement.style.cursor = ''
    return () => {
      gl.domElement.style.cursor = ''
    }
  }, [launch, gl])
  const tick = useRef(0)
  useEffect(() => {
    if (reduced.matches) return
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    return () => {
      gl.shadowMap.autoUpdate = true
      gl.shadowMap.needsUpdate = true
    }
  }, [gl, reduced])
  useFrame(({ pointer }) => {
    if (++tick.current % 3 === 0) gl.shadowMap.needsUpdate = true
    const cam = camera as T.PerspectiveCamera
    const aspect = size.width / size.height,
      small = aspect < 0.92
    const z = trip.zoom
    const wave = landing ? z : launch ? Math.min(1, z * 9 + 0.15) : hover.current ? 0.05 : 0
    portal.material.color.setScalar(1 + wave * 7)
    const parallax = reduced.matches ? 0 : 1
    cam.aspect = aspect
    cam.position
      .set(0.14 + parallax * pointer.x * 0.11, 1.99 + parallax * pointer.y * 0.077, 5.8)
      .lerp(endPoint, z)
    cam.lookAt(-0.56 * z, 0.849 - 0.026 * z, 0.418 * z)
    cam.fov = small
      ? (2 * Math.atan(Math.max(1.775, aspect * 2.46) / 5.8 / aspect) * 180) / Math.PI
      : (2 * Math.atan(Math.max(1.82, 2.95 / aspect) / 5.8) * 180) / Math.PI
    cam.setViewOffset(
      size.width,
      size.height,
      -size.width * (1 - z) * (small ? -0.137 : 0.106),
      size.height * (1 - z) * (small ? 0.183 : -Math.max(0, 1.72 - aspect) * 0.22),
      size.width,
      size.height,
    )
    cam.updateProjectionMatrix()
  })
  return (
    <>
      <hemisphereLight args={['#fff4df', '#ffc391', 1.74]} />
      <directionalLight
        position={[-3, 5, 3]}
        color="#ffedcf"
        intensity={2.42}
        castShadow
        shadow-mapSize={[1536, 1536]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-normalBias={0.012}
        shadow-bias={-0.0002}
        shadow-radius={5}
      />
      <directionalLight position={[-2, 3, -3]} color="#ffd3a1" intensity={2.4} />
      {/* Always present: adding a light later recompiles every material mid-click. */}
      <pointLight position={[-0.47, 0.85, 0.87]} color="#ffd5a6" intensity={launch ? 2.7 : 0} distance={3} />
      <primitive object={room} />
      {!launch && !landing && (
        <mesh
          position={[-0.561, 0.831, 0.413]}
          rotation={[-0.08, 0.37, 0]}
          onClick={enter}
          onPointerOver={() => highlight(true)}
          onPointerOut={() => highlight(false)}
        >
          <planeGeometry args={[1.349, 0.813]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
      )}
      {/* Larger here than in the city, and low enough to sit behind the desk. */}
      <group position={[0.93, -1.13, -0.3]} scale={1.43}>
        <Aditi pose={launch ? 'monitor' : 'sit'} />
      </group>
    </>
  )
}
