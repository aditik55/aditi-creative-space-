import {CatmullRomCurve3,Vector3,type PerspectiveCamera} from 'three'
const spline=(nodes:number[][])=>new CatmullRomCurve3(nodes.map(p=>new Vector3(...p)),false,'catmullrom',.31)
const eye=spline([[-24,10.2,9.8],[-8,2.44,6.2],[.4,2.16,6.17],[6.33,2.54,6.48],[19,3.95,6.55]])
const target=spline([[-13.35,7.17,-7],[-8.47,1.58,0],[-1.51,1.54,0],[5.59,1.51,0],[13.37,3.17,-2]])
const walk=spline([[-14,1.016,.41],[-7,1.016,.28],[0,1.016,.19],[7,1.016,.33],[15.28,1.016,-2.79]])
const aim=new Vector3()
export function frame(camera:PerspectiveCamera,progress:number,aspect:number,position:Vector3){
  const t=progress*.25,mobile=aspect<.92
  walk.getPoint(t,position)
  eye.getPoint(t,camera.position)
  target.getPoint(t,aim)
  const s=Math.min(1,progress)
  if(mobile){
    aim.x+=1.41*s
    aim.y-=1.35*s
    if(progress>3){aim.y-=1.12*(progress-3);aim.x+=.64*(progress-3)}
  }
  camera.clearViewOffset()
  camera.fov=49-(mobile?-4:7)*s
  camera.aspect=aspect
  camera.lookAt(aim);camera.updateProjectionMatrix()
}
