import {it,expect} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {CmoPlan,Dimensions} from '../src/components/CmoPlan'
const plan=(priority?:number,locked=false)=>renderToStaticMarkup(<CmoPlan stage="S24" records={[{section:'Medicación',data:{DMT_CHANGE:true}}]} score={priority?{priority,total:15}:undefined} locked={locked} pending={['Revisar']} toggle={()=>{}} select={()=>{}}/>)
it.each([1,2,3])('acumula solo los niveles previstos para P%i',p=>{
 const html=plan(p)
 expect(html.match(/class="level"/g)).toHaveLength(4-p)
 expect(html).toContain('P3 · Seguimiento')
 expect(html).toContain('0 actuaciones registradas')
})
it('avisa de cambio sin inferir prioridad y respeta el cierre',()=>{
 expect(plan()).toContain('Reestratificación pendiente')
 expect(plan()).not.toContain('class="level"')
 expect(plan(1,true)).not.toContain('Marcar pendiente')
})
it('no presenta como cero una dimensión incompleta',()=>{
 const html=renderToStaticMarkup(<Dimensions answers={{A02:'0'}}/>)
 expect(html.match(/Incompleto/g)).toHaveLength(4)
 expect(html).not.toContain('0 pt')
})
