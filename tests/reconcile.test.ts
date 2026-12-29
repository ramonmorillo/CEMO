import {it,expect,vi} from 'vitest'
import {reconcile} from '../src/domain/reconcile'
const op={id:'r',table:'records',body:{data:{SEX:'M',NAIVE:false}},update:false}
const row={id:'r',data:{NAIVE:false,SEX:'M'},revision:1}
const read=(data:typeof row|null)=>async()=>({data,error:null})
it('recupera un alta ya aplicada sin repetirla aunque cambie el orden JSON',async()=>{
 const write=vi.fn()
 expect((await reconcile(op,read(row),write)).data).toEqual(row)
 expect(write).not.toHaveBeenCalled()
})
it('solo vuelve a insertar si se confirma ausencia',async()=>{
 const write=vi.fn(read(row))
 await reconcile(op,read(null),write)
 expect(write).toHaveBeenCalledOnce()
})
it('no escribe con lectura fallida',async()=>{
 const write=vi.fn()
 await reconcile(op,async()=>({data:null,error:{message:'offline'}}),write)
 expect(write).not.toHaveBeenCalled()
})
it('no pisa una edición concurrente',async()=>{
 const write=vi.fn()
 const result=await reconcile({...op,update:true,revision:1,body:{revision:2,data:{SEX:'F'}}},read({...row,revision:2}),write)
 expect(result.error).toBeTruthy()
 expect(write).not.toHaveBeenCalled()
})
it('reintenta la revisión original si sigue vigente',async()=>{
 const write=vi.fn(read(row))
 await reconcile({...op,update:true,revision:1,body:{revision:2,data:{SEX:'F'}}},read(row),write)
 expect(write).toHaveBeenCalledOnce()
})
