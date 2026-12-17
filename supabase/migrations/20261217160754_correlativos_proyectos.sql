-- Serializa el arranque del contador con los cambios de proyectos.
lock table public.proyectos in share row exclusive mode;

create table sd_privado.correlativos_proyectos (
  anio integer primary key,
  ultimo bigint not null check (ultimo > 0)
);

alter table sd_privado.correlativos_proyectos enable row level security;
revoke all on sd_privado.correlativos_proyectos from public, anon, authenticated;

insert into sd_privado.correlativos_proyectos (anio, ultimo)
select partes[1]::integer, max(partes[2]::bigint)
from public.proyectos
cross join lateral regexp_match(codigo, '^PRY-([0-9]{4})-([0-9]{1,18})$') as r(partes)
where partes[2]::bigint > 0
group by partes[1];

create function sd_privado.asignar_codigo_proyecto()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  codigo_actual text;
  anio_codigo integer;
  numero bigint;
begin
  if tg_op = 'UPDATE' then
    codigo_actual := old.codigo;
  else
    -- Un upsert de un ID existente conserva su codigo.
    select p.codigo into codigo_actual from public.proyectos p where p.id = new.id;
    if found then
      new.codigo := codigo_actual;
      return new;
    end if;
  end if;

  if nullif(btrim(codigo_actual), '') is not null then
    new.codigo := codigo_actual;
    return new;
  end if;

  anio_codigo := extract(year from (coalesce(new.creado_en, now()) at time zone 'America/Caracas'))::integer;
  insert into sd_privado.correlativos_proyectos (anio, ultimo)
  values (anio_codigo, 1)
  on conflict (anio) do update set ultimo = correlativos_proyectos.ultimo + 1
  returning ultimo into numero;

  new.codigo := 'PRY-' || anio_codigo::text || '-' || lpad(numero::text, greatest(4, length(numero::text)), '0');
  return new;
end;
$$;

revoke all on function sd_privado.asignar_codigo_proyecto() from public, anon, authenticated;

create trigger proyectos_asignar_codigo
before insert or update on public.proyectos
for each row execute function sd_privado.asignar_codigo_proyecto();

do $$
declare proyecto record;
begin
  for proyecto in
    select id from public.proyectos
    where nullif(btrim(codigo), '') is null
    order by creado_en, id
  loop
    update public.proyectos set codigo = null where id = proyecto.id;
  end loop;
end;
$$;
