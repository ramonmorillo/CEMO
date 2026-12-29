import {it,expect} from 'vitest'
import {agenda} from '../src/domain/agenda'
import {followup} from '../src/domain/followup'
import {journey} from '../src/domain/journey'
const pt={id:'p',center:'001',seq:7,enrolled:'2027-02-01'}
const v={id:'v',center:'001',patient:'p',stage:'V0',closed:true,happened:pt.enrolled}
function view(today:string,visits=[v],patient=pt){
 return agenda([{pt:patient,detail:journey(patient,visits,[],[]),...followup(patient,visits,[],[],today)}],'001',today)
}
it('una visita antigua ausente no oculta la final',()=>{
 const rows=view('2028-02-12')
 expect(rows.filter(t=>t.category==='En plazo').map(x=>x.stage)).toEqual(['VF'])
 expect(rows.filter(t=>t.category==='Fuera de ventana').map(x=>x.stage)).toEqual(['S1-4'])
 expect(rows.filter(t=>t.category==='Referencias')).toHaveLength(3)
})
it('solo basal antes de registrar la primera visita',()=>expect(view('2028-02-12',[])).toHaveLength(1))
it('excluye retiradas y otros centros',()=>{
 const retired={...pt,withdrawn:'2027-02-12'}
 expect(view('2028-02-12',[v],retired)).toEqual([])
 expect(view('2028-02-12',[],{...pt,center:'002'})).toEqual([])
})
it('separa consulta de edición',()=>{
 expect(view('2027-02-01').find(x=>x.visit)?.category).toBe('Solo lectura')
 expect(view('2027-02-01',[{...v,closed:false}]).find(x=>x.visit)?.category).toBe('Abiertas')
})
it('respeta ambos extremos de ventana y fechas futuras',()=>{
 for(const [date,status] of [['2028-01-03','Próximas'],['2028-01-04','En plazo'],['2028-02-29','En plazo'],['2028-03-01','Fuera de ventana']])
 expect(view(date).find(x=>x.stage==='VF')?.category).toBe(status)
})
it('el panel da visibilidad a la ventana final aunque falten referencias previas',()=>{
 expect(followup(pt,[v],[],[],'2028-02-12').next?.stage).toBe('VF')
})
it('sin basal no salta a la visita final',()=>{
 expect(followup(pt,[],[],[],'2028-02-12').next?.stage).toBe('V0')
})
