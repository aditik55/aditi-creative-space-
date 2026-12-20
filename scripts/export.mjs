import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {writeFileSync} from 'node:fs'
globalThis.FileReader=class{
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
}
export async function save(scene,name,animations=[]){
  scene.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry
    g.deleteAttribute('uv')
    if(!g.index)o.geometry=mergeVertices(g)
  })
  const glb=await new GLTFExporter().parseAsync(scene,{binary:true,animations})
  writeFileSync('public/models/'+name+'.glb',new Uint8Array(glb))
  console.log(name,glb.byteLength,'bytes',animations.map(a=>a.name))
}
