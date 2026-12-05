// Port de renderer.py a Canvas 2D: mismas medidas y reglas, para que la portada salga igual.
import { splitWords, autoMarks } from './palabras.js'
import { tokens, maquetar } from './maquetado.js'

export const MORADO = '#8A1AD8'
export const MORADO_CLARO = '#B44DF7'
export const MORADO_OSCURO = '#6B0AAC'
export const MORADO_EJEMPLOS = '#6E2AEF'
export const NEGRO = '#111111'
export const BLANCO = '#FFFFFF'
export const FONDO_CLARO = '#FFFFFF'
export const FONDO_HUESO = '#F5F4F2'
export const OSCURO = '#1C0A2E'

export const SWATCHES = [MORADO, MORADO_EJEMPLOS, MORADO_CLARO, MORADO_OSCURO, NEGRO, OSCURO, BLANCO, FONDO_HUESO]

export const FUENTES = {
  'Montserrat ExtraBold': 'Montserrat-ExtraBold.ttf',
  'Montserrat Black': 'Montserrat-Black.ttf',
  'Montserrat Bold': 'Montserrat-Bold.ttf',
  'Inter Black': 'Inter-Black.otf',
  'Inter ExtraBold': 'Inter-ExtraBold.otf',
  'Manrope ExtraBold': 'Manrope-ExtraBold.ttf',
  'Poppins Bold': 'Poppins-Bold.ttf',
}
const FUENTE_DEFECTO = 'Montserrat ExtraBold'

export const LOGO_MODES = [
  ['auto', 'Automático (según el fondo)'],
  ['negro', 'Negro'],
  ['blanco', 'Blanco'],
  ['color-claro', 'A color, para fondo claro'],
  ['color-oscuro', 'A color, para fondo oscuro'],
  ['tinte', 'De un solo color…'],
]
const LOGO_FILES = {
  negro: 'logo-negro.png',
  blanco: 'logo-blanco.png',
  'color-claro': 'logo-color-claro.png',
  'color-oscuro': 'logo-color-oscuro.png',
  tinte: 'logo-blanco.png',
}
export const LOGO_SELLOS = [['ninguno', 'Solo Zentivy'], ['comercios', 'Zentivy | Comercios'], ['restaurantes', 'Zentivy | Restaurantes']]
const SELLO_TEXTO = { comercios: 'COMERCIOS', restaurantes: 'RESTAURANTES' }
// Color de las letras "entivy" de cada version del logo: el rotulo lo toma para verse de la misma familia.
const COLOR_TEXTO_LOGO = { negro: NEGRO, blanco: BLANCO, 'color-claro': '#1C0A2E', 'color-oscuro': BLANCO }
const FUENTE_SELLO = 'PZ Sello'
export const LOGO_ALIGNS = [['izquierda', 'Izquierda'], ['centro', 'Centro'], ['derecha', 'Derecha']]

export const ORNAMENTS = [
  ['barra', 'Barra vertical (como los ejemplos)'],
  ['barras3', 'Tres barras'],
  ['linea', 'Línea horizontal'],
  ['puntos', 'Tres puntos'],
  ['punto', 'Un punto'],
  ['mas', 'Signo más'],
  ['destello', 'Destello'],
  ['diamante', 'Rombo'],
  ['chevron', 'Chevron'],
  ['flecha', 'Flecha diagonal'],
  ['monograma', 'Monograma Z'],
  ['ninguno', 'Ninguno'],
]

export const ESTILO_DEFECTO = Object.freeze({
  width: 1080, height: 1920, bg: FONDO_CLARO,
  font: FUENTE_DEFECTO, text_color: NEGRO, font_size: 0, max_size: 150, min_size: 52,
  width_pct: 0.84, line_spacing: 1.06, tracking: -0.025, block_center_pct: 0.475, uppercase: false,
  accent_bg: MORADO, accent_fg: BLANCO, strong_bg: NEGRO, strong_fg: BLANCO,
  pad_x_pct: 0.22, radius_pct: 0.20, own_line: true,
  logo: true, logo_mode: 'auto', logo_tint: MORADO, logo_align: 'centro', logo_sello: 'ninguno',
  logo_width_pct: 0.255, logo_top_pct: 0.062, logo_margin_pct: 0.075,
  ornament: 'barra', ornament_color: NEGRO, ornament_size_pct: 0.036, ornament_gap_pct: 0.066,
})

export const FORMATOS = {
  vertical: { width: 1080, height: 1920, etiqueta: 'Vertical 9:16', uso: 'Reels, TikTok, historias' },
  horizontal: { width: 1920, height: 1080, etiqueta: 'Horizontal 16:9', uso: 'YouTube, LinkedIn, presentaciones' },
}

export const formatoDe = (st) => (st.width > st.height ? 'horizontal' : 'vertical')

// Logo y figura se miden contra el lado corto/largo para que en horizontal no crezcan ni se encojan: en vertical da lo mismo que renderer.py.
export function medidas(st) {
  const corto = Math.min(st.width, st.height), largo = Math.max(st.width, st.height)
  return {
    logoAncho: Math.max(1, Math.trunc(corto * st.logo_width_pct)),
    logoTop: Math.trunc(st.height * st.logo_top_pct),
    logoMargen: Math.trunc(st.width * st.logo_margin_pct),
    figura: largo * st.ornament_size_pct,
    separacion: st.height * st.ornament_gap_pct,
    altoTexto: st.height * (st.width > st.height ? 0.5 : 0.58),
  }
}

export const PRESETS = {
  'Claro (como los ejemplos)': { bg: FONDO_CLARO, text_color: NEGRO, accent_bg: MORADO, accent_fg: BLANCO, strong_bg: NEGRO, strong_fg: BLANCO, ornament_color: NEGRO },
  'Blanco hueso': { bg: FONDO_HUESO, text_color: NEGRO, accent_bg: MORADO, accent_fg: BLANCO, strong_bg: NEGRO, strong_fg: BLANCO, ornament_color: NEGRO },
  'Oscuro de marca': { bg: OSCURO, text_color: BLANCO, accent_bg: MORADO, accent_fg: BLANCO, strong_bg: BLANCO, strong_fg: OSCURO, ornament_color: BLANCO },
  'Morado pleno': { bg: MORADO, text_color: BLANCO, accent_bg: OSCURO, accent_fg: BLANCO, strong_bg: BLANCO, strong_fg: MORADO, ornament_color: BLANCO },
}

// Cada fuente se registra con un nombre propio para no chocar con una instalada del mismo nombre.
const familia = (nombre) => `PZ ${FUENTES[nombre] ? nombre : FUENTE_DEFECTO}`
const css = (nombre, size) => `${size}px "${familia(nombre)}"`

const imagenes = {}

export async function cargarRecursos() {
  const fuentes = Object.entries(FUENTES).map(async ([nombre, archivo]) => {
    const f = new FontFace(familia(nombre), `url(/fonts/${archivo})`)
    document.fonts.add(await f.load())
  })
  fuentes.push(new FontFace(FUENTE_SELLO, 'url(/fonts/Montserrat-SemiBold.ttf)').load().then((f) => document.fonts.add(f)))
  const pngs = [...new Set([...Object.values(LOGO_FILES), 'mono-blanco.png'])].map((archivo) =>
    new Promise((ok, mal) => {
      const im = new Image()
      im.onload = () => { imagenes[archivo] = im; ok() }
      im.onerror = () => mal(new Error(`No cargó ${archivo}`))
      im.src = `/assets/${archivo}`
    }))
  await Promise.all([...fuentes, ...pngs])
}

export function esClaro(hex) {
  let h = (hex || '').replace('#', '')
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  if ([r, g, b].some(Number.isNaN)) return false
  return 0.299 * r + 0.587 * g + 0.114 * b > 150
}

function escalada(archivo, ancho, tinte = '') {
  const im = imagenes[archivo]
  if (!im) return null
  const alto = Math.max(1, Math.round(ancho * im.height / im.width))
  const c = document.createElement('canvas')
  c.width = ancho
  c.height = alto
  const x = c.getContext('2d')
  x.imageSmoothingQuality = 'high'
  x.drawImage(im, 0, 0, ancho, alto)
  if (tinte) {
    x.globalCompositeOperation = 'source-in'
    x.fillStyle = tinte
    x.fillRect(0, 0, ancho, alto)
  }
  return c
}

const modoLogo = (st) => (LOGO_FILES[st.logo_mode] ? st.logo_mode : (esClaro(st.bg) ? 'negro' : 'blanco'))

function logoImagen(st, ancho) {
  const modo = modoLogo(st)
  return escalada(LOGO_FILES[modo], ancho, modo === 'tinte' ? st.logo_tint : '')
}

// Proporciones medidas sobre el PNG del logo (alto H): la zona de "entivy" va de 0.25H a 0.76H.
export const SELLO = { escala: (0.23 * 0.18 / 0.255) / 0.255, centro: 0.507, alto: 0.40, separacion: 0.62, raya: 0.78, grosor: 0.045, espaciado: 0.22, alfa: 0.72 }

// Ancho del rotulo "| COMERCIOS" para un logo de alto H; 0 si no lleva.
function anchoSello(ctx, st, alto) {
  const texto = SELLO_TEXTO[st.logo_sello]
  if (!texto) return 0
  const tam = (alto * SELLO.alto) / 0.7
  ctx.font = `${tam}px "${FUENTE_SELLO}"`
  return 2 * alto * SELLO.separacion + anchoTexto(ctx, texto, tam * SELLO.espaciado)
}

function dibujaSello(ctx, st, x, top, alto) {
  const texto = SELLO_TEXTO[st.logo_sello]
  if (!texto) return
  const modo = modoLogo(st)
  const color = modo === 'tinte' ? st.logo_tint : COLOR_TEXTO_LOGO[modo]
  const cy = top + alto * SELLO.centro
  const tam = (alto * SELLO.alto) / 0.7
  ctx.save()
  ctx.globalAlpha = 0.45
  ctx.fillStyle = color
  const g = Math.max(2, alto * SELLO.grosor)
  ctx.fillRect(x + alto * SELLO.separacion - g / 2, cy - (alto * SELLO.raya) / 2, g, alto * SELLO.raya)
  ctx.globalAlpha = SELLO.alfa
  ctx.font = `${tam}px "${FUENTE_SELLO}"`
  dibujaTexto(ctx, x + 2 * alto * SELLO.separacion, cy + (alto * SELLO.alto) / 2, texto, color, tam * SELLO.espaciado)
  ctx.restore()
}

function anchoTexto(ctx, texto, tr) {
  if (!texto) return 0
  if (!tr) return ctx.measureText(texto).width
  let w = 0
  for (const ch of texto) w += ctx.measureText(ch).width
  return w + tr * ([...texto].length - 1)
}

function dibujaTexto(ctx, x, base, texto, color, tr) {
  ctx.fillStyle = color
  if (!tr) { ctx.fillText(texto, x, base); return }
  for (const ch of texto) {
    ctx.fillText(ch, x, base)
    x += ctx.measureText(ch).width + tr
  }
}

function rectRedondo(ctx, x0, y0, x1, y1, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x0, y0, x1 - x0, y1 - y0, Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2))
  ctx.fill()
}

function poligono(ctx, puntos, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  puntos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  ctx.fill()
}

function trazo(ctx, puntos, color, ancho, union = 'miter') {
  ctx.strokeStyle = color
  ctx.lineWidth = ancho
  ctx.lineCap = 'butt'
  ctx.lineJoin = union
  ctx.beginPath()
  puntos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.stroke()
}

const circulo = (ctx, cx, cy, r, color) => {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
}

function dibujaOrnamento(ctx, kind, cx, cy, size, color, arriba) {
  const s = Math.max(6, size)
  const grosor = (k) => Math.max(3, Math.round(s * k))
  switch (kind) {
    case 'barra': {
      const w = grosor(0.095)
      rectRedondo(ctx, cx - w / 2, cy - s / 2, cx + w / 2, cy + s / 2, w / 2, color)
      break
    }
    case 'barras3': {
      const w = grosor(0.085), gap = s * 0.30
      for (const k of [-1, 0, 1]) {
        const h = k === 0 ? s : s * 0.62, x = cx + k * gap
        rectRedondo(ctx, x - w / 2, cy - h / 2, x + w / 2, cy + h / 2, w / 2, color)
      }
      break
    }
    case 'linea': {
      const h = grosor(0.10), w = s * 1.6
      rectRedondo(ctx, cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, h / 2, color)
      break
    }
    case 'puntos':
      for (const k of [-1, 0, 1]) circulo(ctx, cx + k * s * 0.42, cy, s * 0.10, color)
      break
    case 'punto':
      circulo(ctx, cx, cy, s * 0.17, color)
      break
    case 'mas': {
      const t = grosor(0.13)
      rectRedondo(ctx, cx - t / 2, cy - s / 2, cx + t / 2, cy + s / 2, t / 2, color)
      rectRedondo(ctx, cx - s / 2, cy - t / 2, cx + s / 2, cy + t / 2, t / 2, color)
      break
    }
    case 'destello': {
      const r = s * 0.62, k = s * 0.13
      poligono(ctx, [[cx, cy - r], [cx + k, cy - k], [cx + r, cy], [cx + k, cy + k],
        [cx, cy + r], [cx - k, cy + k], [cx - r, cy], [cx - k, cy - k]], color)
      break
    }
    case 'diamante': {
      const r = s * 0.42
      poligono(ctx, [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]], color)
      break
    }
    case 'chevron': {
      const w = s * 0.62, h = s * 0.34, sg = arriba ? 1 : -1
      trazo(ctx, [[cx - w, cy - sg * h], [cx, cy + sg * h], [cx + w, cy - sg * h]], color, grosor(0.12), 'round')
      break
    }
    case 'flecha': {
      const d = s * 0.44, p = s * 0.34
      trazo(ctx, [[cx - d, cy + d], [cx + d * 0.72, cy - d * 0.72]], color, grosor(0.13))
      poligono(ctx, [[cx + d, cy - d], [cx + d - p, cy - d + p * 0.12], [cx + d - p * 0.12, cy - d + p]], color)
      break
    }
    case 'monograma': {
      const base = imagenes['mono-blanco.png']
      if (!base) return
      const w = Math.max(1, Math.round(s * 1.3 * base.width / base.height))
      const mono = escalada('mono-blanco.png', w, color)
      ctx.drawImage(mono, Math.trunc(cx - mono.width / 2), Math.trunc(cy - mono.height / 2))
      break
    }
    default:
  }
}

function dibujaCapas(ctx, capas) {
  for (const c of capas) {
    ctx.save()
    ctx.translate(c.cx, c.cy)
    ctx.rotate((c.rot * Math.PI) / 180)
    if (c.flip) ctx.scale(-1, 1)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(c.img, -c.w / 2, -c.h / 2, c.w, c.h)
    ctx.restore()
  }
}

// Dibuja la portada; capas = imagenes ya medidas (ver capas.js). Devuelve el tamano de letra usado.
export function render(canvas, texto, marks, estilo, capas = []) {
  const delante = capas.filter((c) => c.delante)
  const st = { ...ESTILO_DEFECTO, ...estilo }
  if (st.uppercase) texto = texto.toUpperCase()
  const words = splitWords(texto)
  if (!marks) marks = autoMarks(texto)
  marks = words.map((_, i) => marks[i] || '')

  canvas.width = st.width
  canvas.height = st.height
  const ctx = canvas.getContext('2d')
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.fillStyle = st.bg
  ctx.fillRect(0, 0, st.width, st.height)
  dibujaCapas(ctx, capas.filter((c) => !c.delante))
  const maxW = st.width * st.width_pct

  const m = medidas(st)
  let logoBottom = st.height * st.logo_top_pct
  if (st.logo) {
    // Con rotulo el logo va mas chico: con el tamano por defecto queda como el que se elegia con el deslizador en 23.
    const anchoLogo = SELLO_TEXTO[st.logo_sello] ? Math.max(1, Math.round(m.logoAncho * SELLO.escala)) : m.logoAncho
    let logo = logoImagen(st, anchoLogo)
    if (logo) {
      const top = m.logoTop
      const marg = m.logoMargen
      // Si logo + rotulo no caben entre los margenes, se achica el conjunto entero.
      let extra = anchoSello(ctx, st, logo.height)
      const cabe = st.width - 2 * marg
      if (logo.width + extra > cabe) {
        logo = logoImagen(st, Math.max(1, Math.floor((anchoLogo * cabe) / (logo.width + extra))))
        extra = anchoSello(ctx, st, logo.height)
      }
      const total = logo.width + extra
      const x = st.logo_align === 'izquierda' ? marg
        : st.logo_align === 'derecha' ? st.width - marg - total
          : Math.floor((st.width - total) / 2)
      ctx.drawImage(logo, x, top)
      dibujaSello(ctx, st, x + logo.width, top, logo.height)
      logoBottom = top + logo.height
    }
  }
  if (!words.length) { dibujaCapas(ctx, delante); return 0 }

  const toks = tokens(texto, marks)
  const altoUtil = m.altoTexto
  const metricas = () => {
    const m = ctx.measureText('Hg')
    return [m.fontBoundingBoxAscent, m.fontBoundingBoxDescent]
  }
  const probar = (size, wrap) => {
    ctx.font = css(st.font, size)
    const tr = st.tracking * size
    const lines = maquetar(toks, {
      maxW, ownLine: st.own_line, wrap, pad: size * st.pad_x_pct,
      espacio: ctx.measureText(' ').width + 2 * tr, medir: (t) => anchoTexto(ctx, t, tr),
    })
    const [asc, desc] = metricas()
    const alto = asc + desc + (lines.length - 1) * size * st.line_spacing
    const ok = Math.max(0, ...lines.map((l) => l.w)) <= maxW && alto <= altoUtil
    return { ok, lines, tr }
  }
  const mayorQueQuepa = (lo, hi, wrap) => {
    let mejor = -1
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2)
      if (probar(mid, wrap).ok) { mejor = mid; lo = mid + 1 } else hi = mid - 1
    }
    return mejor
  }

  let size, res
  if (st.font_size > 0) {
    size = Math.max(8, Math.trunc(st.font_size))
    res = probar(size, true)
  } else {
    size = mayorQueQuepa(st.min_size, st.max_size, false)
    let wrap = false
    if (size < 0) {
      wrap = true
      size = Math.max(24, mayorQueQuepa(24, st.max_size, true))
    }
    res = probar(size, wrap)
  }
  const { lines, tr } = res
  ctx.font = css(st.font, size)
  const [asc, desc] = metricas()

  const paso = size * st.line_spacing
  const n = lines.length
  const caja = (txt) => {
    if (!txt) return [-size * 0.72, size * 0.21]
    const m = ctx.measureText(txt)
    return [-m.actualBoundingBoxAscent, m.actualBoundingBoxDescent]
  }
  const topOff = caja(lines[0].texto)[0]
  const botOff = paso * (n - 1) + caja(lines[n - 1].texto)[1]
  const y0 = st.height * st.block_center_pct - (topOff + botOff) / 2
  const capTop = y0 + topOff
  const inkBot = y0 + botOff

  const pad = size * st.pad_x_pct
  const espacio = ctx.measureText(' ').width + 2 * tr
  const tira = (r, x, base, conRelleno) => {
    if (!r.kind) { dibujaTexto(ctx, x, base, r.texto, st.text_color, tr); return r.w }
    const top = base - asc * 0.86
    const bot = base + desc * 0.80
    const acento = r.kind === 'accent'
    const x0 = conRelleno ? x : x - pad
    rectRedondo(ctx, x0, top, x0 + r.w + 2 * pad, bot, (bot - top) * st.radius_pct, acento ? st.accent_bg : st.strong_bg)
    dibujaTexto(ctx, x0 + pad, base, r.texto, acento ? st.accent_fg : st.strong_fg, tr)
    return conRelleno ? r.w + 2 * pad : r.w
  }
  lines.forEach((ln, i) => {
    const base = y0 + i * paso
    let x = (st.width - ln.w) / 2
    const varias = ln.runs.length > 1
    for (const r of ln.runs) x += tira(r, x, base, varias) + espacio
  })

  if (st.ornament !== 'ninguno') {
    const osz = m.figura
    const gap = m.separacion
    const cyArr = Math.max(capTop - gap, logoBottom + osz * 0.95)
    const cyAba = Math.min(inkBot + gap, st.height - osz)
    if (cyArr + osz / 2 < capTop) dibujaOrnamento(ctx, st.ornament, st.width / 2, cyArr, osz, st.ornament_color, true)
    if (cyAba - osz / 2 > inkBot) dibujaOrnamento(ctx, st.ornament, st.width / 2, cyAba, osz, st.ornament_color, false)
  }
  dibujaCapas(ctx, delante)
  return size
}

export const aBlob = (canvas) => new Promise((ok) => canvas.toBlob(ok, 'image/png'))
