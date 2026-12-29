import definition from './model.json'
import forms from './forms.json'
import fields from './fields.json'
import {computeCmo,type CmoModelDefinition} from './cmoEngine'
export const model=definition as CmoModelDefinition
export const clinicalForm=(visit: Exclude<keyof typeof forms,'disabled'>)=>fields.filter(f=>forms[visit].includes(f.code))
export const adultForm=model.variables.map(v=>v.code==='A02'?{...v,options:v.options.slice(0,2)}:v)
export function stratify(age:number,answers:Record<string,string>){
 if(!Number.isInteger(age)||age<18||answers.A02!=null&&answers.A02!==String(Number(age>65))) throw Error('Edad incompatible')
 return computeCmo(model,answers)
}
