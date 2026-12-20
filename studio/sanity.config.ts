import {defineConfig,defineField,defineType} from 'sanity'
import {structureTool} from 'sanity/structure'

const text=(name:string,title:string,long=false)=>defineField({
  name,title,type:long?'text':'string',validation:rule=>rule.required()
})
const link=defineField({name:'link',type:'url',title:'Destination URL',validation:r=>r.required().uri({scheme:['https']})})
const portfolio=defineType({
  name:'portfolio',type:'document',title:'My portfolio',
  groups:[{name:'intro',title:'Introduction'},{name:'projects',title:'Work'},{name:'career',title:'Experience'},{name:'contact',title:'Contact'}],
  fields:[
    defineField({name:'sample',type:'boolean',title:'Label as sample content',description:'Turn off when your details are ready to share.',initialValue:true}),
    ...[text('name','Full name'),text('welcome','Welcome line'),text('introduction','Short introduction',true),text('about','Biography',true)].map(f=>({...f,group:'intro'})),
    defineField({name:'skills',type:'array',group:'intro',of:[{type:'string'}],options:{layout:'tags'}}),
    defineField({name:'projects',title:'Portfolio projects',type:'array',group:'projects',
      validation:r=>r.required().min(1),of:[{type:'object',name:'project',fields:[
        text('title','Title'),text('description','Description',true),
        defineField({name:'image',type:'image',title:'Cover image',validation:r=>r.required()}),link
      ]}]}),
    defineField({name:'experience',type:'array',group:'career',validation:r=>r.required().min(1),
      of:[{type:'object',name:'position',fields:[text('role','Role and company'),text('dates','Dates'),text('summary','What did you do?',true)]}]}),
    defineField({name:'achievements',type:'array',group:'career',of:[{type:'string'}]}),
    {...text('contact','Contact invitation',true),group:'contact'},
    defineField({name:'email',type:'string',group:'contact',validation:r=>r.required().email()}),
    defineField({name:'socials',group:'contact',type:'array',of:[{type:'object',name:'social',fields:[text('label','Platform'),link]}]})
  ]
})
export default defineConfig({
  name:'portfolio',title:'Aditi Kale · Portfolio',
  projectId:process.env.SANITY_STUDIO_PROJECT_ID || 'localdemo',
  dataset:process.env.SANITY_STUDIO_DATASET || 'production',
  plugins:[structureTool({structure:S=>S.list().title('My website').items([
    S.listItem().title('Edit my portfolio').child(S.document().schemaType('portfolio').documentId('portfolio'))
  ])})],
  document:{newDocumentOptions:()=>[],actions:prev=>prev.filter(a=>!['duplicate','delete','unpublish'].includes(a.action||''))},
  schema:{types:[portfolio]}
})
