import {dateWarning} from '../domain/checks'
import {useState} from 'react'
import {calendar} from '../domain/followup'
export function VisitForm({start,existing,submit,preferred}:{preferred?:string,start:string,existing:string[],submit:(fields:Record<string,string>)=>void}){
 const choices=calendar(start).filter(x=>existing.length? !existing.includes(x.stage):x.stage==='V0')
 const [stage,set]=useState(choices.find(x=>x.stage===preferred)?.stage??choices[0]?.stage??'EXTRA')
 const item=choices.find(x=>x.stage===stage)
 return <form className="line" onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>
 const warning=dateWarning(start,stage,f.happened)
 if(!warning||confirm(warning+' ¿Confirmas el registro?'))submit(f)}}>
 <label>Visita<select name="stage" value={stage} onChange={e=>set(e.target.value)}>
 {choices.map(x=><option key={x.stage}>{x.stage}</option>)}{existing.length>0&&<option value="EXTRA">Adicional</option>}</select></label>
 <label>Fecha<input key={stage} type="date" required name="happened" min={item?.min??start} max={item?.max} defaultValue={stage==='V0'?start:''}/></label>
 <label>Canal<select name="channel"><option>presencial</option><option>teléfono</option><option>vídeo</option></select></label>
 <label>Contacto<select name="scheduled"><option>Programada</option><option>No programada</option></select></label>
 <button>Abrir visita</button>
 {item&&<small>{item.max===item.min?'Fecha de inclusión · '+start:item.max?'Ventana · '+item.min+' — '+item.max:'Referencia orientativa · '+item.target}</small>}
 </form>
}
