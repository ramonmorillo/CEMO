import {it,expect} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {Panel} from '../src/Portal'
const patients=[{center:'001',id:'a',enrolled:'2027-01-01',age:33},{center:'002',id:'b',enrolled:'2027-01-02',age:50}]
const visits=['V0','VF'].map((stage,i)=>({center:'001',patient:'a',stage,id:stage,happened:['2027-01-01','2028-01-01'][i]}))
const scores=visits.map((v,i)=>({visit:v.id,center:v.center,priority:i+1}))
function panel(scope:string){
 return renderToStaticMarkup(<Panel scope={scope} data={{patients,visits,scores,records:[]}} today="2028-01-02" show={()=>{}}/>)
}
it('limita el panel al centro y conserva los denominadores',()=>{
 expect(panel('')).toContain('Pares comparables · 1 de 2')
 expect(panel('002')).toContain('Pares comparables · 0 de 1')
 expect(panel('002')).not.toContain('Mediana 33')
})
it('no imputa ausencias en un centro vacío',()=>{
 expect(panel('003')).toContain('Sin edades')
 expect(panel('003')).not.toMatch(/NaN|Infinity|0 %/)
})
