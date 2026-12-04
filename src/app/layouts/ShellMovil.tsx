import { useEffect, useState, useMemo, useRef } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Home,
  FolderKanban,
  KanbanSquare,
  Wallet,
  Menu,
  LogOut,
  X,
  ChevronLeft,
} from 'lucide-react'
import { useAuth, ModalMiCuenta } from '@/modules/auth'
import { useDatos } from '@/core/datos'
import { RecordatoriosPagos } from '@/modules/herramientas'
import { BuscadorGlobal } from '@/core/buscador'
import { env } from '@/core/config/env'
import { useGestos, vibrar } from '@/core/hooks/useGestos'
import { DestinoModal } from '@/core/ui/destinoModal'
import { MODULOS_MOVIL } from './navMovil'

/** Lo que se alcanza con el pulgar: cuatro destinos y el acceso a todo lo demás. */
const NAV_MOVIL = [
  { to: '/inicio', label: 'Inicio', Icon: Home },
  { to: '/tablero', label: 'Tablero', Icon: KanbanSquare },
  { to: '/proyectos', label: 'Proyectos', Icon: FolderKanban },
  { to: '/cobranza', label: 'Cobros', Icon: Wallet },
]

function enlaceMovil({ to, label, Icon }: (typeof NAV_MOVIL)[number]) {
  return (
    <NavLink
      key={to}
      to={to}
      className={({ isActive }) => (isActive ? 'on' : '')}
      onClick={() => vibrar()}
    >
      <span className="movil__nav-icono">
        <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span>{label}</span>
    </NavLink>
  )
}

/**
 * Cáscara de la vista móvil.
 *
 * Se comporta como una aplicación, no como una página: deslizar desde el borde
 * izquierdo vuelve atrás, la navegación inferior llega al pulgar y el resto del
 * sistema se abre en una hoja inferior en vez de esconderse.
 */
export function ShellMovil() {
  const { user, signOut } = useAuth()
  const { estado } = useDatos()
  const nav = useNavigate()
  const ruta = useLocation()
  const [capa, setCapa] = useState<'menu' | 'cuenta' | null>(null)
  const [destinoModal, setDestinoModal] = useState<HTMLDivElement | null>(null)
  const hoja = capa === 'menu'
  const botonMenu = useRef<HTMLButtonElement>(null)
  const botonCerrar = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!hoja) return
    const disparador = botonMenu.current
    botonCerrar.current?.focus()
    return () => disparador?.focus()
  }, [hoja])

  // Encontrar colaborador vinculado
  const colabActual = useMemo(() => {
    if (!user) return null
    return (
      estado.colaboradores[user.id] ||
      Object.values(estado.colaboradores).find(
        (c) => c.contacto?.correo?.trim().toLowerCase() === user.email?.trim().toLowerCase(),
      ) ||
      null
    )
  }, [estado.colaboradores, user])

  const nombreUsuario =
    colabActual?.nombre ||
    (user?.user_metadata?.nombre as string) ||
    user?.email?.split('@')[0] ||
    'Usuario'

  const fotoPerfil =
    colabActual?.fotoPerfil || (user?.user_metadata?.fotoPerfil as string) || undefined

  const iniciales = useMemo(() => {
    const n = nombreUsuario.trim()
    const partes = n.split(/\s+/).filter(Boolean)
    if (partes.length >= 2 && partes[0][0] && partes[1][0]) {
      return (partes[0][0] + partes[1][0]).toUpperCase()
    }
    return (n.slice(0, 2) || 'US').toUpperCase()
  }, [nombreUsuario])

  // Al cambiar de pantalla se cierra la hoja y se sube el scroll: en una app,
  // una pantalla nueva empieza arriba.
  useEffect(() => {
    setCapa((actual) => actual === 'menu' ? null : actual)
    document.querySelector('.movil__main')?.scrollTo({ top: 0 })
  }, [ruta.pathname])

  const puedeVolver = ruta.pathname !== '/inicio'

  const refGestos = useGestos<HTMLDivElement>({
    onVolver: () => {
      if (!puedeVolver) return
      vibrar()
      nav(-1)
    },
  })

  const moduloActual = MODULOS_MOVIL.flatMap((g) => g.items)
    .reverse()
    .find((m) => ruta.pathname === m.to || ruta.pathname.startsWith(m.to + '/'))

  const enOtroModulo = !NAV_MOVIL.some(
    ({ to }) => ruta.pathname === to || ruta.pathname.startsWith(to + '/'),
  )

  return (
    <div className="movil" ref={refGestos}>
      <header className="movil__top" inert={capa !== null}>
        {puedeVolver ? (
          <button
            className="movil__volver"
            onClick={() => {
              vibrar()
              nav(-1)
            }}
            aria-label="Volver"
          >
            <ChevronLeft size={20} />
          </button>
        ) : (
          <img className="brand__logo" src="/marca-sd.png" alt="" aria-hidden="true" />
        )}

        <span className="movil__titulo">{moduloActual?.label ?? env.appName}</span>

        <BuscadorGlobal compacto />
        <button
          className="icono-btn"
          onClick={() => {
            vibrar()
            setCapa('cuenta')
          }}
          aria-label="Mi Cuenta"
          data-sonido="ninguno"
          title={`Mi Cuenta (${nombreUsuario})`}
          style={{ padding: 2 }}
        >
          {fotoPerfil ? (
            <img
              src={fotoPerfil}
              alt=""
              style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover' }}
            />
          ) : (
            <div className="user-avatar" style={{ width: 24, height: 24, fontSize: 10 }}>
              {iniciales}
            </div>
          )}
        </button>
      </header>

      <main className="movil__main" inert={capa !== null}>
        <DestinoModal.Provider value={destinoModal}>
          <Outlet />
        </DestinoModal.Provider>
      </main>

      <RecordatoriosPagos />

      {/* Hoja inferior con todo el sistema: en un teléfono, una barra de cuatro
          destinos no puede ser el único acceso a diecisiete pantallas. */}
      {hoja && (
        <div
          className="movil-hoja"
          id="modulos-movil"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modulos-movil-titulo"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setCapa(null)
          }}
        >
          <div className="movil-hoja__velo" onClick={() => setCapa(null)} />
          <div className="movil-hoja__panel">
            <div className="movil-hoja__asa" aria-hidden="true" />
            <header className="movil-hoja__cab">
              <h2 id="modulos-movil-titulo">Módulos</h2>
              <button
                ref={botonCerrar}
                type="button"
                className="icono-btn"
                onClick={() => setCapa(null)}
                aria-label="Cerrar menú"
              >
                <X size={16} />
              </button>
            </header>

            <div className="movil-hoja__cuerpo">
              {/* Tarjeta de usuario en la hoja móvil */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  background: 'color-mix(in srgb, var(--surface-2) 75%, transparent)',
                  borderRadius: 12,
                  border: '1px solid var(--border)',
                  marginBottom: 16,
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div
                    className="user-avatar"
                    style={{ width: 36, height: 36, fontSize: 13, flexShrink: 0 }}
                  >
                    {fotoPerfil ? <img src={fotoPerfil} alt="" /> : <span>{iniciales}</span>}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: 'var(--text)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {nombreUsuario}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--text-muted)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {user?.email}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    style={{ fontSize: 11.5, padding: '4px 10px' }}
                    data-sonido="ninguno"
                    onClick={() => {
                      vibrar()
                      setCapa('cuenta')
                    }}
                  >
                    Cuenta
                  </button>
                  <button
                    type="button"
                    className="icono-btn"
                    style={{ color: '#f87171' }}
                    onClick={() => {
                      vibrar()
                      setCapa(null)
                      void signOut()
                    }}
                    aria-label="Cerrar Sesión"
                    title="Cerrar Sesión"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
              </div>

              {MODULOS_MOVIL.map((g) => (
                <section key={g.grupo}>
                  <h3 className="movil-hoja__grupo">{g.grupo}</h3>
                  <div className="movil-hoja__rejilla">
                    {g.items.map((m) => (
                      <NavLink
                        key={m.to}
                        to={m.to}
                        className={({ isActive }) =>
                          'movil-hoja__item' + (isActive ? ' is-on' : '')
                        }
                        end={m.to === '/reuniones'}
                        onClick={() => {
                          vibrar()
                          setCapa(null)
                        }}
                      >
                        <m.Icon size={19} strokeWidth={1.75} />
                        <span>{m.label}</span>
                      </NavLink>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}

      <nav className="movil__nav" aria-label="Navegación principal" inert={capa !== null}>
        {NAV_MOVIL.slice(0, 2).map(enlaceMovil)}

        <button
          ref={botonMenu}
          type="button"
          className="movil__nav-menu"
          data-current={enOtroModulo || undefined}
          onClick={() => {
            vibrar()
            setCapa('menu')
          }}
          aria-haspopup="dialog"
          aria-expanded={hoja}
          aria-controls={hoja ? 'modulos-movil' : undefined}
        >
          <span className="movil__nav-menu-icono">
            <Menu size={22} aria-hidden="true" />
          </span>
          <span>Menú</span>
        </button>

        {NAV_MOVIL.slice(2).map(enlaceMovil)}
      </nav>

      <div ref={setDestinoModal} />
      <DestinoModal.Provider value={destinoModal}>
        <ModalMiCuenta abierto={capa === 'cuenta'} onCerrar={() => setCapa(null)} />
      </DestinoModal.Provider>
    </div>
  )
}
