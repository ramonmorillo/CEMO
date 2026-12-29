import {readFileSync,writeFileSync} from 'node:fs'
const s=JSON.parse(readFileSync('src/domain/spec.json','utf8'))
const blocks=s.blocks.map(([label,max],i)=>({code:'ABCD'[i],label,max}))
const variables=Object.entries(s.items).map(([code,[label,raw,scores]])=>{
 const binary=typeof raw==='number'
 const options=(binary?'No|Sí':raw).split('|').map((label,i)=>({
   label,value:String(i),points:binary?i*raw:Number(scores[i]),
   ...(code==='A01'&&i?{forcePriority:1}:{})
 }))
 return {code,label,block:code[0],group:code[0],options}
})
const model={version:s.version,maxScore:52,thresholds:{priority1Min:18,priority2Min:11},blocks,variables}
const fields=s.groups.flatMap(([section,page,visits,fields])=>Object.entries(fields).map(([code,type])=>({section,page,visits,code,type,required:false})))
const forms={...Object.fromEntries(['V0','S1-4','S12','S24','S36','VF','EXTRA'].map(v=>[v,fields.filter(f=>f.visits==='*'||f.visits.split(' ').includes(v)).map(f=>f.code)])),disabled:s.disabled}
for(const [name,x] of Object.entries({model,fields,forms})) writeFileSync('src/domain/'+name+'.json',JSON.stringify(x,null,2)+'\n')
const sql=readFileSync('scripts/schema.sql','utf8').replace('@model',JSON.stringify(model)).replace('@fields',JSON.stringify(fields))
writeFileSync('supabase/migrations/202612290001_cemo.sql',sql)
