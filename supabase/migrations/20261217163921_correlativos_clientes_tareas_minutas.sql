lock table public.proyectos, public.clientes, public.actividades, public.minutas in share row exclusive mode;

alter table sd_privado.correlativos_proyectos rename to correlativos;
alter table sd_privado.correlativos
  add column prefijo text not null default 'PRY',
  drop constraint correlativos_proyectos_pkey,
  add primary key (prefijo, anio);
alter table sd_privado.correlativos alter column prefijo drop default;

insert into sd_privado.correlativos (prefijo, anio, ultimo)
select prefijo, partes[1]::integer, max(partes[2]::bigint)
from (
  select 'CLI' as prefijo, codigo from public.clientes
  union all select 'TAR', codigo from public.actividades
  union all select 'MIN', codigo from public.minutas
) as existentes
cross join lateral regexp_match(codigo, '^' || prefijo || '-([0-9]{4})-([0-9]{1,18})$') as r(partes)
where partes[2]::bigint > 0
group by prefijo, partes[1];

create function sd_privado.asignar_correlativo()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  prefijo_codigo text := tg_argv[0];
  codigo_actual text;
  anio_codigo integer;
  numero bigint;
begin
  if tg_op = 'UPDATE' then
    codigo_actual := old.codigo;
  else
    execute format('select codigo from %I.%I where id = $1', tg_table_schema, tg_table_name)
      into codigo_actual using new.id;
  end if;

  if nullif(btrim(codigo_actual), '') is not null then
    new.codigo := codigo_actual;
    return new;
  end if;

  anio_codigo := extract(year from (coalesce(nullif(new.creado_en::text, '')::timestamptz, now()) at time zone 'America/Caracas'))::integer;
  insert into sd_privado.correlativos (prefijo, anio, ultimo)
  values (prefijo_codigo, anio_codigo, 1)
  on conflict (prefijo, anio) do update set ultimo = correlativos.ultimo + 1
  returning ultimo into numero;

  new.codigo := prefijo_codigo || '-' || anio_codigo::text || '-' || lpad(numero::text, greatest(4, length(numero::text)), '0');
  return new;
end;
$$;

revoke all on function sd_privado.asignar_correlativo() from public, anon, authenticated;
drop trigger proyectos_asignar_codigo on public.proyectos;
drop function sd_privado.asignar_codigo_proyecto();

create trigger proyectos_asignar_codigo before insert or update on public.proyectos
for each row execute function sd_privado.asignar_correlativo('PRY');
create trigger clientes_asignar_codigo before insert or update on public.clientes
for each row execute function sd_privado.asignar_correlativo('CLI');
create trigger actividades_asignar_codigo before insert or update on public.actividades
for each row execute function sd_privado.asignar_correlativo('TAR');
create trigger minutas_asignar_codigo before insert or update on public.minutas
for each row execute function sd_privado.asignar_correlativo('MIN');

do $$
declare
  tabla text;
  fila record;
begin
  foreach tabla in array array['clientes','actividades','minutas'] loop
    for fila in execute format(
      'select id from public.%I where nullif(btrim(codigo), '''') is null order by creado_en::timestamptz, id', tabla
    ) loop
      execute format('update public.%I set codigo = null where id = $1', tabla) using fila.id;
    end loop;
  end loop;
end;
$$;
