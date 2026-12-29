import {it,expect} from 'vitest'
import {createSaveGuard} from '../src/domain/saveGuard'
it('rechaza un segundo envío mientras el primero sigue pendiente',async()=>{
 const save=createSaveGuard()
 const first=save(async()=>({data:1,error:null}))
 expect(await save(async()=>({data:2,error:null}))).toEqual({kind:'busy'})
 expect(await first).toEqual({kind:'saved',data:1})
})
it('distingue la ausencia de respuesta de un rechazo confirmado',async()=>{
 const save=createSaveGuard()
 const result=await save(async()=>{throw Error('timeout')})
 expect(result.kind).toBe('network_error')
 expect(JSON.stringify(result)).not.toContain('NO se han guardado')
 expect((await save(async()=>({data:null,error:null}))).kind).toBe('rejected')
})
