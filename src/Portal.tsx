import {followup} from './domain/followup'
import type {Row} from './lib/study'
const stages=['V0','S1-4','S12','S24','S36','VF']
const names=['Inicial','S1–4','S12','S24','S36','Final · 12 m']
export function Brand(){return <div className="brand"><b>C</b><div>CEMO<sub>Modelo CMO · Esclerosis múltiple</sub></div></div>}
export function Study(){return <div className="study">
<article id="estudio"><small>01 · CEMO</small><h2>El estudio</h2>Seguimiento prospectivo multicéntrico de 136 participantes como objetivo. Se estudia la experiencia de personas mayores de 18 años con esclerosis múltiple en tratamiento modificador de la enfermedad dispensado en farmacia hospitalaria.</article>
<article id="modelo"><small>02 · ATENCIÓN FARMACÉUTICA</small><h2>Modelo CMO</h2>Capacidad, motivación y oportunidad. La estratificación específica de esclerosis múltiple orienta la intensidad del seguimiento. Las intervenciones se documentan en cada visita.</article>
<article id="investigacion"><small>03 · RESULTADOS</small><h2>Investigación</h2>Una persona externa administra IEXPAC al inicio y al final. El cuaderno permite revisar la evolución clínica, el tratamiento y la adherencia. La comparación antes y después sin grupo control no demuestra causalidad.</article></div>}
export function Portal({enter}:{enter:()=>void}){return <div className="portal">
<div className="mast"><div><Brand/><a href="#estudio">El estudio</a><a href="#modelo">Modelo CMO</a><a href="#investigacion">Investigación</a><button onClick={enter}>Acceso profesional</button></div></div>
<div className="hero"><div><small>CEMO · ESTUDIO OBSERVACIONAL PROSPECTIVO MULTICÉNTRICO</small>
<h1>Experiencia del paciente.<br/>Estratificación.<br/>Seguimiento.</h1>
<p>Herramienta digital del estudio CEMO para la atención farmacéutica según el modelo CMO en personas con esclerosis múltiple.</p>
<p>Reúne en un único entorno la inclusión seudonimizada, la agenda de visitas, la discapacidad medida con EDSS, los brotes, el tratamiento modificador de la enfermedad y las intervenciones farmacéuticas.</p>
<button onClick={enter}>Acceso profesional</button> <a href="#estudio">Conocer el estudio</a>
<div className="credit">Promotor · FISEVI<br/>Protocolo con dictamen favorable del CEI Sevilla Sur · SICEIA-2026-002427</div></div>
<div className="timeline"><div>Seguimiento del estudio <b>12 meses</b></div><div className="track">{names.map(n=><span key={n}>{n}</span>)}</div><div>Prioridad CMO individualizada <span>IEXPAC inicial y final</span></div></div></div>
<Study/></div>}
const fmt=(x:number)=>x.toLocaleString('es-ES',{maximumFractionDigits:1})
export function Panel({data,scope,today,show}:{data:Record<string,Row[]>,scope:string,today:string,show:(s:string)=>void}){
 const all=data.patients.filter(p=>!scope||p.center===scope).map(p=>{
 const f=followup(p,data.visits,data.scores,data.records,today)
 const initial=f.plan[0].visit
 const baseline=data.records.filter(r=>r.center===p.center&&r.visit===initial?.id)
 const first=f.history.find(x=>x.v.stage==='V0')
 const last=f.history[0]
 const delta=first&&last.v.happened>first.v.happened&&f.priority.startsWith('P')?Math.sign(last.s.priority-first.s.priority):null
 return {...f,p,delta,sex:baseline.find(r=>r.data.SEX)?.data.SEX,edss:baseline.find(r=>r.data.EDSS!=null)?.data.EDSS}
 })
 const n=all.length,ages=all.map(x=>x.p.age).filter(Number.isFinite).sort((a,b)=>a-b),k=ages.length
 const sex=all.filter(x=>['M','F'].includes(x.sex)),women=sex.filter(x=>x.sex==='F').length
 const exits=all.filter(x=>x.p.exit_type&&!x.p.withdrawn).length,lost=all.filter(x=>x.p.withdrawn).length,done=all.filter(x=>!x.p.withdrawn&&!x.p.exit_type&&x.plan[5].visit?.closed).length
 const pct=(a:number,b:number)=>b?fmt(a*100/b)+' %':'—'
 const stats=[[n,'Pacientes incluidos',scope?'Centro '+scope:'Objetivo 136 · '+pct(n,136)],[n-done-lost-exits,'En seguimiento','Finalizados · '+done+' · Retiradas '+lost+' · Salidas '+exits],[k?fmt(ages.reduce((a,b)=>a+b,0)/k):'—','Edad media (años)',k?'Mediana '+fmt((ages[Math.floor(k/2)]+ages[Math.floor((k-1)/2)])/2)+' · n = '+k:'Sin edades'],[pct(women,sex.length),'Mujeres',women+' de '+sex.length+' con sexo M/F registrado']]
 function bar(labels:string[],values:number[],colors:string[]){
 const total=values.reduce((a,b)=>a+b,0)
 return <><div className="stack">{values.map((v,i)=><i key={i} style={{width:pctWidth(v,total),background:colors[i]}}/>)}</div><div className="legend">{labels.map((l,i)=><span key={l}><i style={{background:colors[i]}}/>{l} <b>{values[i]}</b> {pct(values[i],total)}</span>)}</div></>}
 const edss=all.filter(x=>Number.isFinite(x.edss))
 return <div className="panel"><div className="headline"><div><small>CEMO · PANEL</small><h1>Panel del estudio</h1>Indicadores descriptivos de {scope?'centro '+scope:'todos los centros disponibles'} · {n} participantes.</div><button className="soft" onClick={()=>show('Exportar')}>↓ Exportar datos por centro</button></div>
 <div className="notice">Panel exploratorio. La comparación basal y final sin grupo control no permite atribuir los cambios a la intervención.</div>
 <article><h2>Cohorte</h2>La prioridad actual corresponde a la última estratificación registrada, incluidas las visitas abiertas.
 <div className="stats">{stats.map(([v,l,d])=><div key={l}><strong>{v}</strong><b>{l}</b>{d}</div>)}</div>
 <h3>Distribución por prioridad CMO</h3>
 {bar(['Prioridad 1','Prioridad 2','Prioridad 3','Sin estratificar','En revisión'],['P1','P2','P3','Sin prioridad','Revisar prioridades del mismo día'].map(s=>all.filter(x=>x.priority===s).length),['#193561','#79adbe','#cbe3eb','#dddfe3','#dc9332'])}
 Porcentajes sobre los {n} incluidos. Las prioridades discordantes en la última fecha requieren revisión.</article>
 <div className="duo"><article><h2>Seguimiento</h2>Participantes con visita registrada sobre {n} incluidos.
 {stages.map((s,i)=>{const a=all.filter(x=>x.plan[i].visit).length;return <div className="meter" key={s}>{names[i]}<div className="stack"><i style={{width:pctWidth(a,n)}}/></div><b>{a}</b></div>})}
 <button className="soft" onClick={()=>show('Agenda')}>Abrir agenda del centro</button></article>
 <article><h2>Evolución CMO</h2>Prioridad inicial frente a la última en una fecha posterior.
 {bar(['Menor complejidad','Estable','Mayor complejidad'],[1,0,-1].map(d=>all.filter(x=>x.delta===d).length),['#60a288','#b5c4cc','#d48148'])}
 Pares comparables · {all.filter(x=>x.delta!==null).length} de {n}
 <hr/><h3>Discapacidad basal · EDSS</h3>{edss.length?'Media de '+fmt(edss.reduce((a,x)=>a+x.edss,0)/edss.length)+' puntos':'Sin mediciones'} · {edss.length} de {n} con dato registrado.</article></div></div>
}
function pctWidth(a:number,b:number){return (b?a*100/b:0)+'%'}
