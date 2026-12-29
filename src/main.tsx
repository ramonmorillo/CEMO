import {useDraft} from './lib/useDraft'
import {useEffect,useState,FormEvent} from 'react'
import {createRoot} from 'react-dom/client'
import {db,readAll,code,future,download,Row} from './lib/study'
import {useSave} from './lib/useSave'
import {SaveStatus} from './components/ui/SaveStatus'
import {model,adultForm,clinicalForm,stratify} from './domain/forms'
import forms from './domain/forms.json'
import {labels} from './domain/labels'
import './style.css'

const stages=['V0','S1-4','S12','S24','S36','VF','EXTRA']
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
 return <><header><strong>◈ CEMO</strong><span>VALIDACIÓN · SOLO DATOS FICTICIOS</span>{uid&&<button onClick={()=>db.auth.signOut({scope:'local'})}>Salir</button>}</header><main>{uid===undefined?'Conectando…':uid?<Workspace key={uid}/>:<Login/>}</main><footer>CEMO · FISEVI · v0.1.0 · 29/12/2026 · Comunica incidencias al coordinador sin incluir datos de pacientes.</footer></>
}
type Save=(table:string,body:Row,after?:(r:Row)=>void,edit?:Row)=>Promise<void>
function Candidate({save,center}:{save:Save,center:string}){
 const [msg,set]=useState('')
 return <article><h2>Selección y consentimiento</h2><p>Registro identificativo separado y custodiado por el centro. No introduzcas datos personales.</p>
 <form onSubmit={e=>{const f=values(e)
 const c=Object.fromEntries(Object.keys(criteria).map(k=>[k,f[k]==='Sí']))
 if(Object.keys(criteria).some(k=>c[k]===['visits_impossible','interference','questionnaire_impossible_with_support'].includes(k))||+f.age<18||f.signed_on>f.enrolled){set('No elegible. Revisa los criterios y las fechas.');return}
 set('');void save('patients',{...c,center,age:+f.age,signed_on:f.signed_on,enrolled:f.enrolled,ci_version:f.ci_version,future_use:f.future_use==='Conservar seudonimizado'})}}>
 <div className="grid"><label>Edad en años<input name="age" type="number" min="18" required/></label>
 {Object.entries(criteria).map(([k,l])=><label key={k}>{l}<select name={k} required><option value="">Selecciona</option>{options(['Sí','No'])}</select></label>)}
 <label>Fecha de firma<input name="signed_on" required type="date"/></label><label>Versión del consentimiento ficticio<input required name="ci_version" defaultValue="SIM-1" maxLength={20}/></label>
 <label>Destino tras el estudio<select required name="future_use"><option value="">Selecciona</option>{options(['Eliminar','Conservar seudonimizado'])}</select></label>
 <label>Inclusión<input type="date" name="enrolled" min="2027-02-01" max="2027-04-30" required/></label></div>
 <p role="alert">{msg}</p><button>Verificar e incluir</button></form></article>
}
function Cima({choose}:{choose:(s:string)=>void}){
 const [items,set]=useState<Row[]>([]),[query,q]=useState(''),[msg,m]=useState('')
 return <div><label>Buscar por medicamento o principio activo en CIMA<input value={query} maxLength={80} onChange={e=>q(e.target.value)}/></label><button type="button" disabled={query.trim().length<2} onClick={async()=>{m('Consultando…');set([])
 const {data,error}=await db.functions.invoke('cemo-search-cima',{body:{query:query.trim()}})
 set(data?.items||[]);m(error?'CIMA no disponible para esta sesión. Puedes registrar el medicamento manualmente.':data?.items?.length?'Selecciona una coincidencia':'Sin coincidencias')
 }}>Buscar en CIMA</button><p>{msg}</p>{items.map(i=><button type="button" className="soft" key={i.id} onClick={()=>{choose(i.cima_name);set([]);m('Seleccionado')}}>{i.cima_name}</button>)}</div>
}
function Entry({v,section,row,save}:{v:Row,section:string,row?:Row,save:Save}){
 const fields=clinicalForm(v.stage).filter(f=>f.section===section)
 const [drug,set]=useState(row?.data.DRUG||'')
 const [err,msg]=useState('')
 return <form onSubmit={e=>{
 const f=values(e); const data:Row={}
 for(const {code:k,type:t} of fields){
 const x=f[k]?.trim()
 if(x)data[k]=t==='bool'?x==='Sí':t.includes('/')||t==='texto'?x:Number(x)
 }
 if(!Object.keys(data).length){msg('Completa algún campo.');return}
 const body=row?{revision:row.revision+1,data}:{visit:v.id,center:v.center,section,data}
 void save('records',body,undefined,row)
 }}>
 {section==='Medicación'&&<Cima choose={set}/>}
 <div className="grid">{fields.map(({code:k,type:t})=>{
 const x=row?.data[k],value=x===true?'Sí':x===false?'No':x??''
 const required=k==='DRUG'||k==='ACTION'
 return <label key={k}>{labels[k]}{required?' *':''}
 {t==='bool'||t.includes('/')?<select name={k} defaultValue={value} required={required}><option value="">Sin dato</option>{options(t==='bool'?['Sí','No']:t.split('/'))}</select>:k==='DRUG'?<input name={k} required maxLength={120} value={drug} onChange={e=>set(e.target.value)}/>:<input type={t==='texto'?'text':'number'} name={k} defaultValue={value} maxLength={120} step={['int','año'].includes(t)?1:'any'} min={t==='decimal'?undefined:0}/>}</label>})}</div><p>{err}</p><button>Guardar {section}</button></form>
}
function Scale({p,v,save}:{p:Row,v:Row,save:Save}){
 const [a,set]=useState<Record<string,string>>({A02:p.age>65?'1':'0'})
 const r=stratify(p.age,a)
 return <form onSubmit={e=>{e.preventDefault();void save('scores',{center:p.center,visit:v.id,answers:a})}}>
 <p>Edad de inclusión, {p.age} años. Comprueba todas las respuestas antes de guardar. La estratificación confirmada queda fijada a esta visita.</p>
 {model.blocks.map(b=><div key={b.code}><h3>{b.label}</h3><div className="grid">{adultForm.filter(x=>x.block===b.code).map(x=><label key={x.code}>{x.code} · {x.label}<select required name={x.code} value={a[x.code]??''} disabled={x.code==='A02'} onChange={e=>{const next={...a};if(e.target.value)next[x.code]=e.target.value;else delete next[x.code];set(next)}}><option value="">Sin contestar</option>{x.options.map(o=><option key={o.value} value={o.value}>{o.label} · {o.forcePriority?'P1':o.points}</option>)}</select></label>)}</div></div>)}
 <h3>{r.priority?'P'+r.priority+' · '+r.totalScore+' puntos':'Faltan '+r.missing.length+' respuestas'}</h3><button disabled={!r.priority}>Confirmar estratificación</button></form>
}
function Workspace(){
 const [data,set]=useState<Record<string,Row[]>>(),[center,C]=useState(''),[pid,P]=useState(''),[vid,V]=useState(''),[tab,T]=useState('Panel'),[section,S]=useState(''),[edit,E]=useState(''),[err,msg]=useState(''),[nonce,N]=useState(0)
 const guard=useSave()
 const draft=useDraft(guard.saving)
 async function refresh(){const d=await readAll();set(d);C(c=>c||d.centers[0]?.center||'');return d}
 useEffect(()=>{refresh().catch(e=>msg(e.message))},[])
 function go(t:string){T(t);msg('');guard.reset();S('');E('')}
 function patient(id:string){P(id);V('');go('Ficha')}
 const save:Save=async(table,body,after,old)=>{
 msg('')
 await guard.run<Row>(async()=>{
 const api=db.from('cemo_'+table)
 let req=old?api.update(body).eq('id',old.id):api.insert(body)
 if(old?.revision)req=req.eq('revision',old.revision)
 return await req.select().single()
 },async r=>{try{
 draft.clear();await refresh();N(i=>i+1);E('')
 if(table==='patients'){P(r.id);V('');T('Ficha')}
 if(table==='visits'){V(r.id);S('')}
 after?.(r)
 }catch{msg('Guardado confirmado. No se pudo actualizar la vista. Recarga antes de continuar.');set(undefined)}})
 }
 if(!data)return <p>{err||'Cargando centros…'}</p>
 if(!data.centers.length)return <article>Tu cuenta no tiene acceso clínico a centros de CEMO. Consulta al coordinador.</article>
 const patients=data.patients.filter(r=>r.center===center).sort((a,b)=>a.seq-b.seq)
 const visits=data.visits.filter(r=>r.center===center).sort((a,b)=>a.happened.localeCompare(b.happened))
 const scores=data.scores.filter(r=>r.center===center)
 const p=patients.find(r=>r.id===pid),pv=visits.filter(r=>r.patient===pid),v=pv.find(r=>r.id===vid)
 const score=scores.find(r=>r.visit===vid),records=data.records.filter(r=>r.visit===vid)
 const sections=v?[...new Set(clinicalForm(v.stage).map(f=>f.section))]:[]
 const matches=records.filter(r=>r.section===section)
 const row=matches.find(r=>r.id===edit)
 const repeat=['Medicación','Seguridad','Actuación','Recursos'].includes(section)
 const closed=v?.closed||p?.withdrawn
 const actions=data.records.filter(r=>r.center===center&&r.data.ACTION)
 const findScore=(id:string)=>visits.filter(v=>v.patient===id).map(v=>scores.find(s=>s.visit===v.id)).filter(Boolean).slice(-1)[0]
 async function out(excel:boolean){try{await download(await refresh(),center,excel)}catch{msg('Exportación interrumpida. Verifica la conexión y los permisos.')}}
 return <fieldset key={draft.version} onChangeCapture={draft.change} disabled={guard.saving}>
 {draft.dirty&&<aside data-discard="" role="status">{guard.saving?'Guardando…':'Cambios pendientes. Guarda el formulario o descarta los cambios antes de continuar.'}
 <button type="button" className="soft" onClick={()=>{draft.discard()}}>Descartar cambios</button></aside>}<nav>{['Panel','Nuevo candidato','Calidad','Exportar'].map(x=><button className={x===tab?'':'soft'} key={x} onClick={()=>go(x)}>{x}</button>)}<select aria-label="Centro" value={center} onChange={e=>{C(e.target.value);P('');V('');go('Panel')}}>{data.centers.map(c=><option value={c.center} key={c.center}>{c.center} · {c.label}</option>)}</select></nav>
 {(!draft.dirty||guard.state.kind!=='saved')&&<SaveStatus state={guard.state}/>}{err&&<p role="alert">{err}</p>}
 {tab==='Panel'&&<><small>COHORTE DEL CENTRO · OBJETIVO MULTICÉNTRICO 136</small><h1>Seguimiento del estudio</h1>
 <div className="metrics">{[['Participantes',patients.length],['Visitas abiertas',visits.filter(v=>!v.closed).length],['Actuaciones',actions.length],['Finalizadas',visits.filter(v=>v.stage==='VF'&&v.closed).length]].map(([l,x])=><article key={l}><small>{l}</small><h1>{x}</h1></article>)}</div>
 <article><h2>Participantes</h2>{!patients.length&&<p>Aún no hay casos. Selecciona «Nuevo candidato» para empezar.</p>}
 {patients.map(pt=><div className="line" key={pt.id}><button onClick={()=>patient(pt.id)}>{code(pt)}</button><span>{pt.enrolled}</span><b>{pt.withdrawn?'Retirada':findScore(pt.id)?'P'+findScore(pt.id)?.priority:'Sin prioridad'}</b><span>{visits.filter(v=>v.patient===pt.id).length} visitas</span></div>)}</article></>}
 {tab==='Nuevo candidato'&&<Candidate key={center} center={center} save={save}/>}
 {tab==='Calidad'&&<article><h2>Revisión de datos</h2><p>Revisar antes del análisis. Los datos ausentes se conservan sin imputación.</p>{patients.map(pt=>{
 const vs=visits.filter(v=>v.patient===pt.id)
 const flags=[...['V0','VF'].filter(t=>!vs.some(v=>v.stage===t)).map(t=>'Sin '+t),...vs.flatMap(v=>[!v.closed?'Abierta '+v.stage:'',['V0','VF'].includes(v.stage)&&!scores.some(s=>s.visit===v.id)?'Falta CMO '+v.stage:'',...clinicalForm(v.stage).filter(f=>['EDSS','RELAPSES_PRE','RELAPSES_FU','DISP_COLLECTED','DISP_EXPECTED'].includes(f.code)&&!data.records.some(r=>r.visit===v.id&&r.data[f.code]!=null)).map(f=>v.stage+' · '+labels[f.code])])].filter(Boolean)
 return <p key={pt.id}><button onClick={()=>patient(pt.id)}>{code(pt)}</button> {pt.withdrawn?'Retirada':flags.join(' / ')||'Sin avisos básicos'}</p>})}</article>}
 {tab==='Exportar'&&<article><h2>Exportación del centro {center}</h2><p>Solo simulación. Se excluyen textos libres. Los cuestionarios pendientes no se incluyen en el análisis.</p><button onClick={()=>out(false)}>CSV + SPSS · ZIP</button> <button onClick={()=>out(true)}>Excel</button></article>}
 {tab==='Ficha'&&p&&<><h1>{code(p)} · {p.age} años</h1><article><p>Inclusión {p.enrolled} · Consentimiento {p.ci_version} firmado el {p.signed_on} · {p.future_use?'Conservar seudonimizado':'Eliminar al finalizar'}</p>
 <details><summary>Calendario previsto</summary>{future(p.enrolled).map(([t,d])=><p key={t}>{t} · {d}</p>)}</details>
 {p.withdrawn?<p>Consentimiento retirado el {p.withdrawn}</p>:<details><summary>Registrar retirada</summary><form onSubmit={e=>{const f=values(e);if(confirm('¿Confirmar retirada y bloquear nuevas entradas?'))void save('patients',f,undefined,p)}}><input required name="withdrawn" type="date" min={pv[pv.length-1]?.happened||p.enrolled}/><button>Retirar consentimiento</button></form></details>}</article>
 <article><h2>Visitas</h2>{pv.map(x=><button key={x.id} className={vid===x.id?'':'soft'} onClick={()=>{V(x.id);go('Ficha')}}>{x.stage} · {x.happened} {x.closed?'✓':''}</button>)}
 {!p.withdrawn&&<form key={pv.length} className="line" onSubmit={e=>{const f=values(e);void save('visits',{...f,patient:p.id,center,scheduled:f.scheduled==='Programada'})}}>
 <label>Visita<select name="stage">{options(stages.filter(t=>!pv.length?t==='V0':t==='EXTRA'||!pv.some(v=>v.stage===t)))}</select></label><label>Fecha<input type="date" required name="happened" min={p.enrolled} defaultValue={!pv.length?p.enrolled:''}/></label>
 <label>Canal<select name="channel">{options(['presencial','teléfono','vídeo'])}</select></label><label>Contacto<select name="scheduled">{options(['Programada','No programada'])}</select></label><button>Abrir visita</button></form>}</article>
 {v&&<article key={v.id}><small>{v.happened} · {v.channel} · {v.scheduled?'Programada':'No programada'}</small><h2>{v.stage} · {closed?'Solo lectura':'En curso'} · {records.filter(r=>r.data.ACTION).length} actuaciones</h2>
 <p>Sin identificadores personales. Solo información ficticia.</p>
 {['CMO',...sections,'Cuestionarios'].map(t=><button key={t} className={section===t?'':'soft'} onClick={()=>{S(t);E('');guard.reset()}}>{t}{(t==='CMO'?score:records.some(r=>r.section===t))?' ✓':''}</button>)}
 {section==='CMO'&&(score?<><h2>P{score.priority} · {score.total} puntos {score.automatic?'· Automática':''}</h2><details><summary>{score.version}</summary>{model.variables.map(x=><p key={x.code}>{x.label} · {x.options.find(o=>o.value===score.answers[x.code])?.label}</p>)}</details></>:closed?'Sin evaluación':<Scale p={p} v={v} save={save}/>)}
 {section==='Cuestionarios'&&<p>{forms.disabled.join(' · ')}. Desactivados hasta confirmar versiones y permisos de uso. Evaluación independiente de experiencia y satisfacción.</p>}
 {sections.includes(section)&&<><h3>{section}</h3>{matches.map(r=><div className="summary" key={r.id}>{Object.entries(r.data).map(([k,x])=><span key={k}>{labels[k]} · <b>{x===true?'Sí':x===false?'No':String(x)}</b> </span>)}{!closed&&<button onClick={()=>E(edit===r.id?'':r.id)}>{edit===r.id?'Cancelar edición':'Editar'}</button>}</div>)}
 {!closed&&(!matches.length||repeat||row)&&<Entry key={section+nonce+edit} v={v} section={section} row={row} save={save}/>}</>}
 {!closed&&<div className="close"><h3>Revisión antes del cierre · {v.stage}</h3>
 <p>{score?'CMO confirmado · P'+score.priority:'Sin estratificación en esta visita'} · {records.length} registros guardados</p>
 <p>Secciones sin registros (según proceda) · {sections.filter(t=>!records.some(r=>r.section===t)).join(', ')||'Ninguna'}</p>
 <p>El cierre es irreversible. Los campos vacíos seguirán sin dato.</p><button onClick={()=>{if(confirm('¿Cerrar definitivamente '+v.stage+' de '+code(p)+' del '+v.happened+'?'))void save('visits',{closed:true},undefined,v)}}>Cerrar visita</button></div>}</article>}</>}
 </fieldset>
}
createRoot(document.getElementById('root')!).render(<App/>)
