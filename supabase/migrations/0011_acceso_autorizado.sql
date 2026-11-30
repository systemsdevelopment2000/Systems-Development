alter table public.usuarios add column acceso_autorizado boolean not null default false;

-- Preserve the existing administrator on an installation with a single account.
update public.usuarios u set acceso_autorizado = true
where u.rol = 'admin'
  and (select count(*) from auth.users) = 1
  and exists (select from auth.users a where a.id = u.id);

create function public.tiene_acceso_sd()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.usuarios where id = auth.uid() and acceso_autorizado
  );
$$;
revoke all on function public.tiene_acceso_sd() from public, anon, authenticated;
grant execute on function public.tiene_acceso_sd() to authenticated;

create or replace function public.es_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.usuarios where id = auth.uid() and rol = 'admin' and acceso_autorizado
  );
$$;

create or replace function public.puede_editar_datos()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.usuarios where id = auth.uid()
      and rol in ('admin', 'operador') and acceso_autorizado
  );
$$;

create or replace function public.proteger_rol_usuario()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated')
     and (new.rol is distinct from old.rol or new.acceso_autorizado is distinct from old.acceso_autorizado)
     and (old.id = auth.uid() or not public.es_admin()) then
    raise exception 'Un administrador autorizado debe gestionar otra cuenta' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger proteger_rol_usuario on public.usuarios;
create trigger proteger_rol_usuario
before update of rol, acceso_autorizado on public.usuarios
for each row execute function public.proteger_rol_usuario();

do $$
declare tabla text;
begin
  for tabla in
    select tablename from pg_catalog.pg_policies
    where schemaname = 'public' and policyname = 'sd_select'
  loop
    execute format(
      'create policy sd_acceso_autorizado on public.%I as restrictive for all to authenticated using (public.tiene_acceso_sd()) with check (public.tiene_acceso_sd())',
      tabla
    );
  end loop;
end;
$$;
