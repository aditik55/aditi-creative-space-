import {useEffect,useState} from 'react'
import {profile,type Profile} from '../data/profile'
const project=import.meta.env.VITE_SANITY_PROJECT_ID
const dataset=import.meta.env.VITE_SANITY_DATASET||'production'
const query=`*[_id=="portfolio" && _type=="portfolio"][0]{
  name,welcome,introduction,about,philosophy,sample,skills,tools,achievements,contact,email,
  projects[]{title,description,link,category,"image":image.asset->url},
  experience[]{dates,role,summary},education[]{title,place,dates,summary},content[]{title,kind,description,link},socials[]{label,link}
}`
const https=(v:string)=>typeof v==='string'&&v.startsWith('https://')
const filled=(v:unknown)=>typeof v==='string'&&!!v.trim()

export function parseProfile(p:Profile):Profile{
  if(!p||![p.name,p.welcome,p.introduction,p.about,p.contact,p.email].every(filled)
    ||!Array.isArray(p.projects)||!p.projects.length||!p.projects.every(x=>filled(x.title)&&filled(x.description)&&https(x.link)&&https(x.image))
    ||!(p.experience||[]).every(x=>[x.role,x.summary,x.dates].every(filled))
  ) throw new Error('Incomplete portfolio')
  return {...p,sample:p.sample!==false,experience:p.experience||[],skills:(p.skills||[]).filter(filled),
    achievements:(p.achievements||[]).filter(filled),tools:(p.tools||[]).filter(filled),
    philosophy:filled(p.philosophy)?p.philosophy:undefined,
    education:(p.education||[]).filter(x=>[x.title,x.place,x.dates].every(filled)),
    content:(p.content||[]).filter(x=>filled(x.title)&&https(x.link)),socials:(p.socials||[]).filter(x=>filled(x.label)&&https(x.link)),
    projects:p.projects.map(x=>({...x,image:x.image+'?w=900&fit=max&auto=format'}))}
}
export function usePortfolio(){
  const [data,set]=useState(profile)
  useEffect(()=>{
    if(!project||!/^[a-z0-9-]+$/.test(project)||!/^[a-z0-9_-]+$/.test(dataset))return
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),6000)
    fetch('https://'+project+'.api.sanity.io/v2025-02-19/data/query/'+dataset+'?perspective=published&query='+encodeURIComponent(query),{signal:controller.signal})
      .then(res=>res.json()).then(({result})=>set(parseProfile(result)))
      .catch(()=>console.warn('Published portfolio unavailable. Showing sample content.'))
      .finally(()=>clearTimeout(timer))
    return ()=>{clearTimeout(timer);controller.abort()}
  },[])
  useEffect(()=>{document.title=data.name+' · Portfolio'},[data.name])
  return data
}
