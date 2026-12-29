const {Client}=require('pg'), assert=require('node:assert/strict')
const db=new Client({host:'127.0.0.1',port:55439,user:process.env.PGUSER||'agent',database:'postgres',password:process.env.PGPASSWORD})
const q=async sql=>(await db.query(sql)).rows
let n=0
async function eq(sql,x){const result=await q(sql);assert.deepEqual(Object.values(result[0])[0],x,sql);n++}
async function deny(sql,pattern=/permission denied|row-level security/){
 await q('savepoint test')
 try{await q(sql);throw Error('Aceptado indebidamente '+sql)}
 catch(e){if(!pattern.test(e.message))throw e;n++}
 finally{await q('rollback to test')}
}
const a='10000000-0000-4000-8000-000000000001',b=a.slice(0,-1)+'2',v=a.slice(0,-1)+'3'
const login=uid=>q("set local role authenticated; set local request.jwt.claim.sub='"+uid+"'")
async function run(){
 await db.connect()
 await q('begin')
 try{
 console.log(await q('show server_version'))
 await q(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;
 insert into auth.users values('${a}'),('${b}');`)
 const sql=require('node:fs').readFileSync('supabase/migrations/202612290001_cemo.sql','utf8')
 await deny(sql,/Destino no verificado/)
 await q("set local cemo.target='hnytylarjtcoakboomws'")
 await q(sql)
 await q(`insert into cemo_private.members values ('CEMO','${a}','001','ip',true),('CEMO','${b}','002','ip',true),('OTHER','${b}','001','ip',true)`)
 await eq("select count(*)::int from pg_class where relkind='r' and relrowsecurity and (relname like 'cemo_%' or relnamespace='cemo_private'::regnamespace)",8)
 const proposal=require('node:fs').readFileSync('supabase/proposals/review.sql','utf8')
 await q("set local cemo.target='otro'")
 await deny(proposal,/Destino no verificado/)
 await q("set local cemo.target='hnytylarjtcoakboomws'")
 await q(proposal)
 const review=(confirm=false)=>"select public.cemo_review('"+v+"',"+confirm+")"
 await eq("select relrowsecurity from pg_class where oid='cemo_private.visit_reviews'::regclass",true)
 await q('set local role anon')
 await deny(review())
 await deny('select public.cemo_evaluator_status()')
 await deny('select * from cemo_patients')
 await login(a)
 const patient=`insert into cemo_patients values('${a}','001',default,true,18,true,true,true,true,false,false,false,true,'2027-02-01','simulation',true,'2027-02-01',null)`
 for(const bad of [patient.replace(',18,',',17,'),patient.replace("true,'2027-02","false,'2027-02"),patient.replace('false,false,false','false,false,true'),patient.replace('true,18','false,18')])await deny(bad,/check constraint/)
 // Confirmar el comportamiento histórico antes de añadir la propuesta.
 await q('savepoint original_age')
 await q(patient)
 await q('rollback to original_age')
 await q('reset role')
 await q(require('node:fs').readFileSync('supabase/proposals/age.sql','utf8'))
 await login(a)
 await deny(patient)
 await q(patient.replace(',18,',',19,'))
 await eq("select age from cemo_patients",19)
 await eq('select seq from cemo_patients',1)
 await deny('delete from cemo_patients')
 await deny('select * from cemo_private.audit')
 const visit=(stage,date,id='gen_random_uuid()')=>`insert into cemo_visits values(${id},'001','${a}','${stage}','${date}','presencial',true,false)`
 await q(visit('V0','2027-02-01',"'"+v+"'"))
 for(const date of ['2028-01-03','2028-03-01'])await deny(visit('VF',date),/Fecha incompatible/)
 for(const date of ['2028-01-04','2028-02-29']){await q('savepoint vf');await q(visit('VF',date));n++;await q('rollback to vf')}
 await deny(visit('S1-4','2027-02-07'),/Fecha incompatible/)
 await q(visit('S1-4','2027-02-08'))
 // Contrato fijo de simulación, independiente de la generación de formularios.
 const contract=require('../tests/contract.json')
 const fields=require('../src/domain/fields.json')
 await q('savepoint coverage')
 for(const [stage,date] of Object.entries({S12:'2027-04-26',S24:'2027-07-19',S36:'2027-10-11',VF:'2028-02-01',EXTRA:'2027-02-12'})){
   await q(visit(stage,date))
 }
 const stages=await q("select id,stage from cemo_visits")
 assert.equal(stages.length,7)
 let allowed=0,blocked=0
 for(const {id,stage} of stages){
  const expected=Object.entries(contract).filter(([k])=>k==='*'||k.split(' ').includes(stage)).flatMap(([,codes])=>codes.split(' '))
  for(const f of fields){
   const value=f.type==='bool'?false:f.type==='texto'?'SIM':f.type.includes('/')?f.type.split('/')[0]:f.type==='año'?2020:1
   const sql="insert into cemo_records(center,visit,section,data) values('001','"+id+"','"+f.section+"','"+JSON.stringify({[f.code]:value})+"') returning data"
   if(expected.includes(f.code)){
    await q('savepoint fieldcheck')
    assert.deepEqual((await q(sql))[0].data,{[f.code]:value})
    await q('rollback to fieldcheck;release fieldcheck')
    allowed++;n++
   }else{
    await deny(sql,/no rows/)
    await q('release test')
    blocked++
   }
  }
 }
 assert.deepEqual([allowed,blocked],[192,256])
 console.log({allowed,blocked})
 await q('rollback to coverage')
 const record=`insert into cemo_records(center,visit,section,data) values('001','${v}','Exploración','{"WEIGHT":70}')`
 await deny(record.replace('70','-1'),/Valor inválido/)
 await deny(record.replace('WEIGHT','NHC'),/no rows/)
 await q(record)
 await q(`update cemo_records set data='{"WEIGHT":71}',revision=2`)
 await deny("update cemo_records set revision=2",/Conflicto/)
 const zero=Object.fromEntries(require('../src/domain/model.json').variables.map(x=>[x.code,'0']))
 const score=ans=>`insert into cemo_scores(center,visit,answers) values('001','${v}','${JSON.stringify(ans)}')`
 await deny(score({}),/Entradas incompatibles/)
 await deny(score({...zero,A02:'2'}),/Entradas incompatibles/)
 await deny(score({...zero,B02:null}),/no rows/)
 const ten={B01:'1',B02:'1',B03:'1',C06:'1'},sixteen={...ten,C04:'1',C03:'2'}
 for(const [changes,total,priority] of [[{...ten,B01:'0',C05:'1'},9,3],[ten,10,3],[{...ten,C05:'1'},11,2],[{...ten,D01:'1'},12,2],[sixteen,16,2],[{...sixteen,C05:'1'},17,2],[{...sixteen,D01:'1'},18,1],[{...sixteen,D02:'1'},19,1],...['1','2','3'].map(A01=>[{A01,C04:'1'},3,1])]){
 await q('savepoint scoring');await q(score({...zero,...changes}))
 await eq('select total from cemo_scores',total);await eq('select priority from cemo_scores',priority)
 await q('rollback to scoring')
 }
 await q(score(zero))
 await deny(review(true),/Revisión no autorizada/)
 await deny('select * from cemo_private.visit_reviews')
 await login(b)
 await deny(review(true),/Visita no disponible/)
 await deny(review(),/Visita no disponible/)
 for(const table of ['patients','visits','scores','records'])await eq('select count(*)::int from cemo_'+table,0)
 await eq("with u as(update cemo_records set revision=3 returning *) select count(*)::int from u",0)
 await deny(visit('S12','2027-04-26'))
 await q("reset role;update cemo_private.members set kind='evaluator' where center='001' and study='CEMO'")
 await login(a);await eq('select count(*)::int from cemo_patients',0)
 await eq('select public.cemo_evaluator_status()',true)
 await deny(review(),/Visita no disponible/)
 await q("reset role;update cemo_private.members set kind='coordinator' where center='001' and study='CEMO'")
 await login(a);await deny("update cemo_visits set closed=true where stage='V0'",/Cierre inválido/)
 await q("reset role;update cemo_private.members set kind='ip' where center='001' and study='CEMO'")
 await login(a)
 await q("update cemo_visits set closed=true where stage='V0'")
 await q('savepoint ip_review')
 await eq(review(true)+"->>'can_review'",'false')
 await eq(review()+"->>'reviewed_at' is not null",true)
 await q('rollback to ip_review')
 await q("reset role;update cemo_private.members set kind='coordinator' where center='001' and study='CEMO'")
 await login(a);await deny(review(true),/Revisión no autorizada/)
 await q("reset role;update cemo_private.members set kind='investigator' where center='001' and study='CEMO'")
 await login(a)
 await eq(review()+"->>'can_review'",'true')
 const receipt=(await q(review(true)))[0].cemo_review
 assert.ok(receipt.reviewed_at)
 assert.equal(receipt.can_review,false)
 assert.deepEqual((await q(review(true)))[0].cemo_review,receipt)
 await eq(review()+"->>'can_review'",'false')
 await q('reset role')
 await eq("select count(*)::int from cemo_private.visit_reviews",1)
 await eq("select count(*)::int from cemo_private.audit where entity='visit_reviews' and actor='"+a+"'",1)
 await q("update cemo_private.members set kind='ip' where center='001' and study='CEMO'")
 await login(a)
 await deny('update cemo_records set revision=3',/Visita cerrada/)
 await deny("update cemo_visits set closed=false where stage='V0'",/Cierre inválido/)
 await q("update cemo_patients set withdrawn='2027-03-01'")
 await deny(review(true),/Revisión no autorizada/)
 await deny(visit('S12','2027-04-26'),/Consentimiento retirado/)
 await q('reset role')
 await eq(`select count(*)::int from cemo_private.audit where actor='${a}' and entity='cemo_records' and before_row->'data'->>'WEIGHT'='70' and after_row->'data'->>'WEIGHT'='71'`,1)
 await q(require('node:fs').readFileSync('scripts/pause.sql','utf8'))
 await login(a);await eq('select count(*)::int from cemo_patients',0)
 await deny(review(),/Visita no disponible/)
 await eq('select public.cemo_evaluator_status()',false)
 await q('reset role');await eq('select count(*)::int from cemo_patients',1)
 await eq("select count(*)::int from cemo_private.members where study='OTHER' and active",1)
 console.log(n,'controles superados')
 }finally{await q('rollback');await db.end()}
}
run().catch(e=>{console.error(e.message.slice(0,200),e.where,e.position);process.exitCode=1})
