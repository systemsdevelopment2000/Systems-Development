import { supabase } from './client'
import { COLECCIONES_CODIGO_SERVIDOR } from '@/core/lib/codigos'
import type { ColeccionRecord, DatosEmpresa, EstadoProyecto } from '@/core/datos/tipos'
import { notificarError, notificarInfo } from '@/core/notificaciones'

/**
 * Mapeo de nombre de colección del store local a nombre real de la tabla en Supabase.
 */
const TABLA_POR_COLECCION = {
  proyectos: 'proyectos',
  clientes: 'clientes',
  actividades: 'actividades',
  presupuestos: 'presupuestos',
  asignaciones: 'asignaciones',
  colaboradores: 'colaboradores',
  reuniones: 'reuniones',
  mensajes: 'mensajes_chat',
  pagos: 'pagos',
  tasas: 'tasas_cambio',
  tags: 'tags',
  herramientas: 'herramientas',
  candidatos: 'candidatos',
  plantillasEntrevista: 'plantillas_entrevista',
  evalColaborador: 'evaluaciones_colaborador',
  evalCliente: 'evaluaciones_cliente',
  metodologias: 'metodologias',
  hechos: 'hechos',
  auditoria: 'auditoria',
  minutas: 'minutas',
} satisfies Record<ColeccionRecord, string>

export const TABLAS_SYNC: readonly ColeccionRecord[] = Object.keys(TABLA_POR_COLECCION) as ColeccionRecord[]

/** Convierte camelCase a snake_case */
export function aSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letra) => `_${letra.toLowerCase()}`)
}

/** Convierte snake_case a camelCase */
export function aCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letra) => letra.toUpperCase())
}

/**
 * Convierte un objeto de la aplicación (camelCase) al formato de columnas en Supabase (snake_case).
 */
export function mapearA_DB(coleccion: string, entidad: Record<string, unknown>): Record<string, unknown> {
  const res: Record<string, unknown> = {}

  for (const [clave, valor] of Object.entries(entidad)) {
    if (valor === undefined) continue

    const claveSnake = aSnakeCase(clave)
    res[claveSnake] = valor
  }

  // Ajustes y tolerancias por colección para cumplir con el esquema SQL
  if (coleccion === 'actividades') {
    // Permitir que proyecto_id sea nulo o vacío
    if (!res.proyecto_id) res.proyecto_id = null
    if (!res.creador_id) res.creador_id = null
    if (!res.aprobador_id) res.aprobador_id = null
    if (!res.aprobada_por) res.aprobada_por = null
    if (!res.aprueba_en) res.aprueba_en = null
    if (!res.vence) res.vence = null
    if (!res.instrucciones) res.instrucciones = null
    if (!res.modulo) res.modulo = null
    if (!res.responsables) res.responsables = []
    if (!res.etiquetas) res.etiquetas = []
  } else if (coleccion === 'proyectos') {
    if (!res.cliente_id) res.cliente_id = null
    if (!res.responsable_principal_id) res.responsable_principal_id = null
    if (!res.modulos) res.modulos = []
    if (!res.tag_ids) res.tag_ids = []
  } else if (coleccion === 'presupuestos') {
    // La tabla SQL incluye campos legacy requeridos
    if (!res.items) res.items = res.lineas ?? []
    if (res.subtotal === undefined) res.subtotal = 0
    if (res.indirectos === undefined) res.indirectos = 0
    if (res.margen === undefined) res.margen = 0
    if (res.subtotal_con_margen === undefined) res.subtotal_con_margen = 0
    if (res.descuento === undefined) res.descuento = res.descuento_global ?? 0
    if (res.total === undefined) res.total = 0
    if (!res.cliente_id) res.cliente_id = null
    if (!res.proyecto_id) res.proyecto_id = null
  } else if (coleccion === 'pagos') {
    if (!res.presupuesto_id) res.presupuesto_id = null
    if (!res.proyecto_id) res.proyecto_id = null
    if (!res.cliente_id) res.cliente_id = null
    if (!res.cuota_id) res.cuota_id = null
    if (res.monto === undefined) res.monto = 0
  } else if (coleccion === 'reuniones') {
    if (!res.proyecto_id) res.proyecto_id = null
    if (!res.participantes) res.participantes = []
    if (!res.adjuntos) res.adjuntos = []
  } else if (coleccion === 'minutas') {
    if ('usar_branding_s_d' in res) {
      res.usar_branding_sd = res.usar_branding_s_d
      delete res.usar_branding_s_d
    }
    if (res.usar_branding_sd === undefined) res.usar_branding_sd = false
    if (!res.proyecto_id) res.proyecto_id = null
    if (!res.campos_extra) res.campos_extra = []
    if (!res.asistentes) res.asistentes = []
    if (!res.puntos_tratados) res.puntos_tratados = []
    if (!res.acuerdos) res.acuerdos = []
    if (!res.secciones_extra) res.secciones_extra = []
    if (!res.firmantes) res.firmantes = []
  } else if (coleccion === 'clientes') {
    if (!res.tipo_documento) res.tipo_documento = 'rif'
    if (!res.documento) res.documento = ''
    if (!res.contacto) res.contacto = {}
  } else if (coleccion === 'colaboradores') {
    if (!res.contacto) res.contacto = {}
  } else if (coleccion === 'candidatos') {
    if (!res.contacto) res.contacto = {}
    if (!res.datos_personales) res.datos_personales = {}
    if (!res.evaluacion) res.evaluacion = {}
    if (!res.creado_en) res.creado_en = new Date().toISOString()
  } else if (coleccion === 'plantillasEntrevista') {
    if (!res.bloques) res.bloques = []
    if (!res.criterios) res.criterios = []
    if (!res.creado_en) res.creado_en = new Date().toISOString()
  } else if (coleccion === 'evalColaborador') {
    if (!res.criterios) res.criterios = {}
    res.porcentaje = Number(res.porcentaje) || 0
  } else if (coleccion === 'evalCliente') {
    res.amigabilidad = Number(res.amigabilidad) || 0
    res.puntualidad_pago = Number(res.puntualidad_pago) || 0
    res.estabilidad_alcance = Number(res.estabilidad_alcance) || 0
    res.comunicacion = Number(res.comunicacion) || 0
  } else if (coleccion === 'hechos' || coleccion === 'auditoria') {
    if (!res.fecha) res.fecha = new Date().toISOString()
  } else if (coleccion === 'herramientas') {
    // Columnas reales de la tabla public.herramientas en Supabase
    const COLUMNAS_VALIDAS_HERRAMIENTAS = new Set([
      'id',
      'codigo',
      'nombre',
      'url',
      'propietario',
      'cliente_ids',
      'proyecto_ids',
      'reparto',
      'correo',
      'contrasena',
      'ciclo',
      'precio',
      'moneda',
      'metodo_pago',
      'proximo_pago',
      'ultimo_pago',
      'notas',
      'activa',
      'creado_en',
    ])

    // Empaqueta metadatos (tipoHerramienta, diaPagoMes, accesos) en notas de forma segura
    const meta: Record<string, unknown> = {}
    if (entidad.tipoHerramienta) meta.tipo = entidad.tipoHerramienta
    if (entidad.diaPagoMes != null) meta.diaPago = entidad.diaPagoMes
    if (Array.isArray(entidad.accesos) && entidad.accesos.length > 0) meta.accesos = entidad.accesos

    let textoNotas = typeof res.notas === 'string' ? res.notas : ''
    textoNotas = textoNotas.replace(/<!--SD_VAULT:.*?-->/s, '').trim()
    if (Object.keys(meta).length > 0) {
      const metaStr = `<!--SD_VAULT:${JSON.stringify(meta)}-->`
      res.notas = textoNotas ? `${textoNotas}\n${metaStr}` : metaStr
    } else {
      res.notas = textoNotas || null
    }

    // Sincroniza correo y contraseña principales para la tabla legacy
    const primerAcceso = Array.isArray(entidad.accesos)
      ? (entidad.accesos[0] as Record<string, unknown> | undefined)
      : undefined
    if (primerAcceso) {
      if (primerAcceso.usuario && !res.correo) res.correo = primerAcceso.usuario
      if (primerAcceso.contrasena && !res.contrasena) res.contrasena = primerAcceso.contrasena
    }

    // Elimina propiedades que no existen como columnas en Supabase para evitar errores de schema cache
    for (const k of Object.keys(res)) {
      if (!COLUMNAS_VALIDAS_HERRAMIENTAS.has(k)) {
        delete res[k]
      }
    }
  } else if (coleccion === 'metodologias') {
    if (!Array.isArray(res.fases)) res.fases = []
    if (!Array.isArray(res.imagenes)) res.imagenes = []
    if (!Array.isArray(res.principios)) res.principios = []
    if (!Array.isArray(res.firmas)) res.firmas = []
    if (res.mostrar_logo_sd === undefined) res.mostrar_logo_sd = true
    if (res.mostrar_datos_sd === undefined) res.mostrar_datos_sd = true
    if (res.mostrar_firma_sd === undefined) res.mostrar_firma_sd = true
    if (res.mostrar_firmas === undefined) res.mostrar_firmas = true
    if (!res.datos_contacto_sd) res.datos_contacto_sd = {}
    if (res.activa === undefined) res.activa = true
    if (!res.tipo) res.tipo = 'desarrollo'
    if (!res.descripcion) res.descripcion = ''
    if (!res.creado_en) res.creado_en = new Date().toISOString()
  }

  if (COLECCIONES_CODIGO_SERVIDOR.has(coleccion)) delete res.codigo
  return res
}

/**
 * Convierte una fila de Supabase (snake_case) al formato de la aplicación (camelCase).
 */
export function mapearDe_DB(coleccion: string, fila: Record<string, unknown>): Record<string, unknown> {
  const res: Record<string, unknown> = {}

  for (const [clave, valor] of Object.entries(fila)) {
    const claveCamel = aCamelCase(clave)
    res[claveCamel] = valor
  }

  // Garantizar valores por defecto coherentes para evitar inconsistencias en el frontend
  if (coleccion === 'clientes') {
    res.tipoDocumento = res.tipoDocumento ?? res.tipo_documento ?? 'rif'
    res.documento = res.documento ?? ''
    res.nombre = res.nombre ?? 'Cliente'
    if (!res.contacto || typeof res.contacto !== 'object') {
      res.contacto = {}
    }
  } else if (coleccion === 'colaboradores') {
    res.nombre = res.nombre ?? 'Colaborador'
    res.rol = res.rol ?? ''
    if (!res.contacto || typeof res.contacto !== 'object') {
      res.contacto = {}
    }
  } else if (coleccion === 'actividades') {
    if (!Array.isArray(res.etiquetas)) res.etiquetas = []
    if (!Array.isArray(res.responsables)) res.responsables = []
  } else if (coleccion === 'proyectos') {
    if (!Array.isArray(res.modulos)) res.modulos = []
    if (!Array.isArray(res.tagIds)) res.tagIds = []
  } else if (coleccion === 'presupuestos') {
    if (!res.lineas && Array.isArray(res.items)) {
      res.lineas = res.items
    }
    if (!Array.isArray(res.lineas)) {
      res.lineas = []
    }
    if (!res.estado) res.estado = 'borrador'
    if (!res.moneda) res.moneda = 'USD'
    if (res.descuentoGlobal === undefined && res.descuento !== undefined) {
      res.descuentoGlobal = res.descuento
    }
  } else if (coleccion === 'candidatos') {
    if (!res.contacto || typeof res.contacto !== 'object') res.contacto = {}
    if (!res.datosPersonales || typeof res.datosPersonales !== 'object') res.datosPersonales = {}
    if (!res.evaluacion || typeof res.evaluacion !== 'object') res.evaluacion = {}
  } else if (coleccion === 'plantillasEntrevista') {
    if (!Array.isArray(res.bloques)) res.bloques = []
    if (!Array.isArray(res.criterios)) res.criterios = []
  } else if (coleccion === 'evalColaborador') {
    if (!res.criterios || typeof res.criterios !== 'object') res.criterios = {}
  } else if (coleccion === 'herramientas') {
    if (!Array.isArray(res.clienteIds)) res.clienteIds = []
    if (!Array.isArray(res.proyectoIds)) res.proyectoIds = []

    // Desempaqueta metadatos guardados en notas si existen
    if (typeof res.notas === 'string') {
      const match = (res.notas as string).match(/<!--SD_VAULT:(.*?)-->/s)
      if (match) {
        try {
          const meta = JSON.parse(match[1])
          if (meta.tipo && !res.tipoHerramienta) res.tipoHerramienta = meta.tipo
          if (meta.diaPago != null && res.diaPagoMes === undefined) res.diaPagoMes = meta.diaPago
          if (Array.isArray(meta.accesos) && (!res.accesos || (res.accesos as unknown[]).length === 0)) {
            res.accesos = meta.accesos
          }
          res.notas = (res.notas as string).replace(/<!--SD_VAULT:.*?-->/s, '').trim()
        } catch { /* Conserva las notas si los metadatos no son JSON válido. */ }
      }
    }
  } else if (coleccion === 'metodologias') {
    if (!Array.isArray(res.fases)) res.fases = []
    if (!Array.isArray(res.imagenes)) res.imagenes = []
    if (!Array.isArray(res.principios)) res.principios = []
    if (!Array.isArray(res.firmas)) res.firmas = []
    if (res.mostrarLogoSD === undefined) {
      res.mostrarLogoSD = res.mostrar_logo_sd !== undefined ? Boolean(res.mostrar_logo_sd) : true
    }
    if (res.mostrarDatosSD === undefined) {
      res.mostrarDatosSD = res.mostrar_datos_sd !== undefined ? Boolean(res.mostrar_datos_sd) : true
    }
    if (res.mostrarFirmaSD === undefined) {
      res.mostrarFirmaSD = res.mostrar_firma_sd !== undefined ? Boolean(res.mostrar_firma_sd) : true
    }
    if (res.mostrarFirmas === undefined) {
      res.mostrarFirmas = res.mostrar_firmas !== undefined ? Boolean(res.mostrar_firmas) : true
    }
    if (res.tamanoLogoCliente === undefined) {
      res.tamanoLogoCliente = (res.tamano_logo_cliente as string) || 'grande'
    }
    if (!res.datosContactoSD && res.datos_contacto_sd && typeof res.datos_contacto_sd === 'object') {
      res.datosContactoSD = res.datos_contacto_sd
    }
    if (res.activa === undefined) res.activa = true
    if (!res.tipo) res.tipo = 'desarrollo'
    if (!res.descripcion) res.descripcion = ''
  } else if (coleccion === 'minutas') {
    if (res.usarBrandingSD === undefined) {
      res.usarBrandingSD = Boolean(res.usarBrandingSd ?? res.usar_branding_sd ?? false)
    }
    delete res.usarBrandingSd
    if (!Array.isArray(res.camposExtra)) res.camposExtra = []
    if (!Array.isArray(res.asistentes)) res.asistentes = []
    if (!Array.isArray(res.puntosTratados)) res.puntosTratados = []
    if (!Array.isArray(res.acuerdos)) res.acuerdos = []
    if (!Array.isArray(res.seccionesExtra)) res.seccionesExtra = []
    if (!Array.isArray(res.firmantes)) res.firmantes = []
  }

  return res
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const clienteDb = supabase as any

/**
 * Carga registros iniciales desde Supabase para poblar el estado local.
 */
export async function cargarColeccionDesdeSupabase(
  coleccion: ColeccionRecord,
): Promise<Record<string, unknown> | null> {
  const tabla = TABLA_POR_COLECCION[coleccion]
  try {
    const mapa: Record<string, unknown> = {}
    const limite = 500
    for (let desde = 0; ; desde += limite) {
      const consulta = () => clienteDb.from(tabla).select('*').order('id').range(desde, desde + limite - 1)
      const respuesta = coleccion === 'herramientas'
        ? await clienteDb.rpc('leer_herramientas_seguras', { desde, cantidad: limite })
        : await consulta()
      const { data, error } = respuesta.error?.code === 'PGRST202' && coleccion === 'herramientas'
        ? await consulta()
        : respuesta
      if (error) throw error
      if (!data?.length) break
      for (const fila of data) {
        const entidad = mapearDe_DB(coleccion, fila as Record<string, unknown>)
        if (typeof entidad.id === 'string' && entidad.id) mapa[entidad.id] = entidad
      }
      if (data.length < limite) break
    }
    return mapa
  } catch (err) {
    console.warn(`[SupabaseSync] Error de red al leer ${tabla}:`, err)
    return null
  }
}

/**
 * Guarda o actualiza un registro en Supabase en segundo plano.
 * Si falla, no bloquea el estado local pero emite una notificación de error visible.
 */
export async function guardarEnSupabase(
  coleccion: ColeccionRecord,
  entidad: { id: string },
): Promise<string | undefined> {
  const tabla = TABLA_POR_COLECCION[coleccion]

  try {
    const fila = mapearA_DB(coleccion, entidad as Record<string, unknown>)
    const gestionado = COLECCIONES_CODIGO_SERVIDOR.has(coleccion)
    const upsert = clienteDb.from(tabla).upsert(fila)
    const respuesta = coleccion === 'herramientas'
      ? await clienteDb.rpc('guardar_herramienta_segura', { datos: fila })
      : await (gestionado ? upsert.select('codigo').single() : upsert)
    const { data, error } = respuesta.error?.code === 'PGRST202' && coleccion === 'herramientas'
      ? await upsert
      : respuesta
    if (error) {
      console.error(`[SupabaseSync] Error al sincronizar ${tabla} (${entidad.id}):`, error.code)
      const detalle = error.code === '23505'
        ? 'Ya existe un registro con el mismo código o identificador único.'
        : error.code === '42501' || error.message?.includes('row-level security')
          ? 'Tu usuario no tiene permisos para guardar; se requiere el rol admin u operador.'
          : 'El servidor no confirmó la operación.'
      notificarError(
        'No se pudo guardar en Supabase',
        `${detalle} El cambio solo está guardado en este navegador.`,
      )
      return
    }

    if (coleccion === 'herramientas') {
      // La bóveda escribe por RPC. Solo se consulta el código de la fila pública.
      const confirmacion = await clienteDb.from(tabla).select('codigo').eq('id', entidad.id).maybeSingle()
      return typeof confirmacion.data?.codigo === 'string' ? confirmacion.data.codigo : undefined
    }
    return typeof data?.codigo === 'string' ? data.codigo : undefined
  } catch (err) {
    console.error(`[SupabaseSync] Excepción al guardar ${tabla}:`, err)
    notificarError(
      `Fallo de conexión con Supabase`,
      err instanceof Error ? err.message : 'Error inesperado de red',
    )
  }
}

/**
 * Elimina un registro de Supabase.
 */
export async function eliminarDeSupabase(
  coleccion: ColeccionRecord,
  id: string,
): Promise<void> {
  const tabla = TABLA_POR_COLECCION[coleccion]

  try {
    const { error, count } = await clienteDb.from(tabla).delete({ count: 'exact' }).eq('id', id)
    if (error || count === 0) {
      console.error(`[SupabaseSync] Error al eliminar ${tabla} (${id}):`, error?.code)
      notificarError(
        'Cambio pendiente en Supabase',
        'El cambio se aplicó localmente. El servidor no confirmó la operación.',
      )
    }
  } catch (err) {
    console.error(`[SupabaseSync] Excepción al eliminar ${tabla}:`, err)
    notificarError('Eliminación pendiente', 'El servidor no confirmó la eliminación.')
  }
}

/**
 * Suscribe a eventos Realtime de Supabase para las tablas operativas.
 */
export function suscribirRealtime(
  onUpsert: (coleccion: ColeccionRecord, entidad: Record<string, unknown>) => void,
  onDelete: (coleccion: ColeccionRecord, id: string) => void,
) {
  const canalId = `sd-rt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  const channel = supabase.channel(canalId)

  for (const coleccion of TABLAS_SYNC) {
    // Realtime solo emite la fila pública de la herramienta, sin accesos.
    if (coleccion === 'herramientas') continue
    const tabla = TABLA_POR_COLECCION[coleccion]

    channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table: tabla },
      (payload) => {
        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          const entidad = mapearDe_DB(coleccion, payload.new as Record<string, unknown>)
          if (entidad.id) {
            onUpsert(coleccion, entidad)
            if (coleccion === 'proyectos') {
              const nombre = (entidad.nombre as string) || 'Proyecto'
              notificarInfo(
                'Proyecto sincronizado (Realtime)',
                `${nombre} ha sido ${payload.eventType === 'INSERT' ? 'creado' : 'actualizado'} en el servidor.`,
              )
            } else if (coleccion === 'actividades') {
              const titulo = (entidad.titulo as string) || 'Tarea'
              notificarInfo(
                'Tarea sincronizada (Realtime)',
                `"${titulo}" actualizada en el tablero.`,
              )
            }
          }
        } else if (payload.eventType === 'DELETE') {
          const id = (payload.old?.id ?? (payload.old as { ID?: string })?.ID) as string | undefined
          if (id) {
            onDelete(coleccion, id)
          }
        }
      },
    )
  }

  channel.subscribe((status, err) => {
    if (status === 'SUBSCRIBED') {
      console.log('[Realtime] Conectado exitosamente al canal en tiempo real de Supabase.')
    } else if (err) {
      console.warn('[Realtime] Estado del canal:', status, err.message)
    }
  })

  return () => {
    supabase.removeChannel(channel)
  }
}

/**
 * Consulta la configuración de la empresa desde Supabase.
 */
export async function cargarConfiguracionEmpresa(): Promise<DatosEmpresa | null> {
  try {
    const { data, error } = await clienteDb.from('empresa').select('*').limit(1).maybeSingle()
    if (error || !data) return null
    return {
      nombre: data.nombre,
      telefonos: data.telefonos,
      ubicacion: data.ubicacion,
      correo: data.correo,
      logo: data.logo,
      pie: data.pie ?? '',
      unidades: Array.isArray(data.unidades) ? data.unidades : [],
      hojaPendientes: data.hoja_pendientes ?? {},
      finanzas: data.finanzas ?? {},
    } as DatosEmpresa
  } catch {
    return null
  }
}

/**
 * Guarda o actualiza los datos corporativos de la empresa en Supabase.
 */
export async function guardarEmpresaEnSupabase(empresa: DatosEmpresa): Promise<void> {
  try {
    const { error } = await clienteDb.from('empresa').upsert({
      id: 'sd_empresa',
      nombre: empresa.nombre,
      telefonos: empresa.telefonos,
      ubicacion: empresa.ubicacion,
      correo: empresa.correo,
      logo: empresa.logo,
      pie: empresa.pie,
      unidades: empresa.unidades,
      hoja_pendientes: empresa.hojaPendientes,
      finanzas: empresa.finanzas,
      actualizado_en: new Date().toISOString(),
    })
    if (error) throw error
  } catch (err) {
    console.warn('[SupabaseSync] Error al guardar empresa:', err)
    notificarError('Configuración pendiente', 'El servidor no confirmó los cambios de empresa.')
  }
}

/**
 * Carga el catálogo de estados de proyecto desde Supabase.
 */
export async function cargarEstadosProyecto(): Promise<EstadoProyecto[] | null> {
  try {
    const { data, error } = await clienteDb
      .from('estados_proyecto')
      .select('*')
      .order('orden', { ascending: true })
    if (error || !data || data.length === 0) return null
    return data.map((d: Record<string, unknown>) => ({
      id: d.id as string,
      nombre: d.nombre as string,
      orden: (d.orden as number) ?? 0,
      color: (d.color as string) ?? '#05e4fd',
      esFinal: Boolean(d.es_final),
    }))
  } catch {
    return null
  }
}

/**
 * Guarda el catálogo de estados de proyecto en Supabase.
 */
export async function guardarEstadosProyectoEnSupabase(estados: EstadoProyecto[]): Promise<void> {
  try {
    const filas = estados.map((e) => ({
      id: e.id,
      nombre: e.nombre,
      orden: e.orden,
      color: e.color,
      es_final: e.esFinal,
    }))
    const { error } = await clienteDb.from('estados_proyecto').upsert(filas)
    if (error) throw error
  } catch (err) {
    console.warn('[SupabaseSync] Error al guardar estados:', err)
    notificarError('Estados de proyecto pendientes', 'El servidor no confirmó los cambios de estados.')
  }
}
