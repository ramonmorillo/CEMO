import {useState} from 'react'
import {code,type Row} from '../lib/study'
import {evaluation,sample,trialCsv,type Trial} from '../domain/evaluations'
import './evaluations.css'
type Props={patients:Row[],visits:Row[],trial:Trial,update:(t:Trial)=>void,external:boolean,switchMode:()=>void}
const fmt=(n:number|null)=>n==null?'—':n.toLocaleString('es-ES',{maximumFractionDigits:2})
export function Evaluations({patients,visits,trial,update,external,switchMode}:Props){
 const [filter,set]=useState('Todas')
 const rows=patients.filter(p=>!p.withdrawn&&!p.exit_type).map(p=>({id:code(p),...evaluation(p,visits,trial)}))
 const tasks=rows.flatMap(r=>r.points.filter(x=>x.key&&(!external||!patients.some(p=>code(p)===r.id&&p.sealed))).map(x=>({...x,id:r.id})))
 const pairs=rows.filter(r=>r.eligible)
 function download(){
 const url=URL.createObjectURL(new Blob(['\ufeff'+trialCsv(rows)],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='CEMO_SIM_IEXPAC_'+patients[0].center+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 if(external)return <article className="eval"><small>CEMO · SIMULACIÓN SIN CUENTAS</small>
 <div className="headline"><h1>Evaluación externa · IEXPAC</h1><button onClick={switchMode}>Volver al panel</button></div>
 <p>Solo tareas ficticias. Los botones generan respuestas de prueba, sin preguntas ni formularios reales. Esta pantalla simula la separación de funciones y no verifica la identidad del evaluador.</p>
 {['Todas','Pendiente','Incompleto','Completo'].map(f=><button key={f} aria-pressed={filter===f} className={filter===f?'':'soft'} onClick={()=>set(f)}>{f} · {tasks.filter(t=>f==='Todas'||t.label===f).length}</button>)}
 {tasks.filter(t=>filter==='Todas'||t.label===filter).map(t=><div className="task" key={t.key}><div><b>{t.id} · {t.stage==='V0'?'Basal':'Final'}</b><br/>{t.label} · {t.score.itemsAnswered}/11</div>
 <div>{!t.score.valid&&<><button className="soft" onClick={()=>update({...trial,[t.key!]:sample(8,3)})}>Simular 8 de 11</button>
 <button onClick={()=>update({...trial,[t.key!]:sample(11,t.stage==='V0'?3:4)})}>Simular 11 de 11</button></>}
 {!!t.score.itemsAnswered&&<button className="soft" onClick={()=>{const next={...trial};delete next[t.key!];update(next)}}>Reiniciar prueba</button>}</div></div>)}
 {!tasks.length&&<p>No hay visitas basales o finales disponibles.</p>}</article>
 return <article className="eval"><small>CEMO · CUESTIONARIOS</small><h1>Experiencia del paciente</h1>
 <div className="notice">Simulación independiente de los registros clínicos. Sin datos reales. Las pruebas se pierden al recargar o salir del entorno profesional.</div>
 <div className="overview">{['Pendiente','Incompleto','Completo'].map(l=><div key={l}>{l}<strong>{tasks.filter(t=>t.label===l).length} de {tasks.length}</strong>Evaluaciones IEXPAC</div>)}
 <div>Pares disponibles<strong>{pairs.length} de {rows.length}</strong>Sin retirada ni salida anticipada</div></div>
 <div className="headline"><button onClick={switchMode}>Simular evaluación externa</button><button className="soft" disabled={!rows.length} onClick={download}>Descargar CSV de prueba</button></div>
 <h2>IEXPAC · Comparación basal y final</h2>
 <p>Para esta prueba se requieren dos visitas cerradas, edad de inclusión válida, visita final en ventana y dos evaluaciones completas. El cambio es final menos basal. No se imputan respuestas.</p>
 <div className="evaltable"><table><thead><tr>{['Código','Basal','Final','Cambio','Control'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
 {rows.map(r=><tr key={r.id}><th>{r.id}</th>{r.points.map(x=><td key={x.stage}>{x.label}{x.score.valid?' · '+fmt(x.score.global):x.score.itemsAnswered?' · '+x.score.itemsAnswered+'/11':''}</td>)}<td>{r.eligible?fmt(r.pair.difference):'—'}</td><td>{r.reason}</td></tr>)}</tbody></table></div>
 <p>El CSV separado incluye estados, sumas, puntuaciones y diferencias de prueba. Los campos vacíos no equivalen a cero. Las retiradas quedan fuera de esta simulación.</p>
 <h2>Calendario y permisos</h2><p>Basal y final · IEXPAC por evaluador externo. EVASAF, EQ-5D-3L y Morisky-Green pendientes de verificar versiones y permisos. Recogida real desactivada para los cuatro instrumentos.</p>
 <p>Semana 24 · Evaluación de adherencia con instrumento por confirmar.</p></article>
}
