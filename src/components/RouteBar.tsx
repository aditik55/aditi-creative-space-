import {stops} from '../hooks/useRoute'
export function RouteBar({go,stop,home}:{go:(n:number)=>void;stop:number;home:()=>void}){
  return <>
    <button className="tool back" onClick={home}>← &nbsp; Studio</button>
    <nav aria-label="Paris destinations">
      {stops.map((name,i)=><button key={name} aria-current={stop===i?'step':undefined} onClick={()=>go(i)}>{name}</button>)}
    </nav>
  </>
}
