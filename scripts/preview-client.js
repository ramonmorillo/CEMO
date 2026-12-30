// Adaptador de simulación. Se empaqueta únicamente con preview.mjs.
import {model,stratify} from '../src/domain/forms'
const centers=[{center:'001',label:'Hospital Universitario de Valme'},{center:'002',label:'Reina Sofía de Murcia'}]
const patients=[], visits=[], records=[], scores=[], receipts=new Map()
function measure(v,answers){
 const p=patients.find(x=>x.id===v.patient)
 const result=stratify(p.age,answers)
 if(result.priority==null)throw Error('Faltan respuestas.')
 return {version:model.version,priority:result.priority,total:result.totalScore,automatic:result.appliedExceptions.length>0}
}
for(const [i,age] of [42,51,38,47,54,46,49,33].entries()){
 const center=i<6?'001':'002',seq=i<6?i+1:i-5
 const id='p'+i,enrolled='2027-02-0'+(i+1)
 const p={id,age,seq,center,enrolled,signed_on:enrolled,ci_version:'SIM-1',future_use:i%2===0,fictional:true}
 patients.push(p)
 const stages=i===4?['V0','S1-4','S12','S24','S36','VF']:i%2===0?['V0','S1-4']:['V0']
 for(const stage of stages){
  const happened=new Date(Date.parse(enrolled)+({V0:0,'S1-4':14,S12:84,S24:168,S36:252,VF:365}[stage])*86400000).toISOString().slice(0,10)
  const visit=id+'-'+stage,v={id:visit,patient:id,center,stage,happened,closed:i===4||i===5||stage!==stages.at(-1),scheduled:true,channel:stage==='S1-4'?'teléfono':'presencial'}
  visits.push(v)
  const add=(section,data)=>records.push({id:'r'+records.length,center,visit,section,data,revision:1})
  if(['V0','VF'].includes(stage)){
   if(stage==='V0')add('Cohorte',{SEX:i%3===0?'M':'F'})
   if(i===4){
    add(stage==='V0'?'Actividad previa':'Evolución',stage==='V0'?{RELAPSES_PRE:1}:{RELAPSES_FU:0})
    if(stage==='V0'){
     add('Medicación',{DRUG:'Tratamiento simulado anterior',CLASS:'previo',REASON:'tolerabilidad'})
     add('Medicación',{DRUG:'Sintomático simulado',CLASS:'sintomático'})
     add('Medicación',{DRUG:'Concomitante simulado',CLASS:'concomitante'})
     add('Revisión',{MONITORING:true})
     add('Seguridad',{SAFETY_PARAM:'Parámetro simulado',VALUE:0,MEASURE_UNIT:'unidad ficticia'})
    }
    add('Medicación',{DRUG:stage==='V0'?'Tratamiento simulado A':'Tratamiento simulado B',CLASS:'DMT',DMT_CHANGE:stage==='VF',...(stage==='VF'?{REASON:'preferencia'}:{})})
   }
   add('Exploración',{...(i===4?{MS_TYPE:'EMRR',GAIT:false,MS_DURATION:stage==='V0'?6:7}:{}),EDSS:stage==='VF'?2:2.5,HEIGHT:168,WEIGHT:65+i,FATIGUE:i%2===0})
   add('Adherencia',{DISP_EXPECTED:6,DISP_COLLECTED:i%2?5:6})
   if(i!==3){
    const answers=Object.fromEntries(model.variables.map(x=>[x.code,'0']))
    if(i%3!==2&&stage==='V0')Object.assign(answers,{B01:'1',B02:'1',B03:'1',C06:'1',C05:'1'})
    if(i%3===0)Object.assign(answers,{A04:'1',C04:'1',C03:'2',D01:'1'})
    scores.push({id:'s'+visit,center,visit,answers,...measure(v,answers)})
   }
  }
  if(i===4&&['V0','VF'].includes(stage))Object.assign(records.find(r=>r.visit===visit&&r.data.CLASS==='DMT'),{event:stage==='V0'?'Continuidad confirmada':'Inicio',event_day:happened,product:stage==='V0'?'SIM-A':'SIM-B'})
  if(i!==3)add('Actuación',{ACTION:stage==='V0'?'educación':'seguimiento'})
 }
 if(i===3)p.deviations=[{id:'sim-review-04',visit:id+'-V0',kind:'Estratificación',owner:'Investigación local',detected:enrolled,note:'Caso de prueba. Revisar la estratificación basal pendiente con la fuente simulada.'}]
 if(i===5)p.withdrawn='2027-03-20'
}
const data={centers,patients,visits,records,scores}
export function client(){
 return {
 auth:{onAuthStateChange(fn){fn('INITIAL_SESSION',{user:{id:'local'}});return {data:{subscription:{unsubscribe(){}}}}}},
 async rpc(name,{p_visit,p_confirm}={}){
 const v=visits.find(v=>v.id===p_visit)
 if(name!=='cemo_review'||!v?.closed)return {data:null}
 const can=!patients.find(p=>p.id===v.patient)?.withdrawn
 if(can&&p_confirm&&!receipts.has(p_visit))receipts.set(p_visit,new Date().toISOString())
 return {data:{visit:p_visit,can_review:can&&!receipts.has(p_visit),reviewed_at:receipts.get(p_visit)??null}}
 },
 from(name){
 const key=name.slice(5),rows=data[key],where={}
 let payload,update=false
 const find=()=>rows.find(r=>Object.entries(where).every(([k,v])=>r[k]===v))
 return {
 select(){return this},order(){return this},eq(k,v){where[k]=v;return this},
 async range(a,b){return {data:structuredClone(rows.slice(a,b+1))}},
 async maybeSingle(){return {data:structuredClone(find()??null)}},
 insert(x){payload={...x};return this},update(x){payload={...x};update=true;return this},
 async single(){
 const old=update?find():null
 const fail=message=>({data:null,error:{message,code:'SIM'}})
 if(update&&!old)return fail('Revisa el registro.')
 if(!update&&rows.some(r=>r.id===payload.id))return fail('Registro ya guardado.')
 const row={...old,...payload}
 const linked=key==='visits'?row:visits.find(v=>v.id===row.visit)
 const owner=patients.find(p=>p.id===linked?.patient)
 if(key!=='patients'&&(!owner||owner.withdrawn||owner.exit_type||owner.sealed||old?.closed||key!=='visits'&&linked.closed))return fail('Seguimiento bloqueado.')
 if(key==='records'&&update){
 if(!row.change_reason)return fail('Falta el motivo de corrección.')
 row.history=[...(old.history||[]),{revision:row.revision,at:new Date().toISOString(),reason:row.change_reason,before:{...old.data,producto:old.product,evento:old.event,fecha:old.event_day,vía:old.route},after:{...row.data,producto:row.product,evento:row.event,fecha:row.event_day,vía:row.route}}]
 }
 if(key==='patients'&&!update){
 row.seq=1+patients.filter(p=>p.center===row.center).length
 if(row.seq>99||row.age<19)return fail('Revisa la inclusión.')
 }
 if(key==='visits'&&!update)row.closed=false
 if(key==='records'&&!update)row.revision=1
 if(key==='scores')Object.assign(row,measure(visits.find(v=>v.id===row.visit),row.answers))
 if(old)Object.assign(old,row);else rows.push(row)
 return {data:structuredClone(row)}
 }
 }
 }
 }
}
