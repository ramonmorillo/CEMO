import refs from './references.json'
import {catalogue,drugCode} from './workspace'
import type {Row} from '../lib/study'
export const version='EM-LOCAL-2026-12-30'
export const events=['Inicio','Continuidad confirmada','Cambio de pauta','Interrupción temporal','Reinicio','Finalización','Antecedente']
export const routes=['Oral','Subcutánea','Intramuscular','Intravenosa','Otra']
export const references=refs
const normalize=(x:string)=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
export function searchLocal(term:string){
 const words=normalize(term).split(/\s+/)
 return catalogue.filter(x=>{
 const text=normalize([x.id,x.name,...refs.filter(r=>r.id===x.id).map(r=>r.brand)].join(' '))
 return words.every(w=>text.includes(w))
 })
}
export function eventError(f:Record<string,string>,date:string){
 if(!!f.event!==!!f.event_day)return 'Indica el tipo de evento y su fecha, o deja ambos vacíos si se desconocen.'
 if(f.event_day&&f.event_day>date)return 'La fecha del evento no puede ser posterior a la visita.'
 if(f.event&&!events.includes(f.event))return 'Revisa el evento.'
 return ''
}
export function medicationKey(r:Row){
 return r.product||drugCode(r.data.DRUG||'')||''
}
export function timeline(records:Row[],visits:Row[]){
 const index=new Map(visits.map(v=>[v.center+'/'+v.id,v]))
 return records.flatMap(r=>{
 const v=index.get(r.center+'/'+r.visit)
 return v&&r.section==='Medicación'&&r.event&&r.event_day?[{v,r}]:[]
 }).sort((a,b)=>a.r.event_day.localeCompare(b.r.event_day)||a.v.happened.localeCompare(b.v.happened))
}
