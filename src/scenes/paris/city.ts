import * as T from 'three'
import {batch,box,cyl,oval,group,random,rod,tube,type V} from '../../lib/model'
import {shadow} from '../../lib/surface'
import {facade,flowerbox,lamp} from './architecture'
function bridge(p:T.Group,x:number){
  const g=group(p,[x,0,-13])
  box(g,'#d7a279',[0,-.28,0],[3,.56,14.2])
  for(const s of [-1,1]){
    for(let j=-7;j<=7;j++){
      box(g,'#f0bf87',[s*1.43,.278,j],[.173,.56,.21])
    }
    box(g,'#ffe0af',[s*1.43,.59,0],[.243,.11,14.2])
    for(let j=-1;j<=1;j++){
      tube(g,'#ffdda4',Array.from({length:15},(_,k)=>{
        const a=k/14*Math.PI
        return [s*1.414,-2.08+1.532*Math.sin(a),j*4.64+2.32*Math.cos(a)] as V
      }),.162)
    }
  }
  for(let i=-1.5;i<2;i++)box(g,'#bd805f',[0,-1.45,i*4.64],[2.94,2,.677])
}
export function city(){
  const g=new T.Group(),rng=random(83)
  box(g,'#e2b989',[0,-1.177,3],[93,2.34,18])
  box(g,'#d29c6a',[0,-1.177,-33],[99,2.338,26])
  box(g,'#ac805e',[0,-.022,4.55],[92,.054,3.3])
  for(let i=-35;i<36;i++){
    box(g,'#f5cd99',[i,.019,2.814],[.978,.108,.319])
    box(g,'#eee0ba',[i*2,.01,4.55],[.86,.021,.083])
    for(const z of [-5.87,-20.2]){
      box(g,'#efbe88',[i,.124,z],[.989,.254,.44])
      cyl(g,'#335260',[i,.503,z],.048,.846)
      box(g,'#294c5f',[i,.902,z],[1,.057,.08])
    }
  }
  for(let i=0;i<3;i++)facade(g,[(i-1)*7,0,-4.53],i,true)
  for(let i=-6;i<=6;i++){
    facade(g,[i*7,-3,-37-rng()*3],i+6)
    if(Math.abs(i)>1)facade(g,[i*7,-1,-26-rng()*2],i+7)
  }
  bridge(g,-18);bridge(g,19)
  // Shared geometry for the leaves across both banks.
  const leaves=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial(),1200)
  let index=0
  function tree(x:number,z:number,h:number){
    cyl(g,'#794738',[x,1.52*h,z],.101*h,h*3,.207*h,undefined,8)
    for(const s of [-1,1])rod(g,'#794738',[x,1.6*h,z],[x+s*.756*h,2.9*h,z],.08)
    for(let j=0;j<15;j++){
      const m=new T.Matrix4(),a=j*2.4,d=Math.sqrt(j/15),s=rng()*.31+.55
      m.makeScale(h*s,h*s*1.16,h*s).setPosition(x+h*d*Math.cos(a),h*(4.7-d*1.78+rng()*.42),z+h*d*Math.sin(a))
      leaves.setMatrixAt(index,m)
      leaves.setColorAt(index++,new T.Color(['#7e9e35','#9eb53a','#527c43','#8db543','#c3c847'][j%5]))
    }
    shadow(g,[x,.018,z],3,2.153)
  }
  for(let i=-18;i<=18;i++)tree(i*2.26,-21.86-rng()*1.22,.52+rng()*.54)
  for(const x of [-27,-24,-21,-12,-10.55,10.89,12.01,21,24,27])tree(x,-3.83,rng()*.34+.8)
  for(const x of [-20,-11,-3.47,3.52,10.29,17.72,20.81]){
    lamp(g,[x,0,-1.67])
    flowerbox(g,[x+.56,.137,-1.67])
  }
  const cloud=new T.MeshBasicMaterial({color:'#fff8e7'})
  for(let i=0;i<13;i++){
    const x=rng()*90-45,y=9+rng()*16
    for(let j=0;j<6;j++)oval(g,cloud,[x+j*1.41,y,-42],[2.39,.74+rng()*1.59,1.7],undefined,10)
  }
  // Small stitched balloon above the far bank.
  const balloon=group(g,[-12.8,14,-25])
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6
    const lobe=group(balloon,[0,0,0],[0,a,0])
    oval(lobe,j%2?'#e86033':'#fff0c5',[0,0,.66],[.444,1.52,.727],[.13,0,0])
    if(j%3===0)rod(lobe,'#805232',[0,-1.23,.451],[0,-2.08,.236],.021)
  }
  cyl(balloon,'#e69c4f',[0,-2.22,0],.342,.43,.261)
  const surface=new T.MeshStandardMaterial({color:'#439fb0',roughness:.32})
  box(g,surface,[0,-2.21,-13],[110,.16,15])
  for(let i=0;i<330;i++)box(g,i%3?'#8cd5c9':'#fcedbe',[(rng()-.5)*66,-2.124,-6-rng()*14],[.2+rng()*1.34,.024,.048+rng()*.08])
  leaves.count=index;leaves.castShadow=true
  const world=batch(g)
  world.add(leaves)
  return world
}
