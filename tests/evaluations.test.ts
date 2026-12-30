import {it,expect} from 'vitest'
import {evaluation,sample,trialCsv} from '../src/domain/evaluations'
const p={id:'a',center:'001',age:40,enrolled:'2027-02-01'}
const a={id:'v',center:'001',patient:'a',stage:'V0',closed:true,happened:p.enrolled}
const b={...a,id:'f',stage:'VF',happened:'2028-02-01'}
const trial={'001/a/v':sample(11,3),'001/a/f':sample(11,4)}
it('exige dos evaluaciones completas y cierres separados',()=>{
 const x=evaluation(p,[a,b],trial)
 expect(x.eligible).toBe(true)
 expect(x.pair.difference).toBe(2.5)
 expect(evaluation(p,[a,{...b,closed:false}],trial).eligible).toBe(false)
 const y=evaluation(p,[a,b],{...trial,'001/a/f':sample(8,3)})
 expect(y.points[1].label).toBe('Incompleto')
 expect(trialCsv([{...y,id:'001-01'}])).toMatch(/;;$/)
})
it('no toma respuestas de otro centro ni muestra retiradas como válidas',()=>{
 expect(evaluation({...p,center:'002'},[a,b],trial).pair.paired).toBe(false)
 expect(evaluation({...p,withdrawn:true},[a,b],trial).pair.baseline).toBeNull()
})
it('mantiene las diferencias nulas y señala la ventana',()=>{
 const x=evaluation(p,[a,b],{...trial,'001/a/f':sample(11,3)})
 expect(trialCsv([{...x,id:'001-01'}])).toMatch(/;0;0$/)
 expect(evaluation(p,[a,{...b,happened:'2028-05-01'}],trial).eligible).toBe(false)
})
