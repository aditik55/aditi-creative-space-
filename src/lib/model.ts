import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export type V=[number,number,number]
export type Paint=string|T.Material
const palette = new Map<string,T.Material>()
export function paint(color:Paint){
  if(typeof color!=='string')return color
  if(!palette.has(color))palette.set(color,new T.MeshStandardMaterial({color,roughness:.72}))
  return palette.get(color)!
}
export function place<O extends T.Object3D>(o:O,parent:T.Object3D,pos:V,rot:V=[0,0,0]){
  parent.add(o); o.position.set(...pos);o.rotation.set(...rot);return o
}
export const group=(p:T.Object3D,pos:V=[0,0,0],rot:V=[0,0,0])=>place(new T.Group(),p,pos,rot)
export function mesh(p:T.Object3D,geo:T.BufferGeometry,c:Paint,pos:V,rot?:V){
  const o=place(new T.Mesh(geo,paint(c)),p,pos,rot)
  o.castShadow=!o.material.transparent && !(o.material instanceof T.MeshBasicMaterial)
  o.receiveShadow=true;return o
}
export function box(p:T.Object3D,c:Paint,pos:V,size:V,r=0,rot?:V,n=2){
  return mesh(p,r?new RoundedBoxGeometry(...size,n,r):new T.BoxGeometry(...size),c,pos,rot)
}
/** One sphere per level of detail: every oval is that sphere, scaled. */
const balls=new Map<number,T.SphereGeometry>()
export function oval(p:T.Object3D,c:Paint,pos:V,size:V,rot?:V,n=20){
  if(!balls.has(n))balls.set(n,new T.SphereGeometry(1,n,Math.ceil(n*.72)))
  const o=mesh(p,balls.get(n)!,c,pos,rot)
  o.scale.set(...size);return o
}
export function cyl(p:T.Object3D,c:Paint,pos:V,r:number,h:number,r2=r,rot?:V,n=24){
  return mesh(p,new T.CylinderGeometry(r,r2,h,n),c,pos,rot)
}
export function ring(p:T.Object3D,c:Paint,pos:V,r:number,w:number,rot?:V){
  return mesh(p,new T.TorusGeometry(r,w,10,36),c,pos,rot)
}
export function tube(p:T.Object3D,c:Paint,path:V[],w:number,n=8){
  const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)))
  return mesh(p,new T.TubeGeometry(curve,path.length*4,w,n,false),c,[0,0,0])
}
export function rod(p:T.Object3D,c:Paint,a:V,b:V,w:number,n=8){
  const dir=new T.Vector3(...b).sub(new T.Vector3(...a))
  const mid=new T.Vector3(...a).addScaledVector(dir,.5)
  const o=cyl(p,c,mid.toArray(),w,dir.length(),w,undefined,n)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return o
}
// Collapse offline and static scenery into one draw per material.
export function batch(root:T.Group){
  const byPaint=new Map<T.Material,T.BufferGeometry[]>()
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  root.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))
    if(!byPaint.has(o.material))byPaint.set(o.material,[])
    byPaint.get(o.material)!.push(g)
    o.geometry.dispose()
  })
  root.clear()
  for(const [m,list] of byPaint){
    mesh(root,mergeGeometries(list),m,[0,0,0])
    list.forEach(g=>g.dispose())
  }
  return root
}
export function random(seed:number){
  return ()=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296 }
}

const white=new T.Color('#ffffff')
type Matte=T.MeshStandardMaterial|T.MeshLambertMaterial
const plain=(m:T.Material):m is T.MeshStandardMaterial=>m instanceof T.MeshStandardMaterial
  &&!m.map&&!m.transparent&&!m.userData.live&&m.roughness>.5&&m.metalness===0
/**
 * Merge meshes for drawing. Solid colours become vertex colours in a single
 * draw; textured, glowing and glossy materials keep one draw each. Vertices stay
 * indexed, which costs the GPU roughly a quarter of what `batch` does.
 */
export function fuse(root:T.Group,matte:Matte,into:T.Group=root,skip?:(o:T.Object3D)=>boolean){
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  const groups=new Map<T.Material,T.Mesh[]>(),found:T.Mesh[]=[]
  const visit=(o:T.Object3D)=>{
    if(o!==root&&skip?.(o))return
    if(o instanceof T.Mesh)found.push(o)
    o.children.forEach(visit)
  }
  visit(root)
  // Details are added after the wall they sit on. Drawing them first spares the wall beneath.
  for(const o of found.reverse()){
    const source=o.material as T.Material,key=plain(source)?matte:source
    if(!groups.has(key))groups.set(key,[])
    groups.get(key)!.push(o)
  }
  const merged=[...groups].map(([m,list])=>[m,join(list,inverse,m===matte)] as const)
  found.forEach(o=>o.removeFromParent())
  if(into===root&&!skip)root.clear()
  for(const [m,geo] of merged)mesh(into,geo,m,[0,0,0])
  return into
}
/** Write every mesh straight into one set of arrays. Copying each of thousands of parts first took far longer. */
function join(list:T.Mesh[],inverse:T.Matrix4,solid:boolean){
  let vertices=0,corners=0
  for(const {geometry:g} of list){vertices+=g.attributes.position.count;corners+=(g.index??g.attributes.position).count}
  const pos=new Float32Array(vertices*3),nor=new Float32Array(vertices*3)
  const tint=solid||(list[0].material as T.Material).vertexColors?new Float32Array(vertices*3):undefined
  const uv=solid?undefined:new Float32Array(vertices*2)
  const index=vertices>65535?new Uint32Array(corners):new Uint16Array(corners)
  const m=new T.Matrix4(),turn=new T.Matrix3()
  let v=0,n=0
  for(const o of list){
    const g=o.geometry as T.BufferGeometry,p=g.attributes.position,q=g.attributes.normal,t=g.attributes.uv,count=p.count
    const {r,g:green,b}=solid?(o.material as T.MeshStandardMaterial).color:white
    const had=(o.material as T.Material).vertexColors||solid?g.attributes.color:undefined
    const e=m.multiplyMatrices(inverse,o.matrixWorld).elements,k=turn.getNormalMatrix(m).elements
    for(let i=0;i<count;i++){
      const at=(v+i)*3,x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=q.getX(i),ny=q.getY(i),nz=q.getZ(i)
      pos[at]=e[0]*x+e[4]*y+e[8]*z+e[12];pos[at+1]=e[1]*x+e[5]*y+e[9]*z+e[13];pos[at+2]=e[2]*x+e[6]*y+e[10]*z+e[14]
      const a=k[0]*nx+k[3]*ny+k[6]*nz,c=k[1]*nx+k[4]*ny+k[7]*nz,d=k[2]*nx+k[5]*ny+k[8]*nz,l=Math.sqrt(a*a+c*c+d*d)||1
      nor[at]=a/l;nor[at+1]=c/l;nor[at+2]=d/l
      if(tint){tint[at]=had?r*had.getX(i):r;tint[at+1]=had?green*had.getY(i):green;tint[at+2]=had?b*had.getZ(i):b}
      if(uv&&t){uv[(v+i)*2]=t.getX(i);uv[(v+i)*2+1]=t.getY(i)}
    }
    // Mirrored parts need their winding flipped once the transform is baked in.
    const total=(g.index??p).count,flip=o.matrixWorld.determinant()<0
    for(let i=0;i<total;i++){
      const j=flip?i-i%3+2-i%3:i
      index[n+i]=v+(g.index?g.index.getX(j):j)
    }
    v+=count;n+=total
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3))
  if(uv)geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  if(tint)geo.setAttribute('color',new T.BufferAttribute(tint,3))
  geo.setIndex(new T.BufferAttribute(index,1))
  return geo
}
