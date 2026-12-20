import {useRef,useLayoutEffect,useState} from 'react'
import gsap from 'gsap'
import type {Profile} from '../data/profile'
export function Portfolio({data,stop,go}:{data:Profile;stop:number;go:(n:number)=>void}){
  const [index,choose]=useState(0)
  const ref=useRef<HTMLElement>(null)
  const item=data.projects[index%data.projects.length]
  useLayoutEffect(()=>{
    const panel=ref.current!
    panel.scrollTop=0
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const anim=gsap.fromTo(panel,{opacity:0,y:18},{opacity:1,y:0,duration:.43,ease:'power2.out'})
    return ()=>{anim.kill()}
  },[stop])
  return <section ref={ref} aria-live="polite" className={stop===0?'arrival':'panel'}>
    {!stop?<button onClick={()=>go(1)}><span>Bienvenue à Paris</span>Scroll to explore &nbsp; ↓</button>:<>
      <small>{['','Café des Fleurs','Atelier Lumière','Hôtel Étoile','The Seine'][stop]}{data.sample?' · Sample content':''}</small>
      {stop===1&&<>
        <h2>About me</h2>
        <p>{data.about}</p>
        <div className="tags">{data.skills.map(s=><span key={s}>{s}</span>)}</div>
      </>}
      {stop===2&&<>
        <div className="row"><h2>My work</h2>
          {data.projects.length>1&&<div className="pager">
            <button aria-label="Previous project" onClick={()=>choose((index+data.projects.length-1)%data.projects.length)}>←</button>
            <button aria-label="Next project" onClick={()=>choose((index+1)%data.projects.length)}>→</button>
          </div>}
        </div>
        <img src={item.image} alt={item.title}/>
        <h3>{item.title}</h3>
        <p>{item.description}</p>
        <a href={item.link} target="_blank" rel="noopener noreferrer">{item.link.startsWith('/')?'View artwork':'Visit project'} ↗</a>
      </>}
      {stop===3&&<>
        <h2>Experience</h2>
        {data.experience.map(job=><article key={job.role}>
          <small>{job.dates}</small><h3>{job.role}</h3><p>{job.summary}</p>
        </article>)}
        {!!data.achievements.length&&<h3>Highlights</h3>}{data.achievements.map(a=><p key={a}>{a}</p>)}
      </>}
      {stop===4&&<>
        <h2>Say hello!</h2>
        <p>{data.contact}</p>
        <a href={'mailto:'+data.email}>{data.email}</a>
        <div className="socials">{data.socials.map(s=><a key={s.label} href={s.link} target="_blank" rel="noopener noreferrer">{s.label} ↗</a>)}</div>
      </>}
    </>}
  </section>
}
