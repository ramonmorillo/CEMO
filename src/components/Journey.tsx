import {Trends} from './Trends'
import type {journey} from '../domain/journey'
type Props={data:ReturnType<typeof journey>;withdrawn:boolean;open:(id:string,section?:string,field?:string)=>void}
export function Journey({data,withdrawn,open}:Props){
 if(!data.rows.length)return null
 return <article className="journey"><h2>Evolución por visita</h2><Trends rows={data.rows} open={open}/>
 <p>{data.delta==null?'El cambio de EDSS se calcula al cerrar la basal y la final con ambas puntuaciones.':
 'Cambio de EDSS (final menos basal) · '+(data.delta>0?'+':'')+Number(data.delta.toFixed(4)).toLocaleString('es-ES')}</p>
 <div className="scroll"><table><thead><tr>{['Visita','Fecha','Estado','CMO','EDSS','Dispensaciones','Actuaciones'].map(x=><th key={x}>{x}</th>)}</tr></thead>
 <tbody>{data.rows.map(({v,score,edss,ratio,actions})=><tr key={v.id}>
 <th><button className="soft" onClick={()=>open(v.id)} aria-label={'Consultar '+v.stage+' del '+v.happened}>{v.stage}</button></th>
 <td>{v.happened.split('-').reverse().join('/')}</td><td>{v.closed?'Cerrada':withdrawn?'Bloqueada':'Abierta'}</td>
 <td>{score?'P'+score.priority+' · '+score.total+' pt':'—'}</td><td>{edss?.toLocaleString('es-ES')??'—'}</td>
 <td>{ratio==null?'—':ratio.toLocaleString('es-ES',{maximumFractionDigits:1})+' %'}</td><td>{actions}</td>
 </tr>)}</tbody></table></div>
 <p>— Sin dato o no previsto. Dispensaciones recogidas sobre previstas. Selecciona la visita para ver el detalle.</p></article>
}
