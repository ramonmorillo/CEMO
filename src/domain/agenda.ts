import type {followup} from './followup'
import type {journey} from './journey'
import type {Row} from '../lib/study'
type Case=ReturnType<typeof followup>&{pt:Row;detail:ReturnType<typeof journey>}
export const categories=['En plazo','Abiertas','Referencias','Próximas','Fuera de ventana','Solo lectura'] as const
export type Task={category:typeof categories[number];subject:string;patient:string;priority:string;stage:string;date:string;end?:string;visit?:string;note:string;section?:string;field?:string}
export function agenda(cohort:Case[],center:string,today:string){
 const tasks:Task[]=[]
 for(const {pt,detail,plan,priority} of cohort){
  if(pt.center!==center||pt.withdrawn||pt.exit_type||pt.sealed)continue
  const base={subject:center+'-'+String(pt.seq).padStart(2,'0'),priority,patient:pt.id}
  const baseline=plan.some(t=>t.stage==='V0'&&t.visit)
  for(const t of plan){
   if(t.visit||(!baseline&&t.stage!=='V0'))continue
   const date=t.max?t.min:t.target
   const category=date>today?'Próximas':!t.max?'Referencias':today>t.max?'Fuera de ventana':'En plazo'
   const note=category==='Fuera de ventana'?'Revisar si existe documentación de la visita. No cambiar la fecha real.':
    !t.max?'Fecha orientativa, sin ventana definida.':t.stage==='V0'?'Fecha de inclusión':'Ventana de visita'
   tasks.push({...base,category,stage:t.stage,date,end:t.max,note})
  }
  for(const {v,issues} of detail.rows){
   if(v.closed&&!issues.length)continue
   const first=issues[0]
   tasks.push({...base,category:v.closed?'Solo lectura':'Abiertas',visit:v.id,stage:v.stage,date:v.happened,
    section:first?.section,field:first?.field,
    note:issues.length?'Sin dato · '+issues.map(i=>i.label).join(', '):'Revisar antes del cierre'})
  }
 }
 return tasks.sort((a,b)=>(a.end??a.date).localeCompare(b.end??b.date)||a.subject.localeCompare(b.subject))
}
