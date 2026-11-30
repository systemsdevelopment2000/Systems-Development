do $$
begin
  if (select count(*) from public.usuarios where acceso_autorizado and rol = 'admin') <> 1 then
    raise exception 'Se esperaba un administrador autorizado';
  end if;
end;
$$;

insert into auth.users (id, email, raw_user_meta_data)
values ('10000000-0000-4000-8000-000000000021', 'acceso-prueba@example.invalid', '{}');
insert into public.tags (id, nombre) values ('acceso-prueba', 'Prueba de acceso');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000021', true);
do $$
begin
  if public.tiene_acceso_sd() or exists (select from public.tags where id = 'acceso-prueba') then
    raise exception 'La cuenta pendiente puede acceder';
  end if;
  begin
    update public.usuarios set acceso_autorizado = true where id = auth.uid();
    raise exception 'La cuenta se pudo autorizar a si misma';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

select set_config('request.jwt.claim.sub', (select id::text from public.usuarios where rol = 'admin' and acceso_autorizado), true);
set local role authenticated;
do $$
begin
  if not public.es_admin() then raise exception 'El administrador perdio acceso'; end if;
  update public.usuarios set acceso_autorizado = true, rol = 'lectura' where email = 'acceso-prueba@example.invalid';
  if not found then raise exception 'El administrador no pudo aprobar la cuenta'; end if;
end;
$$;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000021', true);
do $$
begin
  if not public.tiene_acceso_sd() or not exists (select from public.tags where id = 'acceso-prueba') then
    raise exception 'La cuenta autorizada no puede consultar datos';
  end if;
end;
$$;
reset role;
select set_config('request.jwt.claim.sub', (select id::text from public.usuarios where rol = 'admin' and acceso_autorizado), true);
set local role authenticated;
update public.usuarios set acceso_autorizado = false where email = 'acceso-prueba@example.invalid';
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000021', true);
do $$
begin
  if public.tiene_acceso_sd() or exists (select from public.tags where id = 'acceso-prueba') then
    raise exception 'La revocacion no cerro el acceso';
  end if;
end;
$$;
reset role;
