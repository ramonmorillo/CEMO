-- Se instala en una transacción por el ejecutor. Nunca ejecutar directamente.
do $$begin
 if current_setting('cemo.target',true) is distinct from 'hnytylarjtcoakboomws'
 or current_setting('server_version_num')::int/10000<>17 then raise exception 'Destino no verificado'; end if;
end$$;
create schema cemo_private;
revoke all on schema cemo_private from public,anon,authenticated;
create table public.cemo_study(
 mode text primary key check(mode='validation'), sponsor text not null, target int not null,
 recruitment_start date not null, recruitment_end date not null, version text not null);
insert into public.cemo_study values('validation','FISEVI',136,'2027-02-01','2027-04-30','EM-validation-1');
create table public.cemo_centers(center text primary key check(center~'^[0-9]{3}$'), label text not null);
insert into public.cemo_centers values('001','Hospital Universitario de Valme'),('002','Hospital General Universitario Reina Sofía de Murcia');
create table cemo_private.members(
 study text not null, uid uuid references auth.users,center text references public.cemo_centers,
 kind text not null check(kind in ('ip','investigator','coordinator','evaluator')),active boolean not null default true,
 primary key(study,uid,center));
create unique index single_ip on cemo_private.members(study,center) where kind='ip' and active;
create function cemo_private.access(c text) returns text language sql stable security definer set search_path='' as $$
 select kind from cemo_private.members where study='CEMO' and uid=auth.uid() and center=c and active
$$;
create table public.cemo_patients(
 id uuid primary key default gen_random_uuid(),center text not null references public.cemo_centers,
 seq int not null check(seq between 1 and 99),unique(center,seq),unique(center,id),
 fictional boolean not null check(fictional),age int not null check(age>=18),
 confirmed boolean not null check(confirmed),followed boolean not null check(followed),
 hospital_dmt boolean not null check(hospital_dmt),capable boolean not null check(capable),
 questionnaire_impossible_with_support boolean not null check(not questionnaire_impossible_with_support),
 visits_impossible boolean not null check(not visits_impossible),interference boolean not null check(not interference),
 consent boolean not null check(consent),signed_on date not null,ci_version text not null check(trim(ci_version)<>''),
 future_use boolean not null,enrolled date not null check(enrolled>=signed_on and enrolled between date '2027-02-01' and date '2027-04-30'),
 withdrawn date check(withdrawn>=enrolled));
create table public.cemo_visits(
 id uuid primary key default gen_random_uuid(),center text not null,patient uuid not null,
 foreign key(center,patient) references public.cemo_patients(center,id),unique(center,id),
 stage text not null check(stage in ('V0','S1-4','S12','S24','S36','VF','EXTRA')),
 happened date not null,channel text not null check(channel in ('presencial','teléfono','vídeo')),
 scheduled boolean not null,closed boolean not null default false);
create unique index one_stage on public.cemo_visits(patient,stage) where stage<>'EXTRA';
create table public.cemo_records(
 id uuid primary key default gen_random_uuid(),center text not null,visit uuid not null,
 foreign key(center,visit) references public.cemo_visits(center,id),
 section text not null, data jsonb not null check(jsonb_typeof(data)='object' and data<>'{}'::jsonb),
 revision int not null default 1);
create unique index single_section on public.cemo_records(visit,section) where section not in ('Medicación','Seguridad','Actuación','Recursos');
create table public.cemo_scores(
 id uuid primary key default gen_random_uuid(),center text not null,visit uuid not null unique,
 foreign key(center,visit) references public.cemo_visits(center,id),
 answers jsonb not null,version text not null,total int not null,priority int not null,automatic boolean not null);
create table cemo_private.audit(
 id bigint generated always as identity primary key,actor uuid,at_time timestamptz not null default clock_timestamp(),
 entity text not null,op text not null,before_row jsonb,after_row jsonb);
create function cemo_private.log_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into cemo_private.audit(actor,entity,op,before_row,after_row)
 values(auth.uid(),tg_table_name,tg_op,to_jsonb(old),to_jsonb(new)); return new;
end$$;
create function cemo_private.check_row() returns trigger language plpgsql security definer set search_path='' as $$
declare
 p public.cemo_patients; v public.cemo_visits; m constant jsonb:=$model${"version":"EM-validation-1","maxScore":52,"thresholds":{"priority1Min":18,"priority2Min":11},"blocks":[{"code":"A","label":"Demografía","max":6},{"code":"B","label":"Clínica","max":22},{"code":"C","label":"Tratamiento","max":17},{"code":"D","label":"Entorno","max":7}],"variables":[{"code":"A01","label":"Situación gestacional","block":"A","group":"A","options":[{"label":"ninguna","value":"0","points":0},{"label":"embarazo","value":"1","points":0,"forcePriority":1},{"label":"lactancia","value":"2","points":0,"forcePriority":1},{"label":"deseo en próximo año","value":"3","points":0,"forcePriority":1}]},{"code":"A02","label":"Edad actual","block":"A","group":"A","options":[{"label":"16–65","value":"0","points":0},{"label":"mayor de 65","value":"1","points":1},{"label":"menor de 16","value":"2","points":3}]},{"code":"A03","label":"Edad de debut","block":"A","group":"A","options":[{"label":"20–40","value":"0","points":0},{"label":"menor de 20","value":"1","points":1},{"label":"mayor de 40","value":"2","points":1}]},{"code":"A04","label":"Varón","block":"A","group":"A","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":1}]},{"code":"A05","label":"Etnia no caucásica","block":"A","group":"A","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":1}]},{"code":"B01","label":"Forma progresiva","block":"B","group":"B","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":2}]},{"code":"B02","label":"Evolución superior a 20 años","block":"B","group":"B","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":2}]},{"code":"B03","label":"Demora de tratamiento superior a dos años desde síntomas","block":"B","group":"B","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":2}]},{"code":"B04","label":"Brotes o nuevas lesiones en el último año","block":"B","group":"B","options":[{"label":"ninguno","value":"0","points":0},{"label":"uno","value":"1","points":1},{"label":"dos","value":"2","points":2},{"label":"más de dos","value":"3","points":3}]},{"code":"B05","label":"Aumento EDSS de al menos un punto en el último año","block":"B","group":"B","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":2}]},{"code":"B06","label":"Empeoramiento cognitivo documentado anual","block":"B","group":"B","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":2}]},{"code":"B07","label":"Comorbilidad neurológica o psiquiátrica","block":"B","group":"B","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":1}]},{"code":"B08","label":"Otra comorbilidad del modelo","block":"B","group":"B","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":1}]},{"code":"B09","label":"Enfermedad oncohematológica activa","block":"B","group":"B","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":2}]},{"code":"B10","label":"Dos o más comorbilidades","block":"B","group":"B","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":2}]},{"code":"B11","label":"Empeoramiento de esfínteres, espasticidad o fatiga","block":"B","group":"B","options":[{"label":"ninguno","value":"0","points":0},{"label":"uno","value":"1","points":1},{"label":"dos","value":"2","points":2},{"label":"tres","value":"3","points":3}]},{"code":"C01","label":"Huella inmunológica previa","block":"C","group":"C","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":1}]},{"code":"C02","label":"Inmunosupresión actual","block":"C","group":"C","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":2}]},{"code":"C03","label":"Efectos adversos","block":"C","group":"C","options":[{"label":"ninguno","value":"0","points":0},{"label":"leves o moderados","value":"1","points":1},{"label":"graves","value":"2","points":3}]},{"code":"C04","label":"Sospecha de adherencia subóptima","block":"C","group":"C","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":3}]},{"code":"C05","label":"Más de cinco medicamentos crónicos","block":"C","group":"C","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":1}]},{"code":"C06","label":"Medicamento de alto riesgo ISMP","block":"C","group":"C","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":4}]},{"code":"C07","label":"Cambio en el último año","block":"C","group":"C","options":[{"label":"ninguno","value":"0","points":0},{"label":"preferencia o tolerancia","value":"1","points":1},{"label":"ineficacia o seguridad","value":"2","points":3}]},{"code":"D01","label":"Tabaquismo activo","block":"D","group":"D","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":2}]},{"code":"D02","label":"Condiciones socioeconómicas desfavorables","block":"D","group":"D","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":3}]},{"code":"D03","label":"Dificultades de comprensión de pautas","block":"D","group":"D","options":[{"label":"No","value":"0","points":0},{"label":"Sí","value":"1","points":2}]}]}$model$model$;
 f constant jsonb:=$fields$[{"section":"Cohorte","page":16,"visits":"V0","code":"SEX","type":"M/F/desconocido","required":false},{"section":"Cohorte","page":16,"visits":"V0","code":"EDUCATION","type":"sin estudios/primaria/secundaria/superior","required":false},{"section":"Cohorte","page":16,"visits":"V0","code":"OCCUPATION","type":"texto","required":false},{"section":"Cohorte","page":16,"visits":"V0","code":"FAMILY_SUPPORT","type":"bool","required":false},{"section":"Cohorte","page":16,"visits":"V0","code":"SMOKING","type":"actual/ex/nunca","required":false},{"section":"Cohorte","page":16,"visits":"V0","code":"CIG_DAY","type":"int","required":false},{"section":"Cohorte","page":16,"visits":"V0","code":"SMOKE_YEARS","type":"años","required":false},{"section":"Cohorte","page":16,"visits":"V0","code":"QUIT_YEARS","type":"años","required":false},{"section":"Cohorte","page":16,"visits":"V0","code":"DX_YEAR","type":"año","required":false},{"section":"Cohorte","page":16,"visits":"V0","code":"NAIVE","type":"bool","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"WEIGHT","type":"kg","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"HEIGHT","type":"cm","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"MS_TYPE","type":"EMRR/EMSP/EMPP","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"MS_DURATION","type":"años","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"PROGRESSION","type":"bool","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"EDSS","type":"num","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"FATIGUE","type":"bool","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"SPASTICITY","type":"bool","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"NEURO_PAIN","type":"bool","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"URINARY","type":"bool","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"BOWEL","type":"bool","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"BALANCE","type":"bool","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"COGNITION","type":"bool","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"MOOD","type":"bool","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"GAIT","type":"bool","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"FATIGUE_SCALE","type":"texto","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"FATIGUE_SCORE","type":"decimal","required":false},{"section":"Exploración","page":16,"visits":"V0 VF","code":"SPAST_IMPACT","type":"texto","required":false},{"section":"Actividad previa","page":16,"visits":"V0","code":"RELAPSES_PRE","type":"int","required":false},{"section":"Evolución","page":17,"visits":"VF","code":"RELAPSES_FU","type":"int","required":false},{"section":"Entorno","page":17,"visits":"V0","code":"BASIC_AUTONOMY","type":"texto","required":false},{"section":"Entorno","page":17,"visits":"V0","code":"INSTR_AUTONOMY","type":"texto","required":false},{"section":"Entorno","page":17,"visits":"V0","code":"MOBILE_ACCESS","type":"bool","required":false},{"section":"Entorno","page":17,"visits":"V0","code":"INTERNET_ACCESS","type":"bool","required":false},{"section":"Entorno","page":17,"visits":"V0","code":"VIDEO_ACCESS","type":"bool","required":false},{"section":"Entorno","page":17,"visits":"V0","code":"SOCIAL_SUPPORT","type":"texto","required":false},{"section":"Entorno","page":17,"visits":"V0","code":"CAREGIVER","type":"bool","required":false},{"section":"Entorno","page":17,"visits":"V0","code":"DISTANCE","type":"num","required":false},{"section":"Entorno","page":17,"visits":"V0","code":"ECON_BARRIER","type":"bool","required":false},{"section":"Entorno","page":17,"visits":"V0","code":"COG_BARRIER","type":"bool","required":false},{"section":"Entorno","page":17,"visits":"V0","code":"PHYSICAL_BARRIER","type":"bool","required":false},{"section":"Entorno","page":17,"visits":"V0","code":"ORG_BARRIER","type":"bool","required":false},{"section":"Adherencia","page":17,"visits":"V0 S24 VF","code":"DISP_COLLECTED","type":"int","required":false},{"section":"Adherencia","page":17,"visits":"V0 S24 VF","code":"DISP_EXPECTED","type":"int","required":false},{"section":"Adherencia","page":17,"visits":"V0 S24 VF","code":"CONCOMITANT_ADH","type":"texto","required":false},{"section":"Revisión","page":17,"visits":"V0 VF","code":"DDI","type":"texto","required":false},{"section":"Revisión","page":17,"visits":"V0 VF","code":"MONITORING","type":"bool","required":false},{"section":"Medicación","page":16,"visits":"*","code":"DRUG","type":"texto","required":false},{"section":"Medicación","page":16,"visits":"*","code":"CLASS","type":"DMT/previo/sintomático/concomitante","required":false},{"section":"Medicación","page":16,"visits":"*","code":"DOSE","type":"num","required":false},{"section":"Medicación","page":16,"visits":"*","code":"UNIT","type":"texto","required":false},{"section":"Medicación","page":16,"visits":"*","code":"FREQUENCY","type":"texto","required":false},{"section":"Medicación","page":16,"visits":"*","code":"DMT_CHANGE","type":"bool","required":false},{"section":"Medicación","page":16,"visits":"*","code":"REASON","type":"ineficacia/seguridad/tolerabilidad/preferencia/embarazo/otros","required":false},{"section":"Seguridad","page":17,"visits":"*","code":"DMT_AE","type":"texto","required":false},{"section":"Seguridad","page":17,"visits":"*","code":"INFECTION","type":"texto","required":false},{"section":"Seguridad","page":17,"visits":"*","code":"PML","type":"texto","required":false},{"section":"Seguridad","page":17,"visits":"*","code":"SAFETY_PARAM","type":"texto","required":false},{"section":"Seguridad","page":17,"visits":"*","code":"VALUE","type":"decimal","required":false},{"section":"Seguridad","page":17,"visits":"*","code":"MEASURE_UNIT","type":"texto","required":false},{"section":"Actuación","page":17,"visits":"*","code":"ACTION","type":"seguimiento/educación/entrevista motivacional/optimización farmacoterapéutica/comunicación/seguridad/autocuidado/tratamiento sintomático/coordinación social","required":false},{"section":"Actuación","page":17,"visits":"*","code":"COORDINATION","type":"neurología/enfermería/otros","required":false},{"section":"Recursos","page":18,"visits":"*","code":"EMERGENCY","type":"bool","required":false},{"section":"Recursos","page":18,"visits":"*","code":"HOSPITALIZATION","type":"bool","required":false}]$fields$; item jsonb; opt jsonb; k text; val jsonb; t text;
begin
 if coalesce(cemo_private.access(new.center),'') not in ('ip','investigator','coordinator') then raise exception 'permission denied'; end if;
 if tg_table_name='cemo_patients' then
  if tg_op='INSERT' then
   perform pg_advisory_xact_lock(1362027, new.center::int);
   select coalesce(max(seq),0)+1 into new.seq from public.cemo_patients where center=new.center;
   if new.withdrawn is not null then raise exception 'Alta inválida'; end if;
  elsif old.withdrawn is not null or new.withdrawn is null or to_jsonb(new)-'withdrawn'<>to_jsonb(old)-'withdrawn' then
   raise exception 'Solo se admite retirada';
  end if;
  return new;
 end if;
 if tg_table_name='cemo_visits' then
  v:=new;
 else
  if not exists(select from public.cemo_visits where id=new.visit and center=new.center) then raise exception 'Referencia inválida'; end if;
  select * into strict v from public.cemo_visits where id=new.visit and center=new.center for update;
  if v.closed then raise exception 'Visita cerrada'; end if;
 end if;
 select * into strict p from public.cemo_patients where id=v.patient and center=v.center for update;
 if p.withdrawn is not null then raise exception 'Consentimiento retirado'; end if;
 if tg_table_name='cemo_visits' then
  if tg_op='INSERT' and v.closed then raise exception 'Alta cerrada'; end if;
  if v.happened<p.enrolled or (v.stage='V0' and v.happened<>p.enrolled)
    or (v.stage='S1-4' and v.happened-p.enrolled not between 7 and 28)
    or (v.stage='VF' and abs(v.happened-(p.enrolled+interval '1 year')::date)>28)
    then raise exception 'Fecha incompatible'; end if;
  if v.stage<>'V0' and not exists(select from public.cemo_visits where patient=p.id and stage='V0') then raise exception 'Falta basal'; end if;
  if tg_op='UPDATE' and (old.closed or not new.closed or to_jsonb(new)-'closed'<>to_jsonb(old)-'closed'
    or cemo_private.access(v.center) not in ('ip','investigator')) then raise exception 'Cierre inválido'; end if;
 elsif tg_table_name='cemo_scores' then
  if jsonb_typeof(new.answers)<>'object' or (select count(*) from jsonb_object_keys(new.answers))<>jsonb_array_length(m->'variables')
   or new.answers->>'A02'<>(case when p.age>65 then '1' else '0' end) then raise exception 'Entradas incompatibles'; end if;
  new.total:=0;new.automatic:=false;new.version:=m->>'version';
  for item in select * from jsonb_array_elements(m->'variables') loop
   select value into strict opt from jsonb_array_elements(item->'options') where value->'value'=new.answers->(item->>'code');
   new.total:=new.total+(opt->>'points')::int;
   new.automatic:=new.automatic or (opt ? 'forcePriority');
  end loop;
  new.priority:=case when new.automatic or new.total>=18 then 1 when new.total>=11 then 2 else 3 end;
 else
  if tg_op='UPDATE' then
   if new.revision<>old.revision+1 or (new.id,new.center,new.visit,new.section)<>(old.id,old.center,old.visit,old.section)
    then raise exception 'Conflicto de revisión'; end if;
  else new.revision:=1;end if;
  for k,val in select * from jsonb_each(new.data) loop
   select value->>'type' into strict t from jsonb_array_elements(f) where value->>'code'=k and value->>'section'=new.section
    and (value->>'visits'='*' or v.stage=any(string_to_array(value->>'visits',' ')));
   if val='null'::jsonb then continue; end if;
   if not (case
    when t='bool' then jsonb_typeof(val)='boolean'
    when t='texto' then jsonb_typeof(val)='string' and length(val#>>'{}') between 1 and 120
    when strpos(t,'/')>0 then (val#>>'{}')=any(string_to_array(t,'/'))
    when jsonb_typeof(val)<>'number' then false
    when t='decimal' then true
    when t='año' then val::numeric between 1 and extract(year from v.happened) and trunc(val::numeric)=val::numeric
    when t='int' then val::numeric>=0 and trunc(val::numeric)=val::numeric
    when t in ('kg','cm') then val::numeric>0
    else val::numeric>=0 end) then raise exception 'Valor inválido %',k;end if;
  end loop;
 end if;
 return new;
end$$;
do $$
declare n text;
begin
 foreach n in array array['cemo_private.members','cemo_private.audit','public.cemo_study','public.cemo_centers','public.cemo_patients','public.cemo_visits','public.cemo_records','public.cemo_scores'] loop
  execute format('alter table %s enable row level security',n);
  execute format('revoke all on %s from public,anon,authenticated',n);
  if n<>'cemo_private.audit' then
   execute format('create trigger audit after insert or update or delete on %s for each row execute function cemo_private.log_change()',n);
  end if;
  if n like 'public.%' and n<>'public.cemo_study' then
   execute format('grant select on %s to authenticated',n);
   execute format('create policy own on %s for select to authenticated using(cemo_private.access(center) in (''ip'',''investigator'',''coordinator''))',n);
   if n<>'public.cemo_centers' then
    execute format('create trigger validate before insert or update on %s for each row execute function cemo_private.check_row()',n);
    execute format('grant insert on %s to authenticated',n);
    execute format('create policy write_own on %s for insert to authenticated with check(cemo_private.access(center) in (''ip'',''investigator'',''coordinator''))',n);
    if n<>'public.cemo_scores' then
     execute format('create policy edit_own on %s for update to authenticated using(cemo_private.access(center) in (''ip'',''investigator'',''coordinator''))',n);
    end if;
   end if;
  end if;
 end loop;
end$$;
grant update(withdrawn) on public.cemo_patients to authenticated;
grant update(closed) on public.cemo_visits to authenticated;
grant update(data,revision) on public.cemo_records to authenticated;
grant select on public.cemo_study to authenticated;
create policy study on public.cemo_study for select to authenticated using(exists(select from public.cemo_centers));
revoke all on all functions in schema cemo_private from public,anon,authenticated;
grant usage on schema cemo_private to authenticated;
grant execute on function cemo_private.access(text) to authenticated;
