import {it,expect} from 'vitest'
import {searchLocal,references,eventError,timeline} from '../src/domain/treatment'
import {catalogue} from '../src/domain/workspace'
it('conserva los códigos previos y diferencia referencias de principios activos',()=>{
 expect(catalogue[12].name).toBe('fampridina')
 expect(searchLocal('REBIF')).toEqual(searchLocal('Avonex'))
 expect(searchLocal('interferon beta-1b')[0].name).toBe('interferón beta-1b')
 expect(new Set(references.map(x=>x.id))).toEqual(new Set(catalogue.map(x=>x.id)))
 expect(references.every(x=>new URL(x.url).hostname==='cima.aemps.es')).toBe(true)
})
it('admite información ausente y evita eventos parciales o posteriores',()=>{
 const day='2027-02-01'
 expect(eventError({},day)).toBe('')
 expect(eventError({event:'Inicio'},day)).toBeTruthy()
 expect(eventError({event_day:day},day)).toBeTruthy()
 expect(eventError({event:'Inicio',event_day:'2027-02-02'},day)).toBeTruthy()
 expect(eventError({event:'Inicio',event_day:day},day)).toBe('')
})
it('ordena eventos del ámbito recibido sin mezclar centros',()=>{
 const r={section:'Medicación',center:'001',visit:'v',event:'Inicio',event_day:'2027-01-02'}
 const a={...r,event_day:'2027-01-01'}
 expect(timeline([r,a,{...r,center:'002'},{...r,visit:'z'}],[{id:'v',center:'001'}]).map(x=>x.r)).toEqual([a,r])
})
