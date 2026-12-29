import {it,expect} from 'vitest'
import {inclusionAge,followupQuality} from '../src/domain/analysis'
import {compareExternalIexpac,pairIexpac,scoreIexpac} from '../src/domain/iexpac'
const all=(x:number)=>Object.fromEntries(Array.from({length:11},(_,i)=>[i+1,x]))
it('admite solo edades enteras superiores a 18 en altas nuevas',()=>{
 expect([17,18,18.5,19,65,66].map(inclusionAge)).toEqual([false,false,false,true,true,true])
})
const p={id:'p',age:19,center:'001',enrolled:'2027-02-01'}
const visit={patient:'p',center:'001',stage:'VF',closed:true,happened:'2028-01-04'}
it('una visita final cerrada no completa por sí sola el seguimiento',()=>{
 expect(followupQuality(p,[visit,{...visit,stage:'EXTRA'}])).toMatchObject({vf_window:true,planned_closed:1,missing_stages:'V0 S1-4 S12 S24 S36'})
})
it('distingue ventana, ausencia y retirada',()=>{
 expect(followupQuality(p,[]).vf_window).toBeNull()
 expect(followupQuality({...p,withdrawn:'2028-02-18'},[{...visit,happened:'2028-01-03'}])).toMatchObject({review_withdrawal:true,vf_window:false})
 expect(followupQuality(p,[{...visit,closed:false}]).open_stages).toBe('VF')
})
it('cambios iguales mantienen empates aunque difieran las puntuaciones de partida',()=>{
 const a=compareExternalIexpac(all(1),{...all(1),1:2})
 const b=compareExternalIexpac({...all(1),1:2},{...all(1),1:3})
 expect(a.difference).toEqual(b.difference)
 expect(a.deltaSum).toBe(1)
 expect(a.direction).toBe('aumento')
})
it('conserva ceros y evita pares incompletos o imposibles',()=>{
 expect(compareExternalIexpac(all(1),all(1))).toMatchObject({difference:0,direction:'estable'})
 expect(compareExternalIexpac(all(1),{})).toMatchObject({difference:null,direction:null,paired:false})
 for(const bad of [NaN,Infinity,-1,11])expect(pairIexpac(bad,5).paired).toBe(false)
 expect(()=>scoreIexpac({...all(2),'01':2})).toThrow()
})
