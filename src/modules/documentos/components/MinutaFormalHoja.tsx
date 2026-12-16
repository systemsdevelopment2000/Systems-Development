import type { MinutaReunion } from '@/core/datos'
import { CabeceraSD, PieSD } from '@/core/ui'

interface MinutaFormalHojaProps {
  minuta: MinutaReunion
  ejemplar?: 'ORIGINAL' | 'COPIA'
}

const ETIQUETA_ROL_DEFECTO: Record<'involucrado' | 'imparte' | 'autoriza', string> = {
  involucrado: 'Involucrado / Recibe información',
  imparte: 'Imparte la información',
  autoriza: 'Autoriza — Jefe de Departamento',
}

/**
 * Hoja imprimible de la minuta formal.
 * Soporta modo con contenido (para imprimir y firmar manual o en pantalla) y
 * modo en blanco (para llenar a mano), con o sin branding de SD.
 */
export function MinutaFormalHoja({ minuta, ejemplar }: MinutaFormalHojaProps) {
  let numSeccion = 0
  const sig = () => ++numSeccion
  const enBlanco = minuta.tipoMinuta === 'en_blanco'

  const involucradosYImparte = minuta.firmantes.filter((f) => f.rol !== 'autoriza')
  const autorizadores =
    minuta.incluirAutorizacion === false
      ? []
      : minuta.firmantes.filter((f) => f.rol === 'autoriza')

  const asistentesRender =
    enBlanco && minuta.asistentes.length === 0
      ? Array.from({ length: 5 }, (_, i) => ({
          id: `b-asist-${i}`,
          nombre: '',
          cargo: '',
          asistencia: '',
        }))
      : minuta.asistentes

  const puntosRender =
    enBlanco && minuta.puntosTratados.length === 0
      ? Array.from({ length: 5 }, (_, i) => ({
          id: `b-pto-${i}`,
          titulo: '',
          descripcion: '',
        }))
      : minuta.puntosTratados

  const acuerdosRender =
    enBlanco && minuta.acuerdos.length === 0
      ? Array.from({ length: 4 }, (_, i) => ({
          id: `b-ac-${i}`,
          punto: '',
          descripcion: '',
          responsable: '',
        }))
      : minuta.acuerdos

  const valorDato = (v?: string) => (v && v.trim() ? v : enBlanco ? '' : '—')

  const contenido = (
    <>
      {!minuta.usarBrandingSD && (
        <header className="minf-cab">
          <div className="minf-cab__fila">
            <div>
              <h1 className="minf-cab__tit">{minuta.titulo || 'MINUTA DE REUNIÓN'}</h1>
              {minuta.subtitulo ? (
                <p className="minf-cab__sub">{minuta.subtitulo}</p>
              ) : enBlanco ? (
                <div className="minf-linea-sub" />
              ) : null}
            </div>
            {ejemplar && <span className="minf-ejemplar">{ejemplar}</span>}
          </div>
          <div className="minf-cab__regla" />
        </header>
      )}

      {minuta.usarBrandingSD && (
        <div className="mb__titfila">
          <div>
            <h2 className="mb__titulo">{minuta.titulo || 'MINUTA DE REUNIÓN'}</h2>
            {minuta.subtitulo && <span className="mb__sub">{minuta.subtitulo}</span>}
          </div>
          {ejemplar && <span className="minf-ejemplar">{ejemplar}</span>}
        </div>
      )}

      {minuta.mostrarDatosGenerales && (
        <section className="minf-sec">
          <h2 className="minf-sec__tit">{sig()}. DATOS GENERALES</h2>
          <table className="minf-tabla-datos">
            <tbody>
              <tr>
                <th>Fecha</th>
                <td className={enBlanco && !minuta.fecha ? 'minf-celda-blanco' : undefined}>
                  {valorDato(minuta.fecha)}
                </td>
                <th>Jornada</th>
                <td className={enBlanco && !minuta.jornada ? 'minf-celda-blanco' : undefined}>
                  {valorDato(minuta.jornada)}
                </td>
              </tr>
              <tr>
                <th>Áreas Involucradas</th>
                <td
                  className={
                    enBlanco && !minuta.areasInvolucradas ? 'minf-celda-blanco' : undefined
                  }
                >
                  {valorDato(minuta.areasInvolucradas)}
                </td>
                <th>Impartida por</th>
                <td className={enBlanco && !minuta.impartidaPor ? 'minf-celda-blanco' : undefined}>
                  {valorDato(minuta.impartidaPor)}
                </td>
              </tr>
              {minuta.camposExtra.map((c) => (
                <tr key={c.id}>
                  <th>{c.etiqueta || 'Campo'}</th>
                  <td colSpan={3} className={enBlanco && !c.valor ? 'minf-celda-blanco' : undefined}>
                    {valorDato(c.valor)}
                  </td>
                </tr>
              ))}
              <tr>
                <th>Objetivo</th>
                <td
                  colSpan={3}
                  className={
                    enBlanco && !minuta.objetivo ? 'minf-celda-blanco minf-celda-alta' : undefined
                  }
                >
                  {valorDato(minuta.objetivo)}
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      )}

      {minuta.mostrarAsistentes && (
        <section className="minf-sec">
          <h2 className="minf-sec__tit">{sig()}. LISTA DE ASISTENTES E INVOLUCRADOS</h2>
          <table className="minf-tabla">
            <thead>
              <tr>
                <th>Nombre y Apellido</th>
                <th>Cargo / Área</th>
                <th className="minf-col-asist">Asistencia</th>
              </tr>
            </thead>
            <tbody>
              {asistentesRender.length === 0 ? (
                <tr>
                  <td colSpan={3} className="minf-vacio">
                    Sin asistentes registrados.
                  </td>
                </tr>
              ) : (
                asistentesRender.map((a) => (
                  <tr key={a.id}>
                    <td className={enBlanco && !a.nombre ? 'minf-celda-blanco' : undefined}>
                      {valorDato(a.nombre)}
                    </td>
                    <td className={enBlanco && !a.cargo ? 'minf-celda-blanco' : undefined}>
                      {valorDato(a.cargo)}
                    </td>
                    <td
                      className={
                        'minf-col-asist' +
                        (enBlanco && !a.asistencia ? ' minf-celda-blanco' : '')
                      }
                    >
                      {enBlanco ? a.asistencia : a.asistencia || 'Presente'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      )}

      {minuta.mostrarDesarrollo && (
        <section className="minf-sec">
          <h2 className="minf-sec__tit">
            {sig()}. {(minuta.tituloDesarrollo || 'DESARROLLO Y ASPECTOS TRATADOS').toUpperCase()}
          </h2>
          {puntosRender.length === 0 ? (
            <p className="minf-vacio">Sin puntos registrados.</p>
          ) : enBlanco && puntosRender.every((p) => !p.titulo && !p.descripcion) ? (
            <div className="minf-renglones">
              {puntosRender.map((p) => (
                <div className="minf-renglon-item" key={p.id}>
                  <span className="minf-renglon-punto">•</span>
                  <div className="minf-renglon-lineas">
                    <span className="minf-linea-blanco" />
                    <span className="minf-linea-blanco" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <ul className="minf-lista">
              {puntosRender.map((p) => (
                <li key={p.id}>
                  {p.titulo && <strong>{p.titulo}: </strong>}
                  <span>{p.descripcion}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {minuta.mostrarAcuerdos && (
        <section className="minf-sec">
          <h2 className="minf-sec__tit">
            {sig()}. {(minuta.tituloAcuerdos || 'ACUERDOS Y CONSTANCIA OPERATIVA').toUpperCase()}
          </h2>
          <table className="minf-tabla">
            <thead>
              <tr>
                <th className="minf-col-punto">Punto / Lineamiento</th>
                <th>Descripción y Alcance</th>
                <th className="minf-col-resp">Responsable</th>
              </tr>
            </thead>
            <tbody>
              {acuerdosRender.length === 0 ? (
                <tr>
                  <td colSpan={3} className="minf-vacio">
                    Sin acuerdos registrados.
                  </td>
                </tr>
              ) : (
                acuerdosRender.map((ac) => (
                  <tr key={ac.id}>
                    <td
                      className={
                        'minf-col-punto' + (enBlanco && !ac.punto ? ' minf-celda-blanco' : '')
                      }
                    >
                      {ac.punto ? <strong>{ac.punto}</strong> : enBlanco ? '' : '—'}
                    </td>
                    <td className={enBlanco && !ac.descripcion ? 'minf-celda-blanco' : undefined}>
                      {valorDato(ac.descripcion)}
                    </td>
                    <td
                      className={
                        'minf-col-resp' +
                        (enBlanco && !ac.responsable ? ' minf-celda-blanco' : '')
                      }
                    >
                      {valorDato(ac.responsable)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      )}

      {minuta.seccionesExtra.map((sec) => (
        <section className="minf-sec" key={sec.id}>
          <h2 className="minf-sec__tit">
            {sig()}. {(sec.titulo || 'SECCIÓN ADICIONAL').toUpperCase()}
          </h2>
          {sec.tipo === 'texto' ? (
            <p className="minf-texto-libre">{sec.contenido || (enBlanco ? '' : '—')}</p>
          ) : (
            <ul className="minf-lista">
              {sec.items.filter(Boolean).map((it, idx) => (
                <li key={idx}>{it}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {minuta.mostrarConstancia !== false && Boolean(minuta.constanciaConformidad?.trim()) && (
        <section className="minf-sec minf-constancia">
          <p className="minf-constancia__texto">{minuta.constanciaConformidad}</p>
        </section>
      )}

      {minuta.mostrarFirmas && (
        <section className="minf-sec minf-sec--evitar-corte">
          <h2 className="minf-sec__tit">{sig()}. VALIDACIÓN Y FIRMAS</h2>

          {involucradosYImparte.length > 0 && (
            <div className="minf-firmas-grid">
              {involucradosYImparte.map((f) => (
                <div
                  className={'minf-firma' + (f.rol === 'imparte' ? ' minf-firma--imparte' : '')}
                  key={f.id}
                >
                  <div className="minf-firma__espacio">
                    {f.firmaDataUrl && (
                      <img
                        className="minf-firma__img"
                        src={f.firmaDataUrl}
                        alt={`Firma de ${f.nombre}`}
                      />
                    )}
                  </div>
                  <div className="minf-firma__linea" />
                  <p className="minf-firma__nombre">
                    {f.nombre || (enBlanco ? '______________________' : 'Nombre y Apellido')}
                  </p>
                  <p className="minf-firma__cargo">
                    {f.cargo || (enBlanco ? 'Cargo / Área' : 'Cargo / Área')}
                  </p>
                  <p className="minf-firma__rol">
                    {f.etiquetaRol || ETIQUETA_ROL_DEFECTO[f.rol]}
                  </p>
                </div>
              ))}
            </div>
          )}

          {autorizadores.length > 0 && (
            <div className="minf-autoriza-bloque">
              <p className="minf-autoriza-bloque__tit">Autorización (Jefe de Departamento)</p>
              <div className="minf-firmas-grid minf-firmas-grid--autoriza">
                {autorizadores.map((f) => (
                  <div className="minf-firma minf-firma--autoriza" key={f.id}>
                    <div className="minf-firma__espacio">
                      {f.firmaDataUrl && (
                        <img
                          className="minf-firma__img"
                          src={f.firmaDataUrl}
                          alt={`Firma de ${f.nombre}`}
                        />
                      )}
                    </div>
                    <div className="minf-firma__linea" />
                    <p className="minf-firma__nombre">
                      {f.nombre || (enBlanco ? '______________________' : 'Jefe de Departamento')}
                    </p>
                    <p className="minf-firma__cargo">{f.cargo || 'Jefe de Departamento'}</p>
                    <p className="minf-firma__rol minf-firma__rol--autoriza">
                      {f.etiquetaRol || ETIQUETA_ROL_DEFECTO.autoriza}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {involucradosYImparte.length === 0 && autorizadores.length === 0 && (
            <p className="minf-vacio">Agrega los firmantes en el editor.</p>
          )}
        </section>
      )}

      {!minuta.usarBrandingSD && (
        <footer className="minf-pie">
          <span>
            {minuta.piePagina ||
              `Minuta de Reunión${minuta.subtitulo ? ' — ' + minuta.subtitulo : ''}`}
          </span>
          <span>
            {ejemplar ? `${ejemplar}${minuta.codigo ? ' · ' + minuta.codigo : ''}` : minuta.codigo || ''}
          </span>
        </footer>
      )}
    </>
  )

  if (minuta.usarBrandingSD) {
    return (
      <article className="mb minf-hoja minf-hoja--sd">
        <CabeceraSD />
        <div className="mb__cuerpo">{contenido}</div>
        <PieSD />
      </article>
    )
  }

  return <article className="minf-hoja minf-hoja--neutra">{contenido}</article>
}
