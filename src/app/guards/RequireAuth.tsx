import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/core/supabase/client'
import { env } from '@/core/config/env'
import { Navigate, useLocation } from 'react-router-dom'
import { useSession } from '@/core/hooks/useSession'
import { Spinner } from '@/core/ui'

/**
 * Protege rutas privadas. Mientras resuelve la sesión muestra un spinner;
 * si no hay usuario autenticado redirige a /login recordando el destino original.
 */
export function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, session, loading } = useSession()
  const location = useLocation()

  const perfil = useQuery({
    queryKey: ['perfil-acceso', session?.user.id],
    enabled: Boolean(session),
    refetchOnWindowFocus: 'always',
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from('usuarios')
        .select('rol, acceso_autorizado').eq('id', session!.user.id).maybeSingle()
      if (error) throw error
      return data
    },
  })

  if (loading || (session && perfil.isPending)) {
    return (
      <div className="screen-center">
        <Spinner label="Verificando sesión…" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (!(env.authBypass && !session) && (!perfil.data?.acceso_autorizado || (admin && perfil.data.rol !== 'admin'))) {
    return (
      <div className="screen-center">
        <p role="alert">{perfil.isError ? 'No se pudo verificar el acceso.' : 'Tu cuenta no tiene acceso a esta sección.'}</p>
        <button type="button" onClick={() => { void supabase.auth.signOut() }}>Cerrar sesión</button>
      </div>
    )
  }

  return <>{children}</>
}
