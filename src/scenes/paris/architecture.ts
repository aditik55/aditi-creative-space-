import * as T from 'three'
import {box,group,cyl,oval,rod,type V} from '../../lib/model'
import {art,texture,shadow} from '../../lib/surface'
const slate='#40526b',cream='#fee4ba',iron='#243842'
const fronts=['#27625b','#b74c37','#466689']
const walls=['#e9ab77','#f4ce95','#db855e','#fbe0b7']
function sign(p:T.Group,title:string,col:string){
  const surface=texture(768,108,c=>{
    c.fillStyle=col;c.fillRect(0,0,768,108);c.fillStyle='#fff2c9'
    c.textAlign='center';c.font='bold 60px Georgia';c.fillText(title,384,75)
    c.strokeStyle='#ffe3ab';c.lineWidth=4;c.strokeRect(5,5,758,98)
  })
  art(p,surface,[0,3.25,.211],6.35,.83)
}
export function facade(p:T.Group,pos:V,i:number,near=false){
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
    box(g,'#527489',[x,h+.68,.304],[.62,.88,.048])
  }
  for(let j=0;j<2;j++){
    box(g,walls[i%4],[2+j*.46,h+2,-1.39],[.4,1.64,.47])
    box(g,'#a25a3c',[2+j*.46,h+2.85,-1.39],[.46,.24,.54])
  }
  const floors=near?2:3
  for(let k=0;k<floors;k++){
    const y=near?4.61+k*(h-5.62):1.26+k*(h-2.68)/2
    for(let j=0;j<5;j++){
      const x=(j-2)*1.36
      box(g,cream,[x,y,.03],[1.03,1.65,.16])
      box(g,(j+k+i)%5?'#516678':'#feb153',[x,y,.124],[.838,1.47,.05])
      box(g,cream,[x,y,.16],[.057,1.5,.058])
      box(g,cream,[x,y+.33,.158],[.91,.067,.053])
      if(near){
        box(g,cream,[x,y-.767,.259],[1.27,.13,.58])
        box(g,iron,[x,y-.169,.528],[1.17,.066,.067])
        for(let n=-4;n<=4;n++)box(g,iron,[x+n*.14,y-.44,.528],[.031,.6,.036])
        if((j+k)%2===1)flowerbox(g,[x,y-.6,.55])
      }
    }
  }
  if(!near)return
  const col=fronts[i]
  box(g,col,[0,1.68,.082],[6.77,3.42,.193],.055)
  sign(g,['CAFÉ   DES   FLEURS','ATELIER   LUMIÈRE','HÔTEL   ÉTOILE'][i],col)
  for(let j=-2;j<=2;j++){
    const x=j*1.29
    box(g,'#f6bc69',[x,1.39,.19],[1.21,2.66,.102],.031)
    box(g,j===0?'#293443':'#3a525b',[x,1.39,.249],[1.09,2.56,.09])
    box(g,col,[x,2.09,.32],[1.1,.092,.1])
    if(j===0){
      cyl(g,'#efa858',[.41,1.08,.385],.063,.18)
      continue
    }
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
    box(g,stripe,[j*.389,2.567,.747],[.394,.12,1.432],.031,[.355,0,0])
    box(g,stripe,[j*.389,2.224,1.381],[.392,.28,.121],.057)
  }
  if(i===0)for(const x of [-2,2]){
    const table=group(g,[x,0,1.54])
    cyl(table,iron,[0,.424,0],.058,.84)
    cyl(table,'#ba643d',[0,.85,0],.517,.088)
    shadow(table,[0,.02,0],1.71,1.33)
    for(const s of [-1,1]){
      cyl(table,iron,[s*.677,.25,0],.06,.5)
      cyl(table,col,[s*.677,.53,0],.287,.089)
      box(table,col,[s*.91,.749,0],[.109,.45,.54],.044)
    }
  }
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
  cyl(g,iron,[0,1.5,0],.056,3,.083)
  cyl(g,iron,[0,.27,0],.116,.54,.19)
  for(const h of [.12,.54,2.77])cyl(g,iron,[0,h,0],.167,.085)
  cyl(g,'#ffd47d',[0,3.16,0],.299,.65,.196,undefined,4)
  for(let i=0;i<4;i++){
    const b=group(g,[0,0,0],[0,i*1.57,0])
    rod(b,iron,[0,2.834,.198],[0,3.5,.3],.025)
  }
  cyl(g,iron,[0,3.653,0],.051,.342,.405,undefined,4)
  oval(g,'#ebac4e',[0,3.889,0],[.078,.11,.078])
}
