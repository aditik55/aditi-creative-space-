import { useGLTF } from '@react-three/drei'
import { use, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as T from 'three'
import { Aditi } from '../../components/Aditi'
import { Walker } from '../../lib/gait'
import { breeze, grown } from '../../lib/garden'
import { surround } from '../../lib/pbr'
import { Silhouette } from '../../lib/silhouette'
import { shadow } from '../../lib/surface'
import { Atmosphere, type Mood } from './Atmosphere'
import { prepare } from './city'
import { Labels } from './Labels'
import { glow } from './mood'
import { arrival, frame, ground, newShot, step } from './path'
import { before, last, places } from './plan'
import { pace, type Route } from '../../hooks/useRoute'
import type { Trip } from '../Travel'

export { prepare }
const tones = {
  air: ['#ffead2', '#a97c93'],
  above: ['#fff5e0', '#b9b2dc'],
  below: ['#ffd1b2', '#a97a72'],
  sun: ['#ffe8c9', '#ffc7ad'],
}
const blend = Object.fromEntries(
  Object.entries(tones).map(([key, pair]) => [key, pair.map((c) => new T.Color(c))]),
) as Record<keyof typeof tones, T.Color[]>
/** Where the tower stands: straight down the avenue, across the river. */
const sun = { position: new T.Vector3(-22, 38, 40), target: new T.Vector3(0, 0, 16) }
const site = { position: new T.Vector3(0, 0, -40), turn: 0.24, scale: 1.75 }

const vortex = {
  vertexShader: `varying vec2 at;void main(){at=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `
uniform float open,time;
varying vec2 at;
void main(){
  float r=length(at)*2.,a=atan(at.y,at.x);
  float s=.5+.5*sin(a*3.-log(r+.06)*6.-time*3.4);
  float t=.5+.5*sin(a*7.+log(r+.06)*9.+time*2.2);
  vec3 dawn=mix(vec3(.98,.64,.68),vec3(.47,.6,.86),smoothstep(-.5,.5,at.y));
  vec3 c=mix(vec3(.3,.2,.48),vec3(.95,.5,.47),s)+vec3(1.,.8,.55)*pow(t,5.)*.35;
  c=mix(c,vec3(1.,.92,.74),smoothstep(.62,.0,r));
  float edge=open*1.6;
  gl_FragColor=vec4(mix(dawn,c,smoothstep(edge,edge-.35,r)),1.);
}`,
}
/** Lamplight around Aditi's front door. Unlit and always there, so nothing recompiles when it brightens. */
const welcome = {
  vertexShader: `varying vec2 at;void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `
uniform float glow;
varying vec2 at;
void main(){
  // Distance to the door frame, which is 1.86 wide and 2.8 high.
  vec2 d=abs(at)-vec2(.93,1.4);
  float edge=length(max(d,0.))+min(max(d.x,d.y),0.);
  float halo=edge>0.?exp(-edge*4.)*smoothstep(.62,.0,edge):exp(edge*4.);
  gl_FragColor=vec4(vec3(1.,.5,.22)*halo*glow,1.);
}`,
}
/** Hover codes for things that are not buildings. */
const herself = 99,
  doorway = 98
let softShadow: T.Object3D | undefined
type ParisProps = {
  route: Route
  stop: number
  reading: boolean
  evening: boolean
  trip: Trip
  /** False on phones and on devices that have needed to save work. */
  rich: boolean
  visit: (stop: number) => void
  /** Steps through the front door. Missing while that is already happening. */
  leave?: () => void
  ready: (place: 'paris') => void
}
export default function Paris({ route, stop, reading, evening, trip, rich, visit, leave, ready }: ParisProps) {
  const actor = useRef<T.Group>(null)
  const body = useRef<T.Group>(null)
  const lights = {
    fog: useRef<T.Fog>(null),
    sky: useRef<T.HemisphereLight>(null),
    sun: useRef<T.DirectionalLight>(null),
    fill: useRef<T.DirectionalLight>(null),
    lamp: useRef<T.PointLight>(null),
  }
  const gl = useThree((s) => s.gl)
  // Before the first compile, so that every shader is built with its reflections; and
  // before waiting for the city, because the browser still has files to fetch meanwhile.
  const city = prepare()
  useMemo(() => surround(gl), [gl])
  const { world, doors, extras } = use(city)
  const { scene } = useGLTF('/models/eiffel.glb')
  const reduced = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)'), [])
  const camera = useThree((s) => s.camera) as T.PerspectiveCamera
  const scene3 = useThree((s) => s.scene)
  const invalidate = useThree((s) => s.invalidate)
  const mood = useRef<Mood>({ evening: evening ? 1 : 0, time: 4 }).current
  const shot = useMemo(newShot, [])
  const [hovered, hover] = useState(-1)
  const [greeting, greet] = useState(0)
  const [gait, setGait] = useState<'stand' | 'walk'>('stand')
  const walker = useMemo(() => new Walker(pace, ground), [])
  const past = useRef({ cuts: -1, warm: 0 }).current
  const contact = useMemo(() => (softShadow ??= shadow(new T.Group(), [0.1, 0.05, 0], 1.7, 1.15).parent!), [])
  const outline = useMemo(() => new Silhouette(sun.position.clone().sub(sun.target)), [])
  const portal = useMemo(
    () => new T.ShaderMaterial({ ...vortex, uniforms: { open: { value: 0 }, time: { value: 0 } } }),
    [],
  )
  const halo = useMemo(
    () =>
      new T.ShaderMaterial({
        ...welcome,
        uniforms: { glow: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    [],
  )
  useEffect(
    () => () => {
      portal.dispose()
      halo.dispose()
      outline.dispose()
    },
    [portal, halo, outline],
  )
  // Compile off the main thread while the city is hidden. Drawing it straight
  // away froze the page for more than half a second.
  const [compiled, setCompiled] = useState(false)
  useEffect(() => {
    let live = true
    outline.wear(body.current!)
    outline.prepare(gl)
    gl.compileAsync(scene3, camera)
      .catch(() => {})
      .then(() => live && setCompiled(true))
    return () => {
      live = false
    }
  }, [gl, scene3, camera, outline])
  useEffect(() => {
    if (compiled) ready('paris')
  }, [compiled, ready])
  // Aditi's own door answers a click, but only while standing in front of it.
  const inviting = !!leave && stop === last && reading
  const ajar = inviting && hovered === doorway
  // A mesh that disappears never says that the pointer has left it.
  useEffect(() => {
    if (!inviting) hover((h) => (h === doorway ? -1 : h))
  }, [inviting])
  useEffect(() => invalidate(), [compiled, evening, reading, stop, ajar, invalidate])
  // The sun never moves and neither do the buildings: draw their shadows once.
  useEffect(() => {
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    return () => {
      gl.shadowMap.autoUpdate = true
      gl.shadowMap.needsUpdate = true
    }
  }, [gl])
  const iron = useMemo(() => {
    const found = new Map<T.Material, T.MeshLambertMaterial>()
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      if (o.material instanceof T.MeshStandardMaterial) {
        const old = o.material
        if (!found.has(old)) found.set(old, new T.MeshLambertMaterial({ color: old.color, emissive: '#ff7a1f', emissiveIntensity: 0 }))
        o.material = found.get(old)!
      } else if (o.material instanceof T.MeshLambertMaterial) found.set(o.material, o.material)
    })
    return [...found.values()]
  }, [scene])
  const active = hovered > 0 && (hovered !== stop || !reading)
  useEffect(() => {
    gl.domElement.style.cursor = active || ajar || hovered === herself ? 'pointer' : ''
    return () => {
      gl.domElement.style.cursor = ''
    }
  }, [active, ajar, hovered, gl])

  useFrame(({ size }, delta) => {
    if (!actor.current) return
    const still = reduced.matches,
      dt = Math.min(delta, 0.05)
    // A few extra passes catch textures that arrive after the first frame.
    if (compiled && past.warm < 3 && ++past.warm) {
      gl.shadowMap.needsUpdate = true
      // Reduced motion draws on demand. A pass left for later would leave her shadow behind at the next stop.
      invalidate()
    }
    if (!still) mood.time += dt
    breeze.value = mood.time
    // Losing the extras is a one-way street, and it happens softly.
    if (extras?.visible && !rich) {
      grown.value = still ? 0 : Math.max(0, grown.value - dt * 0.8)
      extras.visible = grown.value > 0
    }
    const goal = evening ? 1 : 0
    mood.evening = still ? goal : T.MathUtils.damp(mood.evening, goal, 2.4, dt)
    const e = mood.evening
    glow(e)
    lights.fog.current!.color.lerpColors(blend.air[0], blend.air[1], e)
    lights.sky.current!.color.lerpColors(blend.above[0], blend.above[1], e)
    lights.sky.current!.groundColor.lerpColors(blend.below[0], blend.below[1], e)
    lights.sky.current!.intensity = 1.95 - e * 0.6
    lights.sun.current!.color.lerpColors(blend.sun[0], blend.sun[1], e)
    lights.sun.current!.intensity = 2.3 - e * 1.55
    lights.fill.current!.intensity = 0.85 - e * 0.55
    iron.forEach((m, i) => (m.emissiveIntensity = e * (0.2 + i * 0.17)))

    if (past.cuts !== route.cuts) {
      past.cuts = route.cuts
      shot.fresh = true
    }
    const enter = trip.enter
    const here = step(route, enter)
    const jump = shot.fresh
    frame(camera, route, shot, { aspect: size.width / size.height, height: size.height, reading, enter, dt, still })
    shot.labels(camera, size.width, size.height)
    // A cut to another place, unlike one that ends a walk where she already is.
    const elsewhere = jump && Math.hypot(here.x - walker.x, here.z - walker.z) > 0.5
    const nearest = route.leg.length - route.s < route.s ? route.leg.to : (route.leg.from ?? route.leg.to)
    const facing = nearest ? places[nearest].turn : 0
    const heading = here.heading + (route.direction < 0 && !enter ? Math.PI : 0)
    if (still || elsewhere) walker.reset(here.x, here.z, gait === 'walk' && !still ? heading : facing)
    else {
      walker.update(here.x, here.z, heading, facing, delta, enter ? Infinity : route.direction < 0 ? route.s : route.leg.length - route.s)
      const next = walker.walking ? 'walk' : 'stand'
      if (next !== gait) setGait(next)
    }
    actor.current.position.set(here.x, 1.016 + walker.height, here.z)
    actor.current.rotation.y = walker.yaw
    // Only now, with her body in place, can her feet hold on to the ground.
    walker.solve()
    actor.current.visible = enter < 0.7
    // By day the sun draws her on the ground; by evening only the soft patch beneath her feet remains.
    actor.current.updateWorldMatrix(true, false)
    const far = camera.position.distanceToSquared(actor.current.position) > 45 * 45
    outline.draw(gl, here.x, walker.height, here.z, actor.current.visible && compiled ? 1 - e : 0, still ? 1 : far ? 20 : 2)
    contact.scale.setScalar(0.62 + e * 0.38)

    const phase = arrival(enter)
    const [lx, lz] = enter > 0.1 ? before(places[last], -2.6, 1.1) : [here.x + 1.1, here.z + 2.1]
    lights.lamp.current!.position.set(lx, enter > 0.1 ? 2.5 : 3.3, lz)
    lights.lamp.current!.intensity = Math.max(e * 15, phase.door * 7)
    for (const { stop: at, hinge } of doors) {
      const open =
        at === last && enter
          ? phase.door
          : at === stop && at !== last && shot.settled > 0.5 && reading
            ? 0.72
            : hovered === at || (at === stop && shot.settled > 0.5)
              ? at === last && ajar
                ? 0.35
                : 0.2
              : 0
      const swing = -open * 1.95
      hinge.rotation.y = still ? swing : T.MathUtils.damp(hinge.rotation.y, swing, enter ? 9 : 4.5, dt)
    }
    const warmth = ajar ? 0.36 : 0
    halo.uniforms.glow.value = still ? warmth : T.MathUtils.damp(halo.uniforms.glow.value, warmth, 6, dt)
    portal.uniforms.open.value = phase.portal
    portal.uniforms.time.value = mood.time
  })
  function point(event: ThreeEvent<PointerEvent>, target: number) {
    event.stopPropagation()
    if (event.pointerType === 'mouse') hover(target)
  }
  const home = places[last]
  const [px, pz] = before(home, -4.37)
  const [hx, hz] = before(home, 0.3),
    [dx, dz] = before(home, 0.95)
  return (
    <>
      <fog ref={lights.fog} attach="fog" args={['#ffead2', 46, 150]} />
      <hemisphereLight ref={lights.sky} args={['#fff5e0', '#ffd1b2', 1.95]} />
      <directionalLight
        ref={lights.sun}
        position={sun.position}
        target-position={sun.target}
        intensity={2.3}
        color="#ffe8c9"
        castShadow
        shadow-mapSize={size4k(gl)}
        // Fitted to the streets as the sun sees them; the near plane lies behind it, for the closest roofs.
        shadow-camera-left={-47}
        shadow-camera-right={57}
        shadow-camera-top={35.5}
        shadow-camera-bottom={-43.5}
        shadow-camera-near={-6}
        shadow-camera-far={92}
        shadow-bias={-0.00015}
        shadow-normalBias={0.03}
      />
      {/* A soft bounce, so façades that face away from the sun stay warm. */}
      <directionalLight ref={lights.fill} position={[14, 13, -30]} color="#ffe2c8" intensity={0.85} />
      <pointLight ref={lights.lamp} color="#ffb562" intensity={0} distance={11} />
      <group visible={compiled}>
        <Atmosphere mood={mood} tower={scene} site={site} />
        <primitive object={world} />
        <primitive object={scene} position={site.position} rotation={[0, site.turn, 0]} scale={site.scale} />
        <Labels hovered={active ? hovered : -1} stop={stop} shot={shot} />
        <mesh position={[px, 1.52, pz]} rotation={[0, home.turn, 0]} material={portal}>
          <planeGeometry args={[2.1, 1.88]} />
        </mesh>
        <mesh position={[hx, 1.4, hz]} rotation={[0, home.turn, 0]} material={halo}>
          <planeGeometry args={[3.2, 4.1]} />
        </mesh>
        {/* In front of the box that answers for the whole house, or it would never hear a click. */}
        {inviting && (
          <mesh
            position={[dx, 1.3, dz]}
            rotation={[0, home.turn, 0]}
            onClick={(e) => {
              e.stopPropagation()
              hover(-1)
              leave()
            }}
            onPointerOver={(e) => point(e, doorway)}
            onPointerOut={() => hover(-1)}
          >
            <planeGeometry args={[1.5, 2.6]} />
            <meshBasicMaterial colorWrite={false} depthWrite={false} />
          </mesh>
        )}
        {places.slice(1).map((p, i) => (
          <mesh
            key={p.slug}
            position={[...before(p, -p.size[1] / 2 + 0.4), 0].map((v, k, a) => [a[0], p.size[2] / 2, a[1]][k]) as T.Vector3Tuple}
            rotation={[0, p.turn, 0]}
            onClick={(e) => {
              e.stopPropagation()
              visit(i + 1)
            }}
            onPointerOver={(e) => point(e, i + 1)}
            onPointerOut={() => hover(-1)}
          >
            <boxGeometry args={[p.size[0], p.size[2], p.size[1] + 0.8]} />
            <meshBasicMaterial colorWrite={false} depthWrite={false} />
          </mesh>
        ))}
        <primitive object={outline.ground} />
        <group ref={actor}>
          <group ref={body} scale={0.64}>
            <Aditi pose={gait} greeting={greeting} walker={walker} casts={false} />
          </group>
          <primitive object={contact} position={[0, -1.016, 0]} />
          {/* A plain box answers the pointer; testing every triangle was slow. */}
          <mesh
            position={[0, 0.13, 0]}
            onClick={(e) => {
              e.stopPropagation()
              greet((n) => n + 1)
            }}
            onPointerOver={(e) => point(e, herself)}
            onPointerOut={() => hover(-1)}
          >
            <boxGeometry args={[0.9, 2.35, 0.7]} />
            <meshBasicMaterial colorWrite={false} depthWrite={false} />
          </mesh>
        </group>
      </group>
    </>
  )
}
const size4k = (gl: T.WebGLRenderer): [number, number] =>
  innerWidth < 680 || gl.capabilities.maxTextureSize < 4096 ? [2048, 2048] : [4096, 4096]
