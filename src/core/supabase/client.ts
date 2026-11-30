import { createClient } from '@supabase/supabase-js'
import { env } from '@/core/config/env'
import type { Database } from '@/core/types/database.types'

// Auth puede limpiar el fragmento antes de que cargue la ruta de inicio de sesión.
const urlInicial = typeof window === 'undefined' ? null : new URL(window.location.href)
const tipoEnlaceAuth = new URLSearchParams(urlInicial?.hash.slice(1)).get('type')
  ?? urlInicial?.searchParams.get('type')
export let esEnlaceParaClave = tipoEnlaceAuth === 'invite' || tipoEnlaceAuth === 'recovery'

export function limpiarEnlaceParaClave() {
  esEnlaceParaClave = false
}

/**
 * Cliente único de Supabase para toda la app (patrón singleton).
 * Usa la clave anon/publishable: es segura en el navegador siempre que
 * tengas políticas RLS activas en cada tabla.
 */
export const supabase = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
