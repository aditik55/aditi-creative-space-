import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {writeFileSync} from 'node:fs'
globalThis.FileReader=class{
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
}
// The exporter needs a browser canvas for images, so add the painted sheets to
// the finished file instead. A material picks one up through userData.sheet.
function embed(glb,sheets){
  const view=new DataView(glb),length=view.getUint32(12,true)
  const json=JSON.parse(Buffer.from(glb,20,length).toString())
  const parts=[Buffer.from(glb,20+length+8,view.getUint32(20+length,true))]
  let size=parts[0].length
  const add=bytes=>{
    const pad=Buffer.alloc((4-size%4)%4);parts.push(pad);size+=pad.length
    json.bufferViews.push({buffer:0,byteOffset:size,byteLength:bytes.length});parts.push(bytes);size+=bytes.length
    return json.bufferViews.length-1
  }
  json.images=[];json.textures=[];json.samplers=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}]
  const index={}
  for(const [name,{type,bytes}] of Object.entries(sheets)){
    json.images.push({name,mimeType:type,bufferView:add(bytes)})
    index[name]=json.textures.push({sampler:0,source:json.images.length-1})-1
  }
  for(const m of json.materials){
    const name=m.extras?.sheet
    if(name)(m.pbrMetallicRoughness??={}).baseColorTexture={index:index[name]}
  }
  const tail=Buffer.alloc((4-size%4)%4);parts.push(tail);size+=tail.length
  json.buffers[0].byteLength=size
  let text=Buffer.from(JSON.stringify(json));text=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)])
  const head=Buffer.alloc(20),mid=Buffer.alloc(8)
  head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+text.length+size,8)
  head.writeUInt32LE(text.length,12);head.write('JSON',16)
  mid.writeUInt32LE(size,0);mid.write('BIN\0',4)
  return Buffer.concat([head,text,mid,...parts])
}
export async function save(scene,name,animations=[],sheets){
  scene.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry
    if(!o.material.userData.sheet)g.deleteAttribute('uv')
    if(!g.index)o.geometry=mergeVertices(g)
  })
  let glb=await new GLTFExporter().parseAsync(scene,{binary:true,animations})
  if(sheets)glb=embed(glb,sheets)
  writeFileSync('public/models/'+name+'.glb',new Uint8Array(glb))
  console.log(name,glb.byteLength,'bytes',animations.map(a=>a.name))
}
