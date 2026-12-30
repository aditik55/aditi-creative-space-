import * as T from 'three'
import {box,cyl,fuse,group,mesh,oval,random,ring,rod,tube,type V} from '../../lib/model'
import {shadow,texture} from '../../lib/surface'
import {knead,turf} from '../../lib/displace'
import {bistro,crate,tinted} from '../../lib/detail'
import {dressing,lawns} from '../../lib/dressing'
import {blossom,fallen,scatter,tuft,type Copy} from '../../lib/garden'
import {phone} from '../../lib/tier'
import {facade,flowerbox,lamp,rear} from './architecture'
import {build,paintSigns,planter,type Door} from './buildings'
import {pbr,relief} from '../../lib/pbr'
import {lantern,matte} from './mood'
import {ground as level} from './path'
import {houses,lamps,places,plaza,streets,trees,type XZ} from './plan'

function bridge(p:T.Group,x:number){
  const g=group(p,[x,0,-13])
  box(g,'#d7a279',[0,-.28,0],[3.6,.56,14.2])
  for(const s of [-1,1]){
    for(let j=-7;j<=7;j++)box(g,'#f0bf87',[s*1.73,.278,j],[.173,.56,.21])
    box(g,'#ffe0af',[s*1.73,.59,0],[.243,.11,14.2])
    for(let j=-1;j<=1;j++)tube(g,'#ffdda4',Array.from({length:15},(_,k)=>{
      const a=k/14*Math.PI
      return [s*1.714,-2.08+1.532*Math.sin(a),j*4.64+2.32*Math.cos(a)] as V
    }),.162)
  }
  for(let i=-1.5;i<2;i++)box(g,'#bd805f',[0,-1.45,i*4.64],[3.5,2,.677])
}
// --- Ground ----------------------------------------------------------------
type Tile=[size:number,rows:number,cols:number,joint:string,tones:string[]]
function stones([size,rows,cols,joint,tones]:Tile,seed:number){
  const rng=random(seed),wear=random(seed+90),w=1024/cols,h=1024/rows
  // Height first: worn edges, joints below, and every stone lying at its own slight level.
  const {canvas,normalMap}=relief(512,512,c=>{
    c.scale(.5,.5);c.fillStyle='#383838';c.fillRect(0,0,1024,1024)
    for(let row=0;row<rows;row++){
      const levels=Array.from({length:cols+1},()=>wear()*34)
      if(row%2)levels[cols]=levels[0]
      for(let i=0;i<=cols;i++)for(let k=0;k<4;k++){
        const x=i*w-(row%2)*w/2,v=Math.round([92,138,168,180][k]+levels[i]),e=3+k*3
        c.fillStyle=`rgb(${v},${v},${v})`;c.beginPath();c.roundRect(x+e,row*h+e,w-2*e,h-2*e,Math.min(w,h)*.12);c.fill()
      }
    }
    for(let i=0;i<2600;i++){c.fillStyle=wear()>.5?'#ffffff18':'#00000022';const r=2+wear()*7;c.fillRect(wear()*1024,wear()*1024,r*1.6,r)}
  },1.5,[.97,.7])
  const map=texture(1024,1024,c=>{
    c.fillStyle=joint;c.fillRect(0,0,1024,1024)
    for(let row=0;row<rows;row++)for(let i=0;i<=cols;i++){
      const x=i*w-(row%2)*w/2,y=row*h
      // The half stones on either edge share a tone so the tile repeats cleanly.
      const tone=row%2&&(i===0||i===cols)?1:Math.floor(rng()*tones.length)
      c.fillStyle=tones[tone];c.beginPath();c.roundRect(x+3,y+3,w-6,h-6,Math.min(w,h)*.1);c.fill()
    }
    for(let i=0;i<4200;i++){
      c.fillStyle=rng()>.5?'#fff3d61c':'#8e593016';c.fillRect(rng()*1024,rng()*1024,3+rng()*3,2)
    }
    c.globalCompositeOperation='soft-light';c.globalAlpha=.3;c.drawImage(canvas,0,0,1024,1024)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
  return {material:pbr({map,normalMap,roughness:1,color:'#fcefd9'}),size}
}
/** Lay a flat shape so that its stones line up with the world. */
function lay(g:T.Group,geo:T.BufferGeometry,paint:ReturnType<typeof stones>,y:number){
  const p=geo.attributes.position,uv=geo.attributes.uv
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/paint.size,p.getZ(i)/paint.size)
  mesh(g,geo,paint.material,[0,y,0]).castShadow=false
}
function ribbon([ax,az]:XZ,[bx,bz]:XZ,w:number){
  const l=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/l*w/2,nz=(bx-ax)/l*w/2
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([ax+nx,0,az+nz,ax-nx,0,az-nz,bx+nx,0,bz+nz,bx-nx,0,bz-nz],3))
  geo.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(8,2))
  geo.setIndex([0,2,1,1,2,3])
  return geo
}
const flat=(geo:T.BufferGeometry,[x,z]:XZ)=>geo.rotateX(-Math.PI/2).translate(x,0,z)
function ground(g:T.Group){
  box(g,'#e2b989',[0,-1.19,30],[180,2.34,72])
  box(g,'#d29c6a',[0,-1.177,-43],[180,2.338,46])
  const slabs=stones([4,8,4,'#d3ab7b',['#e3bd8f','#dfb786','#e7c398','#dcb282']],17)
  const setts=stones([2.6,13,9,'#b98f66',['#cfa479','#c99d72','#d5ac82','#c4976b','#d9b48c']],5)
  lay(g,flat(new T.PlaneGeometry(180,72),[0,30]),slabs,0)
  // Streets, one gentle step darker, lead the eye from door to door.
  const w=4.4,road:[XZ,XZ,number][]=[
    [[0,-5.4],[0,12],5],[[4,16],[31,16.2],w],[[0,20],[0,41],w],[[-4,16],[-31,16.2],w],[[-29.8,4],[-29.8,18],3.4],[[-31,-2.9],[36,-2.9],2.6]
  ]
  road.forEach(([a,b,w],i)=>lay(g,ribbon(a,b,w),setts,.012+i*.003))
  kerbs(g,road)
  lay(g,flat(new T.CircleGeometry(plaza.radius,56),plaza.center),setts,.034)
  lay(g,flat(new T.RingGeometry(4,4.5,56),plaza.center),slabs,.04)
  lay(g,flat(new T.RingGeometry(plaza.radius-.45,plaza.radius,56),plaza.center),slabs,.041)
}
/**
 * Pale kerb stones line the streets. They are set flush, a few millimetres proud:
 * anything taller would swallow Aditi's feet where she steps across.
 */
function kerbs(g:T.Group,road:[XZ,XZ,number][]){
  const rng=random(411),pos:number[]=[],tint:number[]=[],index:number[]=[]
  const inside=(x:number,z:number,skip:number)=>Math.hypot(x-plaza.center[0],z-plaza.center[1])<plaza.radius+.1||z<-4.9
    ||road.some(([[ax,az],[bx,bz],w],i)=>{
      if(i===skip)return false
      const l=Math.hypot(bx-ax,bz-az),along=((x-ax)*(bx-ax)+(z-az)*(bz-az))/l,off=Math.abs((x-ax)*(bz-az)-(z-az)*(bx-ax))/l
      return along>-.15&&along<l+.15&&off<w/2+.12
    })
  road.forEach(([[ax,az],[bx,bz],w],i)=>{
    const l=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/l,uz=(bz-az)/l,y=.012+i*.003+.006
    for(const s of [-1,1])for(let at=0;at<l-.3;){
      const long=Math.min(l-at,.75+rng()*.45),mid=at+long/2,x=ax+ux*mid-uz*s*w/2,z=az+uz*mid+ux*s*w/2,tone=.92+rng()*.14
      at+=long
      if(inside(x,z,i))continue
      const n=pos.length/3,a=long/2-.012,b=.11
      for(const [p,q,h] of [[-a,-b,-.02],[a,-b,-.02],[a,b,-.02],[-a,b,-.02],[.02-a,.02-b,0],[a-.02,.02-b,0],[a-.02,b-.02,0],[.02-a,b-.02,0]]){
        pos.push(x+ux*p-uz*q,y+h,z+uz*p+ux*q);tint.push(tone,tone,tone)
      }
      index.push(n+4,n+6,n+5,n+4,n+7,n+6)
      for(let k=0;k<4;k++){const m=(k+1)%4;index.push(n+k,n+4+k,n+m,n+m,n+4+k,n+4+m)}
    }
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  geo.setIndex(index);geo.computeVertexNormals()
  mesh(g,geo,tinted('#e2c08e'),[0,0,0]).castShadow=false
}
function lawn(g:T.Group,x:number,z:number,w:number,d:number){
  box(g,'#f1d4a4',[x,.06,z],[w,.2,d],.09)
  box(g,'#97ad58',[x,.09,z],[w-.36,.2,d-.36],.09)
  mesh(g,turf(w-.5,d-.5,.03,Math.round(x)),tinted('#97ad58'),[x,.193,z]).castShadow=false
}
function bench(g:T.Group,[x,z]:XZ,turn:number){
  const b=group(g,[x,0,z],[0,turn,0])
  for(let i=0;i<3;i++)box(b,'#a9683f',[0,.46,-.16+i*.17],[1.7,.06,.14])
  for(let i=0;i<2;i++)box(b,'#a9683f',[0,.72+i*.19,-.3-i*.05],[1.7,.14,.05],0,[-.2,0,0])
  for(const s of [-1,1]){box(b,'#243842',[s*.66,.23,0],[.07,.46,.44]);box(b,'#243842',[s*.66,.66,-.29],[.07,.5,.06],0,[-.2,0,0])}
}
function fountain(g:T.Group){
  const f=group(g,[plaza.center[0],0,plaza.center[1]])
  cyl(f,'#f1d4a4',[0,.24,0],1.5,.48,1.58,undefined,32);ring(f,'#fff0d2',[0,.5,0],1.42,.1,[Math.PI/2,0,0])
  cyl(f,'#5fb0b4',[0,.44,0],1.36,.03,1.36,undefined,32)
  cyl(f,'#f1d4a4',[0,.95,0],.2,1,.3,undefined,16)
  cyl(f,'#f1d4a4',[0,1.5,0],.74,.18,.3,undefined,24);cyl(f,'#5fb0b4',[0,1.59,0],.66,.03,.66,undefined,24)
  cyl(f,'#f1d4a4',[0,1.85,0],.09,.55,.14,undefined,12);oval(f,'#efa858',[0,2.22,0],[.17,.2,.17])
  // Water leaves the bowl in still, glassy ribbons.
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    tube(f,'#cbeae4',[[Math.cos(a)*.66,1.6,Math.sin(a)*.66],[Math.cos(a)*.92,1.42,Math.sin(a)*.92],[Math.cos(a)*1.03,.46,Math.sin(a)*1.03]],.026,5)
  }
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7
    oval(f,['#c9573a','#f1b24a','#fff0d2'][i%3],[Math.cos(a)*1.74,.16,Math.sin(a)*1.74],[.16,.17,.16],undefined,7)
  }
}
function kiosk(g:T.Group,x:number,z:number){
  const k=group(g,[x,0,z])
  cyl(k,'#3f5a45',[0,.25,0],.72,.5,.78,undefined,20);cyl(k,'#f4dcae',[0,1.6,0],.62,2.3,.62,undefined,20)
  for(let i=0;i<5;i++){
    const a=i*1.257
    const p=group(k,[Math.sin(a)*.6,1.6,Math.cos(a)*.6],[0,a,0])
    box(p,['#c9573a','#5b7f99','#efa858','#7b8a45','#8f3f2c'][i],[0,0,.02],[.6,1.5,.05]);oval(p,'#fff0d2',[0,.2,.05],[.19,.19,.02],undefined,12)
  }
  cyl(k,'#3f5a45',[0,2.85,0],.86,.22,.7,undefined,20);oval(k,'#3f5a45',[0,2.96,0],[.7,.62,.7]);cyl(k,'#efa858',[0,3.68,0],.01,.4,.09)
}
function garland(g:T.Group,a:V,b:V){
  const rope=Array.from({length:15},(_,i):V=>{
    const t=i/14
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*Math.PI)*.8,a[2]+(b[2]-a[2])*t]
  })
  tube(g,'#6d4636',rope,.018,4)
  rope.slice(1,-1).forEach(p=>oval(g,lantern,[p[0],p[1]-.1,p[2]],[.09,.11,.09],undefined,8))
}

/**
 * Grass, wild flowers and fallen leaves: small copies that the graphics card places by itself.
 * They bring their own seeds and cast no shadows.
 */
function meadow(){
  const rng=random(2207),pick=<A,>(list:A[])=>list[Math.floor(rng()*list.length)],turn=()=>rng()*Math.PI*2
  const greens=['#86a24a','#97b154','#7a9a45','#a9bb5c','#8fa84c'],petals=['#fff4dc','#fff4dc','#ee7b5c','#f7c657','#e9a3a0']
  const autumn=['#c9c04a','#dcae49','#9eb53a','#e0924a','#c9763f'],grass:Copy[]=[],flowers:Copy[]=[],leaves:Copy[]=[]
  const trunk=(x:number,z:number)=>trees.some(([tx,tz])=>Math.hypot(tx-x,tz-z)<.3)
  for(const [x,z,w,d] of lawns){
    // Grass stands thicker in some places than in others; flowers gather where it is thin.
    for(let i=-w/2+.4;i<w/2-.3;i+=.42)for(let j=-d/2+.4;j<d/2-.3;j+=.42){
      const px=x+i+rng()*.36,pz=z+j+rng()*.36,thick=.5+.5*Math.sin(px*.9+Math.sin(pz*1.3)*1.4)*Math.cos(pz*.8+px*.23)
      if(trunk(px,pz))continue
      if(rng()<.28+thick*.6)grass.push({at:[px,.185,pz],turn:turn(),size:.15+thick*.09+rng()*.05,color:pick(greens),tall:.8+rng()*.5})
      else if(rng()<.42)flowers.push({at:[px,.185,pz],turn:turn(),size:.17+rng()*.09,color:pick(petals)})
    }
  }
  for(const [x,z,h] of trees){
    const onLawn=Math.abs(z-27)<3
    // A few blades find their way up around each trunk in the street.
    if(!onLawn)for(let i=0;i<7;i++){
      const a=i/7*Math.PI*2+rng(),r=.2*h+.07+rng()*.16
      grass.push({at:[x+Math.cos(a)*r,0,z+Math.sin(a)*r],turn:turn(),size:.12+rng()*.09,color:pick(greens),tall:.8+rng()*.5})
    }
    for(let i=0;i<14;i++){
      const a=rng()*Math.PI*2,r=.4+Math.sqrt(rng())*2.3*h,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,size=.13+rng()*.07
      const lawnAt=lawns.find(([lx,lz,w,d])=>Math.abs(px-lx)<w/2-.2&&Math.abs(pz-lz)<d/2-.2)
      if(pz<-5.3||solid(px,pz)||!lawnAt&&lawns.some(([lx,lz,w,d])=>Math.abs(px-lx)<w/2+.2&&Math.abs(pz-lz)<d/2+.2))continue
      leaves.push({at:[px,lawnAt?.215:level(px,pz)+.032,pz],turn:turn(),size,color:pick(autumn)})
    }
  }
  const all=new T.Group();all.add(scatter(tuft(),grass),scatter(blossom(),flowers),scatter(fallen(),leaves,26))
  return all
}
const footprints=[...places.slice(1).map(p=>[...p.front,p.turn,p.size[0],p.size[1]]),...houses.map(([x,z,t])=>[x,z,t*Math.PI/180,7,4])]
/** Whether a spot lies inside, or right up against, a building. */
const solid=(x:number,z:number)=>footprints.some(([fx,fz,turn,w,d])=>{
  const c=Math.cos(turn),n=Math.sin(turn),lx=(x-fx)*c-(z-fz)*n,lz=(x-fx)*n+(z-fz)*c
  return Math.abs(lx)<w/2+.2&&lz<.9&&lz>-d-.3
})

export interface City{world:T.Group;doors:Door[];extras?:T.Group}
let promise:Promise<City>|undefined
/** Built in short steps so the introduction stays responsive meanwhile. */
export function prepare(){return promise??=construct()}
const breathe=()=>new Promise<void>(done=>setTimeout(done))
async function construct():Promise<City>{
  await Promise.race([Promise.all(['600 74px Fraunces','650 34px DM'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))]).catch(()=>{})
  paintSigns()
  const world=new T.Group(),doors:Door[]=[],rng=random(83)
  // Ground and far bank are painted last (`late`): most of them is hidden, and hidden pixels cost nothing.
  const chunk=async(draw:(g:T.Group)=>void,late=0)=>{
    const g=new T.Group();draw(g);fuse(g,matte).traverse(o=>{o.renderOrder=late});world.add(g);await breathe()
  }
  await chunk(ground,2)
  for(let stop=1;stop<places.length;stop++){
    const site=build(stop)
    // Doors keep moving, so lift them out before the walls are merged.
    for(const door of site.doors){
      door.hinge.updateWorldMatrix(true,false)
      const m=door.hinge.matrixWorld.clone()
      door.hinge.removeFromParent();fuse(door.hinge,matte)
      const frame=new T.Group();frame.applyMatrix4(m);door.hinge.position.set(0,0,0);door.hinge.rotation.set(0,0,0)
      frame.add(door.hinge);world.add(frame);doors.push(door)
    }
    const holder=new T.Group();holder.add(site.g);world.add(fuse(holder,matte))
    if(site.cosy.children.length){
      site.cosy.position.copy(site.g.position);site.cosy.rotation.copy(site.g.rotation)
      const room=new T.Group();room.add(site.cosy)
      const lit=fuse(room,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}) as unknown as T.MeshLambertMaterial)
      lit.traverse(o=>{o.castShadow=false});world.add(lit)
    }
    await breathe()
  }
  // One chunk per side of town, so the houses behind the camera are skipped.
  const sideOf=([x,z]:typeof houses[number])=>x>44?'east':x<-46?'west':z>50?(x>3?'south-east':'south'):x>0?'lawn-east':'lawn-west'
  for(const part of new Set(houses.map(sideOf)))await chunk(g=>houses.forEach((at,i)=>{
    if(sideOf(at)!==part)return
    const [x,z,turn]=at,house=group(g,[x,0,z],[0,turn*Math.PI/180,0])
    facade(house,[0,0,0],i)
    if(turn===180&&z<57)rear(house,i)
  }))
  for(let n=-9;n<=9;n+=5)await chunk(g=>{
    for(let i=n;i<Math.min(n+5,10);i++){
      if(Math.abs(i)<2)continue
      facade(g,[i*7,-3,-40-rng()*3],i+9,false,true);facade(g,[i*7,-1,-26-rng()*2],i+10,false,true)
    }
  },1)
  await chunk(g=>{
    for(const x of [-24,0,24])bridge(g,x)
    for(let i=-44;i<=44;i++)for(const z of [-5.87,-20.2]){
      // Leave the bridges open at both ends.
      if([-24,0,24].some(b=>Math.abs(i-b)<2))continue
      box(g,'#efbe88',[i,.124,z],[.989,.254,.44]);cyl(g,'#335260',[i,.503,z],.048,.846,.048,undefined,6);box(g,'#294c5f',[i,.902,z],[1,.057,.08])
    }
  })
  await chunk(g=>{
    fountain(g);kiosk(g,-9.4,23.6)
    for(const at of lawns)lawn(g,...at)
    for(const [x,z,t] of [[-6.6,12,2.1],[6.8,19.2,-1.9],[-6.4,19.4,1.9],[18,22.8,Math.PI],[26,22.8,Math.PI],[-17.5,22.8,Math.PI],[-31,22.9,Math.PI]] as const)bench(g,[x,z],t)
    for(const [x,z] of [[-3.4,2.9],[3.4,2.9],[-3,24],[3,24],[11.6,18.7],[-11.6,18.7],[4.4,37.2],[-25.4,19.4]] as const)planter(g,[x,0,z],1.05)
    for(let i=0;i<9;i++){
      oval(g,['#c9573a','#f1b24a','#fff0d2'][i%3],[16+i*2,.26,25+Math.sin(i*2.3)*.4],[.3,.22,.3],undefined,8)
      oval(g,['#f1b24a','#e58d7a','#fff0d2'][i%3],[-32+i*2,.26,25+Math.sin(i*1.9)*.4],[.3,.22,.3],undefined,8)
    }
    garland(g,[-4.7,4.6,3.2],[4.7,4.6,3.2]);garland(g,[-8,3.9,12.6],[-6.6,3.9,21.6]);garland(g,[7.8,3.9,12.4],[6.6,3.9,21.6])
    lamps.forEach(([x,z])=>lamp(g,[x,0,z]))
    for(const [kind,x,z,turn] of dressing){
      if(kind==='bistro'){bistro(g,'#243842','#c9573a','#fff0d2',[x,0,z],turn);shadow(g,[x,.045,z],1.8,1.2)}
      else{
        const stack=group(g,[x,0,z],[0,turn,0]),heap=z<0?undefined:['#ee8a3c','#f1b24a','#c9573a']
        crate(stack,[0,0,0],[.72,.5,.5],0,heap);crate(stack,[.12,0,-.5],[.62,.62,.44],.18)
        if(!heap)crate(stack,[-.04,.5,-.02],[.5,.36,.42],-.35)
        shadow(g,[x,.045,z],1.6,1.4)
      }
    }
    for(const [x,z] of lamps.slice(0,6))flowerbox(g,[x+.62,.137,z])
  })
  // Leaves share one shape per bank; the far side needs far less detail.
  const canopy=(spots:[number,number,number,number][],detail:[number,number],per:number)=>{
    const g=new T.Group()
    const leaves=new T.InstancedMesh(knead(new T.SphereGeometry(1,...detail),.3,per,3.1),new T.MeshLambertMaterial(),spots.length*per)
    // A seed of its own: one more draw from `rng` would move every tree after this one.
    const turn=random(per+700),spin=new T.Quaternion(),at=new T.Vector3(),size=new T.Vector3(),up=new T.Vector3(0,1,0)
    let index=0
    for(const [x,y,z,h] of spots){
      cyl(g,'#794738',[x,y+1.52*h,z],.101*h,h*3,.207*h,undefined,8)
      for(const s of [-1,1])rod(g,'#794738',[x,y+1.6*h,z],[x+s*.756*h,y+2.9*h,z],.08,6)
      for(let j=0;j<per;j++){
        const m=new T.Matrix4(),a=j*2.4,d=Math.sqrt(j/per),s=rng()*.31+.55
        m.compose(at.set(x+h*d*Math.cos(a),y+h*(4.7-d*1.78+rng()*.42),z+h*d*Math.sin(a)),spin.setFromAxisAngle(up,turn()*Math.PI*2),size.set(h*s,h*s*1.16,h*s))
        leaves.setMatrixAt(index,m);leaves.setColorAt(index++,new T.Color(['#7e9e35','#9eb53a','#527c43','#8db543','#c3c847'][j%5]))
      }
      shadow(g,[x,y+.045,z],3*h,2.2*h)
    }
    leaves.castShadow=per>12;world.add(fuse(g,matte),leaves)
  }
  canopy(trees.map(([x,z,h])=>[x,Math.abs(z-27)<3?.18:0,z,h]),[12,9],15)
  await breathe()
  canopy(Array.from({length:35},(_,i):[number,number,number,number]=>[(i-17)*2.5,0,-22.2-rng()*1.2,.6+rng()*.5]).filter(([x])=>[-24,0,24].every(b=>Math.abs(x-b)>2)),[9,6],11)
  const extras=phone?undefined:meadow()
  if(extras)world.add(extras)
  // Merged meshes all start out at the origin. Move each one's origin to its middle,
  // so that three.js can draw the nearest first and skip whatever they hide.
  const middle=new T.Vector3()
  world.traverse(o=>{
    if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh)return
    o.geometry.computeBoundingBox();o.geometry.boundingBox!.getCenter(middle)
    o.geometry.translate(-middle.x,-middle.y,-middle.z);o.position.add(middle)
  })
  world.updateMatrixWorld(true)
  // Nothing here moves on its own, so three.js need not recompute it.
  world.traverse(o=>{o.matrixAutoUpdate=false})
  doors.forEach(d=>{d.hinge.matrixAutoUpdate=true})
  return {world,doors,extras}
}
