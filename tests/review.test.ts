import {it,expect} from 'vitest'
import {assessment,receiptFor} from '../src/domain/review'
const signed={visit:'v',reviewed_at:'2027-02-01T10:00:00Z',can_review:false}
it('acepta solo el justificante de la visita consultada',()=>{
 expect(receiptFor(signed,'v')).toEqual(signed)
 expect(receiptFor(signed,'otra')).toBeNull()
})
it('no confunde cierre con firma',()=>{
 expect(receiptFor({closed:true},'v')).toBeNull()
 expect(receiptFor({...signed,can_review:true},'v')).toBeNull()
 expect(receiptFor({...signed,reviewed_at:''},'v')).toBeNull()
})
it('calendario de instrumentos inactivos',()=>{
 expect(assessment('VF')).toEqual(assessment('V0'))
 expect(assessment('S24').join(' ')).toContain('pendiente de confirmar')
 for(const t of ['S12','S1-4','S36','EXTRA'])expect(assessment(t)).toEqual([])
})
