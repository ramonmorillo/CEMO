import {useState} from 'react'
import type {journey} from '../domain/journey'
export function Trends({rows,open}:{rows:ReturnType<typeof journey>['rows'],open:(id:string)=>void}){
 const [metric,set]=useState('EDSS')
 const values=rows.map(r=>metric==='EDSS'?r.edss:metric==='Dispensaciones'?r.ratio:metric==='Puntos CMO'?r.score?.total:r.actions)
 const max=Math.max(metric==='EDSS'?10:metric==='Dispensaciones'?100:metric==='Puntos CMO'?52:1,...values.filter(Number.isFinite))
 return <div className="trends">
 <div className="metricPick">{['EDSS','Puntos CMO','Dispensaciones','Actuaciones'].map(m=><button key={m} className={metric===m?'':'soft'} aria-pressed={metric===m} onClick={()=>set(m)}>{m}</button>)}</div>
 <p>{metric==='Puntos CMO'?'Se representa la puntuación. La prioridad puede depender de una regla automática.':metric==='Actuaciones'?'Número de actuaciones registradas en cada visita.':metric==='Dispensaciones'?'Porcentaje de dispensaciones recogidas sobre previstas.':'Discapacidad registrada en cada exploración.'}</p>
 <div className="plot">{rows.map(({v},i)=>{
 const x=values[i],ok=Number.isFinite(x)
 return <button key={v.id} className="barcol" onClick={()=>open(v.id)}>
 <b>{ok?x.toLocaleString('es-ES',{maximumFractionDigits:2})+(metric==='Dispensaciones'?' %':''):'—'}</b>
 <span>{ok&&<i style={{height:Math.max(1,100*x/max)+'%',background:v.closed?'#226c75':'#bd8032'}}/>}</span>
 <b>{v.stage}</b>{v.happened.split('-').reverse().join('/')}</button>
 })}</div>
 <p className="hint">Verde · cerrada. Ámbar · sin cierre. — Sin dato o no previsto. Selecciona una columna para abrir la visita. Las columnas siguen el orden de las visitas, sin escala temporal.</p></div>
}
