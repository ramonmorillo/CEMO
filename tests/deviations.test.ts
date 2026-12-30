import {it,expect} from 'vitest'
import {eventRows,resolve,unresolved,outcomes} from '../src/domain/deviations'
import {ready} from '../src/domain/dossier'
const d={id:'1',visit:'v',note:'Detalle reservado',kind:'Calendario',detected:'2028-01-01',owner:'Coordinación'}
const p={id:'a',center:'001',exit_type:'Abandono',deviations:[d]}
it('bloquea el cierre hasta resolver y preserva el estado anterior',()=>{
 expect(ready(p,[])).toBe(false)
 const next={...p,deviations:resolve(p.deviations,'1','2028-01-02',outcomes[0],'2028-01-02')}
 expect(unresolved(p)).toHaveLength(1)
 expect(ready(next,[])).toBe(true)
 expect(()=>resolve(next.deviations,'1','2028-01-02',outcomes[1],'2028-01-02')).toThrow()
})
it.each(['2027-12-31','2028-01-05'])('rechaza resolución con fecha incompatible %s',date=>{
 expect(()=>resolve([d],'1',date,outcomes[0],'2028-01-02')).toThrow()
})
it('excluye el detalle libre de la fila analítica',()=>{
 const rows=eventRows(p,'001-01')
 expect(rows[0]).toMatchObject({subject:'001-01',status:'Abierta',visit:'v'})
 expect(JSON.stringify(rows)).not.toContain('reservado')
})
