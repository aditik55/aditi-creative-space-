import {useMemo} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import {studio} from './studio'
import {Aditi} from '../../components/Aditi'
import * as T from 'three'
import type {Trip} from '../Travel'
let cached:T.Group
const endPoint=new T.Vector3(-.34,.907,.88)
export function Workspace({trip,launch}:{trip:Trip;launch:boolean}){
  const room=useMemo(()=>cached??=studio(),[])
  const portal=useMemo(()=>room.children.find(o=>o instanceof T.Mesh && o.material.name==='Portal') as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>,[room])
  const {size,camera}=useThree()
  useFrame(({pointer})=>{
    const cam=camera as T.PerspectiveCamera
    const aspect=size.width/size.height, small=aspect<.92
    const z=trip.zoom
    const wave=launch?Math.min(1,z*9+.15):0
    portal.material.color.setScalar(1+wave*7)
    cam.position.set(.14+pointer.x*.11,1.99+pointer.y*.077,5.8).lerp(endPoint,z)
    cam.lookAt(-.56*z,.849-.026*z,.418*z)
    cam.fov=small?2*Math.atan(1.81/5.8/aspect)*180/Math.PI:2*Math.atan(Math.max(1.82,2.82/aspect)/5.8)*180/Math.PI
    cam.setViewOffset(size.width,size.height,-size.width*(1-z)*(small?-.137:.106),small?size.height*.169*(1-z):0,size.width,size.height)
    cam.updateProjectionMatrix()
  })
  return <>
    <hemisphereLight args={['#fff4df','#ffc391',1.74]}/>
    <directionalLight position={[-3,5,3]} color="#ffedcf" intensity={2.42} castShadow
      shadow-mapSize={[1536,1536]} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-normalBias={.012} shadow-bias={-.0002} shadow-radius={5}/>
    <directionalLight position={[-2,3,-3]} color="#ffd3a1" intensity={2.4}/>
    {launch&&<pointLight position={[-.47,.85,.87]} color="#ffd5a6" intensity={2.7} distance={3}/>}
    <primitive object={room}/>
    <group position={[.95,0,-.213]}><Aditi pose={launch?'monitor':'sit'}/></group>
  </>
}
