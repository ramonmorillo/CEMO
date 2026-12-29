import {it,expect} from 'vitest'
import {calendar,followup,indicators} from '../src/domain/followup'
import {labels} from '../src/domain/labels'
import fields from '../src/domain/fields.json'
const center='001',p={center,id:'p',enrolled:'2027-02-01'}
const v={center,id:'a',patient:'p',stage:'V0',happened:p.enrolled,closed:true}
const extra={...v,id:'b',stage:'EXTRA'}
const score={center,visit:'a',priority:2}
it('cada variable tiene su propia etiqueta',()=>{
 expect(Object.keys(labels).sort()).toEqual(fields.map(f=>f.code).sort())
})
it('no anticipa la visita final ni impone ventanas intermedias',()=>{
 const x=followup(p,[v],[score],[],'2027-02-07')
 expect(x.plan.some(t=>t.pending)).toBe(false)
 expect(calendar(p.enrolled)[2]).toMatchObject({target:'2027-04-26',min:p.enrolled,max:undefined})
})
it.each([['2028-01-03','Prevista'],['2028-01-04','En plazo'],['2028-02-29','En plazo'],['2028-03-01','Fuera de ventana']])('final %s',(today,status)=>{
 expect(followup(p,[v],[score],[],today).plan[5].status).toBe(status)
})
it('retirada sin avisos de visitas futuras',()=>{
 expect(followup({...p,withdrawn:'2027-02-10'},[v],[],[],'2028-06-01').plan.some(t=>t.pending)).toBe(false)
})
it('cambio de tratamiento con evaluación basal independiente',()=>{
 const x=followup(p,[v,extra],[score],[{center,visit:'b',data:{DMT_CHANGE:true}}],p.enrolled)
 expect(x.missing).toEqual([extra])
 expect(x.priority).toBe('P2')
})
it('sin precedencia arbitraria entre prioridades simultáneas',()=>{
 const x=followup(p,[v,extra],[score,{center,visit:'b',priority:1}],[],p.enrolled)
 expect(x.priority).toMatch(/Revisar/)
})
it('excluye otro centro y conserva el último resultado en orden temporal',()=>{
 const x=followup(p,[{...extra,happened:'2027-03-02'},v],[score,{center,visit:'b',priority:3},{center:'002',visit:'b',priority:1}],[],p.enrolled)
 expect(x.priority).toBe('P3')
})
it('IMC, cero, ausencia y denominador nulo',()=>{
 expect(indicators({WEIGHT:81,HEIGHT:180}).bmi).toBeCloseTo(25)
 expect(indicators({DISP_COLLECTED:0,DISP_EXPECTED:4}).ratio).toBe(0)
 expect(indicators({DISP_EXPECTED:4}).ratio).toBeNull()
 expect(indicators({DISP_COLLECTED:2,DISP_EXPECTED:0}).ratio).toBeNull()
})
