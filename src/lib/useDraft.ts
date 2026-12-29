import {useEffect,useState} from 'react'

export function useDraft(saving:boolean){
 const [form,setForm]=useState<HTMLFormElement|null>(null)
 const [version,reset]=useState(0)
 useEffect(()=>{
   if(!form&&!saving)return
   const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=true}
   window.addEventListener('beforeunload',warn)
   const blocked=Array.from(document.querySelectorAll<HTMLElement>('header button,fieldset form,fieldset button,fieldset select,fieldset summary'))
     .filter(el=>!form?.contains(el)&&!el.closest('[data-discard]'))
   blocked.forEach(el=>el.setAttribute('inert',''))
   return ()=>{
     blocked.forEach(el=>el.removeAttribute('inert'))
     window.removeEventListener('beforeunload',warn)
   }
 },[form,saving])
 function discard(){
   if(!saving&&confirm('¿Descartar los cambios de este formulario? Se recuperará la última versión guardada.')){
     setForm(null)
     reset(n=>n+1)
   }
 }
 return {version,dirty:!!form,discard,clear:()=>setForm(null),
   change:(event:React.FormEvent)=>{const f=(event.target as HTMLElement).closest('form');if(f)setForm(f)}}
}
