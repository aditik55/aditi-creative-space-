import * as T from 'three'
import {random} from './model'

/** A fine, fixed pattern that breaks up the bands a small number of steps would leave. */
const dither=`
float speckle(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`
// --- The way home -------------------------------------------------------------------
/** The flat swirl. Still what phones see, and any device that needs to save work. */
const swirl=`
vec3 swirl(vec2 at,float r){
  float a=atan(at.y,at.x);
  float s=.5+.5*sin(a*3.-log(r+.06)*6.-time*3.4);
  float t=.5+.5*sin(a*7.+log(r+.06)*9.+time*2.2);
  vec3 c=mix(vec3(.3,.2,.48),vec3(.95,.5,.47),s)+vec3(1.,.8,.55)*pow(t,5.)*.35;
  return mix(c,vec3(1.,.92,.74),smoothstep(.62,.0,r));
}`
/**
 * The same colours with somewhere to go: a winding tube with three rolling folds, lit from
 * its far end. Rays start in the doorway, so the walls slide past one another as the camera nears.
 */
const tunnel=`${dither}
const int most=36;
vec2 bend(float z){return vec2(sin(z*.42+.4)-sin(.4),cos(z*.33)-1.)*.34*smoothstep(0.,5.,z);}
float wall(vec3 p,out float fold){
  vec2 q=p.xy-bend(p.z);
  fold=sin(atan(q.y,q.x)*3.+p.z*1.05-time*1.7);
  return 1.42-length(q)-fold*.17*smoothstep(0.,1.5,p.z);
}
vec3 tunnel(vec3 from,vec3 dir){
  float t=speckle(gl_FragCoord.xy)*.12,fold=0.,d=0.;vec3 p=from;
  for(int i=0;i<most;i++){
    p=from+dir*t;d=wall(p,fold);
    if(d<.012||t>17.)break;
    t+=d*.86;
  }
  vec2 q=p.xy-bend(p.z);
  float a=atan(q.y,q.x),turn=a*3.+p.z*1.05-time*1.7,side;
  // One more reading toward the light tells which flank of a fold faces it.
  float lit=clamp((wall(p+vec3(-normalize(q+1e-4)*.06,.16),side)-d)*3.2+.45,0.,1.);
  float veil=.5+.5*sin(turn+.9),thread=pow(.5+.5*sin(a*7.-p.z*1.6+time*2.2),6.);
  vec3 c=mix(vec3(.3,.2,.48),vec3(.95,.5,.47),veil*.72+lit*.28);
  c*=.62+.5*lit;
  c+=vec3(1.,.8,.55)*thread*(.14+.3*lit);
  float glow=1.-exp(-max(0.,p.z-.6)*.17);
  return mix(c,vec3(1.,.92,.74),glow*glow)+vec3(1.,.72,.5)*glow*.12;
}`
const doorway=(deep:boolean)=>({
  vertexShader:`
uniform vec3 eye;
varying vec2 at;varying vec3 spot;
void main(){at=uv-.5;spot=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
uniform float open,time,deep;
uniform vec3 eye;
varying vec2 at;varying vec3 spot;
${swirl}${deep?tunnel:''}
void main(){
  float r=length(at)*2.,edge=open*1.6,shown=smoothstep(edge,edge-.35,r);
  vec3 c=mix(vec3(.98,.64,.68),vec3(.47,.6,.86),smoothstep(-.5,.5,at.y));
  if(shown>0.){
    vec3 inside=${deep?`deep>.5?tunnel(vec3(spot.xy,0.),normalize(spot-eye)*vec3(1.,1.,-1.)):`:''}swirl(at,r);
    c=mix(c,inside,shown);
  }
  gl_FragColor=vec4(c${deep?'+(speckle(gl_FragCoord.xy+17.)-.5)/160.':''},1.);
}`,
})
/** `eye` is the camera as the doorway sees it. `deep` chooses between the tunnel and the flat swirl. */
export const portalPaint=(deep:boolean)=>new T.ShaderMaterial({...doorway(deep),uniforms:{
  open:{value:0},time:{value:0},deep:{value:deep?1:0},eye:{value:new T.Vector3(0,0,1)},
}})
// --- Window light ---------------------------------------------------------------------
/** The room between the window and the back of her chair. All of it lies behind her and the monitor. */
const room={low:new T.Vector3(-3.3,-.05,-2.04),high:new T.Vector3(2.2,3.6,-.72)}
const shaft={
  vertexShader:`
varying vec3 spot;
void main(){spot=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
uniform float time;
uniform vec3 low,high;
varying vec3 spot;${dither}
const vec3 beam=vec3(.86,-.62,.62);
const int most=14;
// Which part of the window did this light come through? From here the beams are seen almost along
// their own path, so what tells them apart are the gaps that the glazing bars leave across it.
float pane(vec3 p){
  float run=(p.z+2.06)/beam.z;vec2 q=p.xy-beam.xy*run;
  float inside=smoothstep(-3.4,-3.,q.x)*(1.-smoothstep(.0,.35,q.x))*smoothstep(.1,.4,q.y)*(1.-smoothstep(2.9,3.3,q.y));
  float across=dot(p.xy,vec2(.585,.811))+p.z*.12,soft=.16+run*.09;
  return inside*smoothstep(.5-soft,.5+soft,.5+.5*sin(across*6.4+sin(across*2.7)*1.5))*smoothstep(.15,1.1,run);
}
void main(){
  vec3 dir=normalize(spot-cameraPosition),far=(mix(low,high,step(0.,dir))-spot)/dir;
  float reach=min(far.x,min(far.y,far.z)),stride=reach/float(most),t=stride*speckle(gl_FragCoord.xy),sum=0.;
  for(int i=0;i<most;i++){
    if(t>reach)break;
    vec3 p=spot+dir*t;
    float light=pane(p);
    // Slow drifts of finer and thicker air.
    if(light>.01)sum+=light*(.72+.28*sin(p.x*2.6+time*.11+sin(p.y*2.1-time*.07)*1.4)*sin(p.z*3.1-time*.05+p.y))*(1.-smoothstep(1.2,3.,(p.z+2.06)/beam.z)*.7);
    t+=stride;
  }
  gl_FragColor=vec4(1.-exp(-sum*stride*1.5),0.,0.,1.);
}`,
}
/** The beams are soft, so they are marched at a quarter of the size and only laid over the room at full size. */
const veil={
  vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
uniform sampler2D light;uniform vec2 screen;uniform float strength;${dither}
void main(){
  float glow=texture2D(light,gl_FragCoord.xy/screen).r*strength;
  if(glow<.004)discard;
  gl_FragColor=vec4(vec3(1.,.78,.5)*glow*.54+(speckle(gl_FragCoord.xy)-.5)/200.,1.);
}`,
}
const mote={
  vertexShader:`
attribute vec3 trait;
uniform float time,strength,density;
varying float light;
void main(){
  vec3 p=position+vec3(sin(time*.09*trait.x+trait.y),sin(time*.07+trait.y*2.),cos(time*.06*trait.x+trait.y))*vec3(.22,.16,.1);
  vec4 view=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*view;
  gl_PointSize=density*(1.6+trait.z*2.6);
  light=strength*(.35+.65*pow(.5+.5*sin(time*.35*trait.x+trait.y*5.),2.));
}`,
  fragmentShader:`
varying float light;
void main(){gl_FragColor=vec4(vec3(1.,.88,.62)*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5)))*light*.5,1.);}`,
}
/** Warm light that falls through the window, and the dust that makes it visible. */
export function windowLight(){
  const target=new T.WebGLRenderTarget(4,4,{depthBuffer:false}),screen=new T.Vector2()
  const uniforms={strength:{value:0},time:{value:0},density:{value:1},low:{value:room.low},high:{value:room.high},light:{value:target.texture},screen:{value:screen}}
  const air={uniforms,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcColorFactor} as const
  const size=room.high.clone().sub(room.low),box=new T.BoxGeometry(...size.toArray()).translate(...room.low.clone().addScaledVector(size,.5).toArray())
  const rng=random(77),pos:number[]=[],trait:number[]=[];rng()
  for(let i=0;i<46;i++){
    const run=rng()*2,x=-3.1+rng()*3.2
    pos.push(x+run*.86,.4+rng()*2.7-run*.45,-1.95+run*.62);trait.push(.6+rng()*.8,rng()*6.28,rng())
  }
  const dust=new T.BufferGeometry()
  dust.setAttribute('position',new T.Float32BufferAttribute(pos,3));dust.setAttribute('trait',new T.Float32BufferAttribute(trait,3))
  const group=new T.Group()
  const stage=new T.Scene();stage.add(new T.Mesh(box,new T.ShaderMaterial({...shaft,uniforms})))
  group.add(new T.Mesh(box,new T.ShaderMaterial({...veil,...air})),new T.Points(dust,new T.ShaderMaterial({...mote,...air})))
  group.children.forEach(o=>{o.renderOrder=5})
  /** March the beams for this frame's camera. */
  const draw=(gl:T.WebGLRenderer,camera:T.Camera)=>{
    gl.getDrawingBufferSize(screen)
    const w=Math.ceil(screen.x/4),h=Math.ceil(screen.y/4),before=gl.getRenderTarget()
    if(target.width!==w||target.height!==h)target.setSize(w,h)
    gl.setRenderTarget(target);gl.render(stage,camera);gl.setRenderTarget(before)
  }
  return {group,stage,uniforms,draw}
}
