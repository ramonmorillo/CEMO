import {it,expect} from 'vitest'
import {science} from '../src/domain/science'
const patient={center:'001',id:'p',age:42,enrolled:'2027-02-01'}
const a={id:'a',center:'001',patient:'p',stage:'V0',closed:true,happened:patient.enrolled}
const b={...a,id:'b',stage:'VF',happened:'2028-02-01'}
const record={center:'001',visit:'a',section:'Exploración',data:{EDSS:1}}
const data={patients:[patient,{...patient,center:'002'}],visits:[a,b],records:[record,{...record,visit:'b',data:{EDSS:0}},{...record,section:'Actuación',data:{ACTION:'educación'}}],scores:[{center:'001',visit:'a',priority:2},{center:'001',visit:'b',priority:3}]}
it('mantiene ceros y pares independientes por variable',()=>{
 const d=science(data,'','',{})
 expect(d.metrics[0]).toMatchObject({a:1,b:0,n:1})
 expect(d.metrics[1].n).toBe(0)
 expect(d.matrix[1][2]).toBe(1)
})
it('no mezcla centros aunque se repita el identificador local',()=>{
 const d=science(data,'002','',{})
 expect(d.n).toBe(1)
 expect(d.pairs).toBe(0)
 expect(d.actions).toEqual([])
})
it('filtra actividad sin alterar las comparaciones longitudinales',()=>{
 const d=science(data,'001','VF',{})
 expect(d.actions).toEqual([])
 expect(d.pairs).toBe(1)
})
it('separa retiradas y visitas abiertas',()=>{
 expect(science({...data,patients:[{...patient,withdrawn:true}]},'','',{}).n).toBe(0)
 expect(science({...data,visits:[a,{...b,closed:false}]},'','',{}).pairs).toBe(0)
})
