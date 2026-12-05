import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowDown, ArrowUp, Copy, FlipHorizontal, ImagePlus, Layers, Loader2, RotateCw, Search, Trash2, Upload, X,
} from 'lucide-react'
import { BIBLIOTECA, CATEGORIAS, buscar } from './biblioteca.js'
import { anguloDesde, capaEn, limitar, TAM_MAX, TAM_MIN } from './capas.js'
import { CATEGORIAS_ICONOS, ICONOS, buscarIconos, cargarLucide, pascal, svgIcono, urlSvg } from './iconos.js'

function useLucide(activo = true) {
  const [todos, setTodos] = useState(null)
  useEffect(() => {
    if (!activo) return
    let vivo = true
    cargarLucide().then((t) => vivo && setTodos(t))
    return () => { vivo = false }
  }, [activo])
  return todos
}

// Vista previa rapida en el DOM, sin pasar por una imagen.
const IconoLinea = ({ todos, id, className, grosor = 2 }) => {
  const nodo = todos?.[pascal(id)]
  if (!nodo) return <span className={className} />
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={grosor} strokeLinecap="round" strokeLinejoin="round" className={className}>
      {nodo[2].map(([tag, at], i) => {
        const Tag = tag
        return <Tag key={i} {...at} />
      })}
    </svg>
  )
}

export const MAX_ARCHIVO_MB = 15

export function ModalBiblioteca({ abierto, onCerrar, onElegir, onSubir }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [tipo, setTipo] = useState('linea')
  const todos = useLucide(abierto && tipo === 'linea')
  const archivo = useRef(null)
  const busqueda = useRef(null)

  useEffect(() => {
    if (!abierto) return
    busqueda.current?.focus()
    const tecla = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [abierto, onCerrar])

  if (!abierto) return null
  const linea = tipo === 'linea'
  const lista = linea ? buscarIconos(q, cat, todos) : buscar(q, cat)
  const categorias = linea ? CATEGORIAS_ICONOS : CATEGORIAS
  const total = linea ? ICONOS.length : BIBLIOTECA.length
  const cambiarTipo = (t) => { setTipo(t); setCat('') }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-6" onClick={onCerrar}>
      <div className="flex h-[85dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-gray-200 p-3 sm:p-4">
          <div className="relative min-w-0 flex-1">
            <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" />
            <input ref={busqueda} value={q} onChange={(e) => setQ(e.target.value)} placeholder={linea ? 'Buscar: chef, café, tienda… (también en inglés)' : 'Buscar: hamburguesa, café, regalo…'}
              className="w-full rounded-lg border border-gray-300 py-2 pr-3 pl-9 text-base focus:border-brand focus:outline-none" />
          </div>
          <button onClick={() => archivo.current?.click()}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white hover:bg-brand-oscuro">
            <Upload size={16} /> <span className="hidden sm:inline">Subir la mía</span>
          </button>
          <input ref={archivo} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onSubir(f) }} />
          <button onClick={onCerrar} className="shrink-0 rounded-lg p-2 text-gray-500 hover:bg-gray-100" aria-label="Cerrar"><X size={18} /></button>
        </div>

        <div className="flex shrink-0 gap-1 border-b border-gray-100 px-3 pt-2 sm:px-4">
          {[['linea', 'Iconos de línea'], ['color', 'Ilustraciones a color']].map(([k, etq]) => (
            <button key={k} onClick={() => cambiarTipo(k)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${tipo === k ? 'border-brand text-brand' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
              {etq}
            </button>
          ))}
        </div>

        <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto border-b border-gray-100 px-3 py-2 sm:px-4">
          {['', ...categorias].map((c) => (
            <button key={c || 'todas'} onClick={() => setCat(c)}
              className={`shrink-0 rounded-full px-3 py-1 text-sm ${cat === c ? 'bg-brand text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
              {c || `Todas (${total})`}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          {linea && !todos ? (
            <div className="flex h-full items-center justify-center"><Loader2 size={28} className="animate-spin text-brand" /></div>
          ) : linea && lista.length ? (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
              {lista.map((i) => (
                <button key={i.id} onClick={() => onElegir({ icono: i.id, nombre: i.nombre, src: '' })} title={i.nombre}
                  className="flex flex-col items-center gap-1 rounded-xl p-2 text-gray-800 hover:bg-brand/5 hover:text-brand focus:bg-brand/10 focus:outline-none">
                  <IconoLinea todos={todos} id={i.id} className="h-10 w-10 sm:h-12 sm:w-12" grosor={1.75} />
                  <span className="w-full truncate text-center text-xs text-gray-600">{i.nombre}</span>
                </button>
              ))}
            </div>
          ) : lista.length ? (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
              {lista.map((i) => (
                <button key={i.id} onClick={() => onElegir(i)} title={i.nombre}
                  className="flex flex-col items-center gap-1 rounded-xl p-2 hover:bg-brand/5 focus:bg-brand/10 focus:outline-none">
                  <img src={i.src} alt="" loading="lazy" className="h-12 w-12 sm:h-14 sm:w-14" />
                  <span className="w-full truncate text-center text-xs text-gray-600">{i.nombre}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-gray-500">
              Nada con «{q}». Prueba otra palabra o sube tu propia imagen.
            </p>
          )}
        </div>
        <p className="shrink-0 border-t border-gray-100 px-4 py-2 text-xs text-gray-500">
          {linea ? 'Iconos de Lucide: al agregarlos les cambias el color y el grosor del trazo.'
            : 'Tu imagen queda mejor en PNG sin fondo. Si tiene un fondo liso (blanco o de un color), la app lo quita.'}
        </p>
      </div>
    </div>
  )
}

const Mini = ({ capa, todos }) => {
  const giro = { transform: `rotate(${capa.rot}deg) scaleX(${capa.flip ? -1 : 1})` }
  if (capa.tipo === 'icono') {
    const svg = svgIcono(todos, capa.icono, capa.color, capa.grosor)
    return svg ? <img src={urlSvg(svg)} alt="" className="h-full w-full object-contain" style={giro} /> : null
  }
  return <img src={capa.miniatura || capa.src} alt="" className="h-full w-full object-contain" style={giro} />
}

const BotonIcono = ({ titulo, children, peligro, ...p }) => (
  <button title={titulo} aria-label={titulo} {...p}
    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border disabled:opacity-40 ${peligro
      ? 'border-red-200 text-red-600 hover:bg-red-50' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}>
    {children}
  </button>
)

export function PanelImagenes({ capas, sel, onSel, onAbrir, onCambio, onBorrar, onDuplicar, onOrden, Deslizador, Casilla, Color }) {
  const todos = useLucide(capas.some((c) => c.tipo === 'icono'))
  const actual = capas.find((c) => c.id === sel)
  const i = capas.findIndex((c) => c.id === sel)
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {capas.map((c) => (
          <button key={c.id} onClick={() => onSel(c.id)} title={c.nombre}
            className={`h-14 w-14 rounded-lg border-2 bg-gray-50 p-1 ${c.id === sel ? 'border-brand' : 'border-transparent hover:border-gray-300'}`}>
            <Mini capa={c} todos={todos} />
          </button>
        ))}
        <button onClick={onAbrir}
          className="flex h-14 min-w-14 items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 px-3 text-sm font-semibold text-gray-600 hover:border-brand hover:text-brand">
          <ImagePlus size={18} /> {capas.length ? '' : 'Agregar imagen'}
        </button>
      </div>

      {actual ? (
        <div className="mt-3 space-y-2 rounded-lg border border-gray-200 p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-auto min-w-0 truncate text-sm font-semibold text-gray-800">{actual.nombre}</span>
            <BotonIcono titulo="Voltear" onClick={() => onCambio(actual.id, { flip: !actual.flip })}><FlipHorizontal size={16} /></BotonIcono>
            <BotonIcono titulo="Duplicar" onClick={() => onDuplicar(actual.id)}><Copy size={16} /></BotonIcono>
            <BotonIcono titulo="Traer adelante" disabled={i === capas.length - 1} onClick={() => onOrden(actual.id, 1)}><ArrowUp size={16} /></BotonIcono>
            <BotonIcono titulo="Mandar atrás" disabled={i === 0} onClick={() => onOrden(actual.id, -1)}><ArrowDown size={16} /></BotonIcono>
            <BotonIcono titulo="Quitar" peligro onClick={() => onBorrar(actual.id)}><Trash2 size={16} /></BotonIcono>
          </div>
          <Deslizador etiqueta="Tamaño" min={Math.round(TAM_MIN * 100)} max={Math.round(TAM_MAX * 100)} valor={Math.round(actual.tam * 100)}
            onChange={(v) => onCambio(actual.id, { tam: v / 100 })} />
          {actual.tipo === 'icono' && (
            <div className="flex items-center gap-3">
              <Color titulo="Color" valor={actual.color} onChange={(v) => onCambio(actual.id, { color: v })} />
              <div className="min-w-0 flex-1">
                <Deslizador etiqueta="Trazo" min={5} max={40} valor={Math.round(actual.grosor * 10)} texto={actual.grosor.toFixed(1)}
                  onChange={(v) => onCambio(actual.id, { grosor: v / 10 })} />
              </div>
            </div>
          )}
          <Deslizador etiqueta="Giro" min={-180} max={180} valor={actual.rot} onChange={(v) => onCambio(actual.id, { rot: v })} />
          <Casilla etiqueta="Encima del texto" valor={actual.delante} onChange={(v) => onCambio(actual.id, { delante: v })} />
          {actual.subida && (
            <>
              <Casilla etiqueta="Quitar el fondo liso" valor={actual.quitarFondo} onChange={(v) => onCambio(actual.id, { quitarFondo: v })} />
              {actual.quitarFondo && (
                <Deslizador etiqueta="Cuánto quitar" min={3} max={60} valor={actual.tolerancia}
                  onChange={(v) => onCambio(actual.id, { tolerancia: v })} />
              )}
            </>
          )}
          <p className="flex items-center gap-1.5 text-xs text-gray-500">
            <Layers size={12} /> Arrástrala en la vista previa; la esquina cambia el tamaño y <RotateCw size={12} /> la gira.
          </p>
        </div>
      ) : capas.length > 0 && (
        <p className="mt-2 text-xs text-gray-500">Toca una imagen aquí o en la vista previa para editarla.</p>
      )}
    </div>
  )
}

// Capa transparente sobre el canvas: arrastrar, escalar por la esquina y girar con el asa.
export function EditorLienzo({ lienzo, st, capas, sel, onSel, onCambio, onBorrar }) {
  const capa = useRef(null)
  const gesto = useRef(null)
  const [marco, setMarco] = useState(null)

  useLayoutEffect(() => {
    const c = lienzo.current
    if (!c) return
    const medir = () => setMarco({ left: c.offsetLeft, top: c.offsetTop, width: c.clientWidth, height: c.clientHeight })
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(c)
    return () => ro.disconnect()
  }, [lienzo, st.width, st.height])

  if (!marco || !marco.width) return null
  const escala = marco.width / st.width
  const activa = capas.find((c) => c.id === sel)

  const punto = (e) => {
    const r = capa.current.getBoundingClientRect()
    return [(e.clientX - r.left) / escala, (e.clientY - r.top) / escala]
  }

  const empezar = (e, modo) => {
    const [px, py] = punto(e)
    let id = sel
    if (modo === 'mover') {
      id = capaEn(px, py, capas)
      onSel(id)
      if (!id) return
    }
    const c = capas.find((k) => k.id === id)
    if (!c) return
    e.preventDefault()
    e.stopPropagation()
    capa.current.setPointerCapture(e.pointerId)
    gesto.current = {
      modo, id, px, py, x: c.x, y: c.y, tam: c.tam,
      d0: Math.max(1, Math.hypot(px - c.caja.cx, py - c.caja.cy)), cx: c.caja.cx, cy: c.caja.cy,
    }
  }

  const seguir = (e) => {
    const g = gesto.current
    if (!g) {
      const [px, py] = punto(e)
      capa.current.style.cursor = capaEn(px, py, capas) ? 'move' : 'default'
      return
    }
    const [px, py] = punto(e)
    if (g.modo === 'mover') {
      onCambio(g.id, { x: limitar(g.x + (px - g.px) / st.width, -0.2, 1.2), y: limitar(g.y + (py - g.py) / st.height, -0.2, 1.2) })
    } else if (g.modo === 'escalar') {
      onCambio(g.id, { tam: limitar((g.tam * Math.hypot(px - g.cx, py - g.cy)) / g.d0, TAM_MIN, TAM_MAX) })
    } else {
      onCambio(g.id, { rot: anguloDesde(g.cx, g.cy, px, py) })
    }
  }

  const soltar = () => { gesto.current = null }

  return (
    <div ref={capa} onPointerDown={(e) => empezar(e, 'mover')} onPointerMove={seguir} onPointerUp={soltar} onPointerCancel={soltar}
      className="absolute"
      style={{ ...marco, touchAction: capas.length ? 'none' : 'auto', pointerEvents: capas.length ? 'auto' : 'none' }}>
      {activa && (
        <div className="pointer-events-none absolute border-2 border-dashed border-brand"
          style={{
            left: activa.caja.cx * escala, top: activa.caja.cy * escala, width: activa.caja.w * escala, height: activa.caja.h * escala,
            transform: `translate(-50%, -50%) rotate(${activa.caja.rot}deg)`,
          }}>
          <div className="absolute -top-8 left-1/2 h-6 w-0.5 -translate-x-1/2 bg-brand" />
          <button onPointerDown={(e) => empezar(e, 'girar')} aria-label="Girar" style={{ cursor: 'grab' }}
            className="pointer-events-auto absolute -top-11 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full border-2 border-brand bg-white text-brand shadow">
            <RotateCw size={14} />
          </button>
          <button onPointerDown={(e) => empezar(e, 'escalar')} aria-label="Cambiar tamaño" style={{ cursor: 'nwse-resize' }}
            className="pointer-events-auto absolute -right-3 -bottom-3 h-6 w-6 rounded-full border-2 border-brand bg-white shadow" />
          <button onPointerDown={(e) => { e.stopPropagation(); onBorrar(activa.id) }} aria-label="Quitar imagen"
            className="pointer-events-auto absolute -top-3 -right-3 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
