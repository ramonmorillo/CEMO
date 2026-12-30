import {calendar} from './followup'
export function dateWarning(start:string,stage:string,day:string){
 const slot=calendar(start).find(s=>s.stage===stage)
 if(!slot||slot.max||day===slot.target)return ''
 const days=Math.round((Date.parse(day)-Date.parse(slot.target))/86400000)
 return stage+' · '+Math.abs(days)+' días '+(days<0?'antes':'después')+' de la referencia orientativa ('+slot.target+'). Comprueba la etapa y la fecha real.'
}
export function edssValid(x:number){
 return Number.isFinite(x)&&x>=0&&x<=10&&Number.isInteger(2*x)&&x!==0.5
}
