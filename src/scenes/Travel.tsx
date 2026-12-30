import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { random } from '../lib/model'

export interface Trip {
  zoom: number
  flight: number
  flash: number
  enter: number
}
// The wormhole is a real winding tube. The camera flies along its centre line.
const reach = 104
const line = new T.CatmullRomCurve3(
  [
    [0, 0, 0],
    [1.4, 0.6, -14],
    [-2.6, 2.6, -30],
    [-5.4, -0.8, -46],
    [0.6, -4, -61],
    [4.6, -0.6, -76],
    [1, 1, -92],
    [0, 0.4, -104],
  ].map((p) => new T.Vector3(...p)),
)
const swirl = `
uniform float turn,time;
varying float angle,along,away,crest;
void main(){
  angle=uv.y*6.283185;
  along=uv.x*${reach.toFixed(1)};
  // Five corkscrewed folds roll around the axis as the whole tunnel turns.
  crest=sin(angle*5.+along*.36-turn*5.);
  float breathe=sin(along*.21-time*1.5)*.22;
  vec4 view=modelViewMatrix*vec4(position-normal*(crest*.34+breathe),1.);
  away=-view.z;
  gl_Position=projectionMatrix*view;
}`
const wall = `
uniform float turn,time,pace;
uniform vec3 exit;
varying float angle,along,away,crest;
void main(){
  float a=angle+along*.072-turn;
  float veil=.5+.5*sin(a*3.+sin(along*.3-time)*1.1);
  float silk=sin(a*13.+sin(along*.42+time*1.3)*1.7)*.5+.5;
  float thread=pow(silk,7.)*(.35+.65*veil);
  float fine=pow(.5+.5*sin(a*31.+along*.55),16.);
  vec3 c=mix(vec3(.105,.095,.29),vec3(.46,.22,.47),veil);
  c=mix(c,vec3(.86,.43,.4),smoothstep(-.1,1.,crest)*.62);
  c+=vec3(1.,.72,.45)*thread*.42+vec3(1.,.9,.75)*fine*.2;
  // Folds shade themselves, which is what makes the depth readable.
  c*=.5+.5*smoothstep(-1.,.55,crest);
  float ring=pow(.5+.5*sin(along*.62-time*2.),26.);
  c+=vec3(1.,.78,.6)*ring*.26;
  c+=vec3(.95,.55,.4)*pace*.1*smoothstep(9.,1.,away);
  float dawn=smoothstep(16.,54.,away);
  c=mix(c,exit,dawn*dawn)+exit*dawn*.34;
  gl_FragColor=vec4(c,1.);
}`
const dust = `
attribute vec3 side,rise,forward;
attribute vec4 trait;
uniform float turn,pace,density;
varying float light;
void main(){
  float a=trait.x+turn*(1.2+trait.z);
  vec3 p=position+(side*cos(a)+rise*sin(a))*trait.y+forward*trait.w*(.16+pace*2.6);
  vec4 view=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*view;
  gl_PointSize=min(density*(9.+trait.z*20.)/max(.4,-view.z),density*7.);
  light=smoothstep(44.,10.,-view.z)*smoothstep(.3,2.,-view.z)*(1.-trait.w*.85);
}`
const spark = (round: boolean) => `
varying float light;
void main(){
  float d=${round ? '1.-smoothstep(.1,.5,length(gl_PointCoord-.5))' : '.75'};
  gl_FragColor=vec4(vec3(1.,.88,.66)*d*light,1.);
}`

export const outbound = new T.Color().setRGB(1, 0.86, 0.66)
export const homeward = new T.Color().setRGB(1, 0.75, 0.72)
let cached: ReturnType<typeof build> | undefined
function build() {
  const uniforms = {
    turn: { value: 0 },
    time: { value: 0 },
    pace: { value: 0 },
    density: { value: 1 },
    exit: { value: outbound.clone() },
  }
  const group = new T.Group()
  const tube = new T.Mesh(
    new T.TubeGeometry(line, 300, 3.3, 60),
    new T.ShaderMaterial({ side: T.BackSide, vertexShader: swirl, fragmentShader: wall, uniforms }),
  )
  group.add(tube)
  // Every mote orbits the centre line. Streaks are the same motes, stretched by speed.
  const steps = 240,
    frames = line.computeFrenetFrames(steps),
    rng = random(42)
  const motes = (count: number, ends: number[]) => {
    const g = new T.BufferGeometry(),
      data: Record<string, number[]> = { position: [], side: [], rise: [], forward: [], trait: [] }
    for (let i = 0; i < count; i++) {
      const k = Math.floor(rng() * steps),
        center = line.getPointAt(k / steps),
        radius = 0.75 + Math.sqrt(rng()) * 2,
        a = rng() * 6.283,
        z = rng()
      for (const end of ends) {
        data.position.push(...center.toArray())
        data.side.push(...frames.normals[k].toArray())
        data.rise.push(...frames.binormals[k].toArray())
        data.forward.push(...frames.tangents[k].toArray())
        data.trait.push(a, radius, z, end)
      }
    }
    for (const [name, list] of Object.entries(data))
      g.setAttribute(name, new T.Float32BufferAttribute(list, name === 'trait' ? 4 : 3))
    return g
  }
  const paint = (round: boolean) =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: dust,
      fragmentShader: spark(round),
      uniforms,
    })
  group.add(new T.Points(motes(900, [0]), paint(true)), new T.LineSegments(motes(620, [0, 1]), paint(false)))
  group.traverse((o) => (o.frustumCulled = false))
  return { group, uniforms }
}
/** Built ahead of time so the first frame of the flight never waits. */
export const wormhole = () => (cached ??= build())

const eye = new T.Vector3()
const ahead = new T.Vector3()
export function Travel({ trip, exit = outbound }: { trip: Trip; exit?: T.Color }) {
  const { group, uniforms } = useMemo(wormhole, [])
  const camera = useThree((s) => s.camera) as T.PerspectiveCamera
  const state = useMemo(() => ({ last: trip.flight, pace: 0 }), [trip])
  useFrame(({ size, gl }, dt) => {
    const step = Math.min(dt, 0.05)
    const speed = Math.max(0, trip.flight - state.last) / Math.max(dt, 0.001)
    state.last = trip.flight
    state.pace = T.MathUtils.damp(state.pace, Math.min(1, speed * 2.6), 6, step)
    uniforms.time.value += step * (0.7 + state.pace)
    uniforms.turn.value += step * (0.75 + state.pace * 1.5)
    uniforms.pace.value = state.pace
    uniforms.density.value = gl.getPixelRatio() * (size.height / 800)
    uniforms.exit.value.copy(exit)
    const u = 0.012 + trip.flight * 0.915
    line.getPointAt(u, eye)
    line.getPointAt(Math.min(1, u + 0.055), ahead)
    camera.clearViewOffset()
    camera.aspect = size.width / size.height
    camera.position.copy(eye)
    camera.up.set(0, 1, 0)
    camera.lookAt(ahead)
    // Bank into the bends rather than holding a level horizon.
    camera.rotateZ(Math.sin(trip.flight * 5.2) * 0.42)
    camera.fov = 64 + state.pace * 30
    camera.updateProjectionMatrix()
  })
  return <primitive object={group} />
}
