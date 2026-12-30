import * as T from 'three'

/** Everything that belongs to her outline also lives on this layer, which only the camera below looks at. */
const layer=3,pixels=512,reach=1.02
/** Middle of her body above the ground, and the plane that catches her shadow: just clear of the paving. */
const heart=.76,plane=.047
const flat=(skinned:boolean)=>new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false,fog:false,side:T.DoubleSide,name:skinned?'outline skinned':'outline'})
const paints=[flat(false),flat(true)]
const rough=new WeakMap<T.BufferGeometry,T.BufferGeometry>()
/**
 * The same corners, joined by far fewer triangles: all corners within one small cell become
 * the first of them. It is much too coarse to look at, but her outline stays the same.
 */
function coarse(geo:T.BufferGeometry,cell:number){
  if(rough.has(geo))return rough.get(geo)!
  const p=geo.attributes.position,first=new Map<string,number>(),stand:number[]=[],index:number[]=[]
  for(let i=0;i<p.count;i++){
    const key=Math.round(p.getX(i)/cell)+','+Math.round(p.getY(i)/cell)+','+Math.round(p.getZ(i)/cell)
    if(!first.has(key))first.set(key,i)
    stand.push(first.get(key)!)
  }
  const n=(geo.index??p).count,at=(i:number)=>stand[geo.index?geo.index.getX(i):i]
  for(let i=0;i<n;i+=3){const [a,b,c]=[at(i),at(i+1),at(i+2)];if(a!==b&&b!==c&&c!==a)index.push(a,b,c)}
  const out=new T.BufferGeometry()
  Object.assign(out.attributes,geo.attributes);out.setIndex(index);out.boundingSphere=geo.boundingSphere
  rough.set(geo,out);return out
}
/**
 * A walking shadow without a second sun. Her outline alone is drawn as the sun sees it
 * into a small picture, which is then laid along the ground. It only darkens ground that the
 * city's own shadow map leaves in the sun, so it vanishes when she steps into the shade.
 */
export class Silhouette{
  readonly ground:T.Mesh<T.BufferGeometry,T.ShadowMaterial>
  private readonly target=new T.WebGLRenderTarget(pixels,pixels,{depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,colorSpace:T.NoColorSpace})
  private readonly camera=new T.OrthographicCamera(-reach,reach,reach,-reach,.1,8)
  private readonly stage=new T.Scene()
  private readonly strength={value:0}
  private readonly toSun:T.Vector3
  private body:{mesh:T.Mesh;own:T.Material|T.Material[];paint:T.Material;full:T.BufferGeometry;few:T.BufferGeometry}[]=[]
  private tick=0
  constructor(sun:T.Vector3){
    this.toSun=sun.clone().normalize()
    const cam=this.camera,s=this.toSun
    cam.position.copy(s).multiplyScalar(4);cam.lookAt(0,0,0);cam.layers.set(layer);cam.updateMatrixWorld()
    // Where does each corner of the patch meet the picture? She carries the camera with her, so the answer never changes.
    const along=new T.Vector3(-s.x,0,-s.z),slope=along.length()/s.y;along.normalize()
    const side=new T.Vector3(-along.z,0,along.x),pos:number[]=[],cast:number[]=[],at=new T.Vector3()
    for(const [a,b] of [[-.75,-.95],[-.75,.95],[heart*slope+1.45,.95],[heart*slope+1.45,-.95]]){
      at.copy(along).multiplyScalar(a).addScaledVector(side,b).setY(plane);pos.push(...at)
      at.y-=heart;at.applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix)
      cast.push(at.x*.5+.5,at.y*.5+.5,a/(heart*2*slope))
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3))
    geo.setAttribute('thrown',new T.Float32BufferAttribute(cast,3));geo.setIndex([0,1,2,0,2,3])
    // The ground is multiplied by the shade, just as every other shadow leaves its colour in place.
    const shade=new T.ShadowMaterial({toneMapped:false,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,depthWrite:false,side:T.DoubleSide})
    shade.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{body:{value:this.target.texture},strength:this.strength})
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 thrown;varying vec3 vCast;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvCast=thrown;')
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D body;uniform float strength;varying vec3 vCast;')
        .replace(/gl_FragColor = vec4[\s\S]*?#include <premultiplied_alpha_fragment>/,`
  // Crisp at her feet, softer the farther the light has travelled past her.
  float away=clamp(vCast.z,0.,1.),wide=mix(.004,.026,away),dark=0.;
  for(int i=0;i<10;i++){
    float a=float(i)*2.4,r=sqrt((float(i)+.5)/10.)*wide;
    dark+=textureLod(body,vCast.xy+vec2(cos(a),sin(a))*r,mix(.6,3.,away)).r;
  }
  dark*=.1*strength*getShadowMask()*mix(1.,.72,away);
#ifdef USE_FOG
  dark*=1.-smoothstep(fogNear,fogFar,vFogDepth);
#endif
  gl_FragColor=vec4(mix(vec3(1.),vec3(.775,.715,.665),dark),1.);`)
    }
    this.ground=new T.Mesh(geo,shade);this.ground.receiveShadow=true;this.ground.renderOrder=4
  }
  /** Take her body as the outline: whatever would normally cast a shadow. */
  wear(root:T.Object3D){
    this.body=[];root.updateWorldMatrix(true,true)
    const size=new T.Vector3()
    root.traverse(o=>{
      if(!(o instanceof T.Mesh)||(o.material as T.Material).transparent)return
      o.layers.enable(layer);const few=coarse(o.geometry,.018/o.getWorldScale(size).x)
      this.body.push({mesh:o,own:o.material,paint:paints[o instanceof T.SkinnedMesh?1:0],full:o.geometry,few})
    })
    this.stage.children=[root]
  }
  private shoot(gl:T.WebGLRenderer,act:()=>void){
    const before=gl.getRenderTarget()
    for(const b of this.body){b.mesh.material=b.paint;b.mesh.geometry=b.few}
    gl.setRenderTarget(this.target);act();gl.setRenderTarget(before)
    for(const b of this.body){b.mesh.material=b.own;b.mesh.geometry=b.full}
  }
  /** Build the two small programs early, together with those of the city. */
  prepare(gl:T.WebGLRenderer){this.shoot(gl,()=>gl.compile(this.stage,this.camera))}
  /**
   * Follow her. The outline itself is refreshed every other frame: it moves with her
   * in between, so all that lags, by a few milliseconds, is the swing of a limb.
   */
  draw(gl:T.WebGLRenderer,x:number,y:number,z:number,strength:number,every=2){
    this.strength.value=strength;this.ground.visible=strength>.01
    this.ground.position.set(x,y,z)
    if(!this.ground.visible||this.tick++%every)return
    this.camera.position.copy(this.toSun).multiplyScalar(4);this.camera.position.x+=x;this.camera.position.y+=y+heart;this.camera.position.z+=z
    this.shoot(gl,()=>gl.render(this.stage,this.camera))
  }
  dispose(){this.target.dispose();this.ground.geometry.dispose();this.ground.material.dispose()}
}
