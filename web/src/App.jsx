import { useCallback, useEffect, useRef, useState } from 'react'
import * as historial from './historial.js'
import { PanelHistorial } from './Historial.jsx'
import JSZip from 'jszip'
import {
  Copy, Download, Loader2, RotateCcw, Sparkles, Archive, Type, Ratio, Palette, Image as ImageIcon, CaseSensitive, Stamp, Shapes, History,
} from 'lucide-react'
import {
  render, cargarRecursos, aBlob, ESTILO_DEFECTO, PRESETS, FUENTES, LOGO_MODES, LOGO_ALIGNS, LOGO_SELLOS,
  ORNAMENTS, SWATCHES, FORMATOS, formatoDe,
} from './renderer.js'
import { splitWords, autoMarks, slug, siguienteMarca } from './palabras.js'
import { nuevaCapa, cajaCapa, mover, correrOrden, limitar } from './capas.js'
import { quitarFondo, bordeTransparente } from './quitarFondo.js'
import { cargarLucide, svgIcono, urlSvg, colorValido } from './iconos.js'
import { ModalBiblioteca, PanelImagenes, EditorLienzo, MAX_ARCHIVO_MB } from './Imagenes.jsx'

const CLAVE = 'portadas-zentivy.estilo'
const MAX_TEXTO = 200
const MAX_LOTE = 60
const TAM_LETRA = [24, 260]
const CLAVE_CAPAS = 'portadas-zentivy.capas'
const MAX_CAPAS = 30
const LADO_SUBIDA = 1600

// Solo se guardan las de la biblioteca y los iconos: una foto subida pesaria demasiado para el localStorage.
function capasGuardadas() {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE_CAPAS) || '[]')
    const valida = (c) => (c?.tipo === 'icono'
      ? typeof c.icono === 'string' && colorValido(c.color)
      : typeof c?.src === 'string' && c.src.startsWith('/biblioteca/'))
    return Array.isArray(d) ? d.filter(valida).slice(0, MAX_CAPAS) : []
  } catch {
    return []
  }
}

const claveFuente = (c) => {
  if (c.tipo === 'icono') return `icono|${c.icono}|${c.color}|${c.grosor}`
  return c.subida ? `${c.origen}|${c.quitarFondo ? c.tolerancia : 'no'}` : c.src
}

const aBlobTipo = (c, tipo, calidad) => new Promise((ok) => c.toBlob(ok, tipo, calidad))

// Miniatura chica para la lista del historial: la portada completa pesaria megas por entrada.
function miniaturaDe(lienzoPortada) {
  const k = 360 / Math.max(lienzoPortada.width, lienzoPortada.height)
  return aBlobTipo(aCanvas(lienzoPortada, Math.round(lienzoPortada.width * k), Math.round(lienzoPortada.height * k)), 'image/webp', 0.85)
}

function aCanvas(fuente, ancho, alto) {
  const c = document.createElement('canvas')
  c.width = ancho
  c.height = alto
  c.getContext('2d').drawImage(fuente, 0, 0, ancho, alto)
  return c
}

function estiloGuardado() {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) || '{}')
    const st = { ...ESTILO_DEFECTO }
    for (const k of Object.keys(st)) if (typeof d[k] === typeof st[k]) st[k] = d[k]
    const f = FORMATOS[formatoDe(st)]
    return { ...st, width: f.width, height: f.height }
  } catch {
    return { ...ESTILO_DEFECTO }
  }
}

function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const Color = ({ valor, onChange, titulo }) => (
  <label className="flex items-center gap-1.5 text-sm text-gray-700" title={titulo}>
    <input type="color" list="swatches" value={valor} onChange={(e) => onChange(e.target.value.toUpperCase())}
      className="h-8 w-10 cursor-pointer rounded border border-gray-300 bg-white p-0.5" />
    {titulo}
  </label>
)

const Deslizador = ({ etiqueta, min, max, valor, onChange, texto }) => (
  <label className="flex items-center gap-3 text-sm text-gray-700">
    <span className="w-28 shrink-0 leading-tight">{etiqueta}</span>
    <input type="range" min={min} max={max} value={valor} onChange={(e) => onChange(Number(e.target.value))}
      className="min-w-0 flex-1" />
    <span className="w-12 shrink-0 text-right text-xs text-gray-500 tabular-nums">{texto ?? valor}</span>
  </label>
)

// Deja escribir libre (un 7 camino a 73) y solo aplica cuando el numero cabe; al salir se ajusta al rango.
function NumeroLibre({ valor, min, max, onChange }) {
  const [borrador, setBorrador] = useState(String(valor))
  useEffect(() => { setBorrador(String(valor)) }, [valor])
  const fijar = () => {
    const n = Math.round(Number(borrador))
    const v = Number.isFinite(n) && borrador !== '' ? Math.min(max, Math.max(min, n)) : valor
    setBorrador(String(v))
    onChange(v)
  }
  return (
    <input type="number" inputMode="numeric" min={min} max={max} value={borrador}
      onChange={(e) => {
        setBorrador(e.target.value)
        const n = Number(e.target.value)
        if (e.target.value !== '' && n >= min && n <= max) onChange(Math.round(n))
      }}
      onBlur={fijar} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      className="w-16 shrink-0 rounded-lg border border-gray-300 px-2 py-1 text-right text-sm tabular-nums focus:border-brand focus:outline-none" />
  )
}

const Tarjeta = ({ icono: Icono, titulo, accion, children }) => (
  <section className="rounded-xl border border-gray-200 bg-white">
    <header className="flex items-center gap-2.5 border-b border-gray-100 px-4 py-2.5">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand"><Icono size={15} /></span>
      <h2 className="text-sm font-bold text-gray-900">{titulo}</h2>
      {accion && <div className="ml-auto">{accion}</div>}
    </header>
    <div className="space-y-3 p-4">{children}</div>
  </section>
)

const Fila = ({ etiqueta, ayuda }) => (
  <p className="text-xs text-gray-500"><span className="font-semibold text-gray-700">{etiqueta}</span> · {ayuda}</p>
)

const Interruptor = ({ valor, onChange, etiqueta }) => (
  <button role="switch" aria-checked={valor} aria-label={etiqueta} title={etiqueta} onClick={() => onChange(!valor)}
    className={`relative h-6 w-11 rounded-full transition ${valor ? 'bg-brand' : 'bg-gray-300'}`}>
    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${valor ? 'left-5.5' : 'left-0.5'}`} />
  </button>
)

const Selector = ({ valor, onChange, opciones, className = '' }) => (
  <select value={valor} onChange={(e) => onChange(e.target.value)}
    className={`min-w-0 rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm ${className}`}>
    {opciones.map(([k, etq]) => <option key={k} value={k}>{etq}</option>)}
  </select>
)

const Casilla = ({ etiqueta, valor, onChange }) => (
  <label className="flex items-center gap-2 text-sm text-gray-700">
    <input type="checkbox" checked={valor} onChange={(e) => onChange(e.target.checked)} className="accent-brand" />
    {etiqueta}
  </label>
)

const Boton = ({ children, primario, ...p }) => (
  <button {...p}
    className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${primario
      ? 'bg-brand text-white hover:bg-brand-oscuro' : 'border border-gray-300 bg-white text-gray-800 hover:bg-gray-50'}`}>
    {children}
  </button>
)

export default function App() {
  const [listo, setListo] = useState(false)
  const [error, setError] = useState('')
  const [pestana, setPestana] = useState('portada')
  const [texto, setTexto] = useState('Cotizaciones fáciles y rápidas')
  const [conNegro, setConNegro] = useState(false)
  const [marks, setMarks] = useState(() => autoMarks('Cotizaciones fáciles y rápidas'))
  const [st, setSt] = useState(estiloGuardado)
  const [preset, setPreset] = useState('')
  const [aviso, setAviso] = useState('')
  const [lote, setLote] = useState('')
  const [loteNegro, setLoteNegro] = useState(false)
  const [progreso, setProgreso] = useState(null)
  const lienzo = useRef(null)
  const ocupado = useRef(false)
  const [capas, setCapas] = useState(capasGuardadas)
  const [sel, setSel] = useState(null)
  const [biblioteca, setBiblioteca] = useState(false)
  const fuentes = useRef(new Map())
  const originales = useRef(new Map())
  const [versionFuentes, setVersionFuentes] = useState(0)
  const [tamAuto, setTamAuto] = useState(0)
  const [entradas, setEntradas] = useState([])
  const [cargandoHist, setCargandoHist] = useState(false)

  const recargarHistorial = useCallback(async () => {
    setCargandoHist(true)
    try { setEntradas(await historial.listar()) } catch { setEntradas([]) } finally { setCargandoHist(false) }
  }, [])
  useEffect(() => { if (pestana === 'historial') recargarHistorial() }, [pestana, recargarHistorial])

  useEffect(() => {
    cargarRecursos().then(() => setListo(true)).catch((e) => setError(e.message))
  }, [])

  useEffect(() => { localStorage.setItem(CLAVE, JSON.stringify(st)) }, [st])

  useEffect(() => {
    localStorage.setItem(CLAVE_CAPAS, JSON.stringify(capas.filter((c) => !c.subida)))
  }, [capas])

  // Carga cada imagen una vez; las subidas se recortan aqui cuando cambia el "quitar fondo".
  useEffect(() => {
    for (const c of capas) {
      const k = claveFuente(c)
      if (fuentes.current.has(k)) continue
      if (c.tipo === 'icono') {
        fuentes.current.set(k, null)
        cargarLucide().then((todos) => {
          const svg = svgIcono(todos, c.icono, c.color, c.grosor)
          if (!svg) return
          const im = new Image()
          im.onload = () => {
            fuentes.current.set(k, { el: im, ancho: 240, alto: 240 })
            setVersionFuentes((v) => v + 1)
          }
          im.src = urlSvg(svg)
        })
      } else if (c.subida) {
        const o = originales.current.get(c.origen)
        if (!o) continue
        const lienzoNuevo = aCanvas(o, o.width, o.height)
        if (c.quitarFondo) {
          const x = lienzoNuevo.getContext('2d')
          const datos = x.getImageData(0, 0, o.width, o.height)
          quitarFondo(datos.data, o.width, o.height, c.tolerancia)
          x.putImageData(datos, 0, 0)
        }
        fuentes.current.set(k, { el: lienzoNuevo, ancho: o.width, alto: o.height })
        setVersionFuentes((v) => v + 1)
      } else {
        fuentes.current.set(k, null)
        const im = new Image()
        im.onload = () => {
          fuentes.current.set(k, { el: im, ancho: im.naturalWidth || 1, alto: im.naturalHeight || 1 })
          setVersionFuentes((v) => v + 1)
        }
        im.src = c.src
      }
    }
  }, [capas])

  const capasMedidas = (estilo) => capas.map((c) => {
    const f = fuentes.current.get(claveFuente(c))
    if (!f) return null
    return { ...c, caja: cajaCapa(c, f.ancho, f.alto, estilo), img: f.el }
  }).filter(Boolean)
  const medidas = capasMedidas(st)
  const paraDibujar = (lista) => lista.map((c) => ({ ...c.caja, img: c.img, flip: c.flip, delante: c.delante }))

  useEffect(() => {
    if (!listo || !lienzo.current) return
    const id = requestAnimationFrame(() => setTamAuto(render(lienzo.current, texto, marks, st, paraDibujar(medidas))))
    return () => cancelAnimationFrame(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- medidas sale de capas + versionFuentes
  }, [listo, texto, marks, st, capas, versionFuentes])

  const agregarCapa = (item) => {
    if (capas.length >= MAX_CAPAS) { setAviso(`Máximo ${MAX_CAPAS} imágenes por portada`); return }
    const c = { ...nuevaCapa(item, st, crypto.randomUUID()), ...item.extra }
    if (item.icono) Object.assign(c, { tipo: 'icono', icono: item.icono, color: st.accent_bg, grosor: 2, tam: 0.22 })
    setCapas((l) => [...l, c])
    setSel(c.id)
    setBiblioteca(false)
  }

  const subirImagen = async (archivo) => {
    if (!/^image\/(png|jpeg|webp)$/.test(archivo.type)) { setAviso('Usa una imagen PNG, JPG o WEBP'); return }
    if (archivo.size > MAX_ARCHIVO_MB * 1024 * 1024) { setAviso(`La imagen pasa de ${MAX_ARCHIVO_MB} MB`); return }
    try {
      const bmp = await createImageBitmap(archivo)
      const k = Math.min(1, LADO_SUBIDA / Math.max(bmp.width, bmp.height))
      const o = aCanvas(bmp, Math.max(1, Math.round(bmp.width * k)), Math.max(1, Math.round(bmp.height * k)))
      bmp.close()
      const id = crypto.randomUUID()
      originales.current.set(id, o)
      const datos = o.getContext('2d').getImageData(0, 0, o.width, o.height).data
      const km = 96 / Math.max(o.width, o.height)
      const miniatura = aCanvas(o, Math.max(1, Math.round(o.width * km)), Math.max(1, Math.round(o.height * km))).toDataURL()
      agregarCapa({
        src: '', nombre: archivo.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Mi imagen', subida: true,
        extra: { origen: id, miniatura, quitarFondo: !bordeTransparente(datos, o.width, o.height), tolerancia: 18 },
      })
    } catch {
      setAviso('No se pudo abrir esa imagen')
    }
  }

  const cambiaCapa = useCallback((id, cambios) => setCapas((l) => mover(l, id, cambios)), [])
  const borrarCapa = useCallback((id) => { setCapas((l) => l.filter((c) => c.id !== id)); setSel(null) }, [])
  const duplicarCapa = (id) => {
    const c = capas.find((k) => k.id === id)
    if (!c || capas.length >= MAX_CAPAS) return
    const copia = { ...c, id: crypto.randomUUID(), x: limitar(c.x + 0.04, -0.2, 1.2), y: limitar(c.y + 0.04, -0.2, 1.2) }
    setCapas((l) => [...l, copia])
    setSel(copia.id)
  }

  useEffect(() => {
    const tecla = (e) => {
      if (!sel || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || biblioteca) return
      const paso = e.shiftKey ? 0.02 : 0.004
      const flechas = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); borrarCapa(sel) } else if (e.key === 'Escape') setSel(null)
      else if (flechas[e.key]) {
        e.preventDefault()
        const [dx, dy] = flechas[e.key]
        setCapas((l) => l.map((c) => (c.id === sel ? { ...c, x: c.x + dx, y: c.y + dy } : c)))
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [sel, biblioteca, borrarCapa])

  const cambia = (k) => (v) => setSt((s) => ({ ...s, [k]: v }))
  const formato = formatoDe(st)
  const sufijo = formato === 'horizontal' ? '-horizontal' : ''
  const cambiaFormato = (f) => setSt((s) => ({ ...s, width: FORMATOS[f].width, height: FORMATOS[f].height }))
  const palabras = splitWords(st.uppercase ? texto.toUpperCase() : texto)

  const cambiaTexto = (t) => {
    t = t.slice(0, MAX_TEXTO)
    setTexto(t)
    if (splitWords(t).length !== marks.length) setMarks(autoMarks(t, conNegro))
  }
  const elegirSolo = (negro = conNegro) => setMarks(autoMarks(texto, negro))
  const cicla = (i) => setMarks((m) => m.map((x, k) => (k === i ? siguienteMarca(x) : x)))

  const aplicaPreset = (nombre) => {
    setPreset(nombre)
    if (PRESETS[nombre]) setSt((s) => ({ ...s, ...PRESETS[nombre] }))
  }
  const restablecer = () => {
    setSt({ ...ESTILO_DEFECTO, width: st.width, height: st.height })
    setPreset('')
    setMarks(autoMarks(texto, conNegro))
  }

  // Un solo candado para guardar, copiar y exportar: son el mismo gesto sobre el lienzo.
  const conCandado = useCallback(async (fn) => {
    if (ocupado.current) return
    ocupado.current = true
    try { await fn() } catch (e) { setAviso(`No se pudo: ${e.message}`) } finally { ocupado.current = false }
  }, [])

  const guardar = () => conCandado(async () => {
    descargar(await aBlob(lienzo.current), `${slug(texto)}${sufijo}.png`)
    try {
      await guardarEnHistorial()
      setAviso('Portada descargada y guardada en el historial')
    } catch {
      setAviso('Portada descargada (este navegador no dejó guardarla en el historial)')
    }
  })

  // Las fotos subidas viajan como archivo: sin ellas la portada no se puede rearmar.
  const guardarEnHistorial = async () => {
    const archivos = {}
    for (const c of capas) {
      const o = c.subida && originales.current.get(c.origen)
      if (o && !archivos[c.origen]) archivos[c.origen] = await aBlobTipo(o, 'image/png')
    }
    await historial.guardar(historial.armarEntrada({ texto, marks, st, capas }, await miniaturaDe(lienzo.current), archivos))
  }

  const abrirDelHistorial = async (entrada) => {
    try {
      const r = historial.restaurar(entrada)
      for (const [id, blob] of Object.entries(r.archivos)) {
        if (originales.current.has(id)) continue
        const bmp = await createImageBitmap(blob)
        originales.current.set(id, aCanvas(bmp, bmp.width, bmp.height))
        bmp.close()
      }
      setTexto(r.texto)
      setMarks(r.marks)
      setSt(r.st)
      setCapas(r.capas)
      setSel(null)
      setPreset('')
      setPestana('portada')
      setAviso('Portada abierta: puedes seguir editándola')
    } catch {
      setAviso('No se pudo abrir esa portada')
    }
  }

  const quitarDelHistorial = async (id) => {
    try { await historial.borrar(id) } finally { recargarHistorial() }
  }

  const vaciarHistorial = async () => {
    try { await historial.borrarTodo() } finally { recargarHistorial() }
  }

  const copiar = () => conCandado(async () => {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': aBlob(lienzo.current) })])
    setAviso('Imagen copiada al portapapeles')
  })

  const exportarLote = () => conCandado(async () => {
    const frases = lote.split('\n').map((l) => l.trim().slice(0, MAX_TEXTO)).filter(Boolean).slice(0, MAX_LOTE)
    if (!frases.length) { setAviso('Escribe al menos una frase, una por línea.'); return }
    const zip = new JSZip()
    const c = document.createElement('canvas')
    setProgreso(0)
    for (const [i, f] of frases.entries()) {
      render(c, f, autoMarks(st.uppercase ? f.toUpperCase() : f, loteNegro), st, paraDibujar(medidas))
      zip.file(`${String(i + 1).padStart(2, '0')}-${slug(f)}${sufijo}.png`, await aBlob(c))
      setProgreso(i + 1)
    }
    descargar(await zip.generateAsync({ type: 'blob' }), 'portadas-zentivy.zip')
    setAviso(`${frases.length} portadas descargadas en un ZIP`)
    setProgreso(null)
  })

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 3000)
    return () => clearTimeout(t)
  }, [aviso])

  const nFrases = Math.min(MAX_LOTE, lote.split('\n').filter((l) => l.trim()).length)

  return (
    <div className="flex min-h-dvh flex-col gap-4 p-3 sm:p-5 lg:h-dvh lg:flex-row lg:overflow-hidden">
      <ModalBiblioteca abierto={biblioteca} onCerrar={() => setBiblioteca(false)} onElegir={agregarCapa} onSubir={subirImagen} />
      <datalist id="swatches">{SWATCHES.map((c) => <option key={c} value={c.toLowerCase()} />)}</datalist>

      <section className="min-w-0 rounded-2xl bg-gray-50 p-4 shadow-sm ring-1 ring-gray-200 sm:p-5 lg:w-[460px] lg:shrink-0 lg:overflow-y-auto 2xl:w-[940px]">
        <div className="mb-3 flex items-center gap-3">
          <img src="/assets/icono.png" alt="" className="h-8 w-8" />
          <h1 className="text-lg font-bold text-gray-900">Portadas Zentivy</h1>
        </div>

        <div className="mb-3 flex gap-1 rounded-lg bg-gray-200/70 p-1 text-sm font-semibold">
          {[['portada', 'Portada'], ['lote', 'Varias a la vez'], ['historial', 'Historial']].map(([k, etq]) => (
            <button key={k} onClick={() => setPestana(k)}
              className={`flex-1 rounded-md py-1.5 ${pestana === k ? 'bg-white text-brand shadow-sm' : 'text-gray-600'}`}>
              {etq}
            </button>
          ))}
        </div>

        {pestana === 'portada' ? (
          <div className="space-y-3 2xl:grid 2xl:grid-cols-2 2xl:items-start 2xl:gap-3 2xl:space-y-0">
            <div className="min-w-0 space-y-3">
              <Tarjeta icono={Type} titulo="Texto">
                <textarea value={texto} onChange={(e) => cambiaTexto(e.target.value)} rows={2} maxLength={MAX_TEXTO}
                  placeholder="Escribe aquí la frase de la portada…"
                  className="w-full resize-none rounded-lg border border-gray-300 p-2 text-base focus:border-brand focus:outline-none" />
                <Fila etiqueta="Resaltado" ayuda="Toca una palabra: 1 vez morado, 2 negro, 3 normal" />
                <div className="flex min-h-12 flex-wrap gap-1.5 rounded-lg bg-gray-50 p-2">
                  {palabras.map((p, i) => (
                    <button key={`${i}-${p}`} onClick={() => cicla(i)}
                      style={marks[i] ? { background: marks[i] === 'accent' ? st.accent_bg : st.strong_bg, color: '#fff' } : undefined}
                      className={`rounded-lg px-2.5 py-1 text-sm ${marks[i] ? 'font-semibold' : 'border border-gray-200 bg-white text-gray-800'}`}>
                      {p}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Casilla etiqueta="También una palabra en negro" valor={conNegro}
                    onChange={(v) => { setConNegro(v); elegirSolo(v) }} />
                  <Boton onClick={() => elegirSolo()}><Sparkles size={14} /> Elegir solo</Boton>
                </div>
              </Tarjeta>

              <Tarjeta icono={Ratio} titulo="Formato">
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(FORMATOS).map(([k, f]) => (
                    <button key={k} onClick={() => cambiaFormato(k)}
                      className={`flex items-center gap-2 rounded-lg border p-2 text-left ${formato === k ? 'border-brand bg-brand/5' : 'border-gray-300 bg-white hover:bg-gray-50'}`}>
                      <span className={`shrink-0 rounded-sm border-2 ${formato === k ? 'border-brand' : 'border-gray-400'} ${k === 'vertical' ? 'h-7 w-4' : 'h-4 w-7'}`} />
                      <span className="min-w-0">
                        <span className={`block text-sm font-semibold ${formato === k ? 'text-brand' : 'text-gray-800'}`}>{f.etiqueta}</span>
                        <span className="block truncate text-xs text-gray-500">{f.uso}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </Tarjeta>

              <Tarjeta icono={Palette} titulo="Colores">
                <Selector valor={preset} onChange={aplicaPreset} className="w-full"
                  opciones={[['', 'Combinaciones listas…'], ...Object.keys(PRESETS).map((k) => [k, k])]} />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Color titulo="Fondo" valor={st.bg} onChange={cambia('bg')} />
                  <Color titulo="Texto" valor={st.text_color} onChange={cambia('text_color')} />
                  <Color titulo="Morado" valor={st.accent_bg} onChange={cambia('accent_bg')} />
                  <Color titulo="Negro" valor={st.strong_bg} onChange={cambia('strong_bg')} />
                </div>
              </Tarjeta>

              <Tarjeta icono={ImageIcon} titulo="Imágenes">
                <PanelImagenes capas={capas} sel={sel} onSel={setSel} onAbrir={() => setBiblioteca(true)} onCambio={cambiaCapa}
                  onBorrar={borrarCapa} onDuplicar={duplicarCapa} onOrden={(id, p) => setCapas((l) => correrOrden(l, id, p))}
                  Deslizador={Deslizador} Casilla={Casilla} Color={Color} />
              </Tarjeta>
            </div>

            <div className="min-w-0 space-y-3">
              <Tarjeta icono={CaseSensitive} titulo="Letra">
                <Selector valor={st.font} onChange={cambia('font')} opciones={Object.keys(FUENTES).map((k) => [k, k])} className="w-full" />
                <div className="space-y-1">
                  <div className="flex items-center gap-3 text-sm text-gray-700">
                    <span className="w-28 shrink-0">Tamaño</span>
                    <Casilla etiqueta="Automático" valor={st.font_size === 0}
                      onChange={(v) => cambia('font_size')(v ? 0 : tamAuto || 120)} />
                    {st.font_size === 0 && tamAuto > 0 && <span className="ml-auto text-xs text-gray-500 tabular-nums">{tamAuto} px</span>}
                  </div>
                  {st.font_size > 0 && (
                    <div className="flex items-center gap-3">
                      <span className="w-28 shrink-0" />
                      <input type="range" min={TAM_LETRA[0]} max={TAM_LETRA[1]} value={st.font_size}
                        onChange={(e) => cambia('font_size')(Number(e.target.value))} className="min-w-0 flex-1" />
                      <NumeroLibre valor={st.font_size} min={TAM_LETRA[0]} max={TAM_LETRA[1]} onChange={cambia('font_size')} />
                    </div>
                  )}
                  <Deslizador etiqueta="Entre letras" min={-90} max={40} valor={Math.round(st.tracking * 1000)}
                    texto={`${Math.round(st.tracking * 1000) / 10}%`} onChange={(v) => cambia('tracking')(v / 1000)} />
                  <Deslizador etiqueta="Entre líneas" min={85} max={145} valor={Math.round(st.line_spacing * 100)}
                    texto={(st.line_spacing).toFixed(2)} onChange={(v) => cambia('line_spacing')(v / 100)} />
                  <Deslizador etiqueta="Ancho máximo" min={50} max={100} valor={Math.round(st.width_pct * 100)}
                    texto={`${Math.round(st.width_pct * 100)}%`} onChange={(v) => cambia('width_pct')(v / 100)} />
                  <Deslizador etiqueta="Altura del texto" min={30} max={70} valor={Math.round(st.block_center_pct * 100)}
                    texto={`${Math.round(st.block_center_pct * 100)}%`} onChange={(v) => cambia('block_center_pct')(v / 100)} />
                </div>
                <div>
                  <Casilla etiqueta="Palabra resaltada sola en su línea" valor={st.own_line} onChange={cambia('own_line')} />
                  <p className="mt-1 pl-6 text-xs text-gray-500">
                    {st.own_line ? 'Apágalo para que el ancho reparta toda la frase, con el resaltado dentro de la línea.'
                      : 'El resaltado va dentro de la línea y el ancho reparte toda la frase.'} Enter en el texto fuerza un salto.
                  </p>
                </div>
                <Casilla etiqueta="TODO EN MAYÚSCULAS" valor={st.uppercase} onChange={cambia('uppercase')} />
              </Tarjeta>

              <Tarjeta icono={Stamp} titulo="Logo" accion={<Interruptor valor={st.logo} onChange={cambia('logo')} etiqueta="Mostrar el logo" />}>
                {st.logo ? (
                  <>
                    <div className="flex items-center gap-2">
                      <Selector valor={st.logo_mode} onChange={cambia('logo_mode')} opciones={LOGO_MODES} className="flex-1" />
                      {st.logo_mode === 'tinte' && <Color valor={st.logo_tint} onChange={cambia('logo_tint')} />}
                    </div>
                    <div className="grid grid-cols-3 gap-1 rounded-lg bg-gray-100 p-1 text-xs font-semibold">
                      {LOGO_SELLOS.map(([k, etq]) => (
                        <button key={k} onClick={() => cambia('logo_sello')(k)} aria-pressed={st.logo_sello === k}
                          className={`truncate rounded-md px-1 py-1.5 ${st.logo_sello === k ? 'bg-white text-brand shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}>
                          {etq.replace('Zentivy | ', '')}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-1">
                      <label className="flex items-center gap-3 text-sm text-gray-700">
                        <span className="w-28 shrink-0">Posición</span>
                        <Selector valor={st.logo_align} onChange={cambia('logo_align')} opciones={LOGO_ALIGNS} className="flex-1" />
                      </label>
                      <Deslizador etiqueta="Tamaño" min={14} max={45} valor={Math.round(st.logo_width_pct * 100)}
                        texto={`${Math.round(st.logo_width_pct * 100)}%`} onChange={(v) => cambia('logo_width_pct')(v / 100)} />
                      <Deslizador etiqueta="Distancia arriba" min={10} max={320} valor={Math.round(st.logo_top_pct * 1000)}
                        texto={`${Math.round(st.logo_top_pct * 1000) / 10}%`} onChange={(v) => cambia('logo_top_pct')(v / 1000)} />
                    </div>
                  </>
                ) : <p className="text-xs text-gray-500">La portada sale sin logo.</p>}
              </Tarjeta>

              <Tarjeta icono={Shapes} titulo="Figura decorativa">
                <div className="flex items-center gap-2">
                  <Selector valor={st.ornament} onChange={cambia('ornament')} opciones={ORNAMENTS} className="flex-1" />
                  {st.ornament !== 'ninguno' && <Color valor={st.ornament_color} onChange={cambia('ornament_color')} />}
                </div>
                {st.ornament !== 'ninguno' && (
                  <div className="space-y-1">
                    <Deslizador etiqueta="Tamaño" min={10} max={90} valor={Math.round(st.ornament_size_pct * 1000)}
                      onChange={(v) => cambia('ornament_size_pct')(v / 1000)} />
                    <Deslizador etiqueta="Distancia al texto" min={10} max={140} valor={Math.round(st.ornament_gap_pct * 1000)}
                      onChange={(v) => cambia('ornament_gap_pct')(v / 1000)} />
                  </div>
                )}
              </Tarjeta>
            </div>
          </div>
        ) : pestana === 'historial' ? (
          <Tarjeta icono={History} titulo="Portadas descargadas">
            <PanelHistorial entradas={entradas} cargando={cargandoHist} onAbrir={abrirDelHistorial}
              onBorrar={quitarDelHistorial} onBorrarTodo={vaciarHistorial} />
          </Tarjeta>
        ) : (
          <Tarjeta icono={Archive} titulo="Una frase por línea">
            <p className="text-xs text-gray-500">
              Se usan el mismo formato ({FORMATOS[formato].etiqueta.toLowerCase()}) y el mismo estilo de la pestaña Portada y la palabra clave se elige sola en cada frase. Máximo {MAX_LOTE}.
            </p>
            <textarea value={lote} onChange={(e) => setLote(e.target.value)} rows={10}
              placeholder={'Cotizaciones fáciles y rápidas\nGestiona tus ventas rápido y fácil\nLleva el control total de tus clientes'}
              className="w-full rounded-lg border border-gray-300 p-2 text-base focus:border-brand focus:outline-none" />
            <Casilla etiqueta="Resaltar también una palabra en negro" valor={loteNegro} onChange={setLoteNegro} />
            {progreso !== null && (
              <div className="h-2 overflow-hidden rounded bg-gray-200">
                <div className="h-full bg-brand transition-all" style={{ width: `${(progreso / Math.max(1, nFrases)) * 100}%` }} />
              </div>
            )}
            <div>
              <Boton primario onClick={exportarLote} disabled={!listo || progreso !== null}>
                {progreso !== null ? <Loader2 size={14} className="animate-spin" /> : <Archive size={14} />}
                {progreso !== null ? `Generando ${progreso}/${nFrases}…` : `Descargar ${nFrases || ''} en ZIP`}
              </Boton>
            </div>
          </Tarjeta>
        )}
      </section>

      <section className="order-first flex min-w-0 flex-col items-center gap-3 rounded-2xl bg-white p-4 shadow-sm sm:p-5 lg:order-none lg:h-full lg:flex-1">
        <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Vista previa · {st.width} × {st.height}</p>
        <div className={`relative w-full ${formato === 'horizontal' ? 'h-[30dvh]' : 'h-[55dvh]'} lg:h-auto lg:min-h-0 lg:flex-1`}>
          <div className="absolute inset-0 flex items-center justify-center">
            {!listo && !error && <Loader2 size={32} className="absolute animate-spin text-brand" />}
            {error && <p className="text-sm text-red-600">{error}. Recarga la página.</p>}
            <canvas ref={lienzo} className="max-h-full max-w-full rounded-lg border border-gray-200 shadow" />
            {listo && <EditorLienzo lienzo={lienzo} st={st} capas={medidas} sel={sel} onSel={setSel} onCambio={cambiaCapa} onBorrar={borrarCapa} />}
          </div>
        </div>
        <div className="flex w-full flex-wrap justify-center gap-2">
          <Boton primario onClick={guardar} disabled={!listo}><Download size={14} /> Descargar PNG</Boton>
          {typeof ClipboardItem !== 'undefined' && <Boton onClick={copiar} disabled={!listo}><Copy size={14} /> Copiar</Boton>}
          <Boton onClick={restablecer}><RotateCcw size={14} /> Restablecer</Boton>
        </div>
        <p className="h-5 text-sm text-gray-600">{aviso}</p>
      </section>
    </div>
  )
}
