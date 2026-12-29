import {describe,it,expect,vi} from 'vitest'
vi.mock('../src/lib/supabase',()=>({client:()=>({})}))
import {exportStudy,future} from '../src/lib/study'
describe('Seguimiento ficticio',()=>{
 it('calcula semanas y ventana anual en año bisiesto',()=>{
 expect(future('2027-02-01')).toEqual([['S1-4','2027-02-08 — 2027-03-01'],['S12','2027-04-26'],['S24','2027-07-19'],['S36','2027-10-11'],['VF','2028-01-04 — 2028-02-29']])
 })
 const center='001'
 const data={patients:[{center,id:'p',seq:1},{center:'002',seq:2}],visits:['V0','VF'].map(stage=>({center,id:stage,stage,patient:'p',closed:true})),scores:[],records:[{center,visit:'V0',data:{EDSS:0,OCCUPATION:'EXCLUIR'}},{center,visit:'VF',data:{EDSS:2}}]}
 it('separa centros, omite texto y conserva EDSS cero',()=>{
 const {book}=exportStudy(data,center)
 expect(book.pacientes).toHaveLength(2)
 expect(book.pacientes[1][0]).toBe('001-01')
 expect(book.pacientes[1].slice(-2)).toEqual([1,2])
 expect(JSON.stringify(book)).not.toContain('EXCLUIR')
 })
 it('no calcula cambio sin basal',()=>{
 const {book}=exportStudy({...data,records:data.records.slice(1)},center)
 expect(book.pacientes[1].slice(-2)).toEqual([0,null])
 })
})
