import * as T from 'three'
import {mesh,random,type V} from './model'
export function texture(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void){
  const c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d')!)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
export function art(p:T.Object3D,map:T.Texture,pos:V,w:number,h:number,lit=true){
  const mat=lit?new T.MeshStandardMaterial({map}):new T.MeshBasicMaterial({map})
  const o=mesh(p,new T.PlaneGeometry(w,h),mat,pos)
  o.castShadow=false;o.receiveShadow=lit;return o
}
export function grain(color:string,wood=false){
  const rng=random(1)
  const map=texture(1024,512,c=>{
    c.fillStyle=color;c.fillRect(0,0,1024,512)
    if(wood)for(let i=0;i<450;i++){
      const y=rng()*512;c.strokeStyle=rng()>.5?'#9e471820':'#ffda9c42';c.lineWidth=rng()*3
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(250,y+30*rng(),590,y-30*rng(),1024,y);c.stroke()
    }
    for(let i=0;i<50000;i++){
      c.fillStyle=rng()>.5?'#ffffff17':'#6c32121a';c.fillRect(rng()*1024,rng()*512,wood?4:1,1)
    }
  })
  return new T.MeshStandardMaterial({map,roughness:.86})
}
let shade:T.MeshBasicMaterial
export function shadow(p:T.Object3D,pos:V,w:number,d:number,wall=false){
  shade??=new T.MeshBasicMaterial({map:texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#47180eb0');g.addColorStop(.5,'#54190b52');g.addColorStop(1,'#59211200')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  }),transparent:true,depthWrite:false})
  return mesh(p,new T.PlaneGeometry(w,d),shade,pos,[wall?0:-Math.PI/2,0,0])
}
