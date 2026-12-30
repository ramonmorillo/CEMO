import {it,expect,vi} from 'vitest'
vi.mock('../src/lib/supabase',()=>({client:()=>({})}))
import {exportStudy} from '../src/lib/study'
import {science} from '../src/domain/science'
const patient={center:'001',id:'p',seq:1,age:42,enrolled:'2027-02-01'}
const a={id:'a',center:'001',patient:'p',stage:'V0',closed:true,happened:patient.enrolled}
const b={...a,id:'b',stage:'VF',happened:'2028-02-01'}
const r={center:'001',visit:'a',section:'Exploración',data:{EDSS:1}}
const data={patients:[patient],visits:[a,b],scores:[],records:[r,{...r,visit:'b',data:{EDSS:0}}]}
it('distingue EDSS cero de brotes ausentes en el mismo par',()=>{
 const {book}=exportStudy(data,'001')
 const row=Object.fromEntries(book.pares[0].map((k,i)=>[String(k),book.pares[1][i]]))
 expect(row).toMatchObject({ok_edss:1,edss_vf:0,delta_edss:-1,ok_brotes:0,delta_brotes:null})
 expect(book.guia_pares.length).toBe(book.pares[0].length+1)
})
it.each([{...data,patients:[{...patient,age:18}]},{...data,patients:[{...patient,withdrawn:'2028-02-03'}]},{...data,visits:[a,{...b,happened:'2028-03-20'}]},{...data,visits:[a,{...b,closed:false}]},data])('coinciden el panel y el balance por medida',d=>{
 const {book}=exportStudy(d,'001')
 const panel=science(d,'001','',{})
 expect(book.balance.slice(1,4).map(r=>r[3])).toEqual(panel.metrics.slice(0,3).map(m=>m.n))
 expect(book.balance[1][3]).toBe(d===data?1:0)
})
