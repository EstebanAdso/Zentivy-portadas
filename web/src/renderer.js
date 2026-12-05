// Port de renderer.py a Canvas 2D: mismas medidas y reglas, para que la portada salga igual.
import { splitWords, autoMarks } from './palabras.js'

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
  logo: true, logo_mode: 'auto', logo_tint: MORADO, logo_align: 'centro',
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

function logoImagen(st, ancho) {
  const modo = LOGO_FILES[st.logo_mode] ? st.logo_mode : (esClaro(st.bg) ? 'negro' : 'blanco')
  return escalada(LOGO_FILES[modo], ancho, modo === 'tinte' ? st.logo_tint : '')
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

function segmentos(words, marks, ownLine) {
  const segs = []
  let buf = []
  words.forEach((w, i) => {
    if (marks[i] && ownLine) {
      if (buf.length) { segs.push([buf, '']); buf = [] }
      segs.push([[w], marks[i]])
    } else buf.push(w)
  })
  if (buf.length) segs.push([buf, ''])
  return segs
}

function partir(ctx, words, maxW, tr) {
  const out = []
  let cur = []
  for (const w of words) {
    if (cur.length && anchoTexto(ctx, [...cur, w].join(' '), tr) > maxW) {
      out.push({ text: cur.join(' '), kind: '' })
      cur = [w]
    } else cur.push(w)
  }
  if (cur.length) out.push({ text: cur.join(' '), kind: '' })
  return out
}

function maquetar(ctx, words, marks, maxW, tr, ownLine, wrap) {
  let lines = []
  for (const [ws, kind] of segmentos(words, marks, ownLine)) {
    if (kind || !wrap) lines.push({ text: ws.join(' '), kind })
    else lines = lines.concat(partir(ctx, ws, maxW, tr))
  }
  for (const ln of lines) ln.w = anchoTexto(ctx, ln.text, tr)
  return lines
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
    const logo = logoImagen(st, m.logoAncho)
    if (logo) {
      const top = m.logoTop
      const marg = m.logoMargen
      const x = st.logo_align === 'izquierda' ? marg
        : st.logo_align === 'derecha' ? st.width - marg - logo.width
          : Math.floor((st.width - logo.width) / 2)
      ctx.drawImage(logo, x, top)
      logoBottom = top + logo.height
    }
  }
  if (!words.length) { dibujaCapas(ctx, delante); return 0 }

  const altoUtil = m.altoTexto
  const metricas = () => {
    const m = ctx.measureText('Hg')
    return [m.fontBoundingBoxAscent, m.fontBoundingBoxDescent]
  }
  const probar = (size, wrap) => {
    ctx.font = css(st.font, size)
    const tr = st.tracking * size
    const lines = maquetar(ctx, words, marks, maxW, tr, st.own_line, wrap)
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
  const topOff = caja(lines[0].text)[0]
  const botOff = paso * (n - 1) + caja(lines[n - 1].text)[1]
  const y0 = st.height * st.block_center_pct - (topOff + botOff) / 2
  const capTop = y0 + topOff
  const inkBot = y0 + botOff

  lines.forEach((ln, i) => {
    const base = y0 + i * paso
    const x = (st.width - ln.w) / 2
    if (ln.kind) {
      const pad = size * st.pad_x_pct
      const top = base - asc * 0.86
      const bot = base + desc * 0.80
      const acento = ln.kind === 'accent'
      rectRedondo(ctx, x - pad, top, x + ln.w + pad, bot, (bot - top) * st.radius_pct, acento ? st.accent_bg : st.strong_bg)
      dibujaTexto(ctx, x, base, ln.text, acento ? st.accent_fg : st.strong_fg, tr)
    } else {
      dibujaTexto(ctx, x, base, ln.text, st.text_color, tr)
    }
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
