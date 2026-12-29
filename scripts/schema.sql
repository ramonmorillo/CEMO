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
 p public.cemo_patients; v public.cemo_visits; m constant jsonb:=$model$@model$model$model$;
 f constant jsonb:=$fields$@fields$fields$; item jsonb; opt jsonb; k text; val jsonb; t text;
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
