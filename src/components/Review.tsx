import {useEffect,useState} from 'react'
import {db,type Row} from '../lib/study'
import {labels} from '../domain/labels'
import {assessment,receiptFor,type Receipt} from '../domain/review'

export function Questionnaires({stage}:{stage:string}){
 const planned=assessment(stage)
 return <section><h3>Cuestionarios · {stage}</h3>
 {planned.length?<><p>{planned.join(' · ')}</p>
 <p>Recogida desactivada hasta verificar versiones y permisos de uso. No se contabiliza como respuesta ausente.</p></>:<p>Sin cuestionarios previstos en esta visita.</p>}
 {['V0','VF'].includes(stage)&&<p>IEXPAC · administración por una persona externa al equipo investigador, tanto al inicio como al final.</p>}
 {stage==='VF'&&<p>Experiencia y satisfacción finales pendientes de evaluación independiente. El cierre clínico no equivale a su cumplimentación.</p>}
 </section>
}

export function AccessNotice(){
 const [evaluator,set]=useState(false)
 useEffect(()=>{
   let active=true
   void db.rpc('cemo_evaluator_status').then(({data,error})=>{if(active)set(!error&&data===true)})
   return ()=>{active=false}
 },[])
 return evaluator?<article><h2>Evaluación independiente</h2>
 <p>Acceso restringido. No se muestran historias, prioridades, tratamientos ni exportaciones.</p>
 <p>IEXPAC basal y final a cargo de una persona externa al equipo investigador. La recogida de cuestionarios sigue desactivada. No hay evaluaciones habilitadas.</p></article>:
 <article>Tu cuenta no tiene acceso clínico a centros de CEMO. Consulta al coordinador.</article>
}

export function Review({visit,subject,records,score,withdrawn}:{visit:Row;subject:string;records:Row[];score?:Row;withdrawn:boolean}){
 const [receipt,set]=useState<Receipt|null>(null)
 const [busy,wait]=useState(true)
 const [attempted,attempt]=useState(false)
 async function check(confirm=false){
   wait(true)
   if(confirm)attempt(true)
   try{
     const {data,error}=await db.rpc('cemo_review',{p_visit:visit.id,p_confirm:confirm})
     set(error?null:receiptFor(data,visit.id))
   }catch{set(null)}finally{wait(false)}
 }
 useEffect(()=>{void check()},[visit.id])
 return <section className="close">
 <h3>Visita cerrada · {subject} · {visit.stage} · {visit.happened}</h3>
 {busy?<p role="status">Comprobando la revisión…</p>:!receipt?
 <><p role="status">{attempted?'Sin confirmación de la revisión. Comprueba el estado antes de continuar.':'Estado de revisión no disponible. El cierre por sí solo no acredita una firma.'}</p>
 <button onClick={()=>void check()}>Consultar estado</button></>:
 receipt.reviewed_at?<p role="status">Revisión registrada · {new Date(receipt.reviewed_at).toLocaleString('es-ES',{timeZone:'Europe/Madrid'})} (Madrid)</p>:
 withdrawn?<p>Retirada registrada. No se admiten nuevas revisiones.</p>:
 !receipt.can_review?<p>Sin firma registrada. Solo puede confirmar la revisión el investigador principal o un investigador del centro.</p>:
 <details><summary>Revisar contenido y firmar</summary>
 <p>{score?'CMO · P'+score.priority+' · '+score.total+' puntos · '+score.version:'Sin estratificación registrada'}</p>
 {!records.length&&<p>Sin registros clínicos guardados.</p>}
 {records.map(r=><div key={r.id} className="summary"><strong>{r.section} · revisión {r.revision}</strong>
 {Object.entries(r.data).map(([k,x])=><span key={k}>{labels[k]??k} · {x==null?'Sin dato':x===true?'Sí':x===false?'No':String(x)}</span>)}</div>)}
 <p>{import.meta.env.MODE==='offline'?'Confirmación simulada en esta pestaña.':'Esta confirmación registra la cuenta y la hora del servidor.'} No certifica que todos los campos estén completos ni sustituye al consentimiento o a la evaluación independiente.</p>
 <button onClick={()=>{if(window.confirm('¿Confirmas que has revisado '+subject+' · '+visit.stage+' del '+visit.happened+'? La confirmación quedará registrada.'))void check(true)}}>Firmar revisión de prueba</button>
 </details>}
 </section>
}
