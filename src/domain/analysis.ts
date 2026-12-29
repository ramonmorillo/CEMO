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
