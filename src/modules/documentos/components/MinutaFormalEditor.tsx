import { useState } from 'react'
import {
  Plus,
  Trash2,
  Save,
  Copy,
  PenTool,
  UserCheck,
  Eye,
  EyeOff,
  Users,
  FilePlus2,
  BookOpenCheck,
  Printer,
  FileEdit,
} from 'lucide-react'
import {
  nuevoId,
  useDatos,
  type MinutaAsistente,
  type MinutaAcuerdo,
  type MinutaCampoExtra,
  type MinutaFirmante,
  type MinutaPuntoTratado,
  type MinutaReunion,
  type MinutaSeccionExtra,
} from '@/core/datos'
import { Button, Combobox } from '@/core/ui'
import { notificarExito } from '@/core/notificaciones'
import { FirmaCanvas } from './FirmaCanvas'

function fechaHoyTexto(): string {
  return new Date().toLocaleDateString('es-VE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

const CONSTANCIA_INDUCCION =
  'Se deja constancia de que las personas involucradas y mencionadas en esta minuta recibieron la inducción informativa sobre el funcionamiento, alcance y uso del módulo indicado, manifestando tener noción de la información impartida y quedar conformes.'

export function crearMinutaVacia(): MinutaReunion {
  return {
    id: nuevoId(),
    tipoMinuta: 'contenido',
    titulo: 'MINUTA DE REUNIÓN',
    subtitulo: '',
    fecha: fechaHoyTexto(),
    jornada: '',
    areasInvolucradas: '',
    impartidaPor: '',
    objetivo: '',
    camposExtra: [],
    asistentes: [{ id: nuevoId(), nombre: '', cargo: '', asistencia: 'Presente' }],
    tituloDesarrollo: 'Desarrollo de la inducción y aspectos tratados',
    puntosTratados: [{ id: nuevoId(), titulo: '', descripcion: '' }],
    tituloAcuerdos: 'Acuerdos y constancia operativa',
    acuerdos: [{ id: nuevoId(), punto: '', descripcion: '', responsable: '' }],
    seccionesExtra: [],
    constanciaConformidad: CONSTANCIA_INDUCCION,
    mostrarConstancia: true,
    incluirAutorizacion: false,
    modoImpresion: 'original_y_copia',
    firmantes: [
      {
        id: nuevoId(),
        nombre: '',
        cargo: '',
        rol: 'involucrado',
        etiquetaRol: 'Involucrado / Recibe información',
      },
      {
        id: nuevoId(),
        nombre: '',
        cargo: '',
        rol: 'imparte',
        etiquetaRol: 'Imparte la información',
      },
    ],
    usarBrandingSD: false,
    mostrarDatosGenerales: true,
    mostrarAsistentes: true,
    mostrarDesarrollo: true,
    mostrarAcuerdos: true,
    mostrarFirmas: true,
    piePagina: '',
    creadoEn: new Date().toISOString(),
  }
}

interface MinutaFormalEditorProps {
  minuta: MinutaReunion
  onChange: (minuta: MinutaReunion) => void
}

export function MinutaFormalEditor({ minuta, onChange }: MinutaFormalEditorProps) {
  const { estado, upsert, eliminar } = useDatos()
  const [firmaAbiertaId, setFirmaAbiertaId] = useState<string | null>(null)

  const guardadas = Object.values(estado.minutas ?? {}).sort((a, b) =>
    (b.actualizadoEn ?? b.creadoEn).localeCompare(a.actualizadoEn ?? a.creadoEn),
  )
  const colaboradores = Object.values(estado.colaboradores).filter((c) => c.activo)
  const proyectos = Object.values(estado.proyectos).sort((a, b) => a.nombre.localeCompare(b.nombre))
  const existeEnStore = Boolean(estado.minutas?.[minuta.id])

  function set<K extends keyof MinutaReunion>(campo: K, valor: MinutaReunion[K]) {
    onChange({ ...minuta, [campo]: valor })
  }

  function guardarMinuta() {
    const ahora = new Date().toISOString()
    const payload: MinutaReunion = { ...minuta, actualizadoEn: ahora }
    upsert('minutas', payload)
    notificarExito(
      existeEnStore ? 'Minuta actualizada' : 'Minuta guardada',
      payload.subtitulo || payload.titulo,
    )
    onChange(payload)
  }

  function nuevaMinuta() {
    setFirmaAbiertaId(null)
    onChange(crearMinutaVacia())
  }

  function duplicarMinuta() {
    setFirmaAbiertaId(null)
    const { codigo: _c, ...resto } = minuta
    void _c
    onChange({
      ...resto,
      id: nuevoId(),
      subtitulo: minuta.subtitulo ? `${minuta.subtitulo} (copia)` : 'Copia',
      creadoEn: new Date().toISOString(),
      actualizadoEn: undefined,
    })
  }

  function borrarMinuta() {
    if (!existeEnStore) return
    eliminar('minutas', minuta.id)
    notificarExito('Minuta eliminada')
    nuevaMinuta()
  }

  // --- Helpers para listas dinámicas ---
  function actualizarCampoExtra(id: string, patch: Partial<MinutaCampoExtra>) {
    set(
      'camposExtra',
      minuta.camposExtra.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    )
  }

  function actualizarAsistente(id: string, patch: Partial<MinutaAsistente>) {
    set(
      'asistentes',
      minuta.asistentes.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    )
  }

  function agregarColaboradorComoAsistente(colId: string) {
    const col = estado.colaboradores[colId]
    if (!col) return
    set('asistentes', [
      ...minuta.asistentes.filter((a) => a.nombre || a.cargo),
      {
        id: nuevoId(),
        nombre: col.nombre,
        cargo: col.titulo || col.rol || '',
        asistencia: 'Presente',
      },
    ])
  }

  function actualizarPunto(id: string, patch: Partial<MinutaPuntoTratado>) {
    set(
      'puntosTratados',
      minuta.puntosTratados.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    )
  }

  function actualizarAcuerdo(id: string, patch: Partial<MinutaAcuerdo>) {
    set(
      'acuerdos',
      minuta.acuerdos.map((ac) => (ac.id === id ? { ...ac, ...patch } : ac)),
    )
  }

  function actualizarSeccionExtra(id: string, patch: Partial<MinutaSeccionExtra>) {
    set(
      'seccionesExtra',
      minuta.seccionesExtra.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    )
  }

  function actualizarFirmante(id: string, patch: Partial<MinutaFirmante>) {
    set(
      'firmantes',
      minuta.firmantes.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    )
  }

  function sincronizarFirmantesDesdeAsistentes() {
    const existentes = new Set(
      minuta.firmantes.map((f) => f.nombre.trim().toLowerCase()).filter(Boolean),
    )
    const nuevos: MinutaFirmante[] = minuta.asistentes
      .filter((a) => a.nombre.trim() && !existentes.has(a.nombre.trim().toLowerCase()))
      .map((a) => ({
        id: nuevoId(),
        nombre: a.nombre,
        cargo: a.cargo,
        rol: 'involucrado',
        etiquetaRol: 'Involucrado / Recibe información',
      }))

    const limpios = minuta.firmantes.filter(
      (f) => f.nombre.trim() || f.rol !== 'involucrado' || f.firmaDataUrl,
    )
    set('firmantes', [...nuevos, ...limpios])
  }

  function aplicarPlantillaInduccion() {
    setFirmaAbiertaId(null)
    onChange({
      ...minuta,
      tipoMinuta: 'contenido',
      titulo: 'MINUTA DE REUNIÓN',
      subtitulo:
        minuta.subtitulo || 'Inducción y Presentación de Módulo — [Nombre del Módulo]',
      objetivo:
        minuta.objetivo ||
        'Dar a conocer el funcionamiento, alcance y uso operativo del módulo indicado a las personas involucradas, dejando constancia de su comprensión y conformidad.',
      tituloDesarrollo: 'Desarrollo de la inducción y aspectos del módulo',
      puntosTratados: [
        {
          id: nuevoId(),
          titulo: 'Presentación y alcance del módulo',
          descripcion:
            'Se explicó el propósito del módulo, sus pantallas principales y cómo se integra con el resto de la operación.',
        },
        {
          id: nuevoId(),
          titulo: 'Uso práctico y flujo de trabajo',
          descripcion:
            'Se demostró paso a paso el registro, consulta y validación de la información dentro del módulo.',
        },
        {
          id: nuevoId(),
          titulo: 'Origen de datos y consideraciones',
          descripcion:
            'Se aclaró de dónde provienen los datos mostrados y las pautas para mantener la información íntegra y actualizada.',
        },
      ],
      constanciaConformidad: CONSTANCIA_INDUCCION,
      mostrarConstancia: true,
    })
  }

  function cambiarModoLlenado(nuevoModo: 'contenido' | 'en_blanco') {
    if (nuevoModo === 'en_blanco') {
      onChange({
        ...minuta,
        tipoMinuta: 'en_blanco',
        fecha: '',
        jornada: '',
        areasInvolucradas: '',
        impartidaPor: '',
        objetivo: '',
        asistentes: [],
        puntosTratados: [],
        acuerdos: [],
      })
    } else {
      onChange({
        ...minuta,
        tipoMinuta: 'contenido',
        fecha: minuta.fecha || fechaHoyTexto(),
        asistentes:
          minuta.asistentes.length > 0
            ? minuta.asistentes
            : [{ id: nuevoId(), nombre: '', cargo: '', asistencia: 'Presente' }],
        puntosTratados:
          minuta.puntosTratados.length > 0
            ? minuta.puntosTratados
            : [{ id: nuevoId(), titulo: '', descripcion: '' }],
        acuerdos:
          minuta.acuerdos.length > 0
            ? minuta.acuerdos
            : [{ id: nuevoId(), punto: '', descripcion: '', responsable: '' }],
      })
    }
  }

  return (
    <div className="minf-editor">
      {/* Barra de archivo / minutas guardadas */}
      <div className="minf-barra">
        <div className="field" style={{ flex: '1 1 260px' }}>
          <span className="field__label">Minutas guardadas ({guardadas.length})</span>
          <Combobox
            opciones={[
              { valor: '', etiqueta: '— Borrador actual —' },
              ...guardadas.map((m) => ({
                valor: m.id,
                etiqueta: `${m.codigo ? m.codigo + ' · ' : ''}${m.subtitulo || m.titulo}${m.fecha ? ' (' + m.fecha + ')' : ''}`,
              })),
            ]}
            valor={existeEnStore ? minuta.id : ''}
            onCambio={(id) => {
              if (!id) return
              const encontrada = estado.minutas?.[id]
              if (encontrada) {
                setFirmaAbiertaId(null)
                onChange(encontrada)
              }
            }}
            placeholder="Abrir una minuta guardada…"
          />
        </div>

        <div className="minf-barra__acciones">
          <Button type="button" variant="ghost" onClick={nuevaMinuta}>
            <FilePlus2 size={14} /> Nueva
          </Button>
          <Button type="button" variant="ghost" onClick={duplicarMinuta}>
            <Copy size={14} /> Duplicar
          </Button>
          {existeEnStore && (
            <Button type="button" variant="danger" onClick={borrarMinuta}>
              <Trash2 size={14} /> Eliminar
            </Button>
          )}
          <Button type="button" onClick={guardarMinuta}>
            <Save size={14} /> {existeEnStore ? 'Actualizar' : 'Guardar minuta'}
          </Button>
        </div>
      </div>

      {/* Moldeador de branding, proyecto y secciones visibles */}
      <div className="minf-molde">
        <div className="minf-molde__fila">
          <div className="minf-caso-switch">
            <button
              type="button"
              className={'min-chip' + (minuta.tipoMinuta !== 'en_blanco' ? ' is-on' : '')}
              onClick={() => cambiarModoLlenado('contenido')}
            >
              <FileEdit size={13} /> Con contenido (imprimir y firmar manual)
            </button>
            <button
              type="button"
              className={'min-chip' + (minuta.tipoMinuta === 'en_blanco' ? ' is-on' : '')}
              onClick={() => cambiarModoLlenado('en_blanco')}
            >
              <Printer size={13} /> En blanco (imprimir para llenar a mano)
            </button>
            <Button type="button" variant="ghost" onClick={aplicarPlantillaInduccion}>
              <BookOpenCheck size={14} /> Plantilla: Inducción de módulo
            </Button>
          </div>
        </div>

        <div className="minf-molde__fila">
          <label className="pend-check">
            <input
              type="checkbox"
              checked={minuta.usarBrandingSD}
              onChange={(e) => set('usarBrandingSD', e.target.checked)}
            />
            <span>
              Incluir membrete y branding de <b>Systems Development</b> (desactivado = formato neutro)
            </span>
          </label>

          <div className="field" style={{ minWidth: 220 }}>
            <span className="field__label">Emisión / Impresión</span>
            <select
              className="field__input"
              value={minuta.modoImpresion ?? 'original_y_copia'}
              onChange={(e) =>
                set('modoImpresion', e.target.value as 'original_y_copia' | 'solo_original')
              }
            >
              <option value="original_y_copia">Original y copia (2 ejemplares)</option>
              <option value="solo_original">Solo original (sin mención de copia)</option>
            </select>
          </div>

          <div className="field" style={{ minWidth: 220 }}>
            <span className="field__label">
              Proyecto vinculado <span className="field__hint">(opcional)</span>
            </span>
            <Combobox
              opciones={[
                { valor: '', etiqueta: 'Reunión general (sin proyecto)' },
                ...proyectos.map((p) => ({
                  valor: p.id,
                  etiqueta: `${p.codigo ? p.codigo + ' · ' : ''}${p.nombre}`,
                })),
              ]}
              valor={minuta.proyectoId ?? ''}
              onCambio={(v) => set('proyectoId', v || undefined)}
            />
          </div>
        </div>

        <div className="min-bloques">
          <span className="min-bloques__tit">Secciones activas (moldeable)</span>
          <div className="min-bloques__chips">
            {(
              [
                ['mostrarDatosGenerales', '1. Datos generales'],
                ['mostrarAsistentes', '2. Lista de asistentes'],
                ['mostrarDesarrollo', '3. Desarrollo'],
                ['mostrarAcuerdos', '4. Acuerdos'],
                ['mostrarFirmas', '5. Firmas y autorización'],
              ] as const
            ).map(([clave, label]) => {
              const activo = minuta[clave]
              return (
                <button
                  key={clave}
                  type="button"
                  className={'min-chip' + (activo ? ' is-on' : '')}
                  onClick={() => set(clave, !activo)}
                >
                  {activo ? <Eye size={12} /> : <EyeOff size={12} />} {label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Encabezado del documento */}
      <fieldset className="minf-card">
        <legend className="minf-card__tit">Encabezado del documento</legend>
        <div className="minf-grid2">
          <label className="field">
            <span className="field__label">Título principal</span>
            <input
              className="field__input"
              value={minuta.titulo}
              onChange={(e) => set('titulo', e.target.value)}
              placeholder="MINUTA DE REUNIÓN"
            />
          </label>
          <label className="field">
            <span className="field__label">Subtítulo / Tema de la reunión</span>
            <input
              className="field__input"
              value={minuta.subtitulo}
              onChange={(e) => set('subtitulo', e.target.value)}
              placeholder="Ej. Inducción y Validación de Nuevo Reporte — Sistemas y Administración"
            />
          </label>
        </div>
        {!minuta.usarBrandingSD && (
          <label className="field">
            <span className="field__label">
              Pie de página <span className="field__hint">(opcional)</span>
            </span>
            <input
              className="field__input"
              value={minuta.piePagina}
              onChange={(e) => set('piePagina', e.target.value)}
              placeholder="Si se deja vacío, usa: Minuta de Reunión — Subtítulo"
            />
          </label>
        )}
      </fieldset>

      {/* 1. Datos Generales */}
      {minuta.mostrarDatosGenerales && (
        <fieldset className="minf-card">
          <div className="minf-card__head">
            <legend className="minf-card__tit">1. Datos generales</legend>
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                set('camposExtra', [
                  ...minuta.camposExtra,
                  { id: nuevoId(), etiqueta: '', valor: '' },
                ])
              }
            >
              <Plus size={13} /> Campo extra
            </Button>
          </div>

          <div className="minf-grid2">
            <label className="field">
              <span className="field__label">Fecha</span>
              <input
                className="field__input"
                value={minuta.fecha}
                onChange={(e) => set('fecha', e.target.value)}
                placeholder="16 de diciembre de 2026"
              />
            </label>
            <label className="field">
              <span className="field__label">Jornada / Horario</span>
              <input
                className="field__input"
                value={minuta.jornada}
                onChange={(e) => set('jornada', e.target.value)}
                placeholder="Ej. Jornada de la mañana"
              />
            </label>
            <label className="field">
              <span className="field__label">Áreas involucradas</span>
              <input
                className="field__input"
                value={minuta.areasInvolucradas}
                onChange={(e) => set('areasInvolucradas', e.target.value)}
                placeholder="Ej. Departamento de Sistemas y Administración"
              />
            </label>
            <label className="field">
              <span className="field__label">Impartida / Dirigida por</span>
              <input
                className="field__input"
                value={minuta.impartidaPor}
                onChange={(e) => set('impartidaPor', e.target.value)}
                placeholder="Nombre y cargo de quien imparte la reunión"
              />
            </label>
          </div>

          {minuta.camposExtra.map((c) => (
            <div className="minf-fila-din" key={c.id}>
              <input
                className="field__input"
                style={{ flex: '0 0 200px' }}
                value={c.etiqueta}
                onChange={(e) => actualizarCampoExtra(c.id, { etiqueta: e.target.value })}
                placeholder="Nombre del campo (ej. Lugar)"
              />
              <input
                className="field__input"
                style={{ flex: 1 }}
                value={c.valor}
                onChange={(e) => actualizarCampoExtra(c.id, { valor: e.target.value })}
                placeholder="Valor"
              />
              <button
                type="button"
                className="minf-btn-icon"
                onClick={() =>
                  set(
                    'camposExtra',
                    minuta.camposExtra.filter((x) => x.id !== c.id),
                  )
                }
                title="Quitar campo"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}

          <label className="field">
            <span className="field__label">Objetivo</span>
            <textarea
              className="field__input minf-textarea"
              rows={2}
              value={minuta.objetivo}
              onChange={(e) => set('objetivo', e.target.value)}
              placeholder="Propósito de la reunión o capacitación y qué constancia se deja…"
            />
          </label>
        </fieldset>
      )}

      {/* 2. Lista de Asistentes */}
      {minuta.mostrarAsistentes && (
        <fieldset className="minf-card">
          <div className="minf-card__head">
            <legend className="minf-card__tit">2. Lista de asistentes</legend>
            <div className="minf-card__acciones">
              {colaboradores.length > 0 && (
                <div style={{ minWidth: 190 }}>
                  <Combobox
                    opciones={colaboradores.map((c) => ({
                      valor: c.id,
                      etiqueta: `+ ${c.nombre}`,
                    }))}
                    valor=""
                    onCambio={agregarColaboradorComoAsistente}
                    placeholder="Agregar colaborador…"
                  />
                </div>
              )}
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  set('asistentes', [
                    ...minuta.asistentes,
                    { id: nuevoId(), nombre: '', cargo: '', asistencia: 'Presente' },
                  ])
                }
              >
                <Plus size={13} /> Asistente
              </Button>
            </div>
          </div>

          <div className="minf-lista-ed">
            {minuta.asistentes.map((a) => (
              <div className="minf-fila-din" key={a.id}>
                <input
                  className="field__input"
                  style={{ flex: '1 1 200px' }}
                  value={a.nombre}
                  onChange={(e) => actualizarAsistente(a.id, { nombre: e.target.value })}
                  placeholder="Nombre y Apellido"
                />
                <input
                  className="field__input"
                  style={{ flex: '1 1 220px' }}
                  value={a.cargo}
                  onChange={(e) => actualizarAsistente(a.id, { cargo: e.target.value })}
                  placeholder="Cargo / Área"
                />
                <input
                  className="field__input"
                  style={{ flex: '0 0 120px' }}
                  value={a.asistencia}
                  onChange={(e) => actualizarAsistente(a.id, { asistencia: e.target.value })}
                  placeholder="Presente"
                />
                <button
                  type="button"
                  className="minf-btn-icon"
                  onClick={() =>
                    set(
                      'asistentes',
                      minuta.asistentes.filter((x) => x.id !== a.id),
                    )
                  }
                  title="Quitar asistente"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </fieldset>
      )}

      {/* 3. Desarrollo / Puntos Tratados */}
      {minuta.mostrarDesarrollo && (
        <fieldset className="minf-card">
          <div className="minf-card__head">
            <legend className="minf-card__tit">3. Desarrollo / Puntos tratados</legend>
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                set('puntosTratados', [
                  ...minuta.puntosTratados,
                  { id: nuevoId(), titulo: '', descripcion: '' },
                ])
              }
            >
              <Plus size={13} /> Punto tratado
            </Button>
          </div>

          <label className="field">
            <span className="field__label">Título de la sección</span>
            <input
              className="field__input"
              value={minuta.tituloDesarrollo}
              onChange={(e) => set('tituloDesarrollo', e.target.value)}
              placeholder="Ej. Desarrollo de la inducción y aspectos técnicos tratados"
            />
          </label>

          <div className="minf-lista-ed">
            {minuta.puntosTratados.map((p, idx) => (
              <div className="minf-bloque-ed" key={p.id}>
                <div className="minf-fila-din">
                  <span className="minf-idx">{idx + 1}.</span>
                  <input
                    className="field__input"
                    style={{ flex: 1 }}
                    value={p.titulo}
                    onChange={(e) => actualizarPunto(p.id, { titulo: e.target.value })}
                    placeholder="Título del punto (aparece en negrita)"
                  />
                  <button
                    type="button"
                    className="minf-btn-icon"
                    onClick={() =>
                      set(
                        'puntosTratados',
                        minuta.puntosTratados.filter((x) => x.id !== p.id),
                      )
                    }
                    title="Quitar punto"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <textarea
                  className="field__input minf-textarea"
                  rows={2}
                  value={p.descripcion}
                  onChange={(e) => actualizarPunto(p.id, { descripcion: e.target.value })}
                  placeholder="Detalle de lo explicado, validado o informado…"
                />
              </div>
            ))}
          </div>
        </fieldset>
      )}

      {/* 4. Acuerdos y Constancia Operativa */}
      {minuta.mostrarAcuerdos && (
        <fieldset className="minf-card">
          <div className="minf-card__head">
            <legend className="minf-card__tit">4. Acuerdos y constancia operativa</legend>
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                set('acuerdos', [
                  ...minuta.acuerdos,
                  { id: nuevoId(), punto: '', descripcion: '', responsable: '' },
                ])
              }
            >
              <Plus size={13} /> Acuerdo
            </Button>
          </div>

          <label className="field">
            <span className="field__label">Título de la sección</span>
            <input
              className="field__input"
              value={minuta.tituloAcuerdos}
              onChange={(e) => set('tituloAcuerdos', e.target.value)}
              placeholder="Ej. Acuerdos y constancia operativa"
            />
          </label>

          <div className="minf-lista-ed">
            {minuta.acuerdos.map((ac) => (
              <div className="minf-bloque-ed" key={ac.id}>
                <div className="minf-fila-din">
                  <input
                    className="field__input"
                    style={{ flex: '1 1 200px' }}
                    value={ac.punto}
                    onChange={(e) => actualizarAcuerdo(ac.id, { punto: e.target.value })}
                    placeholder="Punto / Lineamiento"
                  />
                  <input
                    className="field__input"
                    style={{ flex: '1 1 180px' }}
                    value={ac.responsable}
                    onChange={(e) => actualizarAcuerdo(ac.id, { responsable: e.target.value })}
                    placeholder="Responsable"
                  />
                  <button
                    type="button"
                    className="minf-btn-icon"
                    onClick={() =>
                      set(
                        'acuerdos',
                        minuta.acuerdos.filter((x) => x.id !== ac.id),
                      )
                    }
                    title="Quitar acuerdo"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <textarea
                  className="field__input minf-textarea"
                  rows={2}
                  value={ac.descripcion}
                  onChange={(e) => actualizarAcuerdo(ac.id, { descripcion: e.target.value })}
                  placeholder="Descripción y alcance del acuerdo…"
                />
              </div>
            ))}
          </div>
        </fieldset>
      )}

      {/* Secciones adicionales moldeables */}
      {minuta.seccionesExtra.map((sec) => (
        <fieldset className="minf-card" key={sec.id}>
          <div className="minf-card__head">
            <legend className="minf-card__tit">Sección personalizada</legend>
            <div className="minf-card__acciones">
              <select
                className="field__input"
                value={sec.tipo}
                onChange={(e) =>
                  actualizarSeccionExtra(sec.id, { tipo: e.target.value as 'texto' | 'lista' })
                }
              >
                <option value="texto">Párrafo de texto</option>
                <option value="lista">Lista de viñetas</option>
              </select>
              <button
                type="button"
                className="minf-btn-icon"
                onClick={() =>
                  set(
                    'seccionesExtra',
                    minuta.seccionesExtra.filter((x) => x.id !== sec.id),
                  )
                }
                title="Eliminar sección"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          <input
            className="field__input"
            value={sec.titulo}
            onChange={(e) => actualizarSeccionExtra(sec.id, { titulo: e.target.value })}
            placeholder="Título de la sección"
          />

          {sec.tipo === 'texto' ? (
            <textarea
              className="field__input minf-textarea"
              rows={3}
              value={sec.contenido}
              onChange={(e) => actualizarSeccionExtra(sec.id, { contenido: e.target.value })}
              placeholder="Contenido de la sección…"
            />
          ) : (
            <textarea
              className="field__input minf-textarea"
              rows={3}
              value={sec.items.join('\n')}
              onChange={(e) => actualizarSeccionExtra(sec.id, { items: e.target.value.split('\n') })}
              placeholder="Escribe un punto por línea…"
            />
          )}
        </fieldset>
      ))}

      <div className="minf-add-sec">
        <Button
          type="button"
          variant="ghost"
          onClick={() =>
            set('seccionesExtra', [
              ...minuta.seccionesExtra,
              { id: nuevoId(), titulo: '', tipo: 'texto', contenido: '', items: [] },
            ])
          }
        >
          <Plus size={14} /> Agregar sección personalizada
        </Button>
      </div>

      {/* 5. Validación y Firmas (Involucrados + Quien imparte + Autoriza opcional) */}
      {minuta.mostrarFirmas && (
        <fieldset className="minf-card">
          <div className="minf-card__head">
            <legend className="minf-card__tit">5. Constancia de conformidad y firmas</legend>
            <div className="minf-card__acciones">
              <Button type="button" variant="ghost" onClick={sincronizarFirmantesDesdeAsistentes}>
                <Users size={13} /> Copiar involucrados de asistentes
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  set('firmantes', [
                    ...minuta.firmantes,
                    {
                      id: nuevoId(),
                      nombre: '',
                      cargo: '',
                      rol: 'involucrado',
                      etiquetaRol: 'Involucrado / Recibe información',
                    },
                  ])
                }
              >
                <UserCheck size={13} /> + Involucrado
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  set('firmantes', [
                    ...minuta.firmantes,
                    {
                      id: nuevoId(),
                      nombre: minuta.impartidaPor || '',
                      cargo: '',
                      rol: 'imparte',
                      etiquetaRol: 'Imparte la información',
                    },
                  ])
                }
              >
                <BookOpenCheck size={13} /> + Quien imparte
              </Button>
            </div>
          </div>

          <label className="pend-check">
            <input
              type="checkbox"
              checked={minuta.mostrarConstancia !== false}
              onChange={(e) => set('mostrarConstancia', e.target.checked)}
            />
            <span>Incluir párrafo de constancia de inducción y conformidad</span>
          </label>

          {minuta.mostrarConstancia !== false && (
            <textarea
              className="field__input minf-textarea"
              rows={2}
              value={minuta.constanciaConformidad ?? CONSTANCIA_INDUCCION}
              onChange={(e) => set('constanciaConformidad', e.target.value)}
              placeholder="Texto de respaldo indicando que los involucrados recibieron la información y quedan conformes…"
            />
          )}

          <label className="pend-check">
            <input
              type="checkbox"
              checked={Boolean(minuta.incluirAutorizacion)}
              onChange={(e) => {
                const activar = e.target.checked
                const tieneAutoriza = minuta.firmantes.some((f) => f.rol === 'autoriza')
                onChange({
                  ...minuta,
                  incluirAutorizacion: activar,
                  firmantes:
                    activar && !tieneAutoriza
                      ? [
                          ...minuta.firmantes,
                          {
                            id: nuevoId(),
                            nombre: '',
                            cargo: 'Jefe de Departamento',
                            rol: 'autoriza',
                            etiquetaRol: 'Autoriza — Jefe de Departamento',
                          },
                        ]
                      : minuta.firmantes,
                })
              }}
            />
            <span>
              Incluir firma aparte de <b>quien autoriza (Jefe de Departamento)</b> (opcional: activar si es distinto a quien imparte)
            </span>
          </label>

          <div className="minf-lista-ed">
            {minuta.firmantes
              .filter((f) => minuta.incluirAutorizacion || f.rol !== 'autoriza')
              .map((f) => {
                const abierta = firmaAbiertaId === f.id
                return (
                  <div
                    className={
                      'minf-bloque-ed' + (f.rol === 'autoriza' ? ' minf-bloque-ed--autoriza' : '')
                    }
                    key={f.id}
                  >
                    <div className="minf-fila-din">
                      <select
                        className="field__input"
                        style={{ flex: '0 0 210px' }}
                        value={f.rol}
                        onChange={(e) => {
                          const rol = e.target.value as 'involucrado' | 'imparte' | 'autoriza'
                          const etiquetaDefecto =
                            rol === 'autoriza'
                              ? 'Autoriza — Jefe de Departamento'
                              : rol === 'imparte'
                                ? 'Imparte la información'
                                : 'Involucrado / Recibe información'
                          actualizarFirmante(f.id, {
                            rol,
                            etiquetaRol: etiquetaDefecto,
                          })
                        }}
                      >
                        <option value="involucrado">Involucrado (debe firmar)</option>
                        <option value="imparte">Quien da la información</option>
                        <option value="autoriza">Quien autoriza (Jefe Dpto.)</option>
                      </select>
                      <input
                        className="field__input"
                        style={{ flex: '1 1 180px' }}
                        value={f.nombre}
                        onChange={(e) => actualizarFirmante(f.id, { nombre: e.target.value })}
                        placeholder="Nombre y Apellido"
                      />
                      <input
                        className="field__input"
                        style={{ flex: '1 1 180px' }}
                        value={f.cargo}
                        onChange={(e) => actualizarFirmante(f.id, { cargo: e.target.value })}
                        placeholder="Cargo / Área"
                      />
                      <Button
                        type="button"
                        variant={f.firmaDataUrl ? 'primary' : 'ghost'}
                        onClick={() => setFirmaAbiertaId(abierta ? null : f.id)}
                      >
                        <PenTool size={13} /> {f.firmaDataUrl ? 'Firmado ✓' : 'Firma digital'}
                      </Button>
                      <button
                        type="button"
                        className="minf-btn-icon"
                        onClick={() =>
                          set(
                            'firmantes',
                            minuta.firmantes.filter((x) => x.id !== f.id),
                          )
                        }
                        title="Quitar firmante"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    {abierta && (
                      <FirmaCanvas
                        nombre={f.nombre}
                        value={f.firmaDataUrl}
                        onChange={(dataUrl) => actualizarFirmante(f.id, { firmaDataUrl: dataUrl })}
                      />
                    )}
                  </div>
                )
              })}
          </div>
        </fieldset>
      )}
    </div>
  )
}
