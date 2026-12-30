import type {Row} from '../lib/study'
import {evaluation,type Trial} from './evaluations'
import {journey} from './journey'
import {followupQuality} from './analysis'

export function science(data:Record<string,Row[]>,scope:string,stage:string,trial:Trial){
 const included=data.patients.filter(p=>!scope||p.center===scope)
 const cohort=included.filter(p=>!p.withdrawn).map(p=>{
 const visits=data.visits.filter(v=>v.patient===p.id&&v.center===p.center)
 const rows=journey(p,visits,data.records,data.scores).rows
 const quality=followupQuality(p,visits)
 const base=rows.find(x=>x.v.stage==='V0'),end=rows.find(x=>x.v.stage==='VF')
 const ok=!!(quality.age_eligible&&quality.vf_window&&base?.v.closed&&end?.v.closed)
 const get=(id:string,section:string,key:string)=>data.records.find(r=>r.center===p.center&&r.visit===id&&r.section===section)?.data[key]
 const relapse=ok?[get(base!.v.id,'Actividad previa','RELAPSES_PRE'),get(end!.v.id,'Evolución','RELAPSES_FU')]:[]
 return {rows,ok,base,end,relapse,ev:evaluation(p,visits,trial)}
 })
 const pairs=cohort.filter(x=>x.ok)
 const metrics=[
 {title:'EDSS',values:pairs.map(x=>[x.base?.edss,x.end?.edss])},
 {title:'Brotes',values:pairs.map(x=>x.relapse)},
 {title:'Dispensaciones (%)',values:pairs.map(x=>[x.base?.ratio,x.end?.ratio])},
 {title:'IEXPAC simulado',values:cohort.filter(x=>x.ev.eligible).map(x=>[x.ev.pair.baseline,x.ev.pair.final])}
 ].map(m=>{
 const valid=m.values.filter(pair=>pair.every(Number.isFinite))
 const mean=(index:number)=>valid.length?valid.reduce((sum,v)=>sum+Number(v[index]),0)/valid.length:null
 return {title:m.title,n:valid.length,a:mean(0),b:mean(1)}
 })
 const rows=cohort.flatMap(x=>x.rows).filter(x=>!stage||x.v.stage===stage)
 const closed=rows.filter(x=>x.v.closed)
 const linked=closed.flatMap(({v})=>data.records.filter(r=>r.center===v.center&&r.visit===v.id))
 const drugs=linked.filter(r=>r.section==='Medicación'&&r.data.DRUG).map(r=>r.data.CLASS||'Sin clasificar')
 const actions=linked.filter(r=>r.section==='Actuación'&&r.data.ACTION).map(r=>r.data.ACTION)
 const counts=(items:string[])=>Array.from(new Set(items),s=>({label:s,count:items.filter(i=>i===s).length})).sort((a,b)=>b.count-a.count)
 const matrix=[1,2,3].map(i=>[1,2,3].map(j=>pairs.filter(x=>x.base?.score?.priority===i&&x.end?.score?.priority===j).length))
 return {included:included.length,n:cohort.length,pairs:pairs.length,metrics,matrix,rows:rows.length,closed:closed.length,review:rows.filter(x=>x.issues.length).length,drugs:counts(drugs),actions:counts(actions)}
}
