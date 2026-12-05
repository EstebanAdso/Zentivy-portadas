// Reparte la frase en lineas. No dibuja: recibe medir(texto) para poder probarse sin canvas.
import { splitWords } from './palabras.js'

// Palabras con su resaltado y su parrafo; un salto de linea escrito por el usuario abre parrafo nuevo.
export function tokens(texto, marks = []) {
  const out = []
  ;(texto || '').split('\n').forEach((p, parrafo) => {
    for (const w of splitWords(p)) out.push({ texto: w, kind: marks[out.length] || '', parrafo })
  })
  return out
}

function armarLinea(toks, o) {
  const runs = []
  for (const t of toks) {
    const ult = runs[runs.length - 1]
    if (ult && ult.kind === t.kind) ult.texto += ` ${t.texto}`
    else runs.push({ texto: t.texto, kind: t.kind })
  }
  for (const r of runs) r.w = o.medir(r.texto)
  const texto = toks.map((t) => t.texto).join(' ')
  // Una sola tira mide igual que antes (la caja sobresale); varias cuentan el relleno de cada caja.
  const w = runs.length === 1 ? runs[0].w
    : runs.reduce((s, r) => s + r.w + (r.kind ? 2 * o.pad : 0), 0) + (runs.length - 1) * o.espacio
  return { runs, w, texto }
}

function voraz(toks, ancho, o) {
  const lineas = []
  let cur = []
  for (const t of toks) {
    if (cur.length && armarLinea([...cur, t], o).w > ancho) {
      lineas.push(cur)
      cur = [t]
    } else cur.push(t)
  }
  if (cur.length) lineas.push(cur)
  return lineas
}

// Mismo numero de lineas que el corte voraz, pero con el ancho mas angosto posible: lineas parejas.
function equilibrado(toks, o) {
  const base = voraz(toks, o.maxW, o)
  if (base.length < 2) return base
  let lo = Math.max(...toks.map((t) => armarLinea([t], o).w))
  let hi = o.maxW
  if (lo >= hi) return base
  while (hi - lo > 1) {
    const mid = (lo + hi) / 2
    if (voraz(toks, mid, o).length <= base.length) hi = mid
    else lo = mid
  }
  return voraz(toks, hi, o)
}

// o = { maxW, ownLine, wrap, pad, espacio, medir }
export function maquetar(toks, o) {
  const lineas = []
  const parrafos = []
  for (const t of toks) (parrafos[t.parrafo] ??= []).push(t)
  for (const p of parrafos.filter(Boolean)) {
    const tramos = []
    if (o.ownLine) {
      let buf = []
      for (const t of p) {
        if (t.kind) {
          if (buf.length) tramos.push(buf)
          buf = []
          tramos.push([t])
        } else buf.push(t)
      }
      if (buf.length) tramos.push(buf)
    } else tramos.push(p)
    for (const tramo of tramos) {
      const partes = o.wrap && tramo.length > 1 ? equilibrado(tramo, o) : [tramo]
      for (const parte of partes) lineas.push(armarLinea(parte, o))
    }
  }
  return lineas
}
