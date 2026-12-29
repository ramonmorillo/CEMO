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
 const d=new Date(start+'T12:00Z')
 const date=(n:number)=>new Date(+d+n*86400000).toISOString().slice(0,10)
 const weeks=[12,24,36].map(n=>['S'+n,date(n*7)])
 const early=[date(7),date(28)]
 d.setUTCFullYear(d.getUTCFullYear()+1)
 return [['S1-4',early.join(' — ')],...weeks,['VF',date(-28)+' — '+date(28)]]
}
export function exportStudy(s:Record<string,Row[]>,center:string){
 const patients=s.patients.filter(p=>p.center===center)
 const visits=s.visits.filter(v=>v.center===center)
 const records=s.records.filter(r=>r.center===center)
 const scores=s.scores.filter(r=>r.center===center)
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
${cols.map(c=>' em_'+c+' '+(numeric.includes(c)?'F20.8':'A180')).join('\n')}.
DATASET NAME em_${name}.
EXECUTE.\n`)
 }
 const clinical=fields.filter(f=>f.type!=='texto')
 const numeric=clinical.filter(f=>!f.type.includes('/')).map(f=>f.code)
 const id=(v:Row)=>code(patients.find(p=>p.id===v.patient)!)
 const flat=visits.map(v=>{
 const rr=records.filter(r=>r.visit===v.id)
 const values=Object.assign({},...rr.filter(r=>!['Medicación','Seguridad','Actuación','Recursos'].includes(r.section)).map(r=>r.data))
 const sc=scores.find(r=>r.visit===v.id)
 return {...values,subject:id(v),visit:v.id,stage:v.stage,happened:v.happened,channel:v.channel,scheduled:v.scheduled,closed:v.closed,actions:rr.filter(r=>r.section==='Actuación'&&r.data.ACTION).length,drugs:rr.filter(r=>r.section==='Medicación'&&r.data.DRUG).length,bmi:values.WEIGHT&&values.HEIGHT?values.WEIGHT/(values.HEIGHT/100)**2:null,score:sc?.total,priority:sc?.priority,version:sc?.version}
 })
 const single=clinical.filter(f=>!['Medicación','Seguridad','Actuación','Recursos'].includes(f.section))
 dataset('visitas',['subject','visit','stage','happened','channel','scheduled','closed','actions','drugs','bmi','score','priority','version',...single.map(f=>f.code)],flat,['scheduled','closed','actions','drugs','bmi','score','priority',...numeric])
 dataset('pacientes',['subject','age','enrolled','signed_on','future_use','withdrawn','included','complete','paired_edss','delta_edss'],patients.map(p=>{
 const vv=flat.filter(v=>v.subject===code(p))
 const a=vv.find(v=>v.stage==='V0'),b=vv.find(v=>v.stage==='VF')
 const pair=a?.EDSS!=null&&b?.EDSS!=null&&!!a.closed&&!!b.closed
 return {...p,subject:code(p),included:1,complete:!!b?.closed,paired_edss:pair,delta_edss:pair?b.EDSS-a.EDSS:null}
 }),['age','future_use','included','complete','paired_edss','delta_edss'])
 dataset('registros',['visit','section','revision',...clinical.map(f=>f.code)],records.map(r=>({...r,...r.data})),['revision',...numeric])
 const codes=model.variables.map(x=>x.code)
 dataset('prioridad',['visit','version','total','priority','automatic',...codes],scores.map(r=>({...r,...r.answers})),['total','priority','automatic',...codes])
 dataset('diccionario',['code','section','type','visits','page'],fields,['page'])
 add('modelo.json',JSON.stringify(model,null,2))
 add('LEEME.txt','CEMO · Solo simulación · '+center+' · '+new Date().toISOString()+'\nAbrir cada sintaxis desde la carpeta extraída. Vacío = perdido. Respuestas CMO codificadas según modelo.json. Sin textos libres ni cuestionarios desactivados. Visita final cerrada es indicador operativo de finalización. Verificar plan de análisis.')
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
