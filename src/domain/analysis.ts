import {calendar} from './followup'
import type {Row} from '../lib/study'

export const inclusionAge=(age:number)=>Number.isInteger(age)&&age>18

export function followupQuality(patient:Row,visits:Row[]){
 const rows=visits.filter(v=>v.patient===patient.id&&v.center===patient.center)
 const plan=['V0','S1-4','S12','S24','S36','VF'].map(stage=>({stage}))
 const missing=plan.filter(t=>!rows.some(v=>v.stage===t.stage))
 const open=plan.filter(t=>rows.some(v=>v.stage===t.stage&&!v.closed))
 const end=patient.enrolled?calendar(patient.enrolled).find(t=>t.stage==='VF'):null
 const final=rows.find(v=>v.stage==='VF')
 const inWindow=end&&final?.happened?final.happened>=end.min&&final.happened<=end.max!:null
 return {age_eligible:patient.age==null?null:inclusionAge(patient.age),vf_window:inWindow,
   missing_stages:missing.map(t=>t.stage).join(' ')||null,
   open_stages:open.map(t=>t.stage).join(' ')||null,
   planned_closed:plan.length-missing.length-open.length,
   review_withdrawal:!!patient.withdrawn}
}

export function pairReview(p:Row,visits:Row[]){
 const vv=visits.filter(v=>v.patient===p.id&&v.center===p.center)
 const a=vv.find(v=>v.stage==='V0'),b=vv.find(v=>v.stage==='VF')
 const q=followupQuality(p,vv)
 const reason=p.withdrawn?'Retirada':p.exit_type?p.exit_type:!q.age_eligible?'Revisar edad':!a?'Sin basal':!b?'Sin final':!a.closed||!b.closed?'Visita abierta':q.vf_window==null?'Fecha pendiente':!q.vf_window?'Final fuera de ventana':'Apto'
 return {reason,ok:reason==='Apto'}
}
