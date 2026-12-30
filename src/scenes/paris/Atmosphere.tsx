import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as T from 'three'
import { box, cyl, fuse, group, oval, random, rod } from '../../lib/model'
import { knead, wave, waves } from '../../lib/displace'
import { matte } from './mood'
import { lamps } from './plan'

// Lamps close enough to the water to leave a reflection.
const lampPosts = lamps.filter(([, z]) => z < -4).map(([x]) => x)
export type Mood = { evening: number; time: number }

const cover = `
varying vec2 at;
void main(){at=uv;gl_Position=vec4(position.xy,1.,1.);}`
const heavens = `
uniform float evening,time,ratio;
varying vec2 at;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){
  float y=at.y;
  vec3 day=mix(vec3(1.,.8,.588),vec3(1.,.875,.725),smoothstep(0.,.6,y));
  day=mix(day,vec3(.447,.737,.902),smoothstep(.6,1.,y));
  vec3 dusk=mix(vec3(.96,.6,.46),vec3(.72,.43,.55),smoothstep(.3,.62,y));
  dusk=mix(dusk,vec3(.14,.16,.38),smoothstep(.55,1.,y));
  vec3 c=mix(day,dusk,evening);
  vec2 grid=vec2(at.x*ratio,y)*46.;
  vec2 cell=floor(grid);
  float seed=hash(cell);
  vec2 spot=fract(grid)-.5-(vec2(hash(cell+7.),hash(cell+13.))-.5)*.7;
  float star=smoothstep(.09,.0,length(spot))*step(.82,seed);
  star*=.6+.4*sin(time*1.7+seed*90.);
  c+=star*evening*smoothstep(.6,.86,y)*vec3(1.,.93,.78);
  gl_FragColor=vec4(c,1.);
}`

const swell = `
uniform float time;
varying vec3 world,shape;${waves}
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  shape=waves(w.xz,time);
  // The river lies still against both quay walls.
  w.y+=shape.z*smoothstep(0.,1.2,min(-5.5-w.z,w.z+20.5));
  world=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const river = `
uniform float evening,time;
uniform float lamps[${lampPosts.length}];
varying vec3 world,shape;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
  vec2 p=world.xz;
  float far=distance(world,cameraPosition);
  float drift=noise(p*vec2(.22,.62)+vec2(-time*.11,time*.05));
  float ripple=noise(p*vec2(.9,3.4)+vec2(-time*.34,time*.12)+drift*2.);
  vec3 day=mix(vec3(.2,.55,.61),vec3(.44,.76,.74),drift*.7+ripple*.3);
  vec3 dusk=mix(vec3(.13,.17,.36),vec3(.56,.37,.5),drift*.65+ripple*.25);
  vec3 c=mix(day,dusk,evening);
  // Slopes that face the sun are lit; the far side of each wave is deeper.
  vec3 up=normalize(vec3(-shape.x,1.,-shape.y));
  float lit=dot(up,vec3(-.37,.64,.67))-.64;
  c*=1.+lit*mix(2.6,1.5,evening)*(1.-smoothstep(30.,80.,far));
  // Thin painterly glints fade with distance instead of turning to noise.
  float glint=smoothstep(.7,.8,noise(p*vec2(1.15,7.)+vec2(-time*.5,ripple*1.4)));
  c=mix(c,mix(vec3(1.,.95,.79),vec3(1.,.72,.5),evening),glint*.62*(1.-smoothstep(22.,58.,far)));
  float streak=0.;
  for(int i=0;i<${lampPosts.length};i++){
    float d=p.x-lamps[i]+(ripple-.5)*1.5;
    streak+=exp(-d*d*2.6);
  }
  c+=vec3(1.,.62,.24)*streak*evening*(.25+.55*ripple)*smoothstep(-19.,-7.,p.y);
  // Contact shade along both quay walls.
  float shore=min(-5.5-p.y,p.y+20.5);
  c*=mix(.66,1.,smoothstep(0.,1.5,shore));
  c=mix(c,mix(vec3(1.,.92,.82),vec3(.62,.44,.55),evening),smoothstep(46.,150.,far)*.85);
  gl_FragColor=vec4(c,1.);
}`

// Soft round lights. Size follows distance and the clamp keeps phones tidy.
const sparkVertex = `
attribute vec2 kind;
uniform float evening,time,density;
varying float power;
void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  // Sit just in front of the iron or lantern that carries the light.
  v.z+=.55;
  gl_Position=projectionMatrix*v;
  float twinkle=pow(.5+.5*sin(time*(2.3+kind.y*4.)+kind.y*170.),5.);
  power=evening*mix(.3+1.5*twinkle,.6,kind.x);
  gl_PointSize=min(density*mix(560.,1500.,kind.x)/-v.z,density*mix(16.,190.,kind.x));
}`
const sparkFragment = `
varying float power;
void main(){
  float d=1.-smoothstep(0.,.5,length(gl_PointCoord-.5));
  gl_FragColor=vec4(vec3(1.,.76,.4)*d*d*power,1.);
}`

function boatModel() {
  const boat = new T.Group()
  box(boat, '#fff0d2', [0, 0.18, 0], [6.4, 0.46, 1.7], 0.16)
  box(boat, '#c64c29', [0, 0.05, 0], [6.46, 0.12, 1.76], 0.05)
  box(boat, '#31546b', [-0.35, 0.64, 0], [4.1, 0.5, 1.24], 0.1)
  box(boat, '#fff0d2', [-0.35, 0.93, 0], [4.4, 0.09, 1.44], 0.04)
  for (let i = 0; i < 7; i++) box(boat, '#fff0d2', [-2.3 + i * 0.65, 0.64, 0], [0.06, 0.52, 1.28])
  for (const x of [2.1, 2.6]) box(boat, '#a94838', [x, 0.5, 0], [0.24, 0.18, 1.05], 0.05)
  rod(boat, '#805232', [-3, 0.3, 0], [-3.1, 1.15, 0], 0.025)
  for (const [i, c] of ['#31549b', '#fff0d2', '#d2472f'].entries()) box(boat, c, [-3.22 - i * 0.15, 1, 0], [0.15, 0.28, 0.02])
  return fuse(boat, matte)
}
function balloonModel() {
  const balloon = new T.Group()
  for (let j = 0; j < 12; j++) {
    const lobe = group(balloon, [0, 0, 0], [0, (j * Math.PI) / 6, 0])
    oval(lobe, j % 2 ? '#e86033' : '#fff0c5', [0, 0, 0.66], [0.444, 1.52, 0.727], [0.13, 0, 0])
    if (j % 3 === 0) rod(lobe, '#805232', [0, -1.23, 0.451], [0, -2.08, 0.236], 0.021)
  }
  cyl(balloon, '#e69c4f', [0, -2.22, 0], 0.342, 0.43, 0.261)
  return fuse(balloon, matte)
}
// Clouds ring the whole neighbourhood, since visitors now look every way.
function cloudModel(material: T.Material) {
  const sky = new T.Group(),
    rng = random(83),
    puffs = [1, 2, 3, 4, 5].map((seed) => knead(new T.SphereGeometry(1, 18, 11), 0.34, seed, 3.4))
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * Math.PI * 2 + rng() * 0.2,
      y = 21 + rng() * 24
    const cloud = group(sky, [Math.sin(a) * 92, y, 6 - Math.cos(a) * 92], [0, -a, 0])
    for (let j = 0; j < 6; j++) oval(cloud, material, [(j - 2.5) * 2.7, rng() * 0.8, 0], [4.3, 1.3 + rng() * 2.7, 2.4], undefined, 16).geometry = puffs[(i + j) % puffs.length]
  }
  return fuse(sky, matte)
}
function pigeonModel() {
  const body = new T.Group()
  oval(body, '#8f9db1', [0, 0.17, 0], [0.12, 0.1, 0.19], [0.24, 0, 0])
  oval(body, '#6d7c94', [0, 0.19, -0.05], [0.13, 0.07, 0.17], [0.2, 0, 0])
  box(body, '#59677f', [0, 0.17, -0.24], [0.1, 0.025, 0.16], 0, [0.15, 0, 0])
  for (const x of [-0.045, 0.045]) rod(body, '#d8694a', [x, 0, 0.02], [x, 0.1, 0.01], 0.011)
  const neck = new T.Group()
  oval(neck, '#5f8f88', [0, 0.05, 0.02], [0.06, 0.1, 0.06])
  oval(neck, '#8f9db1', [0, 0.14, 0.05], [0.063, 0.063, 0.068])
  oval(neck, '#efa13f', [0, 0.13, 0.12], [0.016, 0.014, 0.04])
  for (const x of [-0.05, 0.05]) oval(neck, '#2b2027', [x, 0.155, 0.075], [0.014, 0.015, 0.014])
  return [fuse(body, matte), fuse(neck, matte)] as const
}
// Built once and kept: every visit shares the same models.
function models() {
  const cloudPaint = new T.MeshBasicMaterial({ color: '#fff8e7', toneMapped: false, fog: false })
  const [body, neck] = pigeonModel()
  return { cloudPaint, clouds: cloudModel(cloudPaint), boat: boatModel(), balloon: balloonModel(), body, neck }
}
let kept: ReturnType<typeof models> | undefined
const flock: [number, number, number, number][] = [
  [-2.7, 13.2, 0.7, 1],
  [-2.1, 12.6, -2.2, 1.1],
  [3.1, 18.9, 1.5, 1],
  [19.6, 14.2, -0.5, 1.05],
  [-24.2, 13.6, 2.4, 1],
  [-32.6, 4.4, 1.2, 1],
]
const wing = new T.BufferGeometry()
wing.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.16, 0, 0, 0.16, 0.95, 0.06, -0.12], 3))
wing.computeVertexNormals()

type Site = { position: T.Vector3; turn: number; scale: number }
export function Atmosphere({ mood, tower, site }: { mood: Mood; tower: T.Object3D; site: Site }) {
  // Fiber copies a uniforms prop. Owning the materials keeps these values live.
  const { uniforms, sky, water, light } = useMemo(() => {
    const uniforms = {
      evening: { value: 0 },
      time: { value: 0 },
      ratio: { value: 1 },
      density: { value: 1 },
      lamps: { value: lampPosts },
    }
    return {
      uniforms,
      sky: new T.ShaderMaterial({ depthWrite: false, vertexShader: cover, fragmentShader: heavens, uniforms }),
      water: new T.ShaderMaterial({ vertexShader: swell, fragmentShader: river, uniforms }),
      light: new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: sparkVertex,
        fragmentShader: sparkFragment,
        uniforms,
      }),
    }
  }, [])
  const parts = useMemo(() => (kept ??= models()), [])
  const sparks = useMemo(() => {
    const points: number[] = [],
      kind: number[] = [],
      rng = random(31)
    for (const [x, z] of lamps) {
      points.push(x, 3.16, z)
      kind.push(1, rng())
    }
    const at = new T.Vector3(),
      placed = new T.Matrix4().compose(
        site.position,
        new T.Quaternion().setFromEuler(new T.Euler(0, site.turn, 0)),
        new T.Vector3().setScalar(site.scale),
      )
    tower.updateWorldMatrix(false, true)
    const inverse = tower.matrixWorld.clone().invert()
    tower.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      const position = o.geometry.attributes.position
      const local = placed.clone().multiply(inverse).multiply(o.matrixWorld)
      for (let i = 0; i < 340; i++) {
        at.fromBufferAttribute(position, Math.floor(rng() * position.count)).applyMatrix4(local)
        points.push(at.x, at.y, at.z)
        kind.push(0, rng())
      }
    })
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geometry.setAttribute('kind', new T.Float32BufferAttribute(kind, 2))
    return geometry
  }, [tower, site])
  useEffect(() => () => sparks.dispose(), [sparks])
  useEffect(() => () => [sky, water, light].forEach((m) => m.dispose()), [sky, water, light])

  const clouds = useRef<T.Group>(null),
    boat = useRef<T.Group>(null),
    balloon = useRef<T.Group>(null),
    gulls = useRef<T.Group>(null),
    pigeons = useRef<T.Group>(null),
    glints = useRef<T.Points>(null),
    lift = useRef(-100)
  const tint = useMemo(() => [new T.Color('#fff8e7'), new T.Color('#a87c9c')], [])
  useFrame(({ size, gl }) => {
    const t = mood.time
    uniforms.time.value = t
    uniforms.evening.value = mood.evening
    uniforms.ratio.value = size.width / size.height
    uniforms.density.value = (gl.getPixelRatio() * size.height) / 800
    parts.cloudPaint.color.lerpColors(tint[0], tint[1], mood.evening)
    glints.current!.visible = mood.evening > 0.01
    clouds.current!.rotation.y = t * 0.0016
    // The boat rides the waves that the shader draws: bow, stern and either side find their own height.
    const bx = ((t * 0.95 + 21) % 96) - 48,
      bow = wave(bx + 2.4, -13, t),
      stern = wave(bx - 2.4, -13, t),
      near = wave(bx, -12.3, t),
      off = wave(bx, -13.7, t)
    boat.current!.position.set(bx, -2.1 + (bow + stern + near + off) / 4, -13)
    boat.current!.rotation.set((off - near) / 1.4, 0, (bow - stern) / 4.8)
    // A tapped balloon climbs, turns once and settles back.
    const age = Math.max(0, Math.min(1, (t - lift.current) / 5))
    const hop = Math.sin(age * Math.PI) ** 2
    balloon.current!.position.set(-21 + Math.sin(t * 0.16) * 0.9, 21 + Math.sin(t * 0.55) * 0.3 + hop * 2.4, -17)
    balloon.current!.rotation.set(0, age * age * (3 - 2 * age) * Math.PI * 2, Math.sin(t * 0.4) * 0.035)
    gulls.current!.children.forEach((bird, i) => {
      const a = t * 0.13 + i * 0.32
      bird.position.set(2 + Math.cos(a) * (17 + i), 15 + i * 0.55 + Math.sin(a * 3) * 0.5, -10 + Math.sin(a) * 9)
      bird.rotation.y = -a + Math.PI
      const flap = Math.sin(t * 5.4 + i * 2) * 0.42 + 0.14
      bird.children[0].rotation.z = flap
      bird.children[1].rotation.z = Math.PI - flap
    })
    pigeons.current!.children.forEach((bird, i) => {
      const beat = (t * 0.5 + i * 0.37) % 2.4
      bird.children[1].rotation.x = beat < 1 ? Math.max(0, Math.sin(beat * Math.PI * 4)) * 1.35 : Math.sin(t * 1.3 + i) * 0.08
    })
  })
  function rise(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation()
    if (mood.time - lift.current > 5) lift.current = mood.time
  }
  return (
    <>
      {/* As far away as can be, and drawn after everything solid: only the sky one can see is painted. */}
      <mesh frustumCulled={false} renderOrder={3}>
        <planeGeometry args={[2, 2]} />
        <primitive attach="material" object={sky} />
      </mesh>
      <mesh position={[0, -2.12, -13]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[180, 15, 150, 14]} />
        <primitive attach="material" object={water} />
      </mesh>
      <group ref={clouds}>
        <primitive object={parts.clouds} />
      </group>
      <group ref={boat}>
        <primitive object={parts.boat} />
      </group>
      <group ref={balloon} scale={1.7}>
        <primitive object={parts.balloon} />
        <mesh onClick={rise}>
          <sphereGeometry args={[1.9, 8, 6]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
      </group>
      <group ref={gulls}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} scale={0.75}>
            {[0, 1].map((side) => (
              <mesh key={side} geometry={wing}>
                <meshBasicMaterial color="#fff6e6" side={T.DoubleSide} toneMapped={false} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <group ref={pigeons}>
        {flock.map(([x, z, turn, scale], i) => (
          <group key={i} position={[x, 0, z]} rotation={[0, turn, 0]} scale={scale * 1.25}>
            <primitive object={i ? parts.body.clone() : parts.body} />
            <group position={[0, 0.2, 0.12]}>
              <primitive object={i ? parts.neck.clone() : parts.neck} />
            </group>
          </group>
        ))}
      </group>
      <points ref={glints} geometry={sparks} frustumCulled={false} renderOrder={5}>
        <primitive attach="material" object={light} />
      </points>
    </>
  )
}
