import {it,expect} from 'vitest'
import {journey} from '../src/domain/journey'
const p={id:'a',center:'001'}
const v={id:'v',patient:'a',center:'001',stage:'V0',closed:true,happened:'2027-02-01'}
const f={...v,id:'f',stage:'VF',happened:'2028-02-01'}
const record={center:'001',visit:'v',section:'Exploración',data:{EDSS:0}}
it('conserva ceros y ordena sin mezclar centros ni pacientes',()=>{
 const x=journey(p,[f,v,{...v,patient:'b'}],[{...record,center:'002',data:{EDSS:9}},record,{...record,visit:'f',data:{EDSS:2}}],[])
 expect(x.rows.map(r=>r.edss)).toEqual([0,2])
 expect(x.delta).toBe(2)
 expect(x.rows[0].issues.map(i=>i.field)).not.toContain('EDSS')
})
it('no calcula una diferencia con una visita abierta',()=>{
 expect(journey(p,[v,{...f,closed:false}],[record,{...record,visit:'f'}],[]).delta).toBeNull()
})
it('un contacto adicional solo avisa sobre CMO cuando hay cambio',()=>{
 const extra={...v,stage:'EXTRA'}
 expect(journey(p,[extra],[],[]).rows[0].issues).toEqual([])
 expect(journey(p,[extra],[{...record,section:'Medicación',data:{DMT_CHANGE:true}}],[]).rows[0].issues[0].section).toBe('CMO')
})
