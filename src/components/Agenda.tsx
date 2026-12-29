import {useState} from 'react'
import {categories,type Task} from '../domain/agenda'
const date=(s:string)=>s.split('-').reverse().join('/')
export function Agenda({items,open,today}:{items:Task[],open:(t:Task)=>void,today:string}){
 const [category,choose]=useState<Task['category']>(()=>categories.find(k=>items.some(t=>t.category===k))??'En plazo')
 const [query,search]=useState('')
 const filtered=items.filter(t=>t.subject.includes(query.trim()))
 const shown=filtered.filter(t=>t.category===category)
 return <article className="agenda"><small>SEGUIMIENTO · {date(today)}</small>
 <h1>Agenda del centro</h1>
 <p>Se cuenta una entrada por visita. Las retiradas quedan fuera de la agenda. Las fechas indican el calendario del estudio y no confirman citas.</p>
 <label>Buscar por código<input type="search" placeholder="Ej. 001-04" maxLength={6} value={query} onChange={e=>search(e.target.value)}/></label>
 <div>{categories.map(k=><button key={k} className={category===k?'':'soft'} aria-pressed={category===k} onClick={()=>choose(k)}>{k} · {filtered.filter(t=>t.category===k).length}</button>)}</div>
 <h2>{category}</h2>
 {category==='En plazo'&&<p>Primero se muestran las ventanas que terminan antes.</p>}
 {category==='Solo lectura'&&<p>Visitas cerradas con datos por revisar. Consulta la fuente y comunica las discrepancias al coordinador.</p>}
 {category==='Referencias'&&<p>Se ha alcanzado la fecha de referencia. Esto no implica incumplimiento.</p>}
 {!shown.length&&<p>No hay visitas en este grupo con los filtros actuales.</p>}
 {shown.map(t=><section className="task" key={t.patient+':'+(t.visit??t.stage)}>
 <div><strong>{t.subject} · {t.stage}</strong> <b className={'priority '+t.priority}>{t.priority}</b>
 <p>{date(t.date)}{t.end&&t.end!==t.date?' — '+date(t.end):''}</p></div>
 <span>{t.note}</span><button onClick={()=>open(t)}>{t.visit?(category==='Abiertas'?'Continuar':'Consultar'):category==='En plazo'?'Preparar visita':'Ver calendario'}</button>
 </section>)}</article>
}
