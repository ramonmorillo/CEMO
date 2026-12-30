import type {Row} from '../lib/study'
import {clinicalForm} from '../domain/forms'
import {coverage} from '../domain/workspace'
import {assessment} from '../domain/review'
import './workspace.css'
type Issue={field:string,section:string,label:string}
export function VisitBlocks({v,section,records,issues,score,locked,select,review}:{v:Row,section:string,records:Row[],issues:Issue[],score?:Row,locked:boolean,select:(s:string)=>void,review:(i:Issue)=>void}){
 const fields=clinicalForm(v.stage)
 const sections=Array.from(new Set(fields.map(f=>f.section)))
 const counts=sections.map(name=>{
 const matches=records.filter(r=>r.section===name)
 const group=fields.filter(f=>f.section===name)
 const repeat=['Medicación','Seguridad','Actuación','Recursos'].includes(name)
 return {name,status:repeat?matches.length+' registros':coverage(group,matches[0]?.data||{})+' / '+group.length,has:!!matches.length}
 })
 const n=counts.filter(x=>x.has).length
 const tabs=[{name:'CMO',status:score?'P'+score.priority:'Sin valoración'},...counts,{name:'Cuestionarios',status:assessment(v.stage).length?'Consulta':'No previstos'}]
 return <div id="form-sections">
 <div className="visitProgress"><div><b>{n} de {counts.length} secciones con datos</b><progress value={n} max={counts.length}/></div>
 {issues.length?<button onClick={()=>review(issues[0])}>{locked?'Consultar':'Revisar'} · {issues[0].label} ({issues.length} avisos)</button>:<b>Sin avisos básicos</b>}</div>
 <p className="hint">Los recuentos incluyen campos opcionales. Un aviso señala un dato por revisar. Los controles básicos cubren CMO, EDSS, brotes y dispensaciones.</p>
 <div className="visitBlocks">{tabs.map(t=><button key={t.name} aria-pressed={section===t.name} className={section===t.name?'':'soft'} onClick={()=>select(t.name)}>{t.name}<span>{t.status}{issues.some(x=>x.section===t.name)?' · Revisar':''}</span></button>)}</div></div>
}
