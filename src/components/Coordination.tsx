import {useState} from 'react'
import {code,type Row} from '../lib/study'
import {entries,unresolved,kinds,owners,outcomes,resolve,type Deviation} from '../domain/deviations'
import {evaluation,type Trial} from '../domain/evaluations'
import {ready} from '../domain/dossier'
import './coordination.css'
const choices=(list:string[])=><><option value="">Selecciona</option>{list.map(x=><option key={x}>{x}</option>)}</>
export function Deviations({p,visits,today,submit}:{p:Row,visits:Row[],today:string,submit:(v:Deviation[])=>void}){
 const items=entries(p)
 const [error,warn]=useState('')
 const [visit,choose]=useState('')
 const selected=visits.find(v=>v.id===visit)
 const lower=selected?.happened||p.enrolled
 return <section className="events"><h2>Incidencias y desviaciones</h2>
 <p>{unresolved(p).length} abiertas de {items.length} · La resolución de una incidencia no modifica los datos de la visita.</p>
 {items.map(i=><section className="event" key={i.id}>
 <b>{i.kind} · {visits.find(v=>v.id===i.visit)?.stage||'Cuaderno'} · {i.detected}</b>
 <p>{i.owner} · {i.note}</p>
 {i.resolved?<strong>Resuelta · {i.resolved} · {i.outcome}</strong>:<form className="line" onSubmit={e=>{
 e.preventDefault()
 const f=new FormData(e.currentTarget)
 try{const next=resolve(items,i.id,String(f.get('resolved')),String(f.get('outcome')),today);warn('');submit(next)}catch{warn('Revisa fecha y resultado.')}
 }}><label>Fecha de resolución<input name="resolved" required type="date" min={i.detected} max={today}/></label>
 <label>Resultado<select name="outcome" required>{choices(outcomes)}</select></label><button>Resolver incidencia</button></form>}
 </section>)}
 {error&&<p role="alert">{error}</p>}
 {!p.sealed&&<details><summary>Nueva incidencia</summary>
 <p>Simulación local. Utiliza únicamente datos ficticios. El detalle se excluye de las exportaciones.</p>
 <form onSubmit={e=>{
 e.preventDefault()
 const f=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>
 if(f.note.trim().length<5){warn('Describe el motivo con al menos cinco caracteres.');return}
 warn('')
 submit([...items,{id:crypto.randomUUID(),kind:f.kind,owner:f.owner,visit,detected:f.detected,note:f.note.trim()}])
 }}>
 <div className="grid"><label>Categoría<select name="kind" required>{choices(kinds)}</select></label>
 <label>Visita vinculada<select name="event_visit" value={visit} onChange={e=>choose(e.target.value)}><option value="">Cuaderno general</option>{visits.map(v=><option key={v.id} value={v.id}>{v.stage} · {v.happened}</option>)}</select></label>
 <label>Detección<input name="detected" required type="date" min={lower} max={today}/></label>
 <label>Responsable de revisión<select name="owner" required>{choices(owners)}</select></label></div>
 <label>Descripción sin identificadores<input name="note" required minLength={5} maxLength={240}/></label>
 <button>Registrar incidencia</button></form></details>}
 </section>
}
export function Coordination({data,center,trial,open,go}:{data:Record<string,Row[]>,center:string,trial:Trial,open:(p:Row)=>void,go:(s:string)=>void}){
 const [owner,pick]=useState(''),[status,filter]=useState('Abierta')
 const patients=data.patients.filter(p=>p.center===center)
 const list=patients.flatMap(p=>entries(p).map(e=>({p,e})))
 const visible=list.filter(({e})=>(!owner||e.owner===owner)&&(!status||(e.resolved?'Resuelta':'Abierta')===status))
 const tasks=patients.filter(p=>!p.withdrawn&&!p.exit_type&&!p.sealed).flatMap(p=>evaluation(p,data.visits,trial).points.filter(x=>x.key))
 const pending=tasks.filter(x=>!x.score.valid).length
 const blocked=patients.filter(p=>unresolved(p).length)
 return <section className="coord"><small>CEMO · SIMULACIÓN</small><h1>Coordinación del estudio</h1>
 <p>Selecciona un hospital para consultar su trabajo pendiente. Los responsables representan funciones simuladas. No se envían avisos.</p>
 <div className="overview">
 <div>Incidencias abiertas<strong>{list.filter(x=>!x.e.resolved).length} de {list.length}</strong>Centro {center}</div>
 <div>Casos con incidencias abiertas<strong>{blocked.length} de {patients.length}</strong>Revisión previa al cierre</div>
 <div>IEXPAC pendiente o incompleto<strong>{pending} de {tasks.length}</strong>Evaluaciones disponibles</div>
 <div>Cuadernos cerrados<strong>{patients.filter(p=>p.sealed).length} de {patients.length}</strong>Cierre de simulación</div></div>
 <article><h2>Incidencias del centro</h2>
 <div className="line"><label>Estado<select value={status} onChange={e=>filter(e.target.value)}><option value="">Todos</option><option>Abierta</option><option>Resuelta</option></select></label>
 <label>Responsable<select value={owner} onChange={e=>pick(e.target.value)}><option value="">Todos</option>{owners.map(x=><option key={x}>{x}</option>)}</select></label>
 <button onClick={()=>go('Pacientes')}>Abrir pacientes</button></div>
 {!visible.length&&<p>Sin incidencias con estos filtros. Para registrar una, abre la ficha del paciente y selecciona Cuaderno.</p>}
 {visible.map(({p,e})=><div className="event" key={e.id}><button className="soft" onClick={()=>open(p)}>{code(p)}</button> {e.kind} · {e.detected} · {e.owner} · {e.resolved?e.outcome:'Abierta'}</div>)}
 </article>
 <article><h2>Revisión antes del cierre</h2><p>El cierre local requiere revisar las incidencias. La disponibilidad de visitas no acredita que el resultado principal esté completo.</p>
 {patients.map(p=><div className="event" key={p.id}><button className="soft" onClick={()=>open(p)}>{code(p)}</button> {p.sealed?'Cerrado':unresolved(p).length?'Revisar incidencias':ready(p,data.visits)?'Revisar cierre':'Seguimiento en curso'} · {p.withdrawn||p.exit_type?'Salida documentada':evaluation(p,data.visits,trial).reason}</div>)}
 <button onClick={()=>go('Cuestionarios')}>Consultar evaluaciones</button> <button className="soft" onClick={()=>go('Calidad')}>Revisar calidad</button></article></section>
}
