import {pairReview} from './analysis'
import type {Row} from '../lib/study'

const measures=[
 ['edss','EDSS','EDSS','EDSS en puntos'],
 ['brotes','RELAPSES_PRE','RELAPSES_FU','Brotes del año previo y del seguimiento, sin anualizar'],
 ['disp','disp_pct','disp_pct','Recogidas sobre previstas en porcentaje'],
 ['cmo','priority','priority','Prioridad ordinal 1, 2 o 3']
]
export const definitions=[
 ['subject','Código de centro y participante'],['scope_ok','1 si cumple los criterios comunes, 0 si no'],
 ['review','Primer motivo de revisión o Apto. Consultar también pacientes'],
 ...measures.flatMap(([k,,,label])=>[
 [k+'_v0',label+' · basal'],[k+'_vf',label+' · final'],
 ['ok_'+k,'1 si cumple criterios comunes y tiene ambos valores, 0 en otro caso'],
 [k==='cmo'?'transition':'delta_'+k,k==='cmo'?'Prioridad inicial y final':'Final menos basal'+(k==='disp'?' en puntos porcentuales':'')]
 ])]
export function pairRow(p:Row,visits:Row[],flat:Row[],subject:string){
 const {ok,reason}=pairReview(p,visits)
 const find=(stage:string)=>flat.find(v=>v.subject===subject&&v.stage===stage)
 const a=find('V0'),b=find('VF')
 const row:Row={subject,scope_ok:ok,review:reason}
 for(const [k,initial,final] of measures){
 const x=a?.[initial],y=b?.[final]
 const valid=ok&&Number.isFinite(x)&&Number.isFinite(y)
 row['ok_'+k]=valid
 row[k+'_v0']=valid?x:null
 row[k+'_vf']=valid?y:null
 if(k==='cmo')row.transition=valid?'P'+x+' a P'+y:null
 else row['delta_'+k]=valid?y-x:null
 }
 return row
}
export const syntax=[
 '* Ejecutar después de pares.sps. Análisis descriptivo por variable.',
 'DATASET ACTIVATE em_pares.',
 'FREQUENCIES VARIABLES=em_scope_ok em_review em_ok_edss em_ok_brotes em_ok_disp em_ok_cmo.',
 ...['edss','brotes','disp'].flatMap(k=>['TEMPORARY.','SELECT IF (em_ok_'+k+' = 1).',
 'DESCRIPTIVES VARIABLES=em_'+k+'_v0 em_'+k+'_vf em_delta_'+k+' /STATISTICS=MEAN STDDEV MIN MAX.']),
 'TEMPORARY.','SELECT IF (em_ok_cmo = 1).',
 'CROSSTABS /TABLES=em_cmo_v0 BY em_cmo_vf /CELLS=COUNT ROW.',
 ''
].join('\n')
