import {useMemo} from 'react'
import {useFrame} from '@react-three/fiber'
import {random} from '../lib/model'
import * as T from 'three'
export interface Trip {zoom:number;flight:number;flash:number}
const vertex=`
varying vec2 uvPos;
void main(){uvPos=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const fragment=`
uniform float time;
uniform float ratio;
varying vec2 uvPos;
void main(){
 vec2 p=(uvPos-.5)*vec2(ratio,1.);
 float t=time;
 p+=vec2(sin(t*7.),cos(t*6.))*.065;
 float r=length(p);
 float z=1./(.055+r);
 float a=atan(p.y,p.x)+z*.72-t*5.;
 float spiral=sin(a*6.+sin(a*8.+t*11.)*.62+cos(z*4.-t*23.)*.47);
 float rings=pow(.5+.5*sin(z*7.-t*62.+spiral*1.6),9.);
 float trail=pow(.5+.5*sin(a*14.+sin(a*7.)*.26+t*7.),8.);
 vec3 sky=mix(vec3(.19,.16,.44),vec3(.68,.31,.56),.5+.5*spiral);
 sky+=vec3(.3,.25,.3)*rings+vec3(.24,.19,.09)*trail;
 sky=mix(sky,vec3(1.,.68,.36),1.-smoothstep(.06,.48,r));
 sky+=vec3(1.,.94,.76)*(.012/(r*r+.005));
 gl_FragColor=vec4(sky,1.);
}`
export function Travel({trip}:{trip:Trip}){
  const uniforms=useMemo(()=>({time:{value:0},ratio:{value:1}}),[])
  const streaks=useMemo(()=>{
    const rng=random(42),points=[]
    for(let i=0;i<770;i++)points.push(rng()*6.28,rng(),rng())
    return new Float32Array(points)
  },[])
  useFrame(({size})=>{
    uniforms.time.value=trip.flight
    uniforms.ratio.value=size.width/size.height
  })
  return <>
    <mesh frustumCulled={false}>
      <planeGeometry args={[2,2]}/>
      <shaderMaterial depthTest={false} depthWrite={false} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms}/>
    </mesh>
    <points frustumCulled={false} renderOrder={1}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[streaks,3]}/></bufferGeometry>
      <shaderMaterial transparent depthWrite={false} blending={T.AdditiveBlending} uniforms={uniforms}
        vertexShader={`
          uniform float time,ratio;
          void main(){
            float angle=position.x+time*1.6;
            float k=fract(position.y+time*(1.4+position.z));
            vec2 p=vec2(cos(angle),sin(angle))*(.07+2.5*k*k*k);
            p-=.13*vec2(sin(time*7.),cos(time*6.));
            gl_Position=vec4(p.x/ratio,p.y,0.,1.);
            gl_PointSize=1.+k*k*position.z*10.;
          }`}
        fragmentShader={`void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.88,.61,1.-smoothstep(.1,.5,d));}`}/>
    </points>
  </>
}
