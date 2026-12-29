import {it,expect} from 'vitest'
import {model,adultForm,clinicalForm,stratify} from '../src/domain/forms'
import {validateDefinition} from '../src/domain/cmoEngine'
import {prepare} from '../scripts/target.mjs'
const zero=Object.fromEntries(model.variables.map(v=>[v.code,'0']))
const ten={B01:'1',B02:'1',B03:'1',C06:'1'},sixteen={...ten,C04:'1',C03:'2'}
it('modelo y opciones excluyentes',()=>{
 expect(validateDefinition(model)).toEqual([])
 expect(adultForm.find(v=>v.code==='A02')?.options.length).toBe(2)
 expect(model.variables.length).toBe(26)
})
for(const [input,total,priority] of [
 [{...ten,B01:'0',C05:'1'},9,3],[ten,10,3],[{...ten,C05:'1'},11,2],[{...ten,D01:'1'},12,2],
 [sixteen,16,2],[{...sixteen,C05:'1'},17,2],[{...sixteen,D01:'1'},18,1],[{...sixteen,D02:'1'},19,1]
] as const)it('corte '+total,()=>expect(stratify(18,{...zero,...input})).toMatchObject({totalScore:total,priority}))
for(const A01 of ['1','2','3'])it('automática '+A01,()=>expect(stratify(35,{...zero,A01,C04:'1'})).toMatchObject({totalScore:3,priority:1}))
it('ausencias y edad',()=>{
 expect(stratify(45,{}).priority).toBeNull()
 expect(()=>stratify(17,zero)).toThrow()
 expect(()=>stratify(45,{...zero,A02:'2'})).toThrow()
 expect(stratify(66,{...zero,A02:'1'}).totalScore).toBe(1)
})
it('adherencia',()=>expect(['V0','S1-4','S12','S24','S36','VF'].filter(v=>clinicalForm(v as 'V0').some(f=>f.code==='DISP_EXPECTED'))).toEqual(['V0','S24','VF']))
it('rechaza destino distinto',()=>expect(()=>prepare({name:'multiCMO',id:'otro'},'')).toThrow())
