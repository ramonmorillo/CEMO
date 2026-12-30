import {unresolved} from '../domain/deviations'
import {useState} from 'react'
import {createPortal} from 'react-dom'
import {disposition,ready} from '../domain/dossier'
import {labels} from '../domain/labels'
import {code,type Row} from '../lib/study'
import './dossier.css'
export function Dossier({p,visits,issues,submit,externalPending}:{externalPending:boolean,p:Row,visits:Row[],issues:number,submit:(body:Row)=>void}){
 const [kind,pick]=useState('')
 const grounds:Record<string,string[]>={'Pérdida de seguimiento':['Contacto no restablecido'],'Abandono':['Decisión comunicada','Traslado de centro'],'Baja por inclusión errónea':['Incumplimiento de criterios','Inclusión duplicada']}
 const last=visits[visits.length-1]?.happened||p.enrolled
 return <div className="dossier"><small>CONTROL DEL CUADERNO · SIMULACIÓN</small>
 <h2>{disposition(p)||'Seguimiento abierto'}</h2>
 {p.exit_type&&<p>{p.exit_on} · {p.exit_reason} · Se conserva el historial.</p>}
 {!p.withdrawn&&!p.exit_type&&!p.sealed&&!visits.some(v=>v.stage==='VF'&&v.closed)&&<details><summary>Registrar salida anticipada</summary>
 <p>La salida detiene el seguimiento y conserva los registros. La retirada de consentimiento se gestiona por separado.</p>
 <form onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));if(confirm('¿Confirmar '+f.exit_type+' de '+code(p)+' y bloquear las entradas clínicas?'))submit(f)}}>
 <div className="grid"><label>Situación<select required name="exit_type" onChange={e=>pick(e.target.value)}><option value="">Selecciona</option><option>Pérdida de seguimiento</option><option>Abandono</option><option>Baja por inclusión errónea</option></select></label>
 <label>Fecha documentada<input required type="date" name="exit_on" min={last} max="2028-02-12"/></label>
 <label>Fundamento<select required name="exit_reason" key={kind}><option value="">Selecciona</option>{(grounds[kind]||[]).map(x=><option key={x}>{x}</option>)}<option>Otra causa documentada</option></select></label></div>
 <button>Confirmar salida</button></form></details>}
 <details><summary>{p.sealed?'Cierre registrado':'Revisión y cierre del cuaderno'}</summary>
 <p>{visits.filter(v=>v.closed).length} de {visits.length} visitas registradas cerradas · {issues} avisos básicos · Cuestionarios reales desactivados.</p>
 {p.sealed?<p>Marca temporal de la sesión · {p.sealed} · {p.seal_reason}</p>:unresolved(p).length?<p>Resuelve las incidencias abiertas antes del cierre local.</p>:ready(p,visits)?<form onSubmit={e=>{e.preventDefault();const reason=new FormData(e.currentTarget).get('seal_reason');if(confirm('¿Bloquear este cuaderno en la simulación?'))submit({sealed:new Date().toISOString(),seal_reason:reason})}}>
 {externalPending&&<div className="notice">Falta completar el par IEXPAC simulado. Tras cerrar el cuaderno ya no podrás completarlo en esta sesión. <label><input type="checkbox" required style={{display:'inline',width:'auto'}}/> He revisado la ausencia de evaluación.</label></div>}
 <p>El cierre local bloquea nuevas entradas. No equivale a firma electrónica ni acredita la validez analítica.</p>
 <label>Resultado de revisión<select required name="seal_reason"><option value="">Selecciona</option>{!issues&&!p.exit_type&&!p.withdrawn&&<option>Sin avisos básicos</option>}<option>Con ausencias revisadas</option>{(p.exit_type||p.withdrawn)&&<option>Fin anticipado revisado</option>}</select></label>
 <button>Cerrar cuaderno de prueba</button></form>:<p>Requiere las seis visitas previstas y todas las adicionales cerradas, o una salida documentada.</p>}
 </details></div>
}
function display(x:unknown){return x==null?'—':x===true?'Sí':x===false?'No':String(x)}
export function VisitReport({p,v,records,score}:{p:Row,v:Row,records:Row[],score?:Row}){
 const [visible,toggle]=useState(false)
 const history=records.flatMap(r=>(r.history||[]).map((h:Row)=>({r,h})))
 return <><button className="soft" onClick={()=>toggle(true)}>Informe de visita</button>
 <details><summary>Historial de correcciones · {history.length}</summary>
 {!history.length&&<p>Sin ediciones registradas en esta sesión.</p>}
 {history.map(({r,h})=><div key={r.id+h.revision}><b>{r.section} · revisión {h.revision} · {h.reason}</b><p>{h.at} · Simulación local</p>
 {Array.from(new Set([...Object.keys(h.before),...Object.keys(h.after)])).filter(k=>h.before[k]!==h.after[k]).map(k=><p key={k}>{labels[k]||k} · {display(h.before[k])} → {display(h.after[k])}</p>)}</div>)}</details>
 {visible&&createPortal(<div className="reportMask" role="dialog" aria-modal="true" aria-label="Informe de visita" onKeyDown={e=>{if(e.key==='Escape')toggle(false)}}><article>
 <button autoFocus onClick={()=>toggle(false)}>Volver a la visita</button> <button onClick={()=>window.print()}>Imprimir o guardar PDF</button>
 <h1>CEMO · {code(p)} · {v.stage}</h1><b>SIMULACIÓN · Solo datos ficticios · 3.1</b>
 <p>{v.happened} · {v.channel} · {v.scheduled?'Programada':'No programada'} · {v.closed?'Cerrada':disposition(p)?'Bloqueada':'Abierta'} · {disposition(p)||'Seguimiento abierto'}</p>
 <h2>{score?'P'+score.priority+' · '+score.total+' puntos · '+score.version:'Sin estratificación en esta visita'}</h2>
 {!records.length&&<p>Sin anotaciones.</p>}
 {records.map(r=><section key={r.id}><h3>{r.section} · revisión {r.revision}</h3>{r.product&&<b>{r.product}</b>}{r.event&&<p>{r.event} · {r.event_day}</p>}{r.route&&<span> · {r.route}</span>}<p>{Object.entries(r.data).map(([k,x])=>(labels[k]||k)+' · '+display(x)).join('  /  ')}</p></section>)}
 <p>Solo campos registrados. Una ausencia no equivale a una respuesta negativa. Sin cuestionarios reales. Generado el {new Date().toLocaleString('es-ES')}.</p>
 </article></div>,document.body)}</>
}
