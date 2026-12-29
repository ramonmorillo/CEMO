-- Propuesta de validación. Ejecutar solo en una transacción con destino comprobado.
do $$begin
 if current_setting('cemo.target',true) is distinct from 'hnytylarjtcoakboomws'
 or current_setting('server_version_num')::int/10000<>17
 or not exists(select from public.cemo_study where mode='validation')
 then raise exception 'Destino no verificado'; end if;
end$$;

create table cemo_private.visit_reviews(
 visit uuid primary key references public.cemo_visits(id),
 actor uuid not null references auth.users(id),
 reviewer_role text not null check(reviewer_role in ('ip','investigator')),
 reviewed_at timestamptz not null default clock_timestamp(),
 version text not null check(version='review-1')
);
alter table cemo_private.visit_reviews enable row level security;
revoke all on cemo_private.visit_reviews from public,anon,authenticated;
create trigger audit after insert on cemo_private.visit_reviews
 for each row execute function cemo_private.log_change();

-- El evaluador solo conoce su propia habilitación. Sin listado de pacientes o tareas.
create function public.cemo_evaluator_status() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from cemo_private.members m where m.study='CEMO'
 and m.uid=auth.uid() and m.active and m.kind='evaluator')
$$;

-- Solo las visitas cerradas son inmutables. No se ofrece firma de una visita abierta.
create function public.cemo_review(p_visit uuid, p_confirm boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v public.cemo_visits;
 k text;
 retired boolean;
 stamp timestamptz;
begin
 select * into v from public.cemo_visits t where t.id=p_visit
 and cemo_private.access(t.center) in ('ip','investigator','coordinator') for update;
 if not found then raise exception 'Visita no disponible'; end if;
 select m.kind into k from cemo_private.members m where m.uid=auth.uid()
 and m.center=v.center and m.study='CEMO' and m.active for share;
 if k is null or k not in ('ip','investigator','coordinator') then raise exception 'Visita no disponible'; end if;
 select p.withdrawn is not null into strict retired from public.cemo_patients p
 where p.center=v.center and p.id=v.patient for share;
 if p_confirm then
   if k not in ('ip','investigator') or retired or not v.closed then
     raise exception 'Revisión no autorizada';
   end if;
   insert into cemo_private.visit_reviews(visit,actor,reviewer_role,version)
     values(v.id,auth.uid(),k,'review-1') on conflict(visit) do nothing;
 end if;
 select r.reviewed_at into stamp from cemo_private.visit_reviews r where r.visit=v.id;
 return jsonb_build_object('visit',v.id,'reviewed_at',stamp,'can_review',
   v.closed and not retired and stamp is null and k in ('ip','investigator'));
end$$;
revoke all on function public.cemo_review(uuid,boolean),public.cemo_evaluator_status() from public,anon,authenticated;
grant execute on function public.cemo_review(uuid,boolean),public.cemo_evaluator_status() to authenticated;
