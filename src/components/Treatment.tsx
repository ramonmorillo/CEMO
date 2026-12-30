import {useState} from 'react'
import {catalogue,drugCode} from '../domain/workspace'
import {searchLocal,events,routes,references,version,timeline,medicationKey} from '../domain/treatment'
import type {Row} from '../lib/study'
import './treatment.css'

export function Treatment({drug,set,row,date}:{drug:string,set:(x:string)=>void,row?:Row,date:string}){
 const [term,search]=useState('')
 const selected=drugCode(drug)
 const matches=searchLocal(term)
 return <section className="rxSearch">
 <small>CATÁLOGO LOCAL · {version}</small>
 <p>Busca por principio activo, marca de referencia o código local. La selección registra el principio activo. La marca, la presentación y la pauta no se asignan automáticamente.</p>
 <div className="grid"><label>Buscar en el catálogo<input type="search" value={term} onChange={e=>search(e.target.value)} placeholder="Nombre o código" maxLength={70}/></label>
 <label>Principio activo · {matches.length} coincidencias
 <select aria-label="Catálogo de esclerosis múltiple" value={selected||''} onChange={e=>{set(catalogue.find(x=>x.id===e.target.value)?.name||'');search('')}}>
 <option value="">Entrada manual</option>
 {['Modificadores de la enfermedad','Sintomáticos'].map(g=><optgroup key={g} label={g}>{catalogue.filter(x=>x.group===g&&(matches.includes(x)||x.id===selected)).map(x=><option key={x.id} value={x.id}>{x.name} · {x.id}</option>)}</optgroup>)}</select></label></div>
 {term&&<div>{matches.map(x=><button type="button" className="soft" key={x.id} onClick={()=>{set(x.name);search('')}}>{x.name} · {references.filter(y=>y.id===x.id).map(y=>y.brand).join(' / ')}</button>)}
 {!matches.length&&<p>Sin coincidencias. Puedes introducir un ejemplo ficticio en Medicamento.</p>}</div>}
 {selected&&<p>Referencias de CIMA · {references.filter(x=>x.id===selected).map(x=><a key={x.url} href={x.url} target="_blank" rel="noreferrer">{x.brand} ↗ </a>)} · Requieren conexión. Disponibilidad sin verificar.</p>}
 <div className="grid">
 <label>Evento documentado<select name="event" defaultValue={row?.event||''}><option value="">Sin especificar</option>{events.map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Fecha del evento<input type="date" name="event_day" max={date} defaultValue={row?.event_day||''}/></label>
 <label>Vía registrada<select name="route" defaultValue={row?.route||''}><option value="">Sin dato</option>{routes.map(x=><option key={x}>{x}</option>)}</select></label>
 </div><p className="hint">Documenta el cambio de tratamiento modificador en su campo específico cuando proceda. El evento no sustituye la valoración CMO.</p>
 </section>
}

export function History({records,visits,open}:{records:Row[],visits:Row[],open:(id:string,part:string)=>void}){
 const items=timeline(records,visits)
 const [filter,pick]=useState('')
 const keys=Array.from(new Set(items.map(x=>medicationKey(x.r)).filter(Boolean)))
 const shown=items.filter(x=>!filter||medicationKey(x.r)===filter)
 return <div className="rxSearch"><div className="rxhead"><h3>Historial de eventos · {shown.length}</h3>
 <select aria-label="Filtrar por tratamiento" value={filter} onChange={e=>pick(e.target.value)}><option value="">Todos los tratamientos</option>{keys.map(k=><option value={k} key={k}>{catalogue.find(x=>x.id===k)?.name||k}</option>)}</select></div>
 <p>Solo eventos fechados de las visitas seleccionadas. No se deduce vigencia de la última anotación.</p>
 {shown.map(({r,v})=><div key={r.id} className="rxevent"><b>{r.event_day} · {r.event}</b><span>{r.data.DRUG} · {r.route||'Vía sin registrar'}</span><button className="soft" onClick={()=>open(v.id,'Medicación')}>{v.stage} · {v.happened}</button></div>)}</div>
}
