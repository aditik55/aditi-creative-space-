import * as T from 'three'
import {box,group,rod,cyl,batch,tube} from '../src/lib/model.ts'
import {save} from './export.mjs'
const root=new T.Group(),iron='#65413a',bronze='#aa6540'
const tiers=[[0,3.8,.62],[1.15,3.23,.56],[2.3,2.7,.51],[3.65,2.15,.44],[4.6,1.79,.41],[5.6,1.49,.37],[6.7,1.17,.32],[7.8,.9,.29],[8.9,.72,.248],[10,.57,.215],[11,.49,.18],[12,.42,.15],[13,.36,.13],[14,.315,.127],[15,.27,.115],[16,.24,.1],[17,.219,.1]]
for(let side=0;side<4;side++){
  const s=group(root,[0,0,0],[0,side*Math.PI/2,0])
  const corners=([h,b,r])=>[[b-r,h,b+r],[b+r,h,b+r],[b+r,h,b-r],[b-r,h,b-r]]
  for(let i=1;i<tiers.length;i++){
    const lo=corners(tiers[i-1]),hi=corners(tiers[i]),w=i<7?.093:.051
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      rod(s,iron,lo[j],hi[j],w,5)
      rod(s,bronze,lo[j],lo[k],w*.77,5)
      rod(s,bronze,lo[j],hi[k],w*.51,5)
      rod(s,iron,lo[k],hi[j],w*.51,5)
    }
    if(i>=4){
      const [y,b,r]=tiers[i], [y0,b0,r0]=tiers[i-1]
      for(const dir of [-1,1])rod(s,iron,[dir*(b0-r0),y0,b0+r0],[-dir*(b-r),y,b+r],w*.64,5)
      rod(s,iron,[-b,y,b+r],[b,y,b+r],w)
    }
  }
  box(s,'#c28a63',[3.8,.2,3.8],[1.68,.4,1.68])
  const arch=Array.from({length:31},(_,i)=>{
    const a=Math.PI*i/30
    return [Math.cos(a)*3.51,.11+Math.sin(a)*2.86,4.11-Math.sin(a)*1.33]
  })
  tube(s,iron,arch,.115)
  arch.slice(6,25).forEach(([x,y,z])=>rod(s,bronze,[x,y,z],[x*.86,3.59,2.59],.049,5))
}
for(const [y,r] of [[3.65,2.84],[6.7,1.73],[17,.67]]){
  box(root,iron,[0,y,0],[r*2,.35,r*2])
  box(root,bronze,[0,y+.184,0],[r*2.074,.119,r*2.074])
  box(root,bronze,[0,y-.18,0],[r*2.025,.091,r*2.025])
}
cyl(root,iron,[0,17.55,0],.36,.856,.5)
cyl(root,iron,[0,18.58,0],.047,1.6,.121)
await save(batch(root),'eiffel')
