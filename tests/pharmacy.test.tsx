import {it,expect} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {Pharmacy} from '../src/components/Pharmacy'
import {journey} from '../src/domain/journey'
const p={id:'a',center:'001'}
const v={id:'v',patient:'a',center:'001',stage:'V0',closed:false,happened:'2027-02-01'}
const r={id:'r',center:'001',visit:'v',section:'Medicación',data:{DRUG:'Ejemplo',CLASS:'previo',DMT_CHANGE:true}}
function html(withdrawn:boolean){
 const records=[r,{...r,center:'002',data:{DRUG:'Fuera de centro'}},{...r,visit:'otra',data:{DRUG:'Otra visita'}}]
 const {rows}=journey(p,[v],records,[])
 return renderToStaticMarkup(<Pharmacy rows={rows} records={records} withdrawn={withdrawn} open={()=>{}}/>)
}
it('asocia medicación con centro y visita y señala cambios sin valoración',()=>{
 expect(html(false)).toContain('Ejemplo')
 expect(html(false)).not.toMatch(/Fuera de centro|Otra visita/)
 expect(html(false)).toContain('Revisar motivo')
 expect(html(false)).toContain('Revisar estratificación')
})
it('presenta solo consulta tras una retirada',()=>{
 expect(html(true)).toContain('Consultar medicación')
 expect(html(true)).not.toContain('Abrir medicación')
})
it('no imputa dispensaciones y mantiene porcentajes que requieren revisión',()=>{
 function ratio(n:number|null,d:number){
 return journey(p,[v],[{...r,section:'Adherencia',data:{DISP_COLLECTED:n,DISP_EXPECTED:d}}],[]).rows[0].ratio
 }
 expect(ratio(null,3)).toBeNull()
 expect(ratio(0,0)).toBeNull()
 expect(ratio(0,4)).toBe(0)
 expect(ratio(5,4)).toBe(125)
})
