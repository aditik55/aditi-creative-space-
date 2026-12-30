import * as T from 'three'
import {random} from './model'

// --- Material ---------------------------------------------------------------------
/** Seconds of wind. It stands still in reduced motion, because the city's clock does. */
export const breeze={value:0}
/** 1 at full size. A device that needs the room lets everything here sink into the ground. */
export const grown={value:1}
/** Grass, flowers and leaves share one program; `uv.x` says how much of the copy's own colour a corner takes. */
const meadow=new T.MeshLambertMaterial({vertexColors:true})
meadow.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{breeze,grown})
  shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nuniform float breeze,grown;')
    .replace('#include <color_vertex>',`vColor=vec4(color,1.);
#ifdef USE_INSTANCING_COLOR
  vColor.rgb*=mix(vec3(1.),instanceColor,uv.x);
#endif`)
    .replace('#include <begin_vertex>','vec3 transformed=position*grown;')
    // Bend in the city's own directions, whichever way a copy was turned; roots hold still.
    .replace('#include <project_vertex>',T.ShaderChunk.project_vertex.replace('mvPosition = instanceMatrix * mvPosition;',`mvPosition=instanceMatrix*mvPosition;
  vec2 stands=(modelMatrix*instanceMatrix[3]).xz;
  float gust=sin(breeze*1.1+stands.x*.55+stands.y*.35)+.4*sin(breeze*2.7+stands.x*1.9-stands.y*1.3);
  mvPosition.xz+=vec2(.024,.012)*gust*position.y*position.y;`))
}
// --- Shapes -----------------------------------------------------------------------
/** Triangles for a small plant, each seen from both sides but lit as if from above. */
class Sprig{
  pos:number[]=[];nor:number[]=[];tint:number[]=[];own:number[]=[];index:number[]=[]
  corner(x:number,y:number,z:number,[nx,nz]:[number,number],[r,g,b]:readonly number[],own:number){
    const l=Math.hypot(nx,1,nz)
    this.pos.push(x,y,z);this.nor.push(nx/l,1/l,nz/l);this.tint.push(r,g,b);this.own.push(own,0)
    return this.pos.length/3-1
  }
  face(a:number,b:number,c:number,both=true){this.index.push(a,b,c);if(both)this.index.push(a,c,b)}
  done(){
    const g=new T.BufferGeometry()
    for(const [name,list,n] of [['position',this.pos,3],['normal',this.nor,3],['color',this.tint,3],['uv',this.own,2]] as const)
      g.setAttribute(name,new T.Float32BufferAttribute(list,n))
    g.setIndex(this.index);return g
  }
}
/** A handful of broad blades that lean away from one another. */
export function tuft(blades=7,seed=3){
  const rng=random(seed),s=new Sprig();rng()
  for(let i=0;i<blades;i++){
    const a=i/blades*Math.PI*2+rng()*.6,c=Math.cos(a),d=Math.sin(a),h=.62+rng()*.38,lean=.2+rng()*.32,w=.085+rng()*.03,n:[number,number]=[c*.45,d*.45]
    const at=(out:number,y:number,side:number,shade:number)=>s.corner(c*out-d*side,y,d*out+c*side,n,[shade,shade,shade*.94],1)
    const [l0,r0,l1,r1,top]=[at(.06,0,-w,.7),at(.06,0,w,.7),at(.06+lean*.35,h*.55,-w*.8,.92),at(.06+lean*.35,h*.55,w*.8,.92),at(.06+lean,h,0,1.14)]
    s.face(l0,r0,r1);s.face(l0,r1,l1);s.face(l1,r1,top)
  }
  return s.done()
}
/** A daisy-like flower: petals in the copy's colour, stem and heart in their own. */
export function blossom(petals=6){
  const s=new Sprig(),green=[.2,.3,.07],heart=new T.Color('#f4b13c').toArray()
  for(const [x,z] of [[.03,0],[0,.03]])s.face(s.corner(-x,0,-z,[0,0],green,0),s.corner(x,0,z,[0,0],green,0),s.corner(0,.95,0,[0,0],green,0))
  for(let i=0;i<petals;i++){
    const at=(turn:number,r:number,y:number)=>{const a=(i+turn)/petals*Math.PI*2;return s.corner(Math.cos(a)*r,y,Math.sin(a)*r,[Math.cos(a)*.3,Math.sin(a)*.3],[1,1,1],1)}
    const [root,left,tip,right]=[at(0,.03,.9),at(-.42,.27,.97),at(0,.4,.93),at(.42,.27,.97)]
    s.face(root,left,tip);s.face(root,tip,right)
  }
  const top=s.corner(0,1.05,0,[0,0],heart,0),rim=Array.from({length:6},(_,i)=>s.corner(Math.cos(i*Math.PI/3)*.13,.95,Math.sin(i*Math.PI/3)*.13,[Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3)],heart,0))
  rim.forEach((r,i)=>s.face(top,rim[(i+1)%6],r,false))
  return s.done()
}
/** One leaf, folded along its rib and lying on the ground. */
export function fallen(){
  const s=new Sprig(),at=(x:number,y:number,z:number,nx:number)=>s.corner(x,y,z,[nx,0],[1,1,1],1)
  for(const k of [-1,1]){
    const [stem,tip,low,high]=[at(0,.01,-.5,-k*.3),at(0,.05,.5,-k*.3),at(k*.27,.055,-.18,-k*.3),at(k*.24,.06,.12,-k*.3)]
    for(const [a,b,c] of [[stem,tip,high],[stem,high,low]])k>0?s.face(a,b,c,false):s.face(b,a,c,false)
  }
  return s.done()
}
// --- Copies -----------------------------------------------------------------------
export interface Copy{at:[number,number,number];turn:number;size:number;color:string;tall?:number}
/**
 * Draw many copies of one shape with a single call per area. Every area has its own
 * bounds, so those behind the camera are skipped altogether.
 */
export function scatter(shape:T.BufferGeometry,copies:Copy[],cell=16,paint:T.Material=meadow){
  const areas=new Map<string,Copy[]>(),group=new T.Group()
  for(const c of copies){
    const key=Math.floor(c.at[0]/cell)+','+Math.floor(c.at[2]/cell)
    if(!areas.has(key))areas.set(key,[])
    areas.get(key)!.push(c)
  }
  const m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),p=new T.Vector3(),s=new T.Vector3(),tone=new T.Color()
  for(const list of areas.values()){
    const mesh=new T.InstancedMesh(shape,paint,list.length)
    for(const c of list)mesh.position.add(p.set(...c.at))
    mesh.position.divideScalar(list.length)
    list.forEach((c,i)=>{
      m.compose(p.set(...c.at).sub(mesh.position),q.setFromAxisAngle(up,c.turn),s.set(c.size,c.size*(c.tall??1),c.size))
      mesh.setMatrixAt(i,m);mesh.setColorAt(i,tone.set(c.color))
    })
    mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh)
  }
  return group
}
