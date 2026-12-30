import * as T from 'three'
import {box,group,cyl,oval,random,rod,type V} from '../../lib/model'
import {bistro,gutter,hood,mansard,part,pots,railing,shutter,tinted,type Hood} from '../../lib/detail'
import {art,texture,shadow} from '../../lib/surface'
import {coat,dye} from '../../lib/pbr'
import {fittings,lantern,lateWindow,litWindow,roofing,shopGlass} from './mood'
const slate='#40526b',cream='#fee4ba',iron='#243842'
const fronts=['#27625b','#b74c37','#466689']
const walls=['#e9ab77','#f4ce95','#db855e','#fbe0b7']
const shutters=[['#5b7f99','#6c91aa'],['#7b8a45','#8d9c55'],['#b4593f','#c56a4e'],['#6b938a','#7da59b']]
const lead='#5a6d86',clay='#b9643f'
/** `far` houses across the river keep their plain fronts; nobody gets close. */
export function facade(p:T.Group,pos:V,i:number,near=false,far=false){
  const g=group(p,pos)
  const w=6.96,h=near?[9,7.84,10][i]:6+i%4*1.19
  box(g,walls[i%4],[0,h/2,-1.96],[w,h,3.92])
  for(const y of [h,h-.32,3.6,.15])box(g,cream,[0,y,-1.9],[7,.153,4.26])
  const roof=cyl(g,slate,[0,h+1,-1.96],3.53,2,4.89,[0,.7854,0],4)
  roof.scale.z=1
  roof.geometry.rotateY(.7854);roof.rotation.y=0;roof.scale.z=.636
  box(g,slate,[0,h+1.98,-1.96],[5.08,.2,3.25])
  for(const x of [-2.25,0,2.25]){
    box(g,cream,[x,h+.67,-.143],[.99,1.24,.87])
    box(g,slate,[x,h+1.35,-.143],[1.13,.16,1.03])
    part(g,'#527489',[x,h+.68,.304],[.62,.88,.048],'F')
  }
  for(let j=0;j<2;j++){
    box(g,walls[i%4],[2+j*.46,h+2,-1.39],[.4,1.64,.47])
    box(g,'#a25a3c',[2+j*.46,h+2.85,-1.39],[.46,.24,.54])
  }
  if(!far)trim(g,i,w,h,near)
  const floors=near?2:3
  for(let k=0;k<floors;k++){
    const y=near?4.61+k*(h-5.62):1.26+k*(h-2.68)/2
    for(let j=0;j<5;j++){
      const x=(j-2)*1.36
      part(g,cream,[x,y,.03],[1.03,1.65,.16])
      part(g,(j+k+i)%5===0?litWindow:(j*3+k*2+i)%4===1?lateWindow:'#516678',[x,y,.124],[.838,1.47,.05],'F')
      part(g,cream,[x,y,.16],[.057,1.5,.058],far?'F':'RLF')
      part(g,cream,[x,y+.33,.158],[.91,.067,.053],far?'F':'UDF')
      if(near){
        box(g,cream,[x,y-.767,.259],[1.27,.13,.58])
        railing(g,iron,[x,y-.72,.528],1.17,.55,8)
        if((j+k)%2===1)flowerbox(g,[x,y-.6,.55])
      }
    }
  }
  if(near)coat(g,fittings,{[iron]:'iron'})
  if(!near)return
  const col=fronts[i]
  box(g,col,[0,1.68,.082],[6.77,3.42,.193],.055)
  for(let j=-2;j<=2;j++){
    const x=j*1.29
    box(g,'#f6bc69',[x,1.39,.19],[1.21,2.66,.102],.031)
    if(j===0)continue // The door is hung by buildings.ts.
    box(g,shopGlass,[x,1.39,.249],[1.09,2.56,.09])
    box(g,col,[x,2.09,.32],[1.1,.092,.1])
    if(i===1){
      art(g,texture(300,400,c=>{
        c.fillStyle=j>0?'#f9bc7e':'#fee4b3';c.fillRect(0,0,300,400)
        for(let k=0;k<6;k++){
          c.fillStyle=['#b94226','#ed813d','#324f59','#479683','#f4be41','#fff4e2'][(k+j+3)%6]
          c.beginPath();c.arc(150+Math.cos(k*j)*80,70+58*k,68,0,7);c.fill()
        }
      }),[x,1.27,.303],.96,1.39)
    }else{
      box(g,col,[x,1.16,.338],[.068,1.81,.084])
      flowerbox(g,[x,.56,.502])
    }
  }
  for(let j=-8;j<=8;j++){
    const stripe=j%2?cream:col
    box(g,stripe,[j*.389,2.567,.747],[.394,.12,1.432],.031,[.355,0,0],1)
    box(g,stripe,[j*.389,2.224,1.381],[.392,.28,.121],.057,undefined,1)
  }
  if(i===0)for(const x of [-2,2]){
    coat(bistro(g,iron,col,'#ba643d',[x,0,1.54]),fittings,{[iron]:'iron'})
    shadow(g,[x,.02,1.54],1.71,1.33)
  }
}
/** Stonework, ironwork and roofing. Its own seed per house: no two match, and every visit is the same. */
function trim(g:T.Group,i:number,w:number,h:number,near:boolean){
  const rng=random(4001+i*7919+(near?53:0));rng()
  const pick=(n:number)=>Math.floor(rng()*n)
  const roof=mansard(g,tinted(slate),[0,h,-1.96],[2.5,1.59],[3.46,2.2],2,i*11+(near?5:1),
    near?{tile:[.4,.3],scallop:.07}:{tile:[9,.34],lift:.06})
  if(near)dye(roof,roofing)
  // Lead ridge around the flat top, and clay pots on the chimneys.
  for(const s of [-1,1]){box(g,lead,[0,h+2.08,-1.96+s*1.6],[5.2,.1,.12]);box(g,lead,[s*2.54,h+2.08,-1.96],[.12,.1,3.3])}
  const smoke=1+pick(2)
  for(let j=0;j<2;j++)pots(g,clay,[2+j*.46,h+2.95,-1.39],.44,smoke)
  if(!near&&pick(2)){box(g,walls[(i+1)%4],[-1.9,h+2.4,-2.6],[.9,.9,.5]);box(g,'#a25a3c',[-1.9,h+2.9,-2.6],[1,.12,.6]);pots(g,clay,[-1.9,h+2.95,-2.6],.86,3)}
  if(!near&&pick(3)===0)box(g,lead,[.1,h+2.14,-1.9],[1.5,.16,1.1])
  gutter(g,'#4b5b66',h+.12,.29,w,rng()>.5?1:-1)
  for(let k=-12;k<=12;k++)if(near||k%2===0)part(g,cream,[k*.275,h-.17,.09],[near?.13:.2,.15,.18],near?'RLDF':'RDF')
  // Windows sit where facade() puts them.
  const rise=near?h-5.62:(h-2.68)/2,first=near?4.61:1.26,floors=near?2:3,roomy=near||rise>2
  const hoods:Hood[]=['slab','key','peak'],top=hoods[near?[1,0,2][i]:pick(3)]
  const [wood,slat]=shutters[near?3:pick(4)],shut=near?i===0:pick(3)>0,balcony=!near&&roomy?pick(3):0
  for(let k=0;k<floors;k++)for(let j=-2;j<=2;j++){
    const x=j*1.36,y=first+k*rise
    if(roomy&&(near||k>0||top!=='peak'))hood(g,cream,[x,y+.82,.02],1.12,k===floors-1&&top==='peak'?'slab':top)
    if(shut&&(near||k>0))for(const s of [-1,1])shutter(g,wood,slat,[x+s*.6,y,.13],.15,1.62,0)
  }
  if(balcony){
    const y=first+balcony*rise-.9
    box(g,cream,[0,y,.2],[6.7,.1,.46]);railing(g,iron,[0,y+.04,.38],6.6,.62,30)
    for(let n=-2;n<=2;n++)part(g,cream,[n*1.6,y-.12,.12],[.14,.2,.24],'RLF')
  }
  if(near||pick(2))for(let k=0,y=near?3.95:.5;y<h-.55;k++,y+=.42)for(const s of [-1,1])
    part(g,k%2?'#fbd9a6':cream,[s*(w/2-(k%2?.13:.2)),y,-.13],[k%2?.3:.44,.37,.32],s>0?'RLF':'LRF')
  if(near)return
  // A painted front door, in place of the middle window downstairs.
  const color=['#b0492f','#3f6f73','#4d6d92','#6f7d3d'][pick(4)]
  part(g,cream,[0,1.2,.13],[1.24,2.1,.16],'RLUF');part(g,color,[0,1.17,.2],[.92,1.96,.06],'RLUF')
  for(const s of [-1,1])for(const [y,t] of [[.72,.72],[1.6,.74]])part(g,'#ffe3b0',[s*.21,y,.226],[.3,t,.02],'F'),part(g,color,[s*.21,y,.232],[.25,t-.05,.02],'F')
  oval(g,'#efa858',[.1,1.12,.26],[.035,.035,.035],undefined,7)
}
/** The backs of houses that turn away from the bird's-eye view. */
export function rear(p:T.Group,i:number){
  const h=6+i%4*1.19,rise=(h-2.68)/2
  for(let k=0;k<3;k++)for(const x of [-2.1,0,2.1]){
    const y=1.26+k*rise
    part(p,cream,[x,y,-3.93],[1,1.42,.09],'RLUB')
    part(p,(k*2+x*10+i)%5===0?litWindow:'#516678',[x,y,-3.96],[.82,1.24,.07],'B')
    part(p,cream,[x,y,-3.98],[.055,1.26,.07],'RLB');part(p,cream,[x,y-.76,-3.99],[1.12,.09,.14],'RLUB')
  }
  gutter(p,'#4b5b66',h+.12,-4.2,6.96,i%2?1:-1)
}
export function flowerbox(p:T.Group,pos:V){
  const g=group(p,pos)
  box(g,'#a84e31',[0,0,0],[.974,.24,.34])
  for(let j=-3;j<=3;j++){
    oval(g,'#698129',[j*.133,.188,.02],[.147,.17,.165],undefined,7)
    oval(g,j%2?'#ffc852':'#ee5150',[j*.133,.265+.05*Math.cos(j*4),.143],[.097,.108,.096],undefined,7)
  }
}
export function lamp(p:T.Group,pos:V){
  const g=group(p,pos)
  cyl(g,iron,[0,1.5,0],.056,3,.083,undefined,10)
  cyl(g,iron,[0,.27,0],.116,.54,.19,undefined,14)
  for(const h of [.12,.54,2.77])cyl(g,iron,[0,h,0],.167,.085,.167,undefined,14)
  cyl(g,lantern,[0,3.16,0],.299,.65,.196,undefined,4)
  for(let i=0;i<4;i++){
    const b=group(g,[0,0,0],[0,i*1.57,0])
    rod(b,iron,[0,2.834,.198],[0,3.5,.3],.025,5)
  }
  cyl(g,iron,[0,3.653,0],.051,.342,.405,undefined,4)
  oval(g,'#ebac4e',[0,3.889,0],[.078,.11,.078],undefined,9)
  coat(g,fittings,{[iron]:'iron','#ebac4e':'brass'})
}
