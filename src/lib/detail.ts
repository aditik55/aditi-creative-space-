import * as T from 'three'
import {box,cyl,group,mesh,oval,random,rod,tube,type Paint,type V} from './model'

const shades=new Map<string,T.MeshStandardMaterial>()
/** Paint whose geometry carries a tint per tile or stone. */
export function tinted(color:string){
  if(!shades.has(color))shades.set(color,new T.MeshStandardMaterial({color,roughness:.72,vertexColors:true}))
  return shades.get(color)!
}
const sides='RLUDFB',shells=new Map<string,T.BufferGeometry>()
/**
 * A box with only the faces that can be seen: Right, Left, Up, Down, Front, Back.
 * Trim is repeated thousands of times, and its hidden faces cost as much as the others.
 */
export function part(p:T.Object3D,c:Paint,pos:V,size:V,keep='RLUDF',rot?:V){
  if(!shells.has(keep)){
    const whole=new T.BoxGeometry(1,1,1),geo=new T.BufferGeometry(),faces=[...sides].flatMap((f,i)=>keep.includes(f)?[i]:[])
    for(const [name,n] of [['position',3],['normal',3],['uv',2]] as const){
      const all=whole.attributes[name].array
      geo.setAttribute(name,new T.Float32BufferAttribute(faces.flatMap(i=>[...all.slice(i*4*n,(i+1)*4*n)]),n))
    }
    geo.setIndex(faces.flatMap((_,k)=>[0,2,1,2,3,1].map(v=>k*4+v)));shells.set(keep,geo)
  }
  // Every box with the same faces shares all but its corners.
  const shell=shells.get(keep)!,geo=new T.BufferGeometry(),unit=shell.attributes.position.array,at=new Float32Array(unit.length)
  for(let i=0;i<at.length;i++)at[i]=unit[i]*size[i%3]
  geo.setAttribute('position',new T.BufferAttribute(at,3));geo.setAttribute('normal',shell.attributes.normal)
  geo.setAttribute('uv',shell.attributes.uv);geo.setIndex(shell.index)
  return mesh(p,geo,c,pos,rot)
}
/** A slim wire ring; the general `ring` has five times the triangles. */
const wire=(p:T.Object3D,c:Paint,pos:V,r:number,w:number)=>mesh(p,new T.TorusGeometry(r,w,4,20),c,pos,[Math.PI/2,0,0])
export interface Tiles{
  /** Half the width of the roof, from the ridge (0) to the eaves (1). */
  span:(t:number)=>number
  length:number
  /** Width and length of one tile. */
  tile:[number,number]
  lift:number
  /** Height of the barrel. Zero gives flat slates. */
  barrel?:number
  /** How far the lower corners are rounded away. */
  scallop?:number
  steps?:number
  seed:number
}
/**
 * Overlapping rows of tiles. They lie on the x/z plane with the ridge at z=0,
 * and every row rides up over the one below it, as on a real roof.
 */
export function tiles({span,length,tile:[wide,long],lift,barrel=0,scallop=0,steps=barrel||scallop?3:1,seed}:Tiles){
  const rng=random(seed),rows=Math.max(1,Math.round(length/long)),row=length/rows
  const pos:number[]=[],uv:number[]=[],tint:number[]=[],index:number[]=[]
  for(let r=0;r<rows;r++){
    const half=span((r+.5)/rows),cols=Math.max(1,Math.round(half*2/wide)),w=half*2/cols,shift=r%2&&cols>1?.5:0
    const from=Math.max(0,r-.18)*row,to=(r+1)*row+.015
    for(let c=0;c<cols+(shift?1:0);c++){
      const x0=Math.max(-half,(c-shift)*w-half)+.006,x1=Math.min(half,(c+1-shift)*w-half)-.006
      const up=lift*(.8+rng()*.4),tone=.88+rng()*.22,warm=tone*(.98+rng()*.05),start=pos.length/3
      for(let k=0;k<=steps;k++){
        const t=k/steps,bow=Math.sin(t*Math.PI),x=x0+(x1-x0)*t,y=barrel*bow,z=to-scallop*(1-bow)
        for(const [py,pz] of [[y+.004,from],[y+up,z],[y+up,z],[-.02,z-.004]]){
          pos.push(x,py,pz);uv.push(x,pz);tint.push(warm,tone,tone)
        }
      }
      for(let k=0;k<steps;k++){
        const a=start+k*4,b=a+4
        index.push(a,a+1,b,b,a+1,b+1,a+2,a+3,b+2,b+2,a+3,b+3)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  geo.setIndex(index);geo.computeVertexNormals()
  return geo
}
/** Four tiled slopes over a mansard: half widths at the top and bottom, and its height. */
export function mansard(p:T.Object3D,color:Paint,pos:V,top:[number,number],foot:[number,number],h:number,seed:number,shape:Partial<Tiles>&{tile:[number,number]}){
  const roof=group(p,pos)
  for(let side=0;side<4;side++){
    const [along,out]=side%2?[1,0]:[0,1],run=foot[out]-top[out]
    const slope=group(roof,[0,0,0],[0,side*Math.PI/2,0])
    const face=group(slope,[0,h,top[out]],[Math.atan2(h,run),0,0])
    mesh(face,tiles({span:t=>top[along]+(foot[along]-top[along])*t,length:Math.hypot(h,run),lift:.045,...shape,seed:seed+side}),color,[0,0,0])
  }
  for(const x of [-1,1])for(const z of [-1,1])rod(roof,color,[x*top[0],h+.02,z*top[1]],[x*foot[0],.02,z*foot[1]],.055,5)
  return roof
}
export type Hood='slab'|'key'|'peak'
/** A stone hood over a window; `pos` is the middle of the window's upper edge. */
export function hood(p:T.Object3D,color:Paint,pos:V,w:number,kind:Hood){
  const g=group(p,pos)
  part(g,color,[0,.05,.1],[w,.09,.2])
  if(kind==='key')part(g,color,[0,.06,.13],[.17,.24,.2])
  if(kind==='peak'){
    const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,.2);s.closePath()
    mesh(g,new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false}),color,[0,.095,0])
  }
}
/** Louvred shutter, lying against the wall. */
export function shutter(p:T.Object3D,color:Paint,slat:Paint,pos:V,w:number,h:number,slats=8){
  const g=group(p,pos)
  part(g,color,[0,0,0],[w,h,.07],'RLUF')
  for(let i=0;i<slats;i++)part(g,slat,[0,((i+.5)/slats-.5)*(h-.16),.045],[w-.1,(h-.16)/slats*.55,.035],'UF',[.5,0,0])
}
/** Wrought iron: rails above and below, and turned bars between them. */
export function railing(p:T.Object3D,color:Paint,pos:V,w:number,h:number,bars:number){
  const g=group(p,pos)
  for(const y of [.04,h])box(g,color,[0,y,0],[w,.05,.06])
  part(g,color,[0,h*.8,0],[w,.025,.03],'UF')
  for(let i=0;i<=bars;i++)part(g,color,[(i/bars-.5)*(w-.04),h/2,0],[.028,h,.028],'RLF')
}
/** Gutter along the eaves with a downpipe held on by brackets. */
export function gutter(p:T.Object3D,color:Paint,y:number,z:number,w:number,side:number,down=.1){
  const x=side*(w/2-.09)
  cyl(p,color,[0,y,z],.065,w,.065,[0,0,Math.PI/2],6)
  rod(p,color,[x,y,z],[x,down,z],.045,6)
  for(let k=1;k<4;k++)box(p,color,[x,down+(y-down)*k/4,z-.05],[.14,.05,.16])
}
/** Clay pots in a row on top of a chimney. */
export function pots(p:T.Object3D,color:Paint,pos:V,w:number,n:number){
  for(let i=0;i<n;i++)cyl(p,color,[pos[0]+((i+.5)/n-.5)*w,pos[1]+.17+(i%2)*.05,pos[2]],.075,.36,.1,undefined,7)
}
// --- Street furniture -------------------------------------------------------
/** Bistro chair: a round seat, four splayed legs and a bent-iron back. */
export function chair(p:T.Object3D,iron:Paint,seat:Paint,pos:V,turn:number){
  const g=group(p,pos,[0,turn,0])
  cyl(g,seat,[0,.48,0],.25,.05,.25,undefined,16);wire(g,iron,[0,.455,0],.235,.018)
  for(const x of [-1,1])for(const z of [-1,1])rod(g,iron,[x*.15,.46,z*.15],[x*.22,0,z*.22],.018,5)
  tube(g,iron,[[-.19,.47,-.15],[-.21,.78,-.24],[-.13,.97,-.28],[.13,.97,-.28],[.21,.78,-.24],[.19,.47,-.15]],.018,5)
  for(const y of [.68,.84])box(g,seat,[0,y,-.225-(y-.68)*.25],[.37,.09,.025],0,[-.18,0,0])
}
/** Two chairs drawn up to a small table with something already on it. */
export function bistro(p:T.Object3D,iron:Paint,seat:Paint,top:Paint,pos:V,turn=0){
  const g=group(p,pos,[0,turn,0])
  cyl(g,iron,[0,.42,0],.035,.84,.035,undefined,8);cyl(g,iron,[0,.03,0],.09,.06,.24,undefined,14)
  cyl(g,top,[0,.85,0],.43,.045,.43,undefined,24);wire(g,iron,[0,.845,0],.43,.022)
  cyl(g,'#fff2d6',[-.15,.89,.08],.1,.015,.07,undefined,12);cyl(g,'#fff2d6',[-.15,.93,.08],.055,.08,.04,undefined,12)
  cyl(g,'#79b6ab',[.12,.94,-.06],.035,.14,.055,undefined,10)
  for(let i=0;i<3;i++)oval(g,['#ee5150','#ffc852','#fff2d6'][i],[.12+Math.cos(i*2.1)*.05,1.07+i*.02,-.06+Math.sin(i*2.1)*.05],[.05,.05,.05],undefined,7)
  for(const s of [-1,1])chair(g,iron,seat,[s*.68,0,0],-s*Math.PI/2)
  return g
}
/** A slatted crate, optionally heaped with fruit or flowers. */
export function crate(p:T.Object3D,pos:V,size:V,turn=0,heap?:string[]){
  const g=group(p,pos,[0,turn,0]),[w,h,d]=size
  box(g,'#7c4a2c',[0,h/2,0],[w-.05,h-.05,d-.05])
  for(let k=0;k<3;k++){
    const y=h*(k+.5)/3,tall=h/3-.035
    for(const s of [-1,1]){
      box(g,k%2?'#c08a54':'#b57c48',[0,y,s*(d/2-.012)],[w,tall,.026])
      box(g,k%2?'#b57c48':'#c08a54',[s*(w/2-.012),y,0],[.026,tall,d])
    }
  }
  for(const x of [-1,1])for(const z of [-1,1])box(g,'#94602f',[x*(w/2-.01),h/2,z*(d/2-.01)],[.07,h+.02,.07])
  if(!heap)return
  const n=Math.round(w*d*55)
  for(let i=0;i<n;i++){
    const a=i*2.4,r=Math.sqrt((i+.5)/n)
    oval(g,heap[i%heap.length],[Math.cos(a)*r*(w/2-.09),h+.03+(1-r)*.09,Math.sin(a)*r*(d/2-.09)],[.085,.08,.085],undefined,7)
  }
}
// --- Desk --------------------------------------------------------------------
/** A key that narrows toward a softly dished top. */
export function keycap(w:number,h:number,d:number){
  const pos:number[]=[],normal:number[]=[],index:number[]=[],corner=.009,n=8
  // Upright sides, a rounded shoulder and a flat top, written straight into the normals.
  for(const [y,inset,up] of [[-h/2,0,.1],[h*.36,.0035,.25],[h/2,.0095,5]]){
    const x=w/2-inset,z=d/2-inset
    for(const [px,pz] of [[x-corner,z],[x,z-corner],[x,corner-z],[x-corner,-z],[corner-x,-z],[-x,corner-z],[-x,z-corner],[corner-x,z]])pos.push(px,y,pz)
    for(const [nx,nz] of [[.4,.9],[.9,.4],[.9,-.4],[.4,-.9],[-.4,-.9],[-.9,-.4],[-.9,.4],[-.4,.9]]){
      const l=Math.hypot(nx,up,nz);normal.push(nx/l,up/l,nz/l)
    }
  }
  pos.push(0,h/2-.004,0);normal.push(0,1,0)
  for(let r=0;r<2;r++)for(let i=0;i<n;i++){
    const a=r*n+i,b=r*n+(i+1)%n
    index.push(a,b,a+n,b,b+n,a+n)
  }
  for(let i=0;i<n;i++)index.push(2*n+i,2*n+(i+1)%n,3*n)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setIndex(index)
  return geo
}
