import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/core/supabase/client'
import { useSession } from '@/core/hooks/useSession'
import { Button, Spinner, useConfirmar } from '@/core/ui'
import { usuariosService } from '../services/usuarios.service'
import type { RolUsuario, Usuario } from '../types'
import '../styles/usuarios.css'

const ROLES: Record<RolUsuario, string> = {
  admin: 'Administrador',
  operador: 'Operador',
  lectura: 'Lectura',
}

export function UsuariosPage() {
  const { session } = useSession()
  const client = useQueryClient()
  const confirmar = useConfirmar()
  const clave = ['cuentas-autorizadas', session?.user.id]
  const cuentas = useQuery({
    queryKey: clave,
    queryFn: usuariosService.list,
    enabled: Boolean(session),
    refetchOnWindowFocus: 'always',
  })
  const actualizar = useMutation({
    mutationFn: async ({ id, cambios }: { id: string; cambios: Partial<Pick<Usuario, 'acceso_autorizado' | 'rol'>> }) => {
      const { error } = await supabase.from('usuarios')
        .update(cambios)
        .eq('id', id)
        .select('id')
        .single()
      if (error) throw error
    },
    onSuccess: () => client.invalidateQueries({ queryKey: clave }),
  })

  async function alternarAcceso(cuenta: Usuario) {
    const autorizado = !cuenta.acceso_autorizado
    const ok = await confirmar({
      titulo: autorizado ? '¿Autorizar acceso?' : '¿Revocar acceso?',
      mensaje: cuenta.email,
      textoConfirmar: autorizado ? 'Autorizar' : 'Revocar',
      peligro: !autorizado,
    })
    if (ok) actualizar.mutate({ id: cuenta.id, cambios: { acceso_autorizado: autorizado } })
  }

  return (
    <section className="page">
      <header className="page__header">
        <h1 className="page__title">Usuarios</h1>
        <p className="page__subtitle">Autoriza las cuentas invitadas y asigna sus permisos de acceso.</p>
      </header>

      {cuentas.isPending && session && <Spinner label="Cargando cuentas…" />}
      {cuentas.isError && <p role="alert">No se pudo cargar la lista de cuentas.</p>}
      {actualizar.isError && <p role="alert">No se pudo guardar el cambio de acceso.</p>}
      <div className="usr-grid">
        {cuentas.data?.map((cuenta) => {
          const propia = cuenta.id === session?.user.id
          return (
            <article key={cuenta.id} className="card">
              <h2>{cuenta.nombre || cuenta.email}</h2>
              {cuenta.nombre && <p>{cuenta.email}</p>}
              <p>{cuenta.acceso_autorizado ? 'Acceso autorizado' : 'Sin acceso'}</p>
              <label>
                Rol{' '}
                <select
                  value={cuenta.rol}
                  disabled={propia || actualizar.isPending}
                  onChange={(e) => actualizar.mutate({
                    id: cuenta.id,
                    cambios: { rol: e.target.value as RolUsuario },
                  })}
                >
                  {Object.entries(ROLES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </label>
              {!propia && (
                <Button type="button" disabled={actualizar.isPending} onClick={() => void alternarAcceso(cuenta)}>
                  {cuenta.acceso_autorizado ? 'Revocar acceso' : 'Autorizar acceso'}
                </Button>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
