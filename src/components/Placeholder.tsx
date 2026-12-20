import {useMemo} from 'react'
import * as T from 'three'
import {box,oval} from '../lib/model'
// Only for framing and scale tests while the character asset is being built.
export function Placeholder(){
  const doll=useMemo(()=>{
    const p=new T.Group()
    oval(p,'#301b22',[0,1.03,-.27],[.64,.83,.49])
    oval(p,'#bf7149',[0,1.21,0],[.53,.59,.49])
    oval(p,'#301b22',[0,1.639,-.016],[.51,.221,.42])
    for(const x of [-.2,.2])oval(p,'#241822',[x,1.22,.45],[.046,.074,.023])
    box(p,'#375a89',[0,.19,0],[.75,.99,.37],.18)
    return p
  },[])
  return <primitive object={doll} position={[1,0,-.207]}/>
}
