-- Block anonymous clients even if a permissive policy is recreated later.
do $$
declare
  tabla text;
  politica record;
begin
  for tabla in
    select tablename from pg_catalog.pg_policies
    where schemaname = 'public' and policyname = 'sd_acceso_autorizado'
  loop
    for politica in
      select policyname from pg_catalog.pg_policies
      where schemaname = 'public' and tablename = tabla
        and roles = array['anon']::name[]
    loop
      execute format('drop policy %I on public.%I', politica.policyname, tabla);
    end loop;
    execute format(
      'create policy sd_bloquear_anon on public.%I as restrictive for all to anon using (false) with check (false)',
      tabla
    );
  end loop;
end;
$$;
