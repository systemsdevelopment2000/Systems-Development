export type RolUsuario = 'admin' | 'operador' | 'lectura'

export interface Usuario {
  id: string
  email: string
  nombre: string | null
  rol: RolUsuario
  acceso_autorizado: boolean
  creado_en: string
}
