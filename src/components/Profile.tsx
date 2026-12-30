import {useState} from 'react'
import type {Row} from '../lib/study'
import type {journey} from '../domain/journey'
import type {followup} from '../domain/followup'
import {labels} from '../domain/labels'
import './profile.css'

type Props=Omit<ReturnType<typeof followup>,'open'>&{detail:ReturnType<typeof journey>,pt:Row,records:Row[],open:(id:string,part?:string,field?:string)=>void}
const symptoms=['FATIGUE','SPASTICITY','NEURO_PAIN','URINARY','BOWEL','BALANCE','COGNITION','MOOD','GAIT']
function display(x:unknown){
 if(x==null||x==='')return '—'
 if(typeof x==='boolean')return x?'Sí':'No'
 return typeof x==='number'?x.toLocaleString('es-ES'):String(x)
}
const date=(d:string)=>d.split('-').reverse().join('/')
export function Profile({pt,detail,plan,priority,history,records,open}:Props){
 const [view,setView]=useState('Clínica EM')
 const {rows,delta}=detail
 const linked=(id:string,section:string)=>records.filter(r=>r.center===pt.center&&r.visit===id&&r.section===section)
 const ends=['V0','VF'].map(stage=>rows.find(r=>r.v.stage===stage))
 const exam=ends.map(r=>r?linked(r.v.id,'Exploración')[0]?.data:{})
 const meds=rows.flatMap(({v})=>linked(v.id,'Medicación').map(r=>({v,r})))
 const issues=rows.flatMap(({v,issues})=>issues.map(item=>({v,item})))
 const closed=plan.filter(t=>t.visit?.closed).length
 const state=pt.withdrawn?'Retirada':ends[1]?.v.closed?'Final registrada':'En seguimiento'
 return <div className="profile">
 <div className="overview">
 <div>Estado<strong>{state}</strong>Desde el {date(pt.enrolled)}</div>
 <div>Prioridad CMO<strong>{priority}</strong>{history.length?date(history[0].v.happened):'Sin valoración'}</div>
 <div>Visitas cerradas<strong>{closed} de 6</strong>Calendario previsto</div>
 <div>Cambio de EDSS<strong>{delta==null?'—':(delta>0?'+':'')+display(delta)}</strong>{delta==null?'Requiere dos mediciones y cierres':'Final menos basal'}</div>
 </div>
 <article><h2>Seguimiento individual</h2>
 <div className="milestones">{plan.map(t=>{
 const content=<><b>{t.stage}</b>{t.visit?date(t.visit.happened):date(t.target)}<span>{!t.visit&&pt.withdrawn?'Retirada':t.status}</span></>
 return t.visit?<button key={t.stage} className={t.visit.closed?'soft':''} onClick={()=>open(t.visit!.id)}>{content}</button>:<div key={t.stage}>{content}</div>
 })}</div>
 <div className="switches">{['Clínica EM','Medicación','Revisión'].map(t=><button key={t} aria-pressed={t===view} className={t===view?'':'soft'} onClick={()=>setView(t)}>{t}{t==='Revisión'?' · '+issues.length:''}</button>)}</div>
 {view==='Clínica EM'&&<>
 <div className="compare"><b>Exploración</b>{ends.map((r,i)=><b key={i}>{i?'Final':'Basal'}<br/>{r?r.v.closed?'Cerrada':pt.withdrawn?'Bloqueada':'Abierta':'Sin visita'}</b>)}</div>
 {['MS_TYPE','EDSS','MS_DURATION','PROGRESSION',...symptoms].map(k=><div key={k} className="compare"><span>{labels[k]}</span>{exam.map((x,i)=><b key={i}>{display(x?.[k])}</b>)}</div>)}
 <div className="periods">{ends.map((r,i)=>{
 const field=i?'RELAPSES_FU':'RELAPSES_PRE'
 return <div key={field}>{labels[field]} · <b>{display(r&&linked(r.v.id,i?'Evolución':'Actividad previa')[0]?.data[field])}</b>
 {r&&<button className="soft" onClick={()=>open(r.v.id,'Exploración')}>Ver exploración {r.v.stage}</button>}</div>
 })}</div>
 <p>— Sin dato registrado. Los brotes corresponden a periodos distintos. Las visitas abiertas muestran datos provisionales.</p></>}
 {view==='Medicación'&&<><h3>Historial de medicación por visita</h3>
 <p>Cada fila corresponde a una anotación. No se presupone que el tratamiento siga activo.</p>
 {!meds.length&&<p>No hay registros de medicación.</p>}
 {meds.map(({v,r})=><div className="drugrow" key={r.id}><button className="soft" onClick={()=>open(v.id,'Medicación')}>{v.stage} · {date(v.happened)}</button>
 <div><b>{display(r.data.DRUG)}</b> · {display(r.data.CLASS)}<br/>Dosis · {display(r.data.DOSE)} {r.data.UNIT} · Frecuencia · {display(r.data.FREQUENCY)}</div>
 <div>Cambio de tratamiento modificador · {display(r.data.DMT_CHANGE)}{r.data.REASON&&' · '+r.data.REASON}</div></div>)}
 </>}
 {view==='Revisión'&&<><h3>Datos por revisar</h3><p>Comprobaciones básicas de estratificación, discapacidad, brotes y dispensaciones. Las visitas cerradas y los casos retirados solo permiten consulta.</p>
 {!rows.length?'Aún no hay visitas.':!issues.length?'Sin ausencias en las comprobaciones básicas.':issues.map(({v,item})=><button className="soft" key={v.id+item.section+item.field} onClick={()=>open(v.id,item.section,item.field)}>{v.stage} · {date(v.happened)} · {item.label} · {v.closed||pt.withdrawn?'Consultar':'Completar'}</button>)}</>}
 </article></div>
}
