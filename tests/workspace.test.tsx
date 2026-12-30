import {it,expect} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {coverage,groupsOf,catalogue,drugCode} from '../src/domain/workspace'
import {clinicalForm} from '../src/domain/forms'
import {pharmacyRow} from '../src/domain/dossier'
import {Trends} from '../src/components/Trends'
it.each(['V0','S1-4','S12','S24','S36','VF','EXTRA'] as const)('conserva los campos de %s una vez',stage=>{
 const fields=clinicalForm(stage)
 const actual=Array.from(new Set(fields.map(f=>f.section))).flatMap(section=>groupsOf(fields.filter(f=>f.section===section),section).flatMap(([,items])=>items.map(f=>f.code)))
 expect(actual.sort()).toEqual(fields.map(f=>f.code).sort())
 expect(new Set(actual).size).toBe(actual.length)
})
it('cuenta respuestas negativas y ceros sin incluir vacíos',()=>{
 expect(coverage(['a','b','c','d','e'].map(code=>({code})),{a:false,b:0,c:' ',d:null})).toBe(2)
})
it('mantiene códigos locales unívocos y admite escritura manual sin clasificar por coincidencias parciales',()=>{
 expect(new Set(catalogue.map(x=>x.id)).size).toBe(13)
 for(const x of catalogue)expect(pharmacyRow({product:drugCode(x.name.toUpperCase()),data:{}}).product).toBe(x.id)
 expect(drugCode('otro medicamento')).toBeUndefined()
 expect(drugCode('interrupción de '+catalogue[0].name)).toBeUndefined()
})
it('distingue EDSS cero de una medición ausente',()=>{
 const rows=[0,null].map((edss,i)=>({v:{stage:'V0',id:i,happened:'2027-02-01'},score:undefined,edss,ratio:null,actions:0,issues:[]}))
 const html=renderToStaticMarkup(<Trends rows={rows} open={()=>{}}/>)
 expect(html).toContain('<b>0</b>')
 expect(html).toContain('<b>—</b>')
})
