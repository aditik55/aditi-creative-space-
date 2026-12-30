import * as T from 'three'
import {box,cyl,fuse,group,oval,ring,rod,tube} from '../../lib/model'
import {coat,enamel,fit,timber} from '../../lib/pbr'
import {grain,shadow,texture} from '../../lib/surface'
import {book,coffee,colors,computer,plant,poster,windowView} from './props'
export function studio(){
  const scene=new T.Group()
  const wall=grain('#f2b780'),wood=timber('#d18a54'),fittings=enamel(1),plank:[number,number]=[2.9,1.95]
  box(scene,wall,[3.31,1,-2.26],[6,8,.24])
  box(scene,wall,[-5.89,1,-2.26],[5,8,.24])
  for(const y of [-1.33,4.68])box(scene,wall,[-1.54,y,-2.26],[3.8,2.92,.24])
  box(scene,wall,[3.64,1,1],[.2,7,6.3])
  for(let i=0;i<14;i++)fit(box(scene,wood,[0,-1.58,i*.43-2],[10,.15,.426]),plank,i*.21)
  windowView(scene)
  for(const x of [-1.75,2.49])for(const z of [-.08,1.26])fit(cyl(scene,wood,[x,-.8,z],.104,1.48,.077),plank)
  fit(box(scene,wood,[.06,-.09,.67],[5.58,.18,1.89],.057),plank)
  box(scene,'#8d4d34',[.06,-.21,.66],[5.37,.16,1.69],.03)
  const seat=group(scene)
  box(seat,'#a94838',[1,.0,-1.21],[1.42,1.5,.37],.18)
  box(seat,'#e08255',[1,.02,-1.09],[1.35,1.43,.31],.15)
  box(seat,'#a94838',[1,-.98,-.5],[1.34,.24,1.3],.145)
  cyl(seat,'#6a4841',[1,-1.25,-.6],.088,.5)
  coat(seat,fittings,{},'leather')
  coat(computer(scene),fittings,{},'satin')
  coat(coffee(scene,[1.83,.003,.962]),fittings,{'#62311e':'glaze'},'glaze')
  for(let i=0;i<3;i++)book(scene,[2.21,.054+i*.112,.126],colors[2-i],false,.2-i*.14)
  plant(scene,[2.458,.337,.1],.66)
  book(scene,[-.76,.056,1.16],colors[1],false,-.21)
  rod(scene,'#ed8833',[-.91,.13,1.01],[-.6,.13,1.28],.018)
  shadow(scene,[1.24,.004,1.43],1.41,.44)
  book(scene,[1.28,.056,1.46],colors[0],false,-.22)
  book(scene,[1.3,.169,1.44],colors[2],false,-.06)
  cylinderPencils(scene)
  plant(scene,[-1.32,0,.85],1.12)
  plant(scene,[2.42,0,1.48],1.2)
  poster(scene,[.99,1.64,-2.092],.83,1.076,0,-.04)
  poster(scene,[1.92,1.46,-2.09],.44,.54,2,.09)
  poster(scene,[2.49,1.26,-2.09],.376,.45,1,-.08)
  for(let i=0;i<2;i++){
    const y=i?2.23:.45
    fit(box(scene,wood,[2.02,y,-1.86],[2.66,.099,.56],.024),plank,.3+i*.3)
    shadow(scene,[2.02,y-.115,-2.129],3.78,.53,true)
    for(const x of [1.62,3.12]){
      box(scene,'#d39a45',[x,y-.17,-2.115],[.05,.25,.03],.008)
      tube(scene,'#d39a45',[[x,y-.27,-2.1],[x,y-.2,-1.98],[x,y-.07,-1.72]],.014,6)
    }
    for(let j=0;j<8;j++)book(scene,[1.41+j*.121,y+.341,-1.825],colors[(j+i)%6],true,j===7?-.17:0)
    plant(scene,[i?2.82:1.02,y+.05,-1.81],1.21,true)
    if(!i)for(let j=0;j<4;j++)book(scene,[2.789,y+.11+j*.113,-1.8],colors[j])
    else {
      const vase=group(scene)
      oval(vase,'#78aca2',[1,y+.32,-1.8],[.21,.275,.21])
      cyl(vase,'#78aca2',[1,y+.586,-1.8],.1,.203)
      coat(vase,fittings,{},'glaze')
    }
  }
  const light=new T.MeshBasicMaterial({color:'#fff9c3'})
  const halo=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    map:texture(64,64,c=>{
      const grad=c.createRadialGradient(32,32,0,32,32,32)
      grad.addColorStop(0,'#ffdd76c4');grad.addColorStop(.4,'#ffba4e37');grad.addColorStop(1,'#ff974300')
      c.fillStyle=grad;c.fillRect(0,0,64,64)
    })})
  const path=(t:number):[number,number,number]=>[.05+3.5*t,2.96-.8*Math.sin(t*3.14),-1.46]
  tube(scene,'#774837',Array.from({length:15},(_,i)=>path(i/14)),.011)
  for(let i=0;i<13;i++){
    const [x,y,z]=path(i/13)
    cyl(scene,'#855735',[x,y-.043,z],.021,.089)
    const glow=new T.Mesh(new T.PlaneGeometry(.57,.57),halo)
    glow.position.set(x,y-.118,z+.06);scene.add(glow)
    oval(scene,light,[x,y-.118,z],[.045,.057,.045])
  }
  coat(scene,fittings,{'#d39a45':'brass','#855735':'brass','#e9a34b':'brass','#ce6745':'satin','#f8b039':'satin','#ffd794':'satin'})
  // Nearest first: Aditi, the monitor's picture, the things on the desk, the wood and at last the wall.
  // Whatever ends up hidden then costs nothing.
  fuse(scene,new T.MeshLambertMaterial({vertexColors:true})).children.forEach(o=>{
    const m=(o as T.Mesh).material as T.Material
    if(!m.transparent)o.renderOrder=m.name==='Portal'?.5:m===wood?2:m===wall||m instanceof T.MeshBasicMaterial?3:1
  })
  return scene
}
function cylinderPencils(scene:T.Group){
  const g=group(scene,[-.204,0,1.36])
  shadow(g,[0,.006,0],.52,.42)
  cyl(g,'#f8b039',[0,.129,0],.13,.25,.111)
  ring(g,'#ffd794',[0,.254,0],.123,.013,[1.57,0,0])
  for(let j=0;j<6;j++){
    const pen=group(g,[0,.16,0],[Math.sin(j)*.34,0,(j-3)*.143])
    const h=.343+.059*Math.cos(j*3)
    cyl(pen,colors[j],[0,h/2,0],.019,h,.019,undefined,7)
    cyl(pen,'#ffe5ae',[0,h+.034,0],.002,.069,.019)
  }
}
