import {unresolved} from './deviations'
import {catalogue} from './workspace'
import type {Row} from '../lib/study'
export const units=['mg','µg','g','ml','UI','comprimido','cápsula']
export const frequencies=['diaria','dos veces al día','semanal','quincenal','mensual','semestral','a demanda','otra']
export const products=['SIM-A','SIM-B','SIM-C','SIM-D','SIM-E']
export const changes=['Corrección de transcripción','Verificación con la fuente','Información adicional','Rectificación de clasificación']
export function disposition(p:Row){
 return p.withdrawn?'Retirada':p.exit_type|| (p.sealed?'Cuaderno cerrado':'')
}
export function ready(p:Row,visits:Row[]){
 const rows=visits.filter(v=>v.patient===p.id&&v.center===p.center)
 return !p.sealed&&!unresolved(p).length&&!!(p.withdrawn||p.exit_type||(['V0','S1-4','S12','S24','S36','VF'].every(s=>rows.some(v=>v.stage===s&&v.closed))&&rows.every(v=>v.closed)))
}
export function pharmacyRow(r:Row){
 const d=r.data
 return {product:(products.includes(r.product)||catalogue.some(x=>x.id===r.product))?r.product:null,drug_class:d.CLASS,dose:d.DOSE,unit:units.includes(d.UNIT)?d.UNIT:null,frequency:frequencies.includes(d.FREQUENCY)?d.FREQUENCY:null,changed:d.DMT_CHANGE,reason:d.REASON}
}
