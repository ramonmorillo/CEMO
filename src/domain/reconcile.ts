import type {DbResponse} from './saveGuard'
type Row=Record<string,any>
export interface Operation {table:string; id:string; body:Row; revision?:number; update:boolean}
export function operation(table:string,body:Row,old?:Row):Operation{
 return {table,id:old?.id??crypto.randomUUID(),body,revision:old?.revision,update:!!old}
}
function same(a:unknown,b:unknown):boolean{
 if(a===b)return true
 if(!a||!b||typeof a!=='object'||typeof b!=='object')return false
 return Object.keys(a).length===Object.keys(b).length&&Object.entries(a).every(([k,v])=>same(v,(b as Row)[k]))
}
export async function reconcile(op:Operation,read:()=>Promise<DbResponse<Row>>,write:()=>Promise<DbResponse<Row>>):Promise<DbResponse<Row>>{
 const found=await read()
 if(found.error)return {data:null,error:{message:'Network: no se pudo verificar el registro.'}}
 const row=found.data
 if(row?.id===op.id&&Object.entries(op.body).every(([k,v])=>same(v,row[k])))return found
 if(!row&&!op.update)return write()
 if(row?.id===op.id&&op.update&&op.revision!=null&&row.revision===op.revision)return write()
 if(row?.id===op.id&&op.update&&
   ((op.table==='visits'&&row.closed===false)||(op.table==='patients'&&row.withdrawn===null)))return write()
 return {data:null,error:{message:'No se pudo conciliar la versión del registro. Recarga para comprobar su estado.'}}
}
