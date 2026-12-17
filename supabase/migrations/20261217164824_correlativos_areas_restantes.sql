lock table public.presupuestos, public.pagos, public.herramientas, public.metodologias,
  public.reuniones, public.colaboradores, public.candidatos in share row exclusive mode;

do $$
declare
  config record;
  fila record;
begin
  for config in select * from (values
    ('presupuestos','PRE'), ('pagos','PAG'), ('herramientas','HER'),
    ('metodologias','MET'), ('reuniones','REU'), ('colaboradores','COL'), ('candidatos','CAN')
  ) as t(tabla,prefijo) loop
    execute format(
      'insert into sd_privado.correlativos (prefijo, anio, ultimo)
       select $1, partes[1]::integer, max(partes[2]::bigint)
       from public.%I cross join lateral regexp_match(codigo, $2) as r(partes)
       where partes[2]::bigint > 0 group by partes[1]
       on conflict (prefijo, anio) do update
       set ultimo = greatest(correlativos.ultimo, excluded.ultimo)', config.tabla
    ) using config.prefijo, '^' || config.prefijo || '-([0-9]{4})-([0-9]{1,18})$';

    execute format(
      'create trigger %I before insert or update on public.%I for each row execute function sd_privado.asignar_correlativo(%L)',
      config.tabla || '_asignar_codigo', config.tabla, config.prefijo
    );

    for fila in execute format(
      'select id from public.%I where nullif(btrim(codigo), '''') is null order by creado_en::timestamptz, id',
      config.tabla
    ) loop
      execute format('update public.%I set codigo = null where id = $1', config.tabla) using fila.id;
    end loop;
  end loop;
end;
$$;
