import {it,expect} from 'vitest'
import {dateWarning,edssValid} from '../src/domain/checks'
it('conserva cero y los extremos de EDSS',()=>{
 expect([0,1,1.5,9.5,10].every(edssValid)).toBe(true)
 expect([-1,0.5,1.2,99,NaN].some(edssValid)).toBe(false)
})
it('avisa sin crear ventanas en controles orientativos',()=>{
 expect(dateWarning('2027-02-04','S36','2027-02-04')).toContain('252 días antes')
 expect(dateWarning('2027-02-04','S12','2027-04-29')).toBe('')
 expect(dateWarning('2027-02-04','EXTRA','2027-02-04')).toBe('')
})
