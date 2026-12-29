import {it,expect,vi} from 'vitest'
import contract from './contract.json'
import {clinicalForm,model} from '../src/domain/forms'
import {labels} from '../src/domain/labels'
import {contextNotes} from '../src/domain/trace'
import {exportStudy} from '../src/lib/study'
vi.mock('../src/lib/supabase',()=>({client:()=>({})}))
const omitted='OCCUPATION FATIGUE_SCALE SPAST_IMPACT BASIC_AUTONOMY INSTR_AUTONOMY SOCIAL_SUPPORT CONCOMITANT_ADH DDI DRUG UNIT FREQUENCY DMT_AE INFECTION PML SAFETY_PARAM MEASURE_UNIT'.split(' ')
const stages=['V0','S1-4','S12','S24','S36','VF','EXTRA'] as const
const center='001'
for(const stage of stages)it('traza campos y exclusiones de '+stage,()=>{
 const fields=clinicalForm(stage)
 const expected=Object.entries(contract).filter(([k])=>k==='*'||k.split(' ').includes(stage)).flatMap(([,codes])=>codes.split(' '))
 expect(fields.map(f=>f.code).sort()).toEqual(expected.sort())
 const records=fields.map((f,i)=>({center,visit:'v',section:f.section,id:String(i),revision:1,data:{
 [f.code]:omitted.includes(f.code)?'TEXTO_RESERVADO':f.type==='bool'?false:f.type.includes('/')?f.type.split('/')[0]:f.type==='año'?2020:1
 }}))
 const {book}=exportStudy({patients:[{center,id:'p',seq:1}],visits:[{center,id:'v',patient:'p',stage}],records,scores:[]},center)
 expect(JSON.stringify(book)).not.toContain('TEXTO_RESERVADO')
 fields.forEach((f,i)=>{
  expect(labels[f.code]).toBeTruthy()
  const col=book.registros[0].indexOf(f.code)
  if(omitted.includes(f.code)){expect(col).toBe(-1);expect(book.visitas[0]).not.toContain(f.code);return}
  const x=records[i].data[f.code]
  expect(book.registros[i+1][col]).toBe(x===false?0:x)
  if(f.visits!=='*')expect(book.visitas[1][book.visitas[0].indexOf(f.code)]).toBe(x===false?0:x)
 })
})
it('las 26 respuestas conservan versión, prioridad y código cero',()=>{
 const answers=Object.fromEntries(model.variables.map(x=>[x.code,'0']))
 const {book}=exportStudy({patients:[{center,id:'p',seq:1}],visits:[{center,id:'v',patient:'p',stage:'V0'}],records:[],scores:[{center,visit:'v',version:model.version,total:0,priority:3,automatic:false,answers}]},center)
 expect(book.prioridad[1].slice(4)).toEqual([model.version,0,3,0,...Array(26).fill('0')])
})
it('referencias corregidas y advertencias en el diccionario',()=>{
 const {book}=exportStudy({patients:[],visits:[],records:[],scores:[]},center)
 const rows=book.diccionario.slice(1)
 expect(rows).toHaveLength(64)
 expect(rows.filter(r=>r[7]===1)).toHaveLength(48)
 for(const [code,page] of Object.entries({NAIVE:7,GAIT:17,DOSE:17,COORDINATION:18}))
 expect(rows.find(r=>r[0]===code)?.[5]).toBe(page)
 for(const k of Object.keys(contextNotes))expect(rows.find(r=>r[0]===k)?.[6]).toBeTruthy()
})
it('separa visitas no registradas, campos vacíos, ceros y respuestas negativas',()=>{
 const patients=['a','b','c'].map((id,i)=>({center,id,seq:i+1}))
 const visits=['a','b'].map(id=>({center,id,patient:id,stage:'V0',closed:id==='a'}))
 const records=[{center,visit:'a',id:'r',section:'Exploración',data:{EDSS:0,FATIGUE:false}}]
 const rows=exportStudy({patients,visits,records,scores:[]},center).book.cobertura.slice(1)
 for(const code of ['EDSS','FATIGUE']){
 expect(rows.find(r=>r[0]==='V0'&&r[1]===code)?.slice(2)).toEqual([3,1,2,1,1,1])
 expect(rows.find(r=>r[0]==='VF'&&r[1]===code)?.slice(2)).toEqual([3,3,0,0,0,0])
 }
 expect(rows.some(r=>r[1]==='DRUG'||r[1]==='ACTION'||r[1]==='IEXPAC')).toBe(false)
})
