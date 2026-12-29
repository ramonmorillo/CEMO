/// <reference types="vite/client" />
import {createClient} from '@supabase/supabase-js'
export function client(){
 const url=import.meta.env.VITE_SUPABASE_URL
 const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
 if(url!=='https://hnytylarjtcoakboomws.supabase.co'||!/^sb_publishable_[\w-]+$/.test(key||'')) throw Error('Destino o clave pública no válidos')
 return createClient(url,key,{auth:{storageKey:'cemo-auth'}})
}
