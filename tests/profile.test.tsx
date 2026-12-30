import {it,expect} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {Profile} from '../src/components/Profile'
import {journey} from '../src/domain/journey'
import {followup} from '../src/domain/followup'
const pt={id:'a',center:'001',enrolled:'2027-01-01'}
const visits=[{id:'v',center:'001',patient:'a',stage:'V0',closed:false,happened:pt.enrolled}]
const records=[
 {center:'002',visit:'v',section:'Exploración',data:{MS_TYPE:'EMSP'}},
 {center:'001',visit:'v',section:'Exploración',data:{MS_TYPE:'EMRR',EDSS:0,FATIGUE:false}},
 {center:'001',visit:'v',section:'Actividad previa',data:{RELAPSES_PRE:0}}]
function render(withdrawn=false){
 const p={...pt,withdrawn}
 return renderToStaticMarkup(<Profile pt={p} records={records} detail={journey(p,visits,records,[])} {...followup(p,visits,[],records,'2027-01-10')} open={()=>{}}/>)
}
it('diferencia ausencia, cero y respuesta negativa sin mezclar centros',()=>{
 const html=render()
 expect(html).toContain('EMRR')
 expect(html).not.toContain('EMSP')
 expect(html).toContain('Brotes del año previo · <b>0</b>')
 expect(html).toContain('Brotes en seguimiento · <b>—</b>')
 expect(html).toContain('Fatiga</span><b>No</b>')
})
it('refleja el bloqueo tras una retirada',()=>{
 expect(render(true)).toContain('Bloqueada')
 expect(render(true)).not.toContain('En seguimiento')
})
