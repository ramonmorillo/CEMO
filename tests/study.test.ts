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
describe('Trazabilidad del corte',()=>{
 const center='001'
 const data={patients:[{center,id:'p',seq:7}],visits:[{center,id:'v',patient:'p',stage:'V0',closed:false}],records:[{center,id:'r',revision:3,visit:'v',section:'Adherencia',data:{DISP_EXPECTED:4,DISP_COLLECTED:0,CONCOMITANT_ADH:'PRIVADO'}}],scores:[]}
 it('vincula fila, revisión y participante y documenta exclusiones',()=>{
 const {book}=exportStudy(data,center)
 expect(book.registros[1].slice(0,6)).toEqual(['001-07','v','V0','r','Adherencia',3])
 expect(book.diccionario.find(row=>row[0]==='CONCOMITANT_ADH')?.slice(-1)).toEqual([0])
 expect(book.visitas[1][book.visitas[0].indexOf('disp_pct')]).toBe(0)
 expect(JSON.stringify(book)).not.toContain('PRIVADO')
 expect(book.pacientes[1].slice(-3)).toEqual(['Sin VF',0,null])
 })
 it('interrumpe una exportación con registros huérfanos',()=>{
 expect(()=>exportStudy({...data,visits:[]},center)).toThrow('Datos sin visita vinculada')
 })
 it('la sintaxis puede distinguir las columnas sin depender de mayúsculas',()=>{
 for(const [cols] of Object.values(exportStudy(data,center).book))
 expect(new Set(cols.map(c=>String(c).toUpperCase())).size).toBe(cols.length)
 })
})
it('el resumen SPSS usa los nombres de pacientes y restringe el cambio a pares disponibles',()=>{
 const {zip,book}=exportStudy({patients:[],visits:[],records:[],scores:[]},'001')
 const contents=new TextDecoder().decode(zip)
 expect(contents).toContain('SELECT IF (em_paired_edss = 1).')
 for(const field of ['complete','paired_edss','pair_status','age','edss_v0','edss_vf','delta_edss']){
 expect(book.pacientes[0]).toContain(field)
 expect(contents).toContain('em_'+field)
 }
})
