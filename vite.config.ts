import {defineConfig,loadEnv} from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({command,mode})=>{
 const e=loadEnv(mode,'.','VITE_')
 if(command==='build' && (e.VITE_SUPABASE_URL!=='https://hnytylarjtcoakboomws.supabase.co'||!/^sb_publishable_[\w-]+$/.test(e.VITE_SUPABASE_PUBLISHABLE_KEY||'')))
   throw Error('Se requiere configuración pública de multiCMO')
 return {plugins:[react(),{
  name:'cemo-connected-entry',
  transformIndexHtml:{order:'pre',handler(html){
   return html.replace(/<!-- validation -->[\s\S]*?<!-- \/validation -->/,'<script type="module" src="./src/main.tsx"></script>')
  }}
 }],base:'./'}
})
