-- Solo altas nuevas. Aplicación remota pendiente de autorización.
do $$begin
 if current_setting('cemo.target',true) is distinct from 'hnytylarjtcoakboomws'
 or current_setting('server_version_num')::int/10000<>17
 or not exists(select from public.cemo_study where mode='validation')
 then raise exception 'Destino no verificado'; end if;
end$$;
create policy cemo_age_over_18 on public.cemo_patients as restrictive
for insert to authenticated with check(age>18);
