import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({cacheDir:'node_modules/.portfolio-cache',plugins:[react()],optimizeDeps:{include:['gsap','gsap/ScrollTrigger']},build:{
  rolldownOptions:{output:{codeSplitting:{groups:[
    {name:'engine',test:/node_modules[\\/]three[\\/]build[\\/]three\.module/},
    {name:'geometry',test:/node_modules[\\/]three[\\/]build[\\/]three\.core/},
    {name:'animation',test:/node_modules[\\/]gsap/},
    {name:'react',test:/node_modules[\\/](react|react-dom|scheduler)[\\/]/}
  ]}}}
}})
