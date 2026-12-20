import {useEffect,useRef,useState} from 'react'
import type {Stage} from '../hooks/useJourney'
import {Score} from '../lib/score'
export function Controls({stage}:{stage:Stage}){
  const audio=useRef<Score|null>(null)
  const [volume,setVolume]=useState(.42)
  const [on,setOn]=useState(false)
  const [full,setFull]=useState(false)
  useEffect(()=>{
    const update=()=>setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange',update)
    return ()=>{
      document.removeEventListener('fullscreenchange',update)
      audio.current?.dispose()
    }
  },[])
  useEffect(()=>{audio.current?.play(stage)},[stage])
  useEffect(()=>{audio.current?.volume(on?volume:0)},[on,volume])
  async function toggle(){
    if(!audio.current){
      audio.current=new Score()
      audio.current.play(stage)
    }
    if(!on){await audio.current.context.resume();if(!volume)setVolume(.42)}
    setOn(!on)
  }
  return <div className="controls">
    <div className="sound">
      <button aria-label="Sound" aria-pressed={on} className="tool" onClick={toggle}>
        <svg viewBox="0 0 24 24"><path d="M3 10V14M7.5 6V18M12 3V21M16.5 7V17M21 9V15"/></svg>
        <span>Sound {on?'on':'off'}</span>
      </button>
      {on&&<input aria-label="Volume" type="range" min="0" max="1" step=".01" value={volume} onChange={e=>setVolume(Number(e.target.value))}/>}
    </div>
    {document.fullscreenEnabled&&<button className="tool" aria-label={full?'Exit fullscreen':'Fullscreen'} onClick={()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}><svg viewBox="0 0 24 24"><path d={full?'M9 4V9H4M15 4V9H20M4 15H9V20M15 20V15H20':'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15'}/></svg></button>}
  </div>
}
