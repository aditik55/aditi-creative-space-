import * as T from 'three'
import {batch,box,group,oval,ring,tube,cyl,rod,mesh} from '../src/lib/model.ts'
import {save} from './export.mjs'

const character=new T.Group()
function joint(parent,name,pos){
  const j=group(parent,pos)
  j.name=name
  return j
}
const torso=joint(character,'Torso',[0,0,0]),head=joint(torso,'Head',[0,1.21,0])
const skin='#c88763',hair='#211a25',ink='#281622',denim='#375988',seam='#9dbcd9',tee='#fff0ce'
const gloss=new T.MeshStandardMaterial({color:'#19101a',roughness:.22})
const gold=new T.MeshStandardMaterial({color:'#ffbb42',roughness:.32,metalness:.16})
const ivory='#fff7df'
const face=group(head)
const skinMat=new T.MeshStandardMaterial({vertexColors:true})
const faceGeo=new T.SphereGeometry(1,80,64)
const pos=faceGeo.attributes.position,colors=[]
for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const blush=Math.exp(-((Math.abs(x)-.55)**2/.035+(y+.24)**2/.022))*Math.max(z,0)
  const c=new T.Color(skin).lerp(new T.Color('#e04b44'),blush*.82)
  colors.push(c.r,c.g,c.b)
  pos.setXYZ(i,x*.518*(1+.115*Math.min(0,y)),y*.57,z*.486)
}
faceGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
faceGeo.computeVertexNormals()
mesh(face,faceGeo,skinMat,[0,0,0])
oval(face,skin,[0,-.104,.48],[.062,.046,.045])
const eyes=joint(head,'Eyes',[0,-.017,0])
const smile=joint(head,'Smile',[0,-.223,.468])
// A tapered, curved smile with a narrow crescent of teeth.
for(const [col,top,bottom,z] of [[ink,.014,.094,0],[ivory,.019,.058,.004]]){
  const pts=[],tri=[]
  for(let i=0;i<=28;i++){
    const u=(i-14)/14,f=1-u*u
    for(const h of [top,bottom])pts.push(u*.148,.023-h*f,z-.027*u*u-.037*h/.094*f)
    const k=i*2
    if(i)tri.push(k-2,k-1,k,k,k-1,k+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  geo.setIndex(tri);geo.computeVertexNormals()
  mesh(smile,geo,new T.MeshBasicMaterial({color:col,side:T.DoubleSide}),[0,0,0])
}
oval(face,hair,[0,.073,-.087],[.583,.61,.528],undefined,44)
oval(face,hair,[0,-.43,-.268],[.595,.898,.339],undefined,36)
const body=group(torso)
oval(body,tee,[0,.24,0],[.396,.353,.228])
cyl(body,skin,[0,.618,0],.146,.32,.128)
ring(body,tee,[0,.553,0],.144,.023,[1.57,0,0])
cyl(body,denim,[0,-.054,0],.317,.56,.386,undefined,36).scale.z=.67
box(body,denim,[0,.233,.172],[.416,.313,.151],.054)
box(body,'#456c98',[0,.186,.25],[.247,.151,.023],.011)
tube(body,seam,[[-.11,.237,.263],[0,.237,.264],[.11,.237,.263]],.005)
for(const sign of [-1,1]){
  const side=sign===1?'R':'L'
  const eye=group(eyes,[sign*.201,0,.438],[0,sign*.36,0])
  oval(eye,ivory,[0,0,0],[.112,.111,.031],undefined,32)
  oval(eye,'#512821',[-sign*.008,.005,.013],[.089,.106,.032],undefined,32)
  oval(eye,gloss,[-sign*.008,.013,.028],[.074,.091,.028])
  oval(eye,'#ffffff',[-.034,.056,.055],[.023,.023,.008])
  oval(eye,'#fff4e3',[.032,-.029,.055],[.009,.009,.004])
  tube(eye,ink,[[-sign*.098,.046,.017],[-sign*.047,.103,.02],[sign*.042,.106,.02],[sign*.095,.061,.016],[sign*.136,.079,.004]],.012)
  tube(eye,ink,[[sign*.084,.078,.016],[sign*.12,.106,.008]],.008)
  tube(face,ink,[[sign*.105,.161,.457],[sign*.178,.19,.441],[sign*.248,.19,.406],[sign*.315,.156,.37]],.017)
  oval(face,skin,[sign*.51,-.115,-.002],[.093,.128,.07])
  ring(face,gold,[sign*.53,-.237,.087],.052,.012)
  oval(face,gold,[sign*.53,-.18,.075],[.025,.026,.025])
  // Centre part swept from the crown toward the temples.
  oval(face,hair,[sign*.274,.368,.232],[.346,.175,.222],[0,sign*.23,-sign*.63],36)
  oval(face,hair,[sign*.489,.17,.112],[.103,.312,.203],[0,sign*.04,sign*.247],30)
  for(let k=0;k<4;k++){
    const path=[[sign*.419,.355,.147],[sign*(.535+k*.012),.027,.042-k*.039],[sign*(.51+k*.023),-.446,.04-k*.062],[sign*(.471+k*.026),-.823,.11-k*.083],[sign*(.378+k*.042),-1.054,.156-k*.086]]
    tube(face,k===1?'#291e2a':hair,path,.066,12)
    oval(face,hair,path.at(-1),[.064,.084,.065],[0,0,-sign*.5])
  }
  tube(body,denim,[[sign*.17,.298,.214],[sign*.22,.465,.149],[sign*.253,.511,.017],[sign*.253,.422,-.121]],.059)
  oval(body,gold,[sign*.179,.353,.25],[.032,.032,.017])
  const upper=joint(torso,'Upper'+side,[sign*.343,.405,0])
  const sleeve=group(upper)
  oval(sleeve,tee,[0,-.079,0],[.137,.175,.135])
  cyl(sleeve,tee,[0,-.162,0],.127,.119,.148)
  oval(sleeve,skin,[0,-.3,0],[.099,.207,.097])
  batch(sleeve)
  const fore=joint(upper,'Fore'+side,[0,-.445,0])
  oval(fore,skin,[0,-.196,0],[.093,.274,.092])
  ring(fore,gold,[0,-.355,0],.075,.012,[1.57,0,0])
  const hand=joint(fore,'Hand'+side,[0,-.442,0])
  oval(hand,skin,[0,-.091,0],[.112,.131,.067])
  for(let i=0;i<4;i++){
    const x=(i-1.5)
    oval(hand,skin,[x*.061,-.207+Math.abs(x)*.029,0],[.031,.116,.032],[0,0,x*.174])
  }
  oval(hand,skin,[-sign*.106,-.095,.014],[.044,.098,.046],[0,0,-sign*.7])
  batch(hand)
  const hip=joint(character,'Hip'+side,[sign*.179,-.274,0])
  oval(hip,denim,[0,-.236,0],[.187,.406,.192])
  const knee=joint(hip,'Knee'+side,[0,-.555,0])
  cyl(knee,denim,[0,-.23,0],.164,.62,.141)
  cyl(knee,seam,[0,-.514,0],.15,.092)
  oval(knee,tee,[0,-.623,.065],[.15,.12,.237])
  box(knee,'#e68a59',[0,-.689,.066],[.297,.087,.475],.04)
  batch(knee)
}
for(let i=0;i<6;i++){
  const a=i*Math.PI/3
  oval(face,ivory,[.445+.06*Math.sin(a),.281+.06*Math.cos(a),.37],[.036,.057,.03],[0,0,-a])
}
oval(face,gold,[.445,.281,.398],[.042,.042,.03])
batch(face);batch(body);batch(eyes)
head.rotation.set(-.108,-.245,.046)
character.getObjectByName('UpperR').rotation.z=.83
character.getObjectByName('ForeR').rotation.z=2.24
character.getObjectByName('UpperL').rotation.set(-.74,0,-.35)
character.getObjectByName('ForeL').rotation.x=-1
for(const side of ['R','L']){
  character.getObjectByName('Hip'+side).rotation.x=-1.55
  character.getObjectByName('Knee'+side).rotation.x=1.55
}
import {motion} from './motion.mjs'
await save(character,'aditi',motion())
