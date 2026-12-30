import {references,version as catalogueVersion} from '../domain/treatment'
import {eventRows} from '../domain/deviations'
import {catalogue} from '../domain/workspace'
import {pharmacyRow} from '../domain/dossier'
import {definitions,pairRow,syntax} from '../domain/pairs'
import {followupQuality} from '../domain/analysis'
import {contextNotes,sourcePage} from '../domain/trace'
import {labels} from '../domain/labels'
import {calendar,indicators} from '../domain/followup'
import {client} from './supabase'
import {buildZip} from './zip'
import {writeCsv,STANDARD_DIALECT} from './csv'
import fields from '../domain/fields.json'
import {model} from '../domain/forms'
export const db=client()
export type Row=Record<string,any>
export const tables=['centers','patients','visits','records','scores']
export async function readAll(){
 const data:Record<string,Row[]>={}
 for(const t of tables){
 const rows:Row[]=[]
 for(;;){
 const {data:page,error}=await db.from('cemo_'+t).select('*').order(t==='centers'?'center':'id').range(rows.length,rows.length+499)
 if(error)throw Error(error.message)
 rows.push(...page)
 if(!page.length||page.length<500)break
 }
 data[t]=rows
 }
 return data
}
export function code(p:Row){return p.center+'-'+String(p.seq).padStart(2,'0')}
export function future(start:string){
 return calendar(start).slice(1).map(x=>[x.stage,x.max?x.min+' — '+x.max:x.target])
}
export function exportStudy(s:Record<string,Row[]>,center:string){
 const patients=s.patients.filter(p=>p.center===center)
 const visits=s.visits.filter(v=>v.center===center)
 const records=s.records.filter(r=>r.center===center)
 const scores=s.scores.filter(r=>r.center===center)
 const stamp=new Date().toISOString()
 const byVisit=new Map(visits.map(v=>[v.id,v]))
 if([...records,...scores].some(r=>!byVisit.has(r.visit)))throw Error('Datos sin visita vinculada')
 const files:{path:string,data:Uint8Array}[]=[]
 const add=(path:string,str:string)=>files.push({path,data:new TextEncoder().encode(str)})
 const book:Record<string,(string|number|null)[][]>={}
 function dataset(name:string,cols:string[],rows:Row[],numeric:string[]){
 const matrix=rows.map(r=>cols.map(c=>{const x=r[c];return x==null?null:typeof x==='boolean'?Number(x):typeof x==='string'&&/^[=+@\-\t\r]/.test(x)?"'"+x:x}))
 book[name]=[cols,...matrix]
 add(name+'.csv',writeCsv(cols,matrix.map(r=>r.map(x=>x==null?null:String(x))),STANDARD_DIALECT))
 add(name+'.sps',`SET DECIMAL DOT.
GET DATA /TYPE=TXT /FILE='${name}.csv' /ENCODING='UTF8'
 /ARRANGEMENT=DELIMITED /DELCASE=LINE /DELIMITERS="," /QUALIFIER='"' /FIRSTCASE=2
 /VARIABLES=
${cols.map(c=>' em_'+c+' '+(numeric.includes(c)?'F40.0':'A240')).join('\n')}.
DATASET NAME em_${name}.
${cols.filter(c=>numeric.includes(c)&&['dose','disp_v0','disp_vf','delta_disp','bmi','disp_pct','delta_edss','edss_v0','edss_vf','EDSS','WEIGHT','HEIGHT','DOSE','VALUE','FATIGUE_SCORE','DISTANCE','MS_DURATION'].includes(c)).map(c=>'FORMATS em_'+c+' (F20.4).').join('\n')}
EXECUTE.\n`)
 }
 const clinical=fields.filter(f=>f.type!=='texto')
 const numeric=clinical.filter(f=>!f.type.includes('/')).map(f=>f.code)
 const id=(v:Row)=>code(patients.find(p=>p.id===v.patient)!)
 const flat=visits.map(v=>{
 const rr=records.filter(r=>r.visit===v.id)
 const values=Object.assign({},...rr.filter(r=>!['Medicación','Seguridad','Actuación','Recursos'].includes(r.section)).map(r=>r.data))
 const sc=scores.find(r=>r.visit===v.id)
 return {...values,subject:id(v),visit:v.id,stage:v.stage,happened:v.happened,channel:v.channel,scheduled:v.scheduled,closed:v.closed,actions:rr.filter(r=>r.section==='Actuación'&&r.data.ACTION).length,drugs:rr.filter(r=>r.section==='Medicación'&&r.data.DRUG).length,bmi:indicators(values).bmi,disp_pct:indicators(values).ratio,score:sc?.total,priority:sc?.priority,version:sc?.version}
 })
 const cols=definitions.map(([name])=>name)
 const pairs=patients.map(p=>pairRow(p,visits,flat,code(p)))
 dataset('pares',cols,pairs,cols.filter(c=>!['subject','review','transition'].includes(c)))
 dataset('guia_pares',['variable','definition'],definitions.map(([variable,definition])=>({variable,definition})),[])
 dataset('balance',['measure','included','scope_ok','valid_pairs','missing_in_scope'],['edss','brotes','disp','cmo'].map(measure=>{
 const scope_ok=pairs.filter(r=>r.scope_ok).length
 const valid_pairs=pairs.filter(r=>r['ok_'+measure]).length
 return {measure,included:pairs.length,scope_ok,valid_pairs,missing_in_scope:scope_ok-valid_pairs}
 }),['included','scope_ok','valid_pairs','missing_in_scope'])
 add('analisis_pares.sps',syntax)
 const single=clinical.filter(f=>!['Medicación','Seguridad','Actuación','Recursos'].includes(f.section))
 dataset('visitas',['subject','visit','stage','happened','channel','scheduled','closed','actions','drugs','bmi','disp_pct','score','priority','version',...single.map(f=>f.code)],flat,['scheduled','closed','actions','drugs','bmi','disp_pct','score','priority',...numeric])
 dataset('pacientes',['subject','age','enrolled','signed_on','future_use','withdrawn','included','complete','age_eligible','vf_window','missing_stages','open_stages','planned_closed','review_withdrawal','edss_v0','edss_vf','pair_status','paired_edss','delta_edss'],patients.map(p=>{
 const vv=flat.filter(v=>v.subject===code(p))
 const a=vv.find(v=>v.stage==='V0'),b=vv.find(v=>v.stage==='VF')
 const pair=a?.EDSS!=null&&b?.EDSS!=null&&!!a.closed&&!!b.closed
 return {...p,...followupQuality(p,visits),subject:code(p),included:1,complete:!!b?.closed,edss_v0:a?.EDSS,edss_vf:b?.EDSS,
 pair_status:!a?'Sin V0':!b?'Sin VF':!a.closed||!b.closed?'Visita abierta':!pair?'EDSS ausente':'Par disponible',paired_edss:pair,delta_edss:pair?b.EDSS-a.EDSS:null}
 }),['age','future_use','included','complete','age_eligible','vf_window','planned_closed','review_withdrawal','edss_v0','edss_vf','paired_edss','delta_edss'])
 function trace(r:Row){
 const v=byVisit.get(r.visit)!
 return {subject:id(v),visit:r.visit,stage:v.stage,record_id:r.id}
 }
 const links=['subject','visit','stage','record_id']
 dataset('registros',[...links,'section','revision',...clinical.map(f=>f.code)],records.map(r=>({...r.data,...trace(r),section:r.section,revision:r.revision})),['revision',...numeric])
 if(import.meta.env.MODE==='offline'){
 dataset('incidencias',['subject','event_id','kind','detected','owner','visit','status','resolved','outcome'],patients.flatMap(p=>eventRows(p,code(p))),[])
 dataset('catalogo_em',['id','name','group','version'],catalogue.map(x=>({...x,version:catalogueVersion})),[])
 dataset('referencias_em',['id','brand','url'],references,[])
 dataset('seguimiento',['subject','exit_type','exit_on','exit_reason','withdrawn','sealed','seal_reason'],patients.map(p=>({...p,subject:code(p)})),[])
 dataset('farmacos',[...links,'product','event','event_day','route','drug_class','dose','unit','frequency','changed','reason'],records.filter(r=>r.section==='Medicación').map(r=>({...trace(r),event:r.event,event_day:r.event_day,route:r.route,...pharmacyRow(r)})),['dose','changed'])
 dataset('cambios',[...links,'revision','at','reason'],records.flatMap(r=>(r.history||[]).map((h:Row)=>({...trace(r),revision:h.revision,at:h.at,reason:h.reason}))),['revision'])
 }
 const codes=model.variables.map(x=>x.code)
 dataset('prioridad',[...links,'version','total','priority','automatic',...codes],scores.map(r=>({...r.answers,...trace(r),version:r.version,total:r.total,automatic:r.automatic,priority:r.priority})),['total','priority','automatic',...codes])
 dataset('diccionario',['code','label','section','type','visits','page','note','exported'],fields.map(f=>({...f,page:sourcePage(f),note:f.type==='texto'?'Texto libre excluido del análisis':contextNotes[f.code],label:labels[f.code],exported:f.type!=='texto'})),['page','exported'])
 const coverage=single.flatMap(f=>f.visits.split(' ').map(stage=>{
   const rows:Row[]=flat.filter(v=>v.stage===stage)
   const filled=rows.filter(v=>v[f.code]!=null).length
   return {stage,code:f.code,included:patients.length,no_visit:patients.length-rows.length,
     visits:rows.length,open_visits:rows.filter(v=>!v.closed).length,
     observed:filled,blank:rows.length-filled}
 }))
 dataset('cobertura',['stage','code','included','no_visit','visits','open_visits','observed','blank'],coverage,
 ['included','no_visit','visits','open_visits','observed','blank'])
 dataset('control',['center_code','export_utc','format_version','model_version','patients','visits','records','scores','edss_pairs','withdrawals'],[{
 center_code:'C'+center,export_utc:stamp,format_version:'CEMO-3.1',model_version:model.version,
 patients:patients.length,visits:visits.length,records:records.length,scores:scores.length,
 edss_pairs:book.pacientes.slice(1).filter(row=>row[row.length-2]===1).length,
 withdrawals:patients.filter(p=>p.withdrawn).length
 }],['patients','visits','records','scores','edss_pairs','withdrawals'])
 dataset('codigos_cmo',['version','variable','label','answer','option_label','points','force_priority'],
 model.variables.flatMap(v=>v.options.map(o=>({version:model.version,variable:v.code,label:v.label,answer:o.value,option_label:o.label,points:o.points,force_priority:o.forcePriority}))),['answer','points','force_priority'])
 add('resumen_pacientes.sps',[
 '* Ejecutar tras pacientes.sps en la misma sesión. Solo descripción técnica del corte.',
 'DATASET ACTIVATE em_pacientes.',
 'FREQUENCIES VARIABLES=em_age_eligible em_vf_window em_planned_closed em_review_withdrawal em_complete em_paired_edss em_pair_status.',
 'DESCRIPTIVES VARIABLES=em_age em_edss_v0 em_edss_vf /STATISTICS=MEAN STDDEV MIN MAX.',
 'TEMPORARY.',
 'SELECT IF (em_paired_edss = 1).',
 'DESCRIPTIVES VARIABLES=em_delta_edss /STATISTICS=MEAN STDDEV MIN MAX.'
 ].join('\n')+'\n')
 add('modelo.json',JSON.stringify(model,null,2))
 add('LEEME.txt',[
 'CEMO-3.1 · Solo simulación · Centro '+center+' · '+stamp,
 ...(import.meta.env.MODE==='offline'?['SIMULACIÓN. incidencias incluye estados y fechas sin descripción libre. seguimiento distingue salida, retirada y cierre. sealed y at son marcas UTC de la sesión local, no fechas clínicas. Los motivos y las clasificaciones están en validación.',
 'farmacos incluye evento, fecha y vía documentados. EM identifica principios activos locales y SIM identifica ejemplos ficticios. referencias_em es una tabla de consulta. No asigna marca ni presentación y no acredita comercialización. Las unidades y frecuencias no catalogadas quedan vacías. No combinar dosis sin validar su contexto. cambios enumera ediciones y motivos sin exportar valores libres.']:[]),
 'Para reproducir el panel usa pares.csv y guia_pares.csv. Ejecuta pares.sps y luego analisis_pares.sps en la misma sesión de SPSS desde la carpeta extraída. Los CSV usan coma y punto decimal.',
 'Una fila por participante. scope_ok exige edad superior a 18, sin retirada y con basal y final cerradas y final en ventana. Las visitas intermedias no condicionan este indicador.',
 'Las medidas de pares quedan vacías si no cumplen su propio indicador ok_. Balance muestra cobertura. Las dispensaciones superiores al 100 % requieren revisión. Los brotes se refieren a periodos distintos.',
 'control.edss_pairs y pacientes.paired_edss solo describen disponibilidad técnica. No usarlos para seleccionar la muestra del panel. Los descriptivos de resumen_pacientes.sps son técnicos.',
 'SPSS: establece la carpeta extraída como directorio de trabajo. Ejecuta las sintaxis de importación con sus CSV homónimos. Para descriptivos ejecuta pacientes.sps y luego resumen_pacientes.sps en la misma sesión. Variables con prefijo em_.',
 'subject enlaza pacientes y visitas. visit enlaza registros y prioridad. record_id identifica la fila. revision es la versión actual, no el historial.',
 'Vacío = ausente. Booleanos 1 sí, 0 no. Fechas ISO. exported=0 indica exclusión de texto libre. Los instrumentos desactivados no se exportan.',
 'age_eligible = edad al incluir superior a 18 años cumplidos. vf_window = final a 12 meses ±28 días. Sin fecha final se deja vacío.',
 'planned_closed cuenta las seis etapas previstas cerradas. missing_stages incluye etapas futuras y open_stages visitas aún abiertas. Se excluyen contactos adicionales de estos recuentos.',
 'review_withdrawal señala retirada para revisión. Ningún indicador asigna por sí solo la población por protocolo.',
 'complete indica VF cerrada. paired_edss requiere V0 y VF cerradas con EDSS. delta_edss = VF menos V0. No define elegibilidad analítica.',
 'La retirada se identifica en withdrawn. Revisar consentimiento y destino de datos antes de analizar. No se aplica exclusión automática.',
 'Consulta note en diccionario. No agrupar dosis, valores de seguridad o intensidad de fatiga sin validar el contexto y las unidades en origen.',
 'disp_pct = 100 por recogidas / previstas si previstas > 0. IMC en kg/m². actions y drugs cuentan registros, no principios activos únicos.',
 'codigos_cmo corresponde a la versión de referencia. Contrastar con version de cada fila de prioridad. Sin imputación.',
 'Cobertura por campo estructurado no repetible. included incluye retiradas. no_visit incluye visitas futuras o no realizadas. blank cuenta vacíos solo en visitas existentes, incluso abiertas. No implica incumplimiento ni pérdida definitiva.',
 'No se imputan valores ni se infiere que una visita final cerrada determine la población por protocolo.',
 'El corte agrupa lecturas sucesivas. Evita cambios durante la descarga.'
 ].join('\n'))
 return {zip:buildZip(files),book}
}
export async function download(s:Record<string,Row[]>,center:string,excel:boolean){
 const {zip,book}=exportStudy(s,center)
 let bytes=zip
 if(excel){
 const x=await import('xlsx')
 const wb=x.utils.book_new()
 for(const [name,rows] of Object.entries(book)) x.utils.book_append_sheet(wb,x.utils.aoa_to_sheet(rows),name)
 bytes=new Uint8Array(x.write(wb,{type:'array',bookType:'xlsx'}))
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([new Uint8Array(bytes)]))
 a.download='CEMO_'+center+'_'+new Date().toISOString().slice(0,10)+(excel?'.xlsx':'.zip')
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
