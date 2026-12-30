import * as T from 'three'
import {random} from './model'

// --- Water ----------------------------------------------------------------------
/** Height, wave numbers along x and z, speed and phase. The shader and the boat read the same list. */
const swell=[[.05,.52,.31,.85,0],[.032,1.07,-.66,1.25,1.7],[.016,2.2,1.5,1.9,4.1]]
/** How far the river stands above its resting level at one spot. */
export const wave=(x:number,z:number,t:number)=>swell.reduce((y,[a,kx,kz,s,p])=>y+a*Math.sin(kx*x+kz*z-s*t+p),0)
/** The same sum for a vertex shader: the slope along x and z, and the height. */
export const waves=`
vec3 waves(vec2 p,float t){
  vec3 w=vec3(0.);float a;
${swell.map(([a,kx,kz,s,p])=>{
  const f=(n:number)=>n.toFixed(4)
  return `  a=${f(kx)}*p.x+${f(kz)}*p.y-${f(s)}*t+${f(p)};w+=vec3(${f(a*kx)}*cos(a),${f(a*kz)}*cos(a),${f(a)}*sin(a));`
}).join('\n')}
  return w;
}`
// --- Baked shapes ------------------------------------------------------------------
/** Slow, rounded noise with an exact gradient, so that light can follow the new shape. */
function billows(seed:number,pitch:number){
  const rng=random(seed);rng()
  const terms=Array.from({length:6},()=>{
    const k=new T.Vector3(rng()-.5,rng()-.5,rng()-.5).normalize().multiplyScalar(pitch*(.7+rng()*.9))
    return [k,rng()*7] as const
  })
  return (at:T.Vector3,slope:T.Vector3)=>{
    slope.set(0,0,0);let sum=0
    for(const [k,phase] of terms){const a=k.dot(at)+phase;sum+=Math.sin(a)/6;slope.addScaledVector(k,Math.cos(a)/6)}
    return sum
  }
}
/** Knead a unit sphere into something less perfect. Vertices along its seam stay together. */
export function knead(geo:T.BufferGeometry,amount:number,seed:number,pitch=3){
  const noise=billows(seed,pitch),p=geo.attributes.position,n=geo.attributes.normal,d=new T.Vector3(),slope=new T.Vector3()
  for(let i=0;i<p.count;i++){
    d.fromBufferAttribute(p,i).normalize()
    const r=1+amount*noise(d,slope)
    p.setXYZ(i,d.x*r,d.y*r,d.z*r)
    // Outward, less whatever the surface climbs sideways.
    slope.addScaledVector(d,-slope.dot(d)).multiplyScalar(-amount).addScaledVector(d,r).normalize()
    n.setXYZ(i,slope.x,slope.y,slope.z)
  }
  return geo
}
/** A flat patch of grass that rolls a little, but meets its edges level. */
export function turf(w:number,d:number,rise:number,seed:number){
  const geo=new T.PlaneGeometry(w,d,Math.ceil(w*1.6),Math.ceil(d*1.6)).rotateX(-Math.PI/2)
  const noise=billows(seed,1.5),p=geo.attributes.position,at=new T.Vector3(),slope=new T.Vector3(),tint=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
    at.fromBufferAttribute(p,i)
    const edge=Math.min(1,(w/2-Math.abs(at.x))/.8,(d/2-Math.abs(at.z))/.8),bump=noise(at,slope)
    p.setY(i,rise*edge*(.5+.5*bump))
    const tone=1+bump*.13*edge;tint.set([tone,tone,tone*.96],i*3)
  }
  geo.setAttribute('color',new T.BufferAttribute(tint,3));geo.computeVertexNormals()
  return geo
}
