-- ------------------------------------------------------------
-- 0013: Tabla de Minutas de Reunión con RLS y Realtime
-- ------------------------------------------------------------

create table if not exists public.minutas (
  id text primary key,
  codigo text unique,
  tipo_minuta text not null default 'contenido',
  titulo text not null default 'MINUTA DE REUNIÓN',
  subtitulo text not null default '',
  fecha text not null default '',
  jornada text not null default '',
  areas_involucradas text not null default '',
  impartida_por text not null default '',
  objetivo text not null default '',
  campos_extra jsonb not null default '[]'::jsonb,
  asistentes jsonb not null default '[]'::jsonb,
  titulo_desarrollo text not null default 'Desarrollo y aspectos tratados',
  puntos_tratados jsonb not null default '[]'::jsonb,
  titulo_acuerdos text not null default 'Acuerdos y constancia operativa',
  acuerdos jsonb not null default '[]'::jsonb,
  secciones_extra jsonb not null default '[]'::jsonb,
  constancia_conformidad text not null default '',
  mostrar_constancia boolean not null default true,
  incluir_autorizacion boolean not null default false,
  modo_impresion text not null default 'original_y_copia',
  firmantes jsonb not null default '[]'::jsonb,
  usar_branding_sd boolean not null default false,
  mostrar_datos_generales boolean not null default true,
  mostrar_asistentes boolean not null default true,
  mostrar_desarrollo boolean not null default true,
  mostrar_acuerdos boolean not null default true,
  mostrar_firmas boolean not null default true,
  pie_pagina text not null default '',
  proyecto_id text,
  creado_en text not null default now()::text,
  actualizado_en text
);

alter table public.minutas enable row level security;

drop policy if exists "sd_select" on public.minutas;
create policy "sd_select" on public.minutas
  for select to authenticated
  using (true);

drop policy if exists "sd_insert" on public.minutas;
create policy "sd_insert" on public.minutas
  for insert to authenticated
  with check (public.puede_editar_datos());

drop policy if exists "sd_update" on public.minutas;
create policy "sd_update" on public.minutas
  for update to authenticated
  using (public.puede_editar_datos())
  with check (public.puede_editar_datos());

drop policy if exists "sd_delete" on public.minutas;
create policy "sd_delete" on public.minutas
  for delete to authenticated
  using (public.puede_editar_datos());

drop policy if exists "sd_acceso_autorizado" on public.minutas;
create policy "sd_acceso_autorizado" on public.minutas
  as restrictive for all to authenticated
  using (public.tiene_acceso_sd())
  with check (public.tiene_acceso_sd());

drop policy if exists "sd_bloquear_anon" on public.minutas;
create policy "sd_bloquear_anon" on public.minutas
  as restrictive for all to anon
  using (false)
  with check (false);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'minutas'
  ) then
    alter publication supabase_realtime add table public.minutas;
  end if;
exception when others then
  null;
end;
$$;
