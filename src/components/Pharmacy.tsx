import {History} from './Treatment'
import {useState} from 'react'
import {clinicalForm} from '../domain/forms'
import {labels} from '../domain/labels'
import type {Row} from '../lib/study'
import type {journey} from '../domain/journey'
import './pharmacy.css'

type Props={rows:ReturnType<typeof journey>['rows'],records:Row[],withdrawn:boolean,open:(id:string,part:string)=>void}
const groups:Record<string,string>={DMT:'Modificador de la enfermedad',previo:'Tratamiento previo','sintomático':'Sintomático',concomitante:'Concomitante'}
function value(x:unknown){
 if(x==null||x==='')return '—'
 if(typeof x==='boolean')return x?'Sí':'No'
 return typeof x==='number'?x.toLocaleString('es-ES'):String(x)
}
const title=(v:Row)=>v.stage+' · '+v.happened.split('-').reverse().join('/')
export function Pharmacy({rows,records,withdrawn,open}:Props){
 const [selected,pick]=useState('')
 const [part,change]=useState('Medicación')
 const shown=rows.filter(({v})=>!selected||v.id===selected)
 const eligible=shown.filter(({v})=>clinicalForm(v.stage).some(f=>f.section===part))
 return <section className="rx">
 <div className="rxhead"><h3>Seguimiento farmacoterapéutico</h3>
 <label>Visita de estudio<select value={selected} onChange={e=>pick(e.target.value)}><option value="">Todas las visitas</option>{rows.map(({v})=><option key={v.id} value={v.id}>{title(v)}</option>)}</select></label></div>
 <div className="rxmenu">{Object.entries({'Medicación':'Tratamientos','Adherencia':'Dispensaciones','Revisión':'Interacciones','Seguridad':'Seguridad','Actuación':'Intervenciones CMO'}).map(([k,l])=><button key={k} className={part===k?'':'soft'} aria-pressed={part===k} onClick={()=>change(k)}>{l}</button>)}</div>
 <p>{({
 'Medicación':'Las anotaciones pertenecen a la visita indicada. No se presupone continuidad entre visitas.',
 'Adherencia':'Dispensaciones de tratamiento modificador recogidas sobre previstas. El porcentaje por sí solo no confirma la toma ni la persistencia.',
 'Revisión':'Interacciones y necesidad de monitorización documentadas en la revisión basal o final.',
 'Seguridad':'Solo controles habituales. Una visita sin anotaciones no descarta eventos adversos.',
 'Actuación':'Se muestra la prioridad registrada en cada visita. Las actuaciones corresponden a intervenciones documentadas.'
 } as Record<string,string>)[part]}</p>
 {part==='Medicación'&&<History key={selected} visits={shown.map(x=>x.v)} records={records} open={open}/>}
 {!eligible.length&&<p>{rows.length?'Esta sección no está prevista en la visita seleccionada.':'Aún no hay visitas.'}</p>}
 {eligible.map(({v,score,ratio})=>{
 const entries=records.filter(r=>r.center===v.center&&r.visit===v.id&&r.section===part)
 const meds=entries.filter(r=>r.data.DRUG)
 const locked=withdrawn||v.closed
 const changed=entries.some(r=>r.data.DMT_CHANGE===true)
 return <section className="rxvisit" key={v.id}>
 <div className="rxhead"><div><b>{title(v)}</b> · {v.closed?'Cerrada':withdrawn?'Bloqueada':'Abierta'} · {score?'P'+score.priority:'Sin CMO en esta visita'}</div>
 <button className="soft" onClick={()=>open(v.id,part)}>{locked?'Consultar':'Abrir'} {part.toLowerCase()} · {v.stage}</button></div>
 {changed&&!score&&<button className="soft" onClick={()=>open(v.id,'CMO')}>Cambio registrado · Revisar estratificación</button>}
 {!entries.length&&<p>Sin registros en esta visita.</p>}
 {part==='Medicación'&&meds.length>0&&<p>{meds.length} anotaciones con medicamento · {meds.filter(r=>r.data.CLASS==='DMT').length} de tratamiento modificador</p>}
 {entries.map(({id,data:d,route,event,event_day})=><div key={id} className="rxitem">
 {part==='Medicación'?<div className="drugrow"><div><small>{groups[d.CLASS]||'Sin clasificar'}</small><br/><b>{value(d.DRUG)}</b>{event&&<p>{event} · {event_day}</p>}{route&&<span> · {route}</span>}</div>
 <div>Dosis · {value(d.DOSE)} {d.UNIT}<br/>Frecuencia · {value(d.FREQUENCY)}</div>
 <div>Cambio · {value(d.DMT_CHANGE)}<br/>{d.CLASS==='previo'?'Motivo de discontinuación':'Motivo'} · {value(d.REASON)}
 {(d.CLASS==='previo'||d.DMT_CHANGE===true)&&!d.REASON&&<strong> · Revisar motivo</strong>}</div></div>:
 part==='Adherencia'?<><b>{value(d.DISP_COLLECTED)} recogidas / {value(d.DISP_EXPECTED)} previstas</b> · {ratio==null?d.DISP_EXPECTED===0?'Sin cálculo con cero previstas':'Datos incompletos':ratio.toLocaleString('es-ES',{maximumFractionDigits:1})+' %'}{ratio!=null&&ratio>100&&<strong> · Revisar cantidades</strong>}
 <div>Adherencia concomitante · {value(d.CONCOMITANT_ADH)}</div></>:
 <div className="rxfields">{Object.entries(d).map(([k,x])=><span key={k}>{labels[k]} · <b>{value(x)}</b></span>)}</div>}
 </div>)}
 </section>
 })}
 </section>
}
