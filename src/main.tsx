import {evaluation} from './domain/evaluations'
import {Coordination,Deviations} from './components/Coordination'
import {unresolved} from './domain/deviations'
import {VisitBlocks} from './components/VisitBlocks'
import {groupsOf,coverage,catalogue,drugCode} from './domain/workspace'
import {Dossier,VisitReport} from './components/Dossier'
import {changes,units,frequencies,products,disposition} from './domain/dossier'
import {edssValid,dateWarning} from './domain/checks'
import {Science} from './components/Science'
import {Evaluations} from './components/Evaluations'
import type {Trial} from './domain/evaluations'
import {CmoPlan,Dimensions} from './components/CmoPlan'
import {Agenda} from './components/Agenda'
import {agenda} from './domain/agenda'
import {Profile} from './components/Profile'
import {Journey} from './components/Journey'
import {journey} from './domain/journey'
import {inclusionAge,followupQuality} from './domain/analysis'
import {contextNotes} from './domain/trace'
import {operation,reconcile,type Operation} from './domain/reconcile'
import {VisitForm} from './components/VisitForm'
import {followup,localDay,indicators} from './domain/followup'
import {useDraft} from './lib/useDraft'
import {useEffect,useState,FormEvent} from 'react'
import {createRoot} from 'react-dom/client'
import {db,readAll,code,download,Row} from './lib/study'
import {useSave} from './lib/useSave'
import {SaveStatus} from './components/ui/SaveStatus'
import {model,adultForm,clinicalForm,stratify} from './domain/forms'
import {Questionnaires,AccessNotice,Review} from './components/Review'
import {labels} from './domain/labels'
import './style.css'
import './portal.css'
import {Panel,Portal,Study,Brand} from './Portal'


const offline=import.meta.env.MODE==='offline'
const criteria:Record<string,string>={fictional:'Caso completamente ficticio',confirmed:'Diagnóstico de EM confirmado',followed:'Seguimiento en consulta externa de Farmacia',hospital_dmt:'Tratamiento modificador hospitalario',capable:'Puede realizar los procedimientos',questionnaire_impossible_with_support:'Imposible completar cuestionarios incluso con apoyo',visits_impossible:'No puede completar las visitas',interference:'Otra investigación interfiere',consent:'Consentimiento escrito firmado'}
function options(a:string[]){return a.map(x=><option key={x}>{x}</option>)}
function values(e:FormEvent<HTMLFormElement>){e.preventDefault();return Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>}
function Login(){
 const [msg,set]=useState('')
 return <article className="login"><small>FARMACIA HOSPITALARIA · FISEVI</small><h1>Seguimiento de personas con esclerosis múltiple</h1><p>Acceso del equipo investigador</p><form onSubmit={async e=>{
 const {email,password}=values(e);set('Comprobando acceso…')
 const {error}=await db.auth.signInWithPassword({email,password});if(error)set('No se pudo iniciar sesión. Comprueba el acceso y la conexión.')
 }}><label>Correo profesional<input required type="email" name="email" autoComplete="username"/></label><label>Contraseña<input required name="password" type="password" autoComplete="current-password"/></label><button>Entrar en CEMO</button><p role="status">{msg}</p></form></article>
}
function App(){
 const [uid,set]=useState<string|null>()
 useEffect(()=>{const {data}=db.auth.onAuthStateChange((_,s)=>set(s?.user.id??null));return ()=>data.subscription.unsubscribe()},[])
 const [entered,enter]=useState(false)
 function exit(){if(!offline)void db.auth.signOut({scope:'local'});enter(false);window.scrollTo(0,0)}
 if(!entered)return <Portal enter={()=>{enter(true);window.scrollTo(0,0)}}/>
 return <><div className="warning">Fase de validación · Solo datos ficticios. {offline?'Simulación del 12/02/2028 · Los cambios se pierden al recargar.':'No introduzca datos de pacientes reales.'}</div><main>{uid===undefined?'Conectando…':uid?<Workspace key={uid} exit={exit}/>:<><button onClick={exit}>Portada</button><Login/></>}</main><footer>CEMO · Validación 3.0 · Esclerosis múltiple</footer></>
}

type Save=(table:string,body:Row,after?:(r:Row)=>void,edit?:Row)=>Promise<void>
function Candidate({save,center}:{save:Save,center:string}){
 const [msg,set]=useState('')
 return <article><h2>Selección y consentimiento</h2><p>Registra por separado en el centro a todos los candidatos que firmen, incluidos los que finalmente no se incluyan. No introduzcas datos personales.</p>
 <form onSubmit={e=>{const f=values(e)
 const c=Object.fromEntries(Object.keys(criteria).map(k=>[k,f[k]==='Sí']))
 if(Object.keys(criteria).some(k=>c[k]===['visits_impossible','interference','questionnaire_impossible_with_support'].includes(k))||!inclusionAge(+f.age)||f.signed_on>f.enrolled){set('No elegible. Revisa los criterios y las fechas.');return}
 set('');void save('patients',{...c,center,age:+f.age,signed_on:f.signed_on,enrolled:f.enrolled,ci_version:f.ci_version,future_use:f.future_use==='Conservar seudonimizado'})}}>
 <div className="grid"><label>Edad en años cumplidos (mayor de 18)<input name="age" type="number" min="19" step="1" required/></label>
 {Object.entries(criteria).map(([k,l])=><label key={k}>{l}<select name={k} required><option value="">Selecciona</option>{options(['Sí','No'])}</select></label>)}
 <label>Fecha de firma<input name="signed_on" required type="date"/></label><label>Versión del consentimiento ficticio<input required name="ci_version" defaultValue="SIM-1" maxLength={20}/></label>
 <label>Destino tras el estudio<select required name="future_use"><option value="">Selecciona</option>{options(['Eliminar','Conservar seudonimizado'])}</select></label>
 <label>Inclusión<input type="date" name="enrolled" min="2027-02-01" max="2027-04-30" required/></label></div>
 <p role="alert">{msg}</p><button>Verificar e incluir</button></form></article>
}
function Cima({choose}:{choose:(s:string)=>void}){
 const [busy,working]=useState(false)
 const [items,set]=useState<Row[]>([]),[query,q]=useState(''),[msg,m]=useState('')
 return <div><label>Buscar por medicamento o principio activo en CIMA<input value={query} disabled={busy} maxLength={80} onChange={e=>{q(e.target.value);set([]);m('')}}/></label><button type="button" disabled={busy||query.trim().length<2} onClick={async()=>{working(true);m('Consultando…');set([]);try{
 const {data,error}=await db.functions.invoke('cemo-search-cima',{body:{query:query.trim()}})
 set(data?.items||[]);m(error?'CIMA no disponible para esta sesión. Puedes registrar el medicamento manualmente.':data?.items?.length?'Selecciona una coincidencia':'Sin coincidencias')
 }catch{m('No se pudo consultar CIMA. Puedes continuar con la entrada manual.')}finally{working(false)}
 }}>Buscar en CIMA</button><p>{msg}</p>{items.map(i=><button type="button" className="soft" key={i.id} onClick={()=>{choose(i.cima_name);set([]);m('Seleccionado')}}>{i.cima_name} · Registro {i.cima_nregistro||'sin dato'} · {i.ingredient_names?.join(', ')} · {i.commercialized===true?'Comercializado':i.commercialized===false?'No comercializado':'Estado sin confirmar'}</button>)}</div>
}
function Entry({v,section,row,save}:{v:Row,section:string,row?:Row,save:Save}){
 const fields=clinicalForm(v.stage).filter(f=>f.section===section)
 const [observed,observe]=useState<Row>(row?.data||{})
 const derived=indicators(observed)
 const [drug,set]=useState(row?.data.DRUG||'')
 const [err,msg]=useState('')
 return <form onInvalidCapture={e=>{const el=(e.target as HTMLElement).closest('details');if(el)el.open=true}} onChange={e=>observe(Object.fromEntries(new FormData(e.currentTarget)))} onSubmit={e=>{
 const f=values(e); const data:Row={}
 for(const {code:k,type:t} of fields){
 const x=f[k]?.trim()
 if(x)data[k]=t==='bool'?x==='Sí':t.includes('/')||t==='texto'?x:Number(x)
 }
 if(data.EDSS!=null&&!edssValid(data.EDSS)){msg('Revisa la EDSS. Valores admitidos de 0 a 10 en pasos de 0,5, excepto 0,5.');return}
 if(section==='Medicación'&&!data.DRUG){msg('Falta el nombre del medicamento.');return}
 if(!Object.keys(data).length){msg('Completa algún campo.');return}
 const body=row?{revision:row.revision+1,data}:{visit:v.id,center:v.center,section,data}
 const extra=offline?{...(row?{change_reason:f.change_reason}:{}),...(section==='Medicación'?{product:drugCode(drug)||f.product||null}:{})}:{}
 void save('records',{...body,...extra},undefined,row)
 }}>
 {section==='Seguridad'&&<p>Registra únicamente resultados del seguimiento habitual. El estudio no requiere pruebas adicionales.</p>}
 {section==='Medicación'&&<p>DMT indica el tratamiento modificador en esta visita. Para un tratamiento previo, registra el motivo de discontinuación si está disponible.</p>}
 {section==='Medicación'&&(offline?<p>Usa el catálogo del protocolo o escribe un ejemplo ficticio. CIMA está desactivada. Elige el tipo de tratamiento según la visita.</p>:<Cima choose={set}/>)}
 {offline&&row&&<label>Justificación de la corrección<select name="change_reason" required><option value="">Selecciona el motivo</option>{options(changes)}</select></label>}
 {offline&&section==='Medicación'&&<label>Catálogo de esclerosis múltiple · protocolo p. 16
 <select aria-label="Catálogo de esclerosis múltiple" value={drugCode(drug)||''} onChange={e=>set(catalogue.find(x=>x.id===e.target.value)?.name||'')}>
 <option value="">Entrada manual</option>{['Modificadores de la enfermedad','Sintomáticos'].map(g=><optgroup key={g} label={g}>{catalogue.filter(x=>x.group===g).map(x=><option key={x.id} value={x.id}>{x.name} · {x.id}</option>)}</optgroup>)}</select></label>}
 {offline&&section==='Medicación'&&!drugCode(drug)&&<label>Código ficticio para exportación<select name="product" defaultValue={row?.product||''}><option value="">Sin codificar</option>{options(products)}</select></label>}
 {groupsOf(fields,section).map(([name,list],idx)=><details className="formBlock" key={name} open={idx===0}>
 <summary>{name}<span>{coverage(list,{...observed,DRUG:drug})} / {list.length}</span></summary>
 <div className="grid">{list.map(({code:k,type:t})=>{
 const x=row?.data[k],value=x===true?'Sí':x===false?'No':x??''
 const required=k==='DRUG'||k==='ACTION'
 return <label key={k}>{labels[k]}{required?' *':''}
 {offline&&['UNIT','FREQUENCY'].includes(k)?<select name={k} defaultValue={value}><option value="">Sin dato</option>{options(Array.from(new Set([...(k==='UNIT'?units:frequencies),...(value?[value]:[])])))}</select>:t==='bool'||t.includes('/')?<select name={k} defaultValue={value} required={required}><option value="">Sin dato</option>{options(t==='bool'?['Sí','No']:t.split('/'))}</select>:k==='DRUG'?<input name={k} required maxLength={120} value={drug} onChange={e=>set(e.target.value)}/>:<input type={t==='texto'?'text':'number'} name={k} defaultValue={value} maxLength={120} step={k==='EDSS'?0.5:['int','año'].includes(t)?1:'any'} max={k==='EDSS'?10:t==='año'?Number(v.happened.slice(0,4)):undefined} min={t==='decimal'?undefined:t==='año'?1:0} onInput={e=>e.currentTarget.setCustomValidity(['kg','cm'].includes(t)&&e.currentTarget.value!==''&&+e.currentTarget.value<=0?'Debe ser mayor que cero':'')}/>}</label>})}</div></details>)}
 {derived.bmi!=null&&<p>IMC · {derived.bmi.toFixed(1)} kg/m²</p>}
 {derived.ratio!=null&&<p>Dispensaciones recogidas / previstas · {derived.ratio.toFixed(1)} % {derived.ratio>100?'· Revisar cantidades':''}</p>}
 {String(observed.DISP_EXPECTED)==='0'&&<p>Sin cálculo de porcentaje. No hay dispensaciones previstas.</p>}
 {(observed.DMT_CHANGE==='Sí'||observed.DMT_CHANGE===true||observed.CLASS==='previo')&&!observed.REASON&&<p>Revisa si consta el motivo del cambio o de la discontinuación.</p>}
 <p>{err}</p><button>Guardar {section}</button></form>
}
function Scale({p,v,save}:{p:Row,v:Row,save:Save}){
 const [a,set]=useState<Record<string,string>>({A02:p.age>65?'1':'0'})
 const r=stratify(p.age,a)
 return <form onSubmit={e=>{e.preventDefault();void save('scores',{center:p.center,visit:v.id,answers:a})}}>
 <p>Edad de inclusión, {p.age} años. Comprueba todas las respuestas antes de guardar. La estratificación confirmada queda fijada a esta visita.</p>
 <Dimensions answers={a}/>
 {model.blocks.map(b=><div key={b.code}><h3>{b.label}</h3><div className="grid">{adultForm.filter(x=>x.block===b.code).map(x=><label key={x.code}>{x.code} · {x.code==='A02'?'Edad en la inclusión':x.label}<select required name={x.code} value={a[x.code]??''} disabled={x.code==='A02'} onChange={e=>{const next={...a};if(e.target.value)next[x.code]=e.target.value;else delete next[x.code];set(next)}}><option value="">Sin contestar</option>{x.options.map(o=><option key={o.value} value={o.value}>{x.code==='A02'&&o.value==='0'?p.age===18?'18 (registro previo)':'19–65':o.label} · {o.forcePriority?'P1':o.points}</option>)}</select></label>)}</div></div>)}
 <progress aria-label="Respuestas CMO" max={adultForm.length} value={adultForm.length-r.missing.length}/> {adultForm.length-r.missing.length} de {adultForm.length} respuestas
 {r.appliedExceptions.length>0&&<p>Prioridad automática · {r.appliedExceptions.join(', ')}</p>}
 <h3>{r.priority?'P'+r.priority+' · '+r.totalScore+' puntos':'Faltan '+r.missing.length+' respuestas'}</h3><button disabled={!r.priority}>Confirmar estratificación</button></form>
}

function Workspace({exit}:{exit:()=>void}){
 const [page,showPage]=useState('Resumen')
 const [aggregate,aggregateSet]=useState(true)
 const [data,set]=useState<Record<string,Row[]>>(),[center,C]=useState(''),[pid,P]=useState(''),[vid,V]=useState(''),[tab,T]=useState('Panel'),[section,S]=useState(''),[edit,E]=useState(''),[err,msg]=useState(''),[nonce,N]=useState(0)
 const [trial,updateTrial]=useState<Trial>({}),[external,mode]=useState(false)
 const [tasks,setTasks]=useState<Record<string,string[]>>({})
 const [ack,acknowledge]=useState('')
 const [planned,planStage]=useState('')
 const [filter,filterBy]=useState('Todos')
 const guard=useSave()
 const [pending,hold]=useState<Operation|null>(null)
 const draft=useDraft(guard.saving||!!pending)
 async function refresh(){const d=await readAll();set(d);C(c=>c||d.centers[0]?.center||'');return d}
 useEffect(()=>{refresh().catch(e=>msg(e.message))},[])
 function go(t:string){acknowledge('');planStage('');T(t);msg('');guard.reset();S('');E('')}
 function patient(id:string,visit='',part='',field=''){
 P(id);V(visit);go('Ficha');showPage(visit?'Visitas':'Resumen');S(part)
 if(visit&&field){
 const record=data?.records.find(r=>r.visit===visit&&r.section===part)
 if(record)E(record.id)
 }
 requestAnimationFrame(()=>{
 const target=field?document.getElementsByName(field)[0]:null
 const container=target?.closest('details');if(container)container.open=true
 const anchor=target??document.getElementById(visit&&part?'visit-detail':'patient-title')
 anchor?.scrollIntoView({block:target?'center':'start'})
 target?.focus({preventScroll:true})
 })
 }
 const save:Save=async(table,body,after,old)=>{
 if(pending||guard.saving)return
 await send(operation(table,body,old),after)
 }
 async function send(op:Operation,after?: (row:Row)=>void){
 const {table,body,id,revision,update}=op
 msg('')
 await guard.run<Row>(async()=>{
 const api=()=>db.from('cemo_'+table)
 async function write(){
 let req=update?api().update(body).eq('id',id):api().insert({...body,id})
 if(revision!=null)req=req.eq('revision',revision)
 return await req.select().single()
 }
 try{
 const result=pending?await reconcile(op,async()=>await api().select('*').eq('id',id).maybeSingle(),write):await write()
 if(result.error&&(!result.error.code||/fetch|network|timeout/i.test(result.error.message)))hold(op)
 return result
 }catch(e){hold(op);throw e}
 },async r=>{try{
 acknowledge('');hold(null);draft.clear();await refresh();N(i=>i+1);E('')
 if(table==='patients'){P(r.id);V('');T('Ficha');showPage(update?'Cuaderno':'Visitas');requestAnimationFrame(()=>document.getElementById('patient-title')?.scrollIntoView())}
 if(table==='visits'){V(r.id);S('');showPage('Visitas');requestAnimationFrame(()=>document.getElementById('visit-detail')?.scrollIntoView())}
 after?.(r)
 }catch{msg('Guardado confirmado. No se pudo actualizar la vista. Recarga antes de continuar.');set(undefined)}})
 }
 if(!data)return <><button onClick={exit}>Portada</button><p>{err||'Cargando centros…'}</p></>
 if(!data.centers.length)return <><button onClick={exit}>Salir</button><AccessNotice/></>
 const patients=data.patients.filter(r=>r.center===center).sort((a,b)=>a.seq-b.seq)
 const visits=data.visits.filter(r=>r.center===center).sort((a,b)=>a.happened.localeCompare(b.happened))
 const scores=data.scores.filter(r=>r.center===center)
 const p=patients.find(r=>r.id===pid),pv=visits.filter(r=>r.patient===pid),v=pv.find(r=>r.id===vid)
 const score=scores.find(r=>r.visit===vid),records=data.records.filter(r=>r.visit===vid)
 const sections=v?[...new Set(clinicalForm(v.stage).map(f=>f.section))]:[]
 const matches=records.filter(r=>r.section===section)
 const row=matches.find(r=>r.id===edit)
 const repeat=['Medicación','Seguridad','Actuación','Recursos'].includes(section)
 const closed=v?.closed||(p&&disposition(p))

 const actions=data.records.filter(r=>r.center===center&&r.data.ACTION)
 const today=offline?'2028-02-12':localDay()
 const cohort=patients.map(pt=>({pt,detail:journey(pt,visits,data.records,scores),...followup(pt,visits,scores,data.records,today)}))
 const current=cohort.find(x=>x.pt.id===pid)
 const prior=current?.history.filter(x=>v&&x.v.happened<v.happened)||[]
 const last=prior[0]
 const previous=last&&prior.every(x=>x.v.happened!==last.v.happened||x.s.priority===last.s.priority)?{priority:last.s.priority,date:last.v.happened}:undefined
 const taskKey=[center,pid,vid].join('/')
 const queue=tasks[taskKey]||[]
 const groups:Record<string,typeof cohort>={
 Todos:cohort,
 'Visitas abiertas':cohort.filter(x=>!disposition(x.pt)&&x.open),
 'Por revisar':cohort.filter(x=>!disposition(x.pt)&&(x.plan.some(t=>t.pending)||x.detail.rows.some(r=>!r.v.closed&&r.issues.length))),
 ...Object.fromEntries(['P1','P2','P3','Sin prioridad'].map(k=>[k,cohort.filter(x=>!disposition(x.pt)&&x.priority===k)])),
 'Incidencias abiertas':cohort.filter(x=>unresolved(x.pt).length),
 'Salidas':cohort.filter(x=>x.pt.exit_type&&!x.pt.withdrawn),
 'Cuadernos cerrados':cohort.filter(x=>x.pt.sealed),
 Retiradas:cohort.filter(x=>x.pt.withdrawn)}
 async function out(excel:boolean){try{await download(await refresh(),center,excel)}catch{msg('Exportación interrumpida. Verifica la conexión y los permisos.')}}
 const evaluations=offline&&tab==='Cuestionarios'?<Evaluations key={center} patients={patients} visits={visits} trial={trial} update={updateTrial} external={external} switchMode={()=>{mode(!external);window.scrollTo(0,0)}}/>:null
 if(external&&evaluations)return evaluations
 return <>{pending&&<aside data-discard="" role="alert">
 <strong>Guardado sin confirmar</strong>
 <p>Conservamos los datos en esta pestaña. Al recuperar la conexión, comprueba el registro. Si falta, se reintentará con el mismo identificador.</p>
 <button disabled={guard.saving} onClick={()=>void send(pending)}>Comprobar y recuperar</button>
 <button disabled={guard.saving} className="soft" onClick={()=>{if(confirm('Se perderá la copia local. Comprueba los datos del servidor antes de repetir la operación.'))location.reload()}}>Recargar desde el servidor</button>
 </aside>}<fieldset key={draft.version} onChangeCapture={draft.change} disabled={guard.saving||!!pending}>
 {draft.dirty&&!pending&&<aside data-discard="" role="status">{guard.saving?'Guardando…':'Cambios pendientes. Guarda el formulario o descarta los cambios antes de continuar.'}
 <button type="button" className="soft" onClick={()=>{draft.discard()}}>Descartar cambios</button></aside>}<div className="top"><Brand/><nav>{Object.entries({Panel:'Inicio',Pacientes:'Pacientes',Agenda:'Visitas y agenda',Cuestionarios:'Cuestionarios',Estratificación:'Estratificación',Intervenciones:'Intervenciones',Calidad:'Calidad',Exportar:'Exportación',Administración:offline?'Coordinación':'Administración',Proyecto:'Proyecto'}).map(([x,label])=><button aria-current={x===tab?'page':undefined} key={x} onClick={()=>go(x)}>{label}</button>)}</nav><b>{offline?'● Simulación':'● Validación'}</b><button className="soft" onClick={exit}>{offline?'Portada':'Cerrar sesión'}</button></div>
 <div className="tools">{tab==='Panel'&&<button className="soft" onClick={()=>aggregateSet(!aggregate)}>{aggregate?'Ver solo el centro activo':'Ver todos los centros'}</button>} Centro activo · <select aria-label="Centro" value={center} onChange={e=>{filterBy('Todos');C(e.target.value);P('');V('');aggregateSet(false);go(['Ficha','Nuevo candidato'].includes(tab)?'Pacientes':tab)}}>{data.centers.map(c=><option value={c.center} key={c.center}>{c.center} · {c.label}</option>)}</select></div>
 {(!draft.dirty||guard.state.kind!=='saved')&&<SaveStatus state={guard.state}/>}{err&&<p role="alert">{err}</p>}
 {tab==='Agenda'&&<Agenda key={center} today={today} items={agenda(cohort,center,today)} open={item=>{
 patient(item.patient,item.visit,item.section,item.field)
 if(!item.visit){
 showPage(item.category==='En plazo'?'Visitas':'Cuaderno')
 if(item.category==='En plazo')planStage(item.stage)
 requestAnimationFrame(()=>{
 if(item.category==='En plazo')document.querySelector('[name=happened]')?.scrollIntoView({block:'center'})
 else{
 const calendar=document.querySelector<HTMLDetailsElement>('#calendar')
 if(calendar){calendar.open=true;calendar.scrollIntoView({block:'center'})}
 }
 })
 }
 }}/>}
 {tab==='Panel'&&<>
 <button className="soft" onClick={()=>document.getElementById('science')?.scrollIntoView()}>Ver panel científico ↓</button>
 <Panel data={data} scope={aggregate?'':center} today={today} show={go}/>
 <Science data={data} scope={aggregate?'':center} trial={trial} choose={c=>{aggregateSet(!c);if(c){C(c);filterBy('Todos');P('');V('')}}} show={go}/>
 </>}
 {tab==='Proyecto'&&<Study/>}
 {tab==='Administración'&&offline&&<Coordination key={center} data={data} center={center} trial={trial} go={go} open={pt=>{patient(pt.id);showPage('Cuaderno')}}/>}
 {tab==='Administración'&&<article><h1>Centros disponibles</h1>{data.centers.map(c=><p key={c.center}>{c.center} · {c.label}</p>)}Gestión de cuentas pendiente de activación.</article>}
 {evaluations}
 {['Cuestionarios','Intervenciones','Estratificación'].includes(tab)&&<article><h1>{tab==='Cuestionarios'?'Instrumentos por visita':tab}</h1>
 <p>{tab==='Cuestionarios'?'Consulta de instrumentos por visita. La recogida está pendiente de habilitación.':'Seleccione una visita para consultar o completar su registro.'}</p>
 {!visits.length&&'No hay visitas en este centro.'}
 {visits.filter(w=>tab!=='Cuestionarios'||['V0','S24','VF'].includes(w.stage)).map(w=>{
 const part=tab==='Intervenciones'?'Actuación':tab==='Estratificación'?'CMO':tab
 const sc=scores.find(s=>s.visit===w.id)
 const pt=patients.find(x=>x.id===w.patient)
 return pt&&<div className="line" key={w.id}><button onClick={()=>patient(pt.id,w.id,part)}>{code(pt)} · {w.stage}</button>{w.happened} · {w.closed?'Cerrada':disposition(pt)||'Abierta'} · {part==='CMO'?sc?'P'+sc.priority:'Sin registro':part==='Actuación'?actions.filter(r=>r.visit===w.id).length+' actuaciones':'Consultar instrumentos'}</div>
 })}</article>}
 {tab==='Pacientes'&&<><div className="headline"><div><small>ESCLEROSIS MÚLTIPLE · CENTRO {center}</small><h1>Seguimiento del estudio</h1>
 <p>{offline?'Simulación del 12/02/2028. No introduzcas datos reales. Los cambios se pierden al recargar.':'Objetivo multicéntrico · 136 participantes'}</p></div>
 <button onClick={()=>go('Nuevo candidato')}>Nuevo candidato</button></div>
 <div className="metrics">{[['Participantes',patients.length],['Visitas abiertas',groups['Visitas abiertas'].reduce((n,x)=>n+x.open,0)],['Actuaciones',actions.length],['Finalizadas',visits.filter(v=>v.stage==='VF'&&v.closed).length]].map(([l,x])=><article key={l}><small>{l}</small><h1>{x}</h1></article>)}</div>
 <article className="participants"><h2>Participantes</h2>{!patients.length&&<p>Aún no hay casos. Selecciona «Nuevo candidato» para empezar.</p>}
 <p>Filtra por estado o por la última prioridad CMO registrada.</p>
 {Object.entries(groups).map(([name,list])=><button key={name} aria-pressed={name===filter} className={name===filter?'':'soft'} onClick={()=>filterBy(name)}>{name} · {list.length}</button>)}
 {patients.length>0&&!groups[filter].length&&<p>Sin participantes en este grupo.</p>}
 {groups[filter].map(({pt,priority,next,missing,open,detail})=><div className="line person" key={pt.id}><button onClick={()=>patient(pt.id)}>{code(pt)}</button>
 {disposition(pt)?disposition(pt):<><b className={'priority '+priority}>{priority}</b><span>{open===1?'1 visita abierta':open+' abiertas'}</span><span>{next?next.stage+' · '+next.status+' · '+next.target.split('-').reverse().join('/'):'Calendario registrado'}</span>
 {detail.rows.some(r=>r.issues.length>0)&&<button className="warn" onClick={()=>{go('Calidad');requestAnimationFrame(()=>document.getElementById('qa-'+pt.id)?.scrollIntoView())}}>{detail.rows.some(r=>!r.v.closed&&r.issues.length)?(missing.some(v=>!v.closed)?'Revisar CMO':'Revisar datos'):'Consultar datos'}</button>}</>}</div>)}</article></>}
 {tab==='Nuevo candidato'&&<Candidate key={center} center={center} save={save}/>}
 {tab==='Calidad'&&<article><h2>Revisión de datos</h2><p>Selecciona un dato pendiente para abrir su sección. Las visitas cerradas solo permiten consulta. Los datos ausentes se conservan sin imputación.</p>{cohort.map(({pt,plan,detail})=>{
 const vs=visits.filter(v=>v.patient===pt.id)
 const quality=followupQuality(pt,vs)
 const flags=[!quality.age_eligible?'Revisar edad de inclusión':'',quality.vf_window===false?'Final fuera de ventana':'',...plan.filter(t=>t.pending).map(t=>t.stage+' · '+t.status)].filter(Boolean)
 return <section className="audit" id={'qa-'+pt.id} key={pt.id}><button onClick={()=>patient(pt.id)}>{code(pt)}</button> · {quality.planned_closed}/6 visitas previstas cerradas
 {pt.withdrawn?<p>Retirada · revisar uso de datos</p>:<>
 {disposition(pt)&&<p>{disposition(pt)} · Solo consulta</p>}
 {flags.length>0&&<p>{flags.join(' / ')}</p>}
 {detail.rows.filter(r=>!r.v.closed||r.issues.length).map(({v,issues})=><div key={v.id}>
 <button className="soft" onClick={()=>patient(pt.id,v.id)}>{v.stage} · {v.happened} · {v.closed||disposition(pt)?'Solo lectura':'Abierta'}</button>
 {issues.map(x=><button className="soft" key={x.field||x.section} onClick={()=>patient(pt.id,v.id,x.section,x.field)}>{x.label} · sin dato</button>)}</div>)}
 {!flags.length&&detail.rows.every(r=>r.v.closed&&!r.issues.length)&&<p>Sin avisos básicos</p>}</>}</section>})}</article>}
 {tab==='Exportar'&&<article><h2>Exportación del centro {center}</h2><p>Solo simulación. La inclusión, el seguimiento y las comparaciones pareadas se describen por separado. Se excluyen los textos libres y los cuestionarios desactivados. La hoja de control identifica el corte, el centro y las versiones. Cobertura distingue visitas sin registrar y campos vacíos, incluidas las visitas abiertas. El cambio de EDSS requiere ambas visitas cerradas y dos valores registrados.</p>
 <h3>Comparación basal y final</h3>
 <p>Consulta <b>balance</b> para conocer el número de pares válidos por variable. <b>pares</b> contiene los datos comparables de EDSS, brotes, dispensaciones y prioridad. <b>guia_pares</b> explica cada columna.</p>
 {offline&&<p>Las hojas <b>seguimiento</b>, <b>farmacos</b> y <b>cambios</b> recogen estados, códigos ficticios y motivos de corrección. El historial de valores se consulta dentro de cada visita durante la sesión.</p>}
 <p>En SPSS ejecuta primero <b>pares.sps</b> y después <b>analisis_pares.sps</b> desde la carpeta del ZIP extraído. La simulación de IEXPAC se descarga por separado en Cuestionarios.</p>
 <details><summary>Limitaciones de los datos para el análisis</summary>
 <ul>{Object.entries(contextNotes).map(([k,note])=><li key={k}><strong>{labels[k]} · </strong>{note}</li>)}</ul>
 <p>Un registro de seguridad sin valores numéricos no permite inferir la ausencia de eventos. Los textos quedan en el cuaderno.</p></details><button onClick={()=>out(false)}>CSV + SPSS · ZIP</button> <button onClick={()=>out(true)}>Excel</button></article>}
 {tab==='Ficha'&&p&&<><div id="patient-title" className="headline"><div><small>CEMO · FICHA INDIVIDUAL</small><h1>{code(p)} · {p.age} años</h1></div><div className="quickMove"><select aria-label="Cambiar paciente" value={pid} onChange={e=>patient(e.target.value)}>{patients.map(x=><option key={x.id} value={x.id}>{code(x)}</option>)}</select>
 <button className="soft" onClick={()=>go('Pacientes')}>Volver a pacientes</button></div></div>
 <div className="caseNav">{['Resumen','Visitas','Evolución','Cuaderno'].map(name=><button key={name} aria-pressed={name===page} onClick={()=>{showPage(name);E('');guard.reset()}}>{name}{name==='Visitas'?' · '+pv.length:''}</button>)}</div>
 {page==='Resumen'&&<><div className="quickMove">
 {!disposition(p)&&<button onClick={()=>{V('');S('');showPage('Visitas')}}>Nueva visita</button>}
 {pv.filter(x=>!x.closed&&!disposition(p)).map(x=><button className="soft" key={x.id} onClick={()=>patient(p.id,x.id)}>Continuar {x.stage} · {x.happened}</button>)}</div>
 {current&&<Profile key={p.id} {...current} records={data.records} open={(id,part,field)=>patient(p.id,id,part,field)}/>}
 </>}
 {page==='Cuaderno'&&<article><h2>Inclusión y consentimiento</h2><p>Inclusión {p.enrolled} · Consentimiento {p.ci_version} firmado el {p.signed_on} · {p.future_use?'Conservar seudonimizado':'Eliminar al finalizar'}</p>
 <details id="calendar"><summary>Calendario y seguimiento</summary>
 {current?.plan.map(t=><p key={t.stage}><b>{t.stage}</b> · {t.max&&t.max!==t.min?t.min+' — '+t.max:t.target} · {t.status} {t.visit?.happened}</p>)}
 <p>S12, S24 y S36 son referencias orientativas.</p></details>
 <details><summary>Evolución CMO · {current?.priority}</summary>
 {current?.history.map(({v,s})=><p key={v.id}>{v.happened} · {v.stage} · P{s.priority} · {s.total} puntos {s.automatic?'· Automática':''} · {s.version}</p>)}</details>
 {offline&&<Deviations key={p.id+nonce} p={p} visits={pv} today={today} submit={deviations=>void save('patients',{deviations},undefined,p)}/>}
  {offline&&current&&<Dossier externalPending={!p.withdrawn&&!p.exit_type&&!evaluation(p,pv,trial).pair.paired} p={p} visits={pv} issues={current.detail.rows.reduce((n,r)=>n+r.issues.length,0)} submit={body=>void save('patients',body,undefined,p)}/>}
 {p.withdrawn?<p>Consentimiento retirado el {p.withdrawn}</p>:<details><summary>Registrar retirada</summary><form onSubmit={e=>{const f=values(e);if(confirm('¿Confirmar retirada y bloquear nuevas entradas?'))void save('patients',f,undefined,p)}}><input required name="withdrawn" type="date" min={p.exit_on||pv[pv.length-1]?.happened||p.enrolled}/><button>Retirar consentimiento</button></form></details>}</article>}
 {page==='Evolución'&&!pv.length&&<article>Registra la primera visita para ver la evolución.</article>}
 {page==='Evolución'&&current&&<Journey data={current.detail} withdrawn={!!disposition(p)} open={id=>patient(p.id,id)}/>}
 {page==='Visitas'&&<><article><div className="quickMove"><b>Visitas · {code(p)}</b>
 <select value={vid} aria-label="Cambiar visita" onChange={e=>{if(e.target.value)patient(p.id,e.target.value);else{V('');S('');E('');planStage('')}}}>
 <option value="">{disposition(p)?'Selecciona una visita':'Nueva visita'}</option>
 {pv.map(x=><option key={x.id} value={x.id}>{x.stage} · {x.happened} · {x.closed?'Cerrada':disposition(p)?'Bloqueada':'Abierta'}</option>)}</select>
 {v&&!disposition(p)&&<button className="soft" onClick={()=>{V('');S('');E('');planStage('')}}>Nueva visita</button>}
 </div>
 {!v&&!disposition(p)&&<VisitForm preferred={planned} key={p.id+':'+pv.length+':'+planned} start={p.enrolled} existing={pv.map(x=>x.stage)} submit={f=>void save('visits',{...f,patient:p.id,center,scheduled:f.scheduled==='Programada'})}/>}</article>
 {v&&<article id="visit-detail" key={v.id}><button className="soft" onClick={()=>patient(p.id)}>Volver a la ficha · {code(p)}</button> <small>{v.happened} · {v.channel} · {v.scheduled?'Programada':'No programada'}</small><h2>{v.stage} · {closed?'Solo lectura':'En curso'} · {records.filter(r=>r.data.ACTION).length} actuaciones</h2>
 {offline&&<VisitReport p={p} v={v} records={records} score={score}/>}
 {dateWarning(p.enrolled,v.stage,v.happened)&&<p className="notice">{dateWarning(p.enrolled,v.stage,v.happened)}</p>}
 <p className="hint">Sin identificadores personales. Solo información ficticia.</p>
 <VisitBlocks v={v} section={section} records={records} score={score} locked={!!closed} issues={current?.detail.rows.find(r=>r.v.id===v.id)?.issues||[]}
 select={t=>{S(t);E('');guard.reset()}} review={i=>patient(p.id,v.id,i.section,i.field)}/>
 <div id="sectionTarget"/>
 {(!section||section==='CMO'||section==='Actuación'||(section==='Medicación'&&records.some(r=>r.data.DMT_CHANGE===true)))&&<CmoPlan score={score} previous={previous} records={records} locked={!!closed} stage={v.stage} pending={queue}
 toggle={item=>setTasks({...tasks,[taskKey]:queue.includes(item)?queue.filter(i=>i!==item):[...queue,item]})}
 select={part=>{S(part);E('');guard.reset();requestAnimationFrame(()=>document.getElementById('sectionTarget')?.scrollIntoView())}}/>}
 {section==='CMO'&&(score?<><details open><summary>{score.version}</summary>{model.variables.map(x=><p key={x.code}>{x.label} · {x.options.find(o=>o.value===score.answers[x.code])?.label}</p>)}</details></>:closed?'Sin evaluación':<Scale p={p} v={v} save={save}/>)}
 {section==='Cuestionarios'&&<Questionnaires stage={v.stage}/>}
 {sections.includes(section)&&<><h3>{section}</h3>{matches.map(r=><div className="summary" key={r.id}>{Object.entries(r.data).map(([k,x])=><span key={k}>{labels[k]} · <b>{x===true?'Sí':x===false?'No':String(x)}</b> </span>)}{!closed&&<button onClick={()=>E(edit===r.id?'':r.id)}>{edit===r.id?'Cancelar edición':'Editar'}</button>}</div>)}
 {!closed&&(!matches.length||repeat||row)&&<Entry key={section+nonce+edit} v={v} section={section} row={row} save={save}/>}</>}
 {v.closed&&<Review key={v.id} visit={v} subject={code(p)} records={records} score={score} withdrawn={!!disposition(p)}/>}
 {!closed&&<div className="close">{queue.length>0&&<p>Quedan {queue.length} pendientes locales. Revísalos en CMO antes del cierre. No se guardan en la visita.</p>}<h3>Revisión antes del cierre · {v.stage}</h3>
  {current?.missing.includes(v)&&<div className="notice"><b>Falta la estratificación CMO de esta visita.</b><p>Comprueba el dato antes del cierre irreversible. No completes respuestas que desconoces.</p>
 <button className="soft" onClick={()=>patient(p.id,v.id,'CMO')}>Revisar CMO ahora</button>
 <button aria-pressed={ack===v.id} onClick={()=>acknowledge(ack===v.id?'':v.id)}>{ack===v.id?'Cancelar cierre sin CMO':'Reconocer ausencia de CMO'}</button></div>}
 <p>{score?'CMO confirmado · P'+score.priority:'Sin estratificación en esta visita'} · {records.length} registros guardados</p>
 <p>Secciones sin registros (según proceda) · {sections.filter(t=>!records.some(r=>r.section===t)).join(', ')||'Ninguna'}</p>
 <p>El cierre es irreversible. Los campos vacíos seguirán sin dato. La firma de revisión se registra por separado.</p><button disabled={current?.missing.includes(v)&&ack!==v.id} onClick={()=>{if(confirm((current?.missing.includes(v)?'Se cerrará sin estratificación CMO. ':'')+'¿Cerrar definitivamente '+v.stage+' de '+code(p)+' del '+v.happened+'?'))void save('visits',{closed:true},undefined,v)}}>Cerrar visita</button></div>}</article>}</>}</>}
 </fieldset></>
}
createRoot(document.getElementById('root')!).render(<App/>)
