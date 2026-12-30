import {compareExternalIexpac,scoreIexpac,IEXPAC_SCORING_VERSION} from './iexpac'
import {followupQuality} from './analysis'
import type {Row} from '../lib/study'
export type Trial=Record<string,Record<string,number>>
export function sample(n:8|11,value:2|3|4){
 return Object.fromEntries(Array.from({length:n},(_,i)=>[String(i+1),value]))
}
export function evaluation(pt:Row,visits:Row[],trial:Trial){
 const linked=visits.filter(v=>v.patient===pt.id&&v.center===pt.center)
 const status=followupQuality(pt,linked)
 const points=['V0','VF'].map(stage=>{
 const visit=linked.find(v=>v.stage===stage)
 const key=visit?[pt.center,pt.id,visit.id].join('/'):null
 const responses=key&&!pt.withdrawn?trial[key]??{}:{}
 const score=scoreIexpac(responses)
 const label=pt.withdrawn?'Retirada':!visit?'Sin visita':!score.itemsAnswered?'Pendiente':score.valid?'Completo':'Incompleto'
 return {key,stage,responses,score,label,closed:!!visit?.closed}
 })
 const pair=compareExternalIexpac(points[0].responses,points[1].responses)
 const reason=pt.withdrawn?'Retirada':!status.age_eligible?'Revisar edad':points.some(x=>!x.key)?'Falta visita':points.some(x=>!x.closed)?'Visita abierta':!status.vf_window?'Revisar ventana':!pair.paired?'Falta evaluación completa':'Par disponible'
 return {points,reason,eligible:reason==='Par disponible',pair}
}
export function trialCsv(rows:(ReturnType<typeof evaluation>&{id:string})[]){
 const lines=rows.map(({id,points,pair,eligible,reason})=>['SIM',IEXPAC_SCORING_VERSION,id,...points.flatMap(x=>[x.label,x.closed?1:0,x.key?x.score.itemsAnswered:null,x.score.sum,x.score.global]),Number(eligible),reason,eligible?pair.deltaSum:null,eligible?pair.difference:null].join(';'))
 return ['origen;version;codigo;estado_v0;cerrada_v0;n_v0;suma_v0;global_v0;estado_vf;cerrada_vf;n_vf;suma_vf;global_vf;par;revision;dif_sumas;dif_global',...lines].join('\r\n')
}
