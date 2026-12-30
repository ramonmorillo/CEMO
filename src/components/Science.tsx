import {useState} from 'react'
import type {Row} from '../lib/study'
import type {Trial} from '../domain/evaluations'
import {science} from '../domain/science'
import './science.css'
const fmt=(n:number|null)=>n===null?'—':n.toLocaleString('es-ES',{maximumFractionDigits:2})
function Bars({items}:{items:{label:string,count:number}[]}){
 const total=items.reduce((a,x)=>a+x.count,0)
 return <><p>{total} anotaciones en visitas cerradas</p>{items.map(x=><div key={x.label} className="scbar"><span>{x.label}</span><progress max={total} value={x.count}/><b>{x.count} / {total}</b></div>)}</>
}
export function Science({data,scope,trial,choose,show}:{data:Record<string,Row[]>,scope:string,trial:Trial,choose:(c:string)=>void,show:(s:string)=>void}){
 const [stage,set]=useState('')
 const d=science(data,scope,stage,trial)
 const total=data.patients.length
 return <section className="science" id="science">
 <small>CEMO · COORDINACIÓN MULTICÉNTRICA</small>
 <h2>Panel científico</h2>
 <article><div className="headline"><h3>Reclutamiento por hospital</h3><button className="soft" onClick={()=>choose('')}>Todos los centros · {total} de 136</button></div>
 <p>Selecciona un hospital para filtrar el panel completo. Las barras muestran su aportación al total disponible.</p>
 {data.centers.map(c=>{
 const n=data.patients.filter(p=>p.center===c.center).length
 return <button key={c.center} className="scbar soft" aria-pressed={scope===c.center} onClick={()=>choose(c.center)}><span>{c.label}</span><progress value={n} max={total||1}/><b>{n} / {total}</b></button>})}</article>
 <div className="notice" role="status">{scope?data.centers.find(c=>c.center===scope)?.label:'Todos los centros'} · {d.included} incluidos · {d.n} sin retirada · {d.pairs} con edad válida, basal y final cerradas y final en ventana</div>
 <div className="duo"><article><h3>Resultados pareados</h3>
 <p>Medias de los mismos participantes en cada fila. La cobertura se calcula sobre los {d.n} sin retirada.</p>
 <table><thead><tr><th>Variable</th><th>Pares</th><th>Basal</th><th>Final</th></tr></thead><tbody>
 {d.metrics.map(m=><tr key={m.title}><th>{m.title}</th><td>{m.n} / {d.n}</td><td>{fmt(m.a)}</td><td>{fmt(m.b)}</td></tr>)}</tbody></table>
 <p>Brotes del año previo frente a los del seguimiento, sin anualizar. Dispensaciones recogidas sobre previstas, con igual peso por persona. — Sin pares válidos.</p>
 <button className="soft" onClick={()=>show('Cuestionarios')}>Cuestionarios del centro activo</button></article>
 <article><h3>Cambio de prioridad CMO</h3><p>Filas de origen y columnas de destino · {d.matrix.flat().reduce((a,b)=>a+b,0)} de {d.pairs} pares con ambas prioridades.</p>
 <table><thead><tr><th>Basal ↓</th>{[1,2,3].map(i=><th key={i}>Final P{i}</th>)}</tr></thead><tbody>
 {d.matrix.map((row,i)=><tr key={i}><th>P{i+1}</th>{row.map((n,j)=><td key={j} className={!n?'':i===j?'same':j>i?'lower':'higher'}>{n}</td>)}</tr>)}</tbody></table>
 <p>La diagonal indica estabilidad. A la derecha disminuye la complejidad y a la izquierda aumenta. Aquí se compara exclusivamente con la visita final.</p></article></div>
 <article><div className="headline"><h3>Actividad y calidad por visita</h3>
 <select aria-label="Filtrar actividad por visita" value={stage} onChange={e=>set(e.target.value)}><option value="">Todas las visitas</option>{['V0','S1-4','S12','S24','S36','VF','EXTRA'].map(s=><option key={s}>{s}</option>)}</select></div>
 <p aria-live="polite">{d.closed} de {d.rows} visitas registradas cerradas · {d.review} de {d.rows} con datos por revisar en CMO, EDSS, brotes o dispensaciones. Se incluyen visitas abiertas en esta revisión.</p>
 <div className="duo"><div><h3>Tipos de tratamiento</h3><Bars items={d.drugs}/></div><div><h3>Intervenciones farmacéuticas</h3><Bars items={d.actions}/></div></div>
 <p>Una persona puede aportar varias anotaciones. La medicación registrada no confirma que siga activa.</p>
 <button className="soft" onClick={()=>show('Calidad')}>Revisar calidad del centro activo</button></article>
 </section>
}
