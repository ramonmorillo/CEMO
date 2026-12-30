type Visit={ [key:string]:any }
export function calendar(start:string){
 const d=new Date(start+'T12:00Z')
 const date=(n:number)=>new Date(+d+n*86400000).toISOString().slice(0,10)
 const row=(stage:string,target:string,min=start,max?:string)=>({stage,target,min,max})
 const first=[row('V0',start,start,start),row('S1-4',date(7),date(7),date(28)),
 ...[12,24,36].map(n=>row('S'+n,date(n*7)))]
 d.setUTCFullYear(d.getUTCFullYear()+1)
 return [...first,row('VF',date(0),date(-28),date(28))]
}
export function localDay(){
 const now=new Date()
 return new Date(+now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
export function followup(p:Visit,all:Visit[],scores:Visit[],records:Visit[],today:string){
 const visits=all.filter(v=>v.patient===p.id&&v.center===p.center)
 const plan=calendar(p.enrolled).map(item=>{
   const visit=visits.find(v=>v.stage===item.stage)
   const due=today>=(item.max?item.min:item.target)
   const pending=!p.withdrawn&&!p.exit_type&&!p.sealed&&!visit&&due
   const status=visit?(visit.closed?'Cerrada':p.withdrawn||p.exit_type||p.sealed?'Bloqueada':'Abierta'):
     p.withdrawn?'Retirada':p.exit_type?p.exit_type:!due?'Prevista':item.max&&today>item.max?'Fuera de ventana':item.max?'En plazo':'Fecha de referencia alcanzada'
   return {...item,visit,pending,status}
 })
 const history=visits.flatMap(v=>scores.filter(s=>s.visit===v.id&&s.center===v.center).map(s=>({v,s})))
   .sort((a,b)=>b.v.happened.localeCompare(a.v.happened))
 const latest=history.filter(h=>h.v.happened===history[0].v.happened)
 const priority=new Set(latest.map(h=>h.s.priority)).size>1?'Revisar prioridades del mismo día':latest.length?'P'+latest[0].s.priority:'Sin prioridad'
 const missing=visits.filter(v=>!history.some(h=>h.v.id===v.id)&&
   (['V0','VF'].includes(v.stage)||records.some(r=>r.center===p.center&&r.visit===v.id&&r.data.DMT_CHANGE===true)))
 return {plan,history,priority,missing,next:!plan[0].visit?plan[0]:plan.find(x=>x.pending&&x.max&&today<=x.max)??plan.find(x=>!x.visit),open:visits.filter(v=>!v.closed).length}
}
export function indicators(x:Record<string,unknown>){
 const w=Number(x.WEIGHT),h=Number(x.HEIGHT)
 const n=x.DISP_COLLECTED,d=x.DISP_EXPECTED
 return {bmi:w>0&&h>0?w/(h/100)**2:null,
 ratio:n!=null&&n!==''&&Number(d)>0?Number(n)*100/Number(d):null}
}
