import * as T from 'three'
import {paint,random} from './model'
import {texture} from './surface'

// --- Reflections --------------------------------------------------------------
const heroes=new Set<T.MeshStandardMaterial>(),skies=new WeakMap<T.WebGLRenderer,T.Texture>()
let sky:T.Texture|null=null
/** The usual highlight, in the shorter form that games use on phones; no lookup, no square roots. */
const highlight=`
#include <lights_physical_pars_fragment>
void directLean(const in IncidentLight light,const in vec3 at,const in vec3 n,const in vec3 view,const in vec3 coat,const in PhysicalMaterial m,inout ReflectedLight lit){
  float facing=saturate(dot(n,light.direction));
  vec3 h=normalize(light.direction+view);
  float nh=saturate(dot(n,h)),lh=saturate(dot(light.direction,h)),r2=m.roughness*m.roughness,a2=r2*r2,d=nh*nh*(a2-1.)+1.;
  vec3 power=facing*light.color*RECIPROCAL_PI;
  lit.directSpecular+=power*m.specularColorBlended*(a2/(d*d*max(.1,lh*lh)*(r2*4.+2.)));
  lit.directDiffuse+=power*m.diffuseContribution;
}
#undef RE_Direct
#define RE_Direct directLean
`
/**
 * Savings that integrated graphics can feel.
 * The environment is for reflections only: the hemisphere light already stands for its soft light
 * from all around, so adding that again would bleach the paint and cost a second lookup.
 * And roughness travels in the blue channel of the normal map, whose z follows from x and y.
 */
const lean:T.Material['onBeforeCompile']=shader=>{
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <lights_fragment_maps>',T.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );',''))
    .replace('#include <lights_physical_pars_fragment>',highlight)
    .replace('#include <lights_fragment_end>',`#ifdef USE_ENVMAP
#include <lights_fragment_end>
#else
  RE_IndirectDiffuse(irradiance,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#endif`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
#ifdef USE_NORMALMAP_TANGENTSPACE
  vec3 grit=texture2D(normalMap,vNormalMapUv).xyz;roughnessFactor*=grit.b;
#endif`)
    .replace('#include <normal_fragment_maps>',`#ifdef USE_NORMALMAP_TANGENTSPACE
  vec2 tilt=(grit.xy*2.-1.)*normalScale;normal=normalize(tbn*vec3(tilt,sqrt(max(.04,1.-dot(tilt,tilt)))));
#endif`)
}
/**
 * A physically based material for the few surfaces that deserve one. `live`
 * stops `fuse` from flattening it into plain vertex colour.
 */
export function pbr(settings:T.MeshStandardMaterialParameters,reflect=0){
  const m=new T.MeshStandardMaterial(settings)
  m.userData.live=true;m.onBeforeCompile=lean
  if(reflect){
    m.envMap=sky;m.envMapIntensity=reflect;heroes.add(m)
  }
  return m
}
/**
 * A soft afternoon sky for metal, glaze and glass to reflect. It goes to the hero
 * materials only: `scene.environment` would light Aditi as well and change her skin.
 */
export function surround(gl:T.WebGLRenderer){
  if(!skies.has(gl)){
    const scene=new T.Scene(),dome=new T.SphereGeometry(10,24,16)
    const map=texture(256,128,c=>{
      const g=c.createLinearGradient(0,0,0,128)
      for(const [t,tone] of [[0,'#8dc3ea'],[.3,'#cfe0e0'],[.46,'#fff0d2'],[.52,'#ffdcae'],[.56,'#d9a273'],[1,'#a8714a']] as const)g.addColorStop(t,tone)
      c.fillStyle=g;c.fillRect(0,0,256,128)
      const rng=random(12);c.fillStyle='#fff8e8d0'
      for(let i=0;i<22;i++){c.beginPath();c.ellipse(rng()*256,18+rng()*30,9+rng()*16,3+rng()*5,0,0,7);c.fill()}
    })
    const air=new T.MeshBasicMaterial({map,side:T.BackSide}),glare=new T.MeshBasicMaterial({color:new T.Color('#ffe2b0').multiplyScalar(9)})
    const sun=new T.Mesh(new T.SphereGeometry(1.1,12,8),glare);sun.position.set(-4,6.5,6)
    scene.add(new T.Mesh(dome,air),sun)
    const maker=new T.PMREMGenerator(gl)
    skies.set(gl,maker.fromScene(scene,.03).texture)
    maker.dispose();map.dispose();air.dispose();glare.dispose();dome.dispose();sun.geometry.dispose()
  }
  sky=skies.get(gl)!
  heroes.forEach(m=>{if(m.envMap!==sky){m.envMap=sky;m.needsUpdate=true}})
}
// --- Maps -----------------------------------------------------------------------
type Draw=(c:CanvasRenderingContext2D)=>void
/**
 * A map from one height canvas, where white is high: the slope in red and green, the
 * roughness in blue. `rough` gives the roughness of the lowest and of the highest points.
 */
export function relief(w:number,h:number,height:Draw,strength:number,rough:[number,number]){
  let canvas!:HTMLCanvasElement,level!:Uint8ClampedArray
  const source=texture(w,h,c=>{height(c);canvas=c.canvas;level=c.getImageData(0,0,w,h).data});source.dispose()
  const up=(x:number,y:number)=>level[(((y+h)%h)*w+(x+w)%w)*4]/255
  const normalMap=texture(w,h,c=>{
    const image=c.createImageData(w,h),out=image.data
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const at=(y*w+x)*4,dx=(up(x-1,y)-up(x+1,y))*strength,dy=(up(x,y+1)-up(x,y-1))*strength,l=Math.hypot(dx,dy,1)
      out[at]=(dx/l*.5+.5)*255;out[at+1]=(dy/l*.5+.5)*255
      out[at+2]=(rough[0]+(rough[1]-rough[0])*level[at]/255)*255;out[at+3]=255
    }
    c.putImageData(image,0,0)
  })
  normalMap.colorSpace=T.NoColorSpace;normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;normalMap.anisotropy=2
  return {canvas,normalMap}
}
/** Lay a texture along an object by its real size, with the grain down its longest side. */
export function fit<M extends T.Mesh>(o:M,[along,across]:[number,number],shift=0):M{
  const g=o.geometry;g.computeBoundingBox()
  const size=g.boundingBox!.getSize(new T.Vector3()).toArray(),p=g.attributes.position,n=g.attributes.normal
  const uv=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){
    const facing=[n.getX(i),n.getY(i),n.getZ(i)].map(Math.abs),out=facing.indexOf(Math.max(...facing))
    const [a,b]=[0,1,2].filter(k=>k!==out).sort((j,k)=>size[k]-size[j]),at=[p.getX(i),p.getY(i),p.getZ(i)]
    uv[i*2]=at[a]/along+shift*.37;uv[i*2+1]=at[b]/across+.5+shift
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));return o
}
/** Planks with a grain that can be felt as well as seen. */
export function timber(color:string){
  const rng=random(1),lines=Array.from({length:450},()=>[rng()*512,rng(),rng()*3,rng(),rng()])
  const strokes=(c:CanvasRenderingContext2D,dark:string,pale:string)=>lines.forEach(([y,tone,w,a,b])=>{
    c.strokeStyle=tone>.5?dark:pale;c.lineWidth=w
    c.beginPath();c.moveTo(0,y);c.bezierCurveTo(250,y+30*a,590,y-30*b,1024,y);c.stroke()
  })
  const {canvas,normalMap}=relief(1024,512,c=>{
    c.fillStyle='#a0a0a0';c.fillRect(0,0,1024,512);strokes(c,'#30303068','#ffffff50')
  },.6,[.66,.44])
  const map=texture(1024,512,c=>{
    c.fillStyle=color;c.fillRect(0,0,1024,512);strokes(c,'#9e471820','#ffda9c42')
    for(let i=0;i<30000;i++){c.fillStyle=rng()>.5?'#ffffff17':'#6c32121a';c.fillRect(rng()*1024,rng()*512,4,1)}
    c.globalCompositeOperation='soft-light';c.globalAlpha=.35;c.drawImage(canvas,0,0)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return pbr({map,normalMap,roughness:1},.35)
}
/** Fired clay and slate: colour comes from the tiles themselves, the pitted skin from here. */
export function clay(reflect=.2){
  const rng=random(6)
  const {normalMap}=relief(256,256,c=>{
    c.fillStyle='#a8a8a8';c.fillRect(0,0,256,256)
    for(let i=0;i<900;i++){
      const r=1+rng()*5;c.fillStyle=rng()>.5?'#ffffff16':'#00000020'
      c.beginPath();c.ellipse(rng()*256,rng()*256,r,r*(1+rng()),0,0,7);c.fill()
    }
  },1.6,[.92,.6])
  return pbr({vertexColors:true,normalMap,roughness:1},reflect)
}
// --- Finishes -------------------------------------------------------------------
/** Roughness and metalness. Each finish is one texel of a tiny strip, so they all share a draw. */
const finishes={
  satin:[.44,0],glaze:[.2,0],lacquer:[.32,0],leather:[.56,0],iron:[.42,.25],brass:[.34,.45],
}
export type Finish=keyof typeof finishes
const kinds=Object.keys(finishes) as Finish[]
export function enamel(reflect=.5){
  const strip=new Uint8Array(32)
  kinds.forEach((k,i)=>{strip[i*4+1]=finishes[k][0]*255;strip[i*4+2]=finishes[k][1]*255;strip[i*4+3]=255})
  const map=new T.DataTexture(strip,8,1);map.colorSpace=T.NoColorSpace;map.needsUpdate=true
  return pbr({vertexColors:true,roughness:1,metalness:1,roughnessMap:map,metalnessMap:map},reflect)
}
/** Move a painted object's colour into its vertices, so that one material can serve many colours. */
export function dye(root:T.Object3D,material:T.MeshStandardMaterial,choose?:(m:T.Material)=>Finish|undefined){
  root.traverse(o=>{
    if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial)||o.material.userData.live)return
    const kind=choose?.(o.material)
    if(choose&&!kind)return
    const g:T.BufferGeometry=o.geometry.clone(),n=g.attributes.position.count,had=o.material.vertexColors&&g.attributes.color
    const {r,g:green,b}=o.material.color,tint=new Float32Array(n*3)
    for(let i=0;i<n;i++)tint.set(had?[r*had.getX(i),green*had.getY(i),b*had.getZ(i)]:[r,green,b],i*3)
    g.setAttribute('color',new T.BufferAttribute(tint,3))
    if(kind){
      const uv=new Float32Array(n*2).fill(.5),u=(kinds.indexOf(kind)+.5)/8
      for(let i=0;i<n;i++)uv[i*2]=u
      g.setAttribute('uv',new T.BufferAttribute(uv,2))
    }
    o.geometry=g;o.material=material
  })
  return root
}
/** Finish parts by the colour they are painted; `rest` covers every other one. */
export function coat(root:T.Object3D,material:T.MeshStandardMaterial,rules:Record<string,Finish>,rest?:Finish){
  const table=new Map(Object.entries(rules).map(([color,kind])=>[paint(color),kind]))
  return dye(root,material,m=>table.get(m)??rest)
}
