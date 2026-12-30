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
export function oval(p:T.Object3D,c:Paint,pos:V,size:V,rot?:V,n=20){
  const o=mesh(p,new T.SphereGeometry(1,n,Math.ceil(n*.72)),c,pos,rot)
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
  const groups=new Map<T.Material,T.BufferGeometry[]>(),found:T.Mesh[]=[]
  const visit=(o:T.Object3D)=>{
    if(o!==root&&skip?.(o))return
    if(o instanceof T.Mesh)found.push(o)
    o.children.forEach(visit)
  }
  visit(root)
  // Details are added after the wall they sit on. Drawing them first spares the wall beneath.
  for(const o of found.reverse()){
    const source=o.material as T.Material,solid=plain(source)
    const g:T.BufferGeometry=o.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))
    for(const name of Object.keys(g.attributes))
      if(!['position','normal',...(solid?[]:['uv'])].includes(name)&&!(name==='color'&&source.vertexColors))g.deleteAttribute(name)
    g.morphAttributes={}
    const count=g.attributes.position.count
    if(!g.index)g.setIndex(Array.from({length:count},(_,i)=>i))
    if(!solid&&!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(count*2),2))
    if(solid){
      const c=source.color,had=g.attributes.color,colors=new Float32Array(count*3)
      for(let i=0;i<count;i++){
        colors[i*3]=c.r*(had?had.getX(i):1);colors[i*3+1]=c.g*(had?had.getY(i):1);colors[i*3+2]=c.b*(had?had.getZ(i):1)
      }
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    }
    // Mirrored parts need their winding flipped once the transform is baked in.
    if(o.matrixWorld.determinant()<0){
      const index=g.index!
      for(let i=0;i<index.count;i+=3){const a=index.getX(i);index.setX(i,index.getX(i+2));index.setX(i+2,a)}
    }
    const key=solid?matte:source
    if(!groups.has(key))groups.set(key,[])
    groups.get(key)!.push(g)
  }
  found.forEach(o=>o.removeFromParent())
  if(into===root&&!skip)root.clear()
  for(const [m,list] of groups){
    mesh(into,mergeGeometries(list),m,[0,0,0])
    list.forEach(g=>g.dispose())
  }
  return into
}
