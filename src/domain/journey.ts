import {clinicalForm} from './forms'
import {indicators} from './followup'
import {labels} from './labels'
import type {Row} from '../lib/study'

const watched=new Set(['EDSS','RELAPSES_PRE','RELAPSES_FU','DISP_COLLECTED','DISP_EXPECTED'])
export function journey(patient:Row,visits:Row[],records:Row[],scores:Row[]){
 const rows=visits.filter(v=>v.center===patient.center&&v.patient===patient.id)
 .sort((a,b)=>a.happened.localeCompare(b.happened)).map(v=>{
   const linked=records.filter(r=>r.center===patient.center&&r.visit===v.id)
   const score=scores.find(s=>s.center===patient.center&&s.visit===v.id)
   const required=clinicalForm(v.stage).filter(f=>watched.has(f.code))
   const values:Row={}
   for(const f of required)values[f.code]=linked.find(r=>r.section===f.section)?.data[f.code]
   const issues=required.filter(f=>values[f.code]==null).map(f=>({section:f.section,label:labels[f.code],field:f.code}))
   if(!score&&(['V0','VF'].includes(v.stage)||linked.some(r=>r.data.DMT_CHANGE===true)))
     issues.unshift({section:'CMO',label:'Estratificación CMO',field:''})
   const actions=linked.filter(r=>r.section==='Actuación'&&r.data.ACTION).length
   return {v,score,issues,actions,edss:values.EDSS,ratio:indicators(values).ratio}
 })
 const a=rows.find(x=>x.v.stage==='V0'),b=rows.find(x=>x.v.stage==='VF')
 const delta=a?.v.closed&&b?.v.closed&&a.edss!=null&&b.edss!=null?b.edss-a.edss:null
 return {rows,delta}
}
