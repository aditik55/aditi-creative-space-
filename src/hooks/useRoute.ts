import {useEffect,useRef,useState} from 'react'
import gsap from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)
export const stops=['Paris','About me','My work','Experience','Contact']
export type Route={progress:number;direction:number;moving:boolean}
export function useRoute(enabled:boolean){
  const route=useRef<Route>({progress:0,direction:1,moving:false}).current
  const [stop,setStop]=useState(0)
  const [moving,setMoving]=useState(false)
  function go(to:number){
    const y=(document.documentElement.scrollHeight-innerHeight)*Math.max(0,Math.min(4,to))/4
    window.scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  useEffect(()=>{
    if(!enabled)return
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    let timer:number
    const target={value:0}
    const tween=gsap.to(target,{value:4,ease:'none',scrollTrigger:{
      start:0,end:()=>'max',scrub:reduced?true:.42,
      snap:reduced?undefined:{snapTo:.25,delay:.22,duration:{min:.22,max:.68},inertia:false,directional:false}
    },onUpdate(){
      const d=target.value-route.progress
      if(Math.abs(d)<.00001)return
      route.progress=target.value
      route.direction=Math.sign(d)
      route.moving=true
      setMoving(true);setStop(Math.round(target.value))
      clearTimeout(timer)
      timer=window.setTimeout(()=>{route.moving=false;setMoving(false)},140)
    }})
    function keyboard(e:KeyboardEvent){
      if(e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return
      const current=Math.round(route.progress)
      const n=({ArrowRight:current+1,ArrowLeft:current-1,Home:0,End:4,PageUp:current-1,PageDown:current+1} as Record<string,number>)[e.key]
      if(n!==undefined){e.preventDefault();go(n)}
    }
    window.addEventListener('keydown',keyboard)
    ScrollTrigger.refresh()
    return ()=>{
      clearTimeout(timer);tween.scrollTrigger?.kill();tween.kill()
      window.removeEventListener('keydown',keyboard)
      route.progress=0;route.moving=false;setStop(0);setMoving(false)
      window.scrollTo(0,0)
    }
  },[enabled,route])
  return {route,stop,go,moving}
}
