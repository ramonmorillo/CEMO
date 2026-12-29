export type Receipt={visit:string;reviewed_at:string|null;can_review:boolean}
export function receiptFor(value:unknown,visit:string):Receipt|null{
 if(!value||typeof value!=='object')return null
 const r=value as Receipt
 if(r.visit!==visit||typeof r.can_review!=='boolean')return null
 if(r.reviewed_at!==null&&(typeof r.reviewed_at!=='string'||!Number.isFinite(Date.parse(r.reviewed_at))||r.can_review))return null
 return r
}
export function assessment(stage:string){
 const instruments=['V0','VF'].includes(stage)?['IEXPAC','EVASAF','EQ-5D-3L']:[]
 if(['V0','VF'].includes(stage))instruments.push('Morisky-Green')
 if(stage==='S24')instruments.push('Adherencia · instrumento pendiente de confirmar')
 return instruments
}
