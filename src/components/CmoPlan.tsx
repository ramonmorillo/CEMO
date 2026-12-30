import {model} from '../domain/forms'
import type {Row} from '../lib/study'
import './cmoPlan.css'

const guide=[
 {level:3,title:'Seguimiento y educación',items:[
 'Revisar el tratamiento, la adherencia y las posibles interacciones.',
 'Explorar resultados y experiencia del paciente y acordar apoyos para el autocuidado.',
 'Coordinar el seguimiento y compartir las actuaciones con el equipo.']},
 {level:2,title:'Continuidad asistencial',items:[
 'Comprobar la continuidad del tratamiento en ingresos y altas.',
 'Ofrecer formación a familiares o cuidadores y acordar procedimientos con el equipo.']},
 {level:1,title:'Seguimiento intensivo',items:[
 'Acordar cómo actuar ante reacciones adversas y cómo abordar factores de riesgo.',
 'Planificar sesiones educativas intensivas y revisar los objetivos.']}
]
export function Dimensions({answers}:{answers:Record<string,string>}){
 return <div className="dimensions">{model.blocks.map(b=>{
 const vars=model.variables.filter(x=>x.block===b.code)
 const filled=vars.flatMap(x=>x.options.filter(o=>o.value===answers[x.code]))
 return <div key={b.code}><b>{b.label}</b><progress aria-label={b.label} value={filled.length} max={vars.length}/>
 {filled.length} de {vars.length} · {filled.length===vars.length?filled.reduce((s,o)=>s+o.points,0)+' pt':'Incompleto'}</div>
 })}</div>
}
type Props={score?:Row,previous?:Row,records:Row[],locked:boolean,stage:string,pending:string[],toggle:(item:string)=>void,select:(part:string)=>void}
export function CmoPlan({score,previous,records,locked,stage,pending,toggle,select}:Props){
 const change=records.some(r=>r.section==='Medicación'&&r.data.DMT_CHANGE===true)
 const actions=records.filter(r=>r.section==='Actuación'&&r.data.ACTION)
 return <section className="cmoplan"><small>CMO-EM · {stage}</small>
 <h3>{score?'Prioridad '+score.priority+' · '+score.total+' puntos'+(score.automatic?' · Automática':''):'Sin estratificación en esta visita'}</h3>
 {previous&&<p>Valoración anterior · {previous.date} · P{previous.priority}{score&&(score.priority===previous.priority?' · Sin cambio de prioridad':score.priority>previous.priority?' · Menor complejidad':' · Mayor complejidad')}</p>}
 {change&&<p>Cambio de tratamiento registrado · {score?'Hay valoración en esta visita. Comprueba la secuencia del cambio y la evaluación.':locked?'Sin valoración. Visita bloqueada.':'Reestratificación pendiente.'}</p>}
 {score&&score.version===model.version&&score.answers&&<Dimensions answers={score.answers}/>}
 {score&&<><h3>Actuaciones orientativas por prioridad</h3>
 <p>Resumen de MAPEX CMO-EM, tablas 5–7. Selecciona solo lo que quede pendiente de revisar. La lista es temporal y se pierde al salir o recargar.</p>
 {guide.filter(g=>g.level>=score.priority).map(g=><div key={g.level} className="level"><b>P{g.level} · {g.title}</b>
 {g.items.map(item=><div key={item}>{!locked&&<button type="button" className="soft" aria-pressed={pending.includes(item)} onClick={()=>toggle(item)}>{pending.includes(item)?'Quitar pendiente':'Marcar pendiente'}</button>} {item}</div>)}</div>)}</>}
 <p><b>{actions.length} {actions.length===1?'actuación registrada':'actuaciones registradas'}</b>{actions.length?' · '+actions.map(r=>r.data.ACTION).join(' · '):''}</p>
 {!!pending.length&&<details><summary>{pending.length} {pending.length===1?'pendiente local':'pendientes locales'} de revisión</summary>{pending.map(item=><p key={item}>{item}</p>)}Las categorías guardadas no confirman por sí solas estas tareas.</details>}
 <button type="button" onClick={()=>select('CMO')}>{score?'Ver respuestas':locked?'Consultar CMO':'Estratificar'}</button>
 <button type="button" className="soft" onClick={()=>select('Actuación')}>{locked?'Consultar actuaciones':'Registrar actuación'}</button>
 </section>
}
