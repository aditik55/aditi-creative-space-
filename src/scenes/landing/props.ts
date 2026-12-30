import * as T from 'three'
import {box,group,mesh,oval,ring,cyl,rod,tube,random,type V} from '../../lib/model'
import {keycap} from '../../lib/detail'
import {art,shadow,texture} from '../../lib/surface'
const cream='#ffebc7', gold='#e9a34b', rose='#de6746'
export const colors=[rose,'#548480','#e7a14a','#8c5263','#5988a7',cream]
export function plant(p:T.Group,pos:V,s:number,hanging=false){
  const g=group(p,pos);g.scale.setScalar(s)
  const pot=hanging?cream:'#ce6745'
  shadow(g,[0,.003,0],.73,.6)
  cyl(g,pot,[0,.13,0],.193,.26,.145)
  ring(g,pot,[0,.25,0],.181,.024,[1.57,0,0])
  cyl(g,'#663d32',[0,.253,0],.175,.01)
  for(let i=0;i<28;i++){
    const a=i*2.4, f=i/28
    const b=group(g,[0,.25,0],[0,a,0])
    const h=.63-f*.56
    rod(b,'#557340',[0,0,0],[.05+f*.22,h*.66,0],.007)
    oval(b,['#659447','#93b548','#487947','#759a39'][i%4],[.07+f*.27,h*.75,0],[.066,.19-f*.07,.034],[0,0,-.27-f*1.25],10)
  }
  if(hanging)for(let j=-1;j<=1;j++){
    const end=.52+.48*Math.cos(j*4+1)**2
    tube(g,'#607138',[[0,.29,0],[j*.134,.29,.2],[j*.144,.11,.28],[j*.23,-end,.32]],.009)
    for(let i=0;i<13;i++)oval(g,i%2?'#598134':'#88a542',[j*(.14+i*.007)+.048*(-1)**i,.25-i*(end+.25)/13,.31],[.059,.095,.025],[.24,0,(-1)**i*.65],10)
  }
}
export function book(p:T.Group,pos:V,color:string,vert=false,ang=0){
  const g=group(p,pos,[0,vert?0:ang,vert?1.57+ang:0])
  box(g,cream,[0,0,0],[.56,.084,.36])
  // Leaves of paper show at the open edges; a shelved book hides them.
  if(!vert)for(const y of [-.031,-.018,-.004,.011,.024])box(g,'#e3c493',[0,y,-.001],[.5625,.0035,.3625])
  for(const y of [-.048,.048])box(g,color,[0,y,0],[.58,.016,.39],.006,undefined,1)
  box(g,color,[0,0,.185],[.58,.111,.04],.019)
  for(const x of [-.22,-.19,.23])box(g,gold,[x,0,.207],[.009,.088,.003])
  box(g,cream,[0,0,.207],[.18,.014,.004])
}
export function poster(p:T.Group,pos:V,w:number,h:number,kind:number,angle=0){
  const g=group(p,pos,[0,0,angle])
  box(g,'#a36340',[0,0,0],[w+.064,h+.064,.05],.014)
  box(g,cream,[0,0,.026],[w,h,.01])
  art(g,texture(300,400,c=>{
    c.fillStyle=['#f2b384','#88b6b4','#ffdfac'][kind];c.fillRect(0,0,300,400)
    const dot=(x:number,y:number,r:number,col:string)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
    dot(210,100,47,kind===2?rose:cream)
    for(let i=0;i<3;i++)dot(i%2?270:8,440+i*58,245,['#e58753','#73968c','#365f67'][i])
    if(kind!==2){
      c.fillStyle='#3e4450'
      for(let j=0;j<2;j++){
        c.beginPath();c.moveTo(135,41);c.lineTo(131,131);c.lineTo(108,238);c.lineTo(64,334)
        c.lineTo(88,334);c.lineTo(125,265);c.lineTo(140,265);c.fill()
        c.translate(270,0);c.scale(-1,1)
      }
      c.fillRect(96,231,78,12);c.fillRect(116,159,38,9)
    }else for(let i=0;i<13;i++){dot(i*25,340+28*Math.sin(i),10,cream)}
  }),[0,0,.034],w*.88,h*.9)
}
export function windowView(p:T.Group){
  const rng=random(8)
  const sky=texture(960,768,c=>{
    const bg=c.createLinearGradient(0,0,0,620)
    bg.addColorStop(0,'#74c4ee');bg.addColorStop(1,'#fff0c2')
    c.fillStyle=bg;c.fillRect(0,0,960,768)
    for(let i=0;i<6;i++){
      const x=rng()*940,y=rng()*360
      for(let j=0;j<7;j++){c.fillStyle='#fffbed';c.beginPath();c.arc(x+j*24,y,20+rng()*37,0,7);c.fill()}
    }
    for(let k=0;k<3;k++)for(let x=-20;x<1000;x+=84){
      const y=490+k*100-rng()*95
      c.fillStyle=['#c8c1b8','#f5c49c','#e89765'][k];c.fillRect(x,y,83,380)
      c.fillStyle=['#9baabd','#6b8997','#667790'][k];c.fillRect(x+5,y-29,73,30);c.fillRect(x+14,y-48,10,24)
      for(let i=0;i<6;i++)c.fillRect(x+9+i%3*24,y+13+Math.floor(i/3)*43,14,25)
    }
    for(let i=0;i<240;i++){
      c.fillStyle=['#98be4e','#c8d546','#79ac57','#aecd61'][i%4]
      c.beginPath();c.arc(rng()*980,765-rng()*118,30*rng()+15,0,7);c.fill()
    }
  })
  art(p,sky,[-1.54,1.61,-2.55],4.36,3.84,false)
  for(const x of [-3.36,-2.48,-1.53,-.58,.28])box(p,cream,[x,1.65,-2.06],[.084,3.15,.18],.015).castShadow=false
  for(const y of [.14,1.42,2.65,3.22])box(p,cream,[-1.54,y,-2.06],[3.68,.09,.18],.015).castShadow=false
  box(p,cream,[-1.54,.09,-1.99],[3.92,.13,.53],.036)
  for(let i=0;i<7;i++){
    const x=.37-i*.066
    tube(p,i%2?'#ffdf9a':'#f9c77d',[[x-.2,3.38,-1.72],[x-.14,2.36,-1.72],[x+.1,1.26,-1.72],[x,.24,-1.72]],.097)
  }
  plant(p,[-.62,.17,-1.79],.84)
}
export function computer(p:T.Group){
  const desk=group(p),g=group(desk,[-.62,0,.27],[0,.37,0])
  shadow(g,[0,.004,0],1.65,.85)
  box(g,'#edab83',[0,.03,0],[.63,.055,.41],.024)
  box(g,cream,[0,.24,-.06],[.23,.43,.135],.04)
  const shell=group(g,[0,.77,0],[-.08,0,0])
  box(shell,'#c6775c',[0,0,-.07],[1.48,1.045,.23],.1)
  box(shell,'#ffd3aa',[0,0,.025],[1.53,1.08,.19],.085)
  box(shell,'#fff1d7',[0,0,.102],[1.5,1.053,.07],.035)
  box(shell,'#663d39',[0,.046,.129],[1.386,.849,.04],.02)
  const screen=art(shell,texture(768,460,c=>{
    const sky=c.createLinearGradient(0,0,0,460)
    sky.addColorStop(0,'#789bdc');sky.addColorStop(.5,'#fba4ae');sky.addColorStop(1,'#ffd282')
    c.fillStyle=sky;c.fillRect(0,0,768,460)
    const rng=random(22)
    for(let i=0;i<70;i++){
      c.fillStyle='#fff8dc';c.font=(9+rng()*21)+'px serif';c.fillText('✦',rng()*760,rng()*340)
    }
    for(let j=0;j<3;j++)for(let i=0;i<23;i++){
      c.fillStyle=['#ffe2bc','#ffb4a5','#db8398'][j];c.beginPath()
      c.arc(i*39,359+75*Math.sin(i/6)+j*53,rng()*35+64,0,7);c.fill()
    }
    c.fillStyle='#fff5da';c.font='150px serif';c.textAlign='center';c.fillText('♥',386,253)
  }),[0,.046,.151],1.349,.813,false)
  screen.material.name='Portal'
  oval(shell,rose,[0,-.445,.14],[.028,.028,.008])
  for(let i=0;i<5;i++)oval(shell,'#a4735b',[.48+i*.031,-.445,.138],[.008,.008,.006])
  const k=group(desk,[.31,.018,.941],[0,.12,0])
  shadow(k,[0,-.015,0],1.99,.74)
  box(k,'#bd715d',[0,.016,0],[1.42,.068,.45],.033)
  box(k,'#ffd1a7',[0,.047,0],[1.42,.048,.45],.02)
  const key=keycap(.081,.052,.071),bar=keycap(.535,.052,.071)
  for(let j=0;j<5;j++)for(let i=0;i<15;i++){
    if(j===4&&i>4&&i<10)continue
    const space=j===4&&i===4
    mesh(k,space?bar:key,i===0||i===14||space?'#f59576':j===0?'#ffd3a9':'#fff1da',[space?0:(i-7)*.091,.088,(j-2)*.081],[(j-2)*-.035,0,0])
  }
  shadow(p,[1.29,.006,.86],.43,.44)
  oval(desk,cream,[1.29,.029,.86],[.113,.078,.174],[0,-.27,0])
  oval(desk,rose,[1.29,.105,.82],[.016,.01,.033])
  return desk
}
export function coffee(g:T.Group,pos:V){
  const p=group(g,pos)
  shadow(p,[0,.003,0],.67,.52)
  const mint='#79b6ab'
  ring(p,mint,[.16,.157,0],.091,.025)
  cyl(p,mint,[0,.17,0],.163,.292,.148)
  oval(p,mint,[0,.043,0],[.149,.046,.149])
  ring(p,cream,[0,.316,0],.154,.012,[1.57,0,0])
  cyl(p,'#62311e',[0,.302,0],.15,.006)
  for(const i of [-1,1])oval(p,cream,[i*.023,.164,.156],[.037,.065,.01],[0,0,-i*.57])
  return p
}
