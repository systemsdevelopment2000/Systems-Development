import { useMemo } from 'react'
import { useDatos, nuevoId } from '@/core/datos'
import type { MetodologiaTrabajo } from '@/core/datos/tipos'
import { PREFIJOS, siguienteCodigo } from '@/core/lib/codigos'
import {
  PLANTILLAS_PREDEFINIDAS,
  crearMetodologiaDesdePlantilla,
  type PlantillaMetodologiaDef,
} from '../lib/plantillasMetodologia'

export function useMetodologias() {
  const { estado, upsert, eliminar } = useDatos()

  const metodologias = useMemo(() => {
    const mapa = estado.metodologias || {}
    return Object.values(mapa).sort((a, b) => {
      // Activas primero, luego orden por código o título
      if (a.activa !== b.activa) return a.activa ? -1 : 1
      return (a.codigo || '').localeCompare(b.codigo || '')
    })
  }, [estado.metodologias])

  function generarCodigo() {
    const usados = Object.values(estado.metodologias || {}).map((m) => m.codigo)
    return siguienteCodigo(PREFIJOS.metodologias, usados)
  }

  function crear(datos: Omit<MetodologiaTrabajo, 'id' | 'codigo' | 'creadoEn'>) {
    const id = nuevoId()
    const nueva: MetodologiaTrabajo = {
      ...datos,
      id,
      codigo: generarCodigo(),
      creadoEn: new Date().toISOString(),
    }
    upsert('metodologias', nueva)
    return id
  }

  function actualizar(metodologia: MetodologiaTrabajo) {
    const actual = estado.metodologias?.[metodologia.id]
    upsert('metodologias', {
      ...actual,
      ...metodologia,
      codigo: metodologia.codigo || actual?.codigo || generarCodigo(),
      creadoEn: metodologia.creadoEn || actual?.creadoEn || new Date().toISOString(),
    })
  }

  function borrar(id: string) {
    eliminar('metodologias', id)
  }

  function duplicar(id: string) {
    const original = estado.metodologias?.[id]
    if (!original) return
    const idNuevo = nuevoId()
    const copia: MetodologiaTrabajo = {
      ...original,
      id: idNuevo,
      codigo: generarCodigo(),
      titulo: `${original.titulo} (Copia)`,
      fases: original.fases.map((f) => ({ ...f, id: nuevoId() })),
      imagenes: original.imagenes.map((img) => ({ ...img, id: nuevoId() })),
      creadoEn: new Date().toISOString(),
    }
    upsert('metodologias', copia)
  }

  function toggleActiva(id: string) {
    const actual = estado.metodologias?.[id]
    if (!actual) return
    actualizar({
      ...actual,
      activa: !actual.activa,
    })
  }

  function cargarDesdePlantilla(plantilla: PlantillaMetodologiaDef) {
    const nueva = crearMetodologiaDesdePlantilla(plantilla, generarCodigo())
    upsert('metodologias', nueva)
    return nueva.id
  }

  function obtenerPorId(id: string): MetodologiaTrabajo | undefined {
    return estado.metodologias?.[id]
  }

  return {
    metodologias,
    plantillasDisponibles: PLANTILLAS_PREDEFINIDAS,
    crear,
    actualizar,
    eliminar: borrar,
    duplicar,
    toggleActiva,
    cargarDesdePlantilla,
    obtenerPorId,
  }
}
