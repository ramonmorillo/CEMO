import type {Row} from '../lib/study'
export type Deviation={id:string,kind:string,detected:string,owner:string,visit:string,note:string,resolved?:string,outcome?:string}
export const kinds=['Calendario','Consentimiento','Criterios de selección','Cuestionarios','Tratamiento','Estratificación','Discrepancia con la fuente','Otro']
export const owners=['Investigación local','Coordinación','Evaluación externa']
export const outcomes=['Corregida y verificada','Desviación justificada','Dato ausente documentado','Duplicidad comprobada']
export const entries=(p:Row):Deviation[]=>p.deviations||[]
export const unresolved=(p:Row)=>entries(p).filter(x=>!x.resolved)
export function resolve(items:Deviation[],id:string,day:string,outcome:string,today:string){
 const item=items.find(i=>i.id===id)
 if(!item||item.resolved||day<item.detected||day>today||!outcomes.includes(outcome))throw Error('Revisa la fecha y el resultado.')
 return items.map(x=>x.id===id?{...x,resolved:day,outcome}:x)
}
export function eventRows(p:Row,subject:string){
 return entries(p).map(({id,kind,detected,owner,visit,resolved,outcome})=>({subject,event_id:id,kind,detected,owner,visit,status:resolved?'Resuelta':'Abierta',resolved,outcome}))
}
