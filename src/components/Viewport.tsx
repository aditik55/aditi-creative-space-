import {Component,lazy,Suspense,useEffect,useState,type ReactNode} from 'react'
import {Canvas} from '@react-three/fiber'
import {useGLTF} from '@react-three/drei'
import {Workspace} from '../scenes/landing/Workspace'
import {Travel,type Trip} from '../scenes/Travel'
import type {Stage} from '../hooks/useJourney'
import type {Route} from '../hooks/useRoute'

const loadParis=()=>import('../scenes/paris/Paris')
const Paris=lazy(loadParis)
function Loaded({ready}:{ready:()=>void}){
  useEffect(()=>ready(),[ready])
  return null
}
class Recovery extends Component<{children:ReactNode;onFailure:()=>void},{error:boolean}>{
  state={error:false}
  static getDerivedStateFromError(){return {error:true}}
  componentDidCatch(){this.props.onFailure()}
  render(){return this.state.error?null:this.props.children}
}

interface Props{stage:Stage;trip:Trip;route:Route;moving:boolean;stop:number;fallback:boolean;failure:()=>void}
export default function Viewport({stage,trip,route,moving,stop,fallback,failure}:Props){
  const [ready,setReady]=useState(false)
  const [loaded,setLoaded]=useState(false)
  useEffect(()=>{
    if(fallback)return
    const timer=setTimeout(()=>{
      void loadParis().then(m=>m.prepare()).catch(()=>{})
      useGLTF.preload('/models/eiffel.glb')
    },stage==='studio'?900:0)
    return ()=>clearTimeout(timer)
  },[fallback,stage])
  if(fallback)return <picture>
    <source media="(max-aspect-ratio:92/100)" srcSet={stage==='studio'?'/images/phone.jpg':'/images/river.jpg'}/>
    <img className="still" src={stage==='studio'?'/images/studio.jpg':'/images/river.jpg'} alt={stage==='studio'?'Aditi at her desk':'A view across the Seine'}/>
  </picture>
  return <Recovery onFailure={failure}>
    <Canvas shadows="percentage" dpr={[1,1.5]} gl={{antialias:true,alpha:false}}
      onCreated={({gl})=>gl.domElement.addEventListener('webglcontextlost',failure,{once:true})}>
      <color attach="background" args={['#ffdcad']}/>
      <Suspense fallback={null}>
        {stage==='flight'?<Travel trip={trip}/>:stage!=='paris'?<Workspace trip={trip} launch={stage==='launch'}/>:<Paris route={route} moving={moving}/>}
        <Loaded ready={()=>stage==='paris'?setLoaded(true):setReady(true)}/>
      </Suspense>
    </Canvas>
    {(!ready||(stage==='paris'&&!loaded&&stop===0))&&<div role="status" className="loading">Opening {stage==='paris'?'Paris':'the studio'}…</div>}
  </Recovery>
}
