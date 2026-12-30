import {useEffect,useRef,useState} from 'react'
import type {Stage} from '../hooks/useJourney'
import {Score} from '../lib/score'
export function Controls({stage,evening,toggleEvening}:{stage:Stage;evening:boolean;toggleEvening?:()=>void}){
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
  const mood=stage==='homeward'?'flight':stage==='entering'?'paris':stage==='landing'?'studio':stage
  useEffect(()=>{audio.current?.play(mood)},[mood])
  useEffect(()=>{audio.current?.volume(on?volume:0)},[on,volume])
  async function toggle(){
    if(!audio.current){
      audio.current=new Score()
      audio.current.play(mood)
    }
    if(!on){await audio.current.context.resume();if(!volume)setVolume(.42)}
    setOn(!on)
  }
  return <div className="controls">
    {stage==='paris'&&toggleEvening&&<button className="tool" aria-label="Evening lights" aria-pressed={evening} title={evening?'Back to daylight':'Evening lights'} onClick={toggleEvening}>
      <svg viewBox="0 0 24 24">{evening?<><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5V5M12 19V21.5M2.5 12H5M19 12H21.5M5.3 5.3L7 7M17 17L18.7 18.7M18.7 5.3L17 7M7 17L5.3 18.7"/></>:<path d="M20 14.2A8.4 8.4 0 0 1 9.8 4A8.4 8.4 0 1 0 20 14.2Z"/>}</svg>
    </button>}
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
