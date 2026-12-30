export interface Work{title:string;description:string;image:string;link:string;category?:'design'|'project'}
export interface Story{title:string;description?:string;link:string;kind?:string}
export interface Study{title:string;place:string;dates:string;summary?:string}
export interface Profile{
  name:string;welcome:string;introduction:string;sample:boolean;about:string;philosophy?:string
  skills:string[];tools?:string[];projects:Work[];content?:Story[];education?:Study[]
  experience:{role:string;dates:string;summary:string}[]
  achievements:string[];contact:string;email:string;socials:{label:string;link:string}[]
}
// Sample text only. Sections without entries say so instead of inventing any.
export const profile:Profile={
  name:'Aditi Kale',
  welcome:'Welcome to my little corner of the internet.',
  introduction:'Creative mind, curious soul and someone who loves turning ideas into experiences.',
  sample:true,
  about:'I’m Aditi, a designer who collects café menus, sketches street corners and builds playful digital worlds. I like the moment a tiny interaction makes someone smile.',
  skills:['Visual design','Illustration','Motion','Creative coding'],
  projects:[
    {title:'Flora Flower House',description:'A hand-drawn identity for a neighbourhood florist, from wrapping paper to an online bouquet builder.',image:'/images/flora.svg',link:'/images/flora.svg',category:'design'},
    {title:'Orbit',description:'A visual language for a stargazing app, with a dusk palette and a family of planetary icons.',image:'/images/orbit.svg',link:'/images/orbit.svg',category:'project'}
  ],
  experience:[
    {role:'Visual designer · Plum Post',dates:'2025 – Present',summary:'Designing illustrated stories for a monthly culture magazine.'},
    {role:'Design intern · Paper Kite',dates:'2024 – 2025',summary:'Built a library of animated icons for travel guides.'}
  ],
  achievements:['Orbit was selected for the fictional Little Sky design showcase.'],
  contact:'Have an idea for a project, a collaboration or a favourite place in Paris? I’d love to hear from you.',
  email:'hello@aditi.example',
  socials:[{label:'Instagram',link:'https://www.instagram.com/'},{label:'LinkedIn',link:'https://www.linkedin.com/'}]
}
