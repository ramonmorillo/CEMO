import {it,expect} from 'vitest'
import {disposition,ready,pharmacyRow} from '../src/domain/dossier'
import {pairReview} from '../src/domain/analysis'
import {followup} from '../src/domain/followup'
const p={id:'a',center:'001',age:30,enrolled:'2027-02-01'}
const visits=['V0','S1-4','S12','S24','S36','VF'].map(stage=>({stage,closed:true,center:p.center,patient:p.id,happened:stage==='VF'?'2028-02-01':p.enrolled}))
it('requiere revisar todos los hitos y visitas extra antes del cierre ordinario',()=>{
 expect(ready(p,visits)).toBe(true)
 expect(ready(p,visits.slice(1))).toBe(false)
 expect(ready(p,[...visits,{...visits[0],stage:'EXTRA',closed:false}])).toBe(false)
 expect(ready({...p,sealed:'fecha'},visits)).toBe(false)
 expect(ready({...p,center:'002'},visits)).toBe(false)
})
it.each(['Abandono','Pérdida de seguimiento','Baja por inclusión errónea'])('distingue %s de retirada',exit_type=>{
 const q={...p,exit_type}
 expect(ready(q,[])).toBe(true)
 expect(disposition(q)).toBe(exit_type)
 expect(disposition({...q,withdrawn:'fecha'})).toBe('Retirada')
 expect(pairReview(q,visits).ok).toBe(false)
 expect(followup(q,[],[],[],'2028-02-01').plan.some(x=>x.pending)).toBe(false)
})
it('no copia textos libres en los códigos exportables',()=>{
 expect(pharmacyRow({product:'libre',data:{UNIT:'libre',FREQUENCY:'libre',DOSE:0,DMT_CHANGE:false}})).toMatchObject({product:null,unit:null,frequency:null,dose:0,changed:false})
})
