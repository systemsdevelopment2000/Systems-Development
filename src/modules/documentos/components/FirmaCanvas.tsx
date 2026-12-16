import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Eraser } from 'lucide-react'

interface FirmaCanvasProps {
  value?: string
  onChange: (dataUrl: string | undefined) => void
  nombre?: string
}

/**
 * Lienzo táctil y de ratón para capturar firma manuscrita en pantalla.
 * Exporta PNG transparente para superponerlo sobre la línea de firma en el PDF.
 */
export function FirmaCanvas({ value, onChange, nombre }: FirmaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [dibujando, setDibujando] = useState(false)
  const [tieneTrazos, setTieneTrazos] = useState(Boolean(value))
  const ultimoPunto = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (!value) {
      setTieneTrazos(false)
      return
    }

    const img = new Image()
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      setTieneTrazos(true)
    }
    img.src = value
  }, [value])

  function obtenerCoords(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    }
  }

  function iniciarTrazo(e: PointerEvent<HTMLCanvasElement>) {
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.setPointerCapture(e.pointerId)
    const pt = obtenerCoords(e)
    ultimoPunto.current = pt
    setDibujando(true)
    setTieneTrazos(true)

    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#111827'
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, 1.1, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  function moverTrazo(e: PointerEvent<HTMLCanvasElement>) {
    if (!dibujando) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !ultimoPunto.current) return

    const pt = obtenerCoords(e)
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 2.2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(ultimoPunto.current.x, ultimoPunto.current.y)
    ctx.lineTo(pt.x, pt.y)
    ctx.stroke()
    ultimoPunto.current = pt
  }

  function finalizarTrazo(e: PointerEvent<HTMLCanvasElement>) {
    if (!dibujando) return
    setDibujando(false)
    ultimoPunto.current = null
    const canvas = canvasRef.current
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId)
    }
    if (canvas) {
      onChange(canvas.toDataURL('image/png'))
    }
  }

  function limpiar() {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    setTieneTrazos(false)
    onChange(undefined)
  }

  return (
    <div className="minf-pad">
      <div className="minf-pad__head">
        <span>Firma en pantalla{nombre ? ` · ${nombre}` : ''}</span>
        {tieneTrazos && (
          <button type="button" className="minf-pad__clear" onClick={limpiar}>
            <Eraser size={12} /> Limpiar
          </button>
        )}
      </div>
      <div className="minf-pad__area">
        <canvas
          ref={canvasRef}
          width={360}
          height={110}
          className="minf-pad__canvas"
          onPointerDown={iniciarTrazo}
          onPointerMove={moverTrazo}
          onPointerUp={finalizarTrazo}
          onPointerCancel={finalizarTrazo}
        />
        <span className="minf-pad__guia" aria-hidden="true" />
        {!tieneTrazos && <span className="minf-pad__hint">Dibuja la firma aquí (o déjalo vacío para firmar a mano)</span>}
      </div>
    </div>
  )
}
