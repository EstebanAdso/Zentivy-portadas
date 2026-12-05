// Geometria de las imagenes puestas sobre la portada: posicion en fracciones del lienzo, tamano contra el lado corto.

export const TAM_MIN = 0.03
export const TAM_MAX = 1.5

export function nuevaCapa(item, st, id) {
  const horizontal = st.width > st.height
  return {
    id, src: item.src, nombre: item.nombre, subida: !!item.subida,
    x: horizontal ? 0.82 : 0.5, y: horizontal ? 0.6 : 0.8, tam: 0.3, rot: 0, flip: false, delante: true,
  }
}

// Caja en pixeles del lienzo; alto segun la proporcion real de la imagen.
export function cajaCapa(capa, ancho, alto, st) {
  const w = capa.tam * Math.min(st.width, st.height)
  const h = ancho && alto ? (w * alto) / ancho : w
  return { cx: capa.x * st.width, cy: capa.y * st.height, w, h, rot: capa.rot }
}

export function puntoDentro(px, py, caja) {
  const a = (-caja.rot * Math.PI) / 180
  const dx = px - caja.cx, dy = py - caja.cy
  const lx = dx * Math.cos(a) - dy * Math.sin(a)
  const ly = dx * Math.sin(a) + dy * Math.cos(a)
  return Math.abs(lx) <= caja.w / 2 && Math.abs(ly) <= caja.h / 2
}

// Mismo orden en que se pintan: primero las de detras del texto, luego las de delante.
export const ordenDibujo = (capas) => [...capas.filter((c) => !c.delante), ...capas.filter((c) => c.delante)]

// La de mas arriba bajo el punto, o null.
export function capaEn(px, py, capasConCaja) {
  const orden = ordenDibujo(capasConCaja)
  for (let i = orden.length - 1; i >= 0; i--) if (puntoDentro(px, py, orden[i].caja)) return orden[i].id
  return null
}

export const limitar = (v, a, b) => Math.min(b, Math.max(a, v))

// Angulo del asa de giro; se pega a multiplos de 45 cuando pasa cerca.
export function anguloDesde(cx, cy, px, py) {
  let ang = (Math.atan2(py - cy, px - cx) * 180) / Math.PI + 90
  if (ang > 180) ang -= 360
  const cerca = Math.round(ang / 45) * 45
  return Math.abs(ang - cerca) <= 4 ? cerca : Math.round(ang)
}

export function mover(capas, id, cambios) {
  return capas.map((c) => (c.id === id ? { ...c, ...cambios } : c))
}

export function correrOrden(capas, id, paso) {
  const i = capas.findIndex((c) => c.id === id)
  const j = i + paso
  if (i < 0 || j < 0 || j >= capas.length) return capas
  const out = [...capas]
  ;[out[i], out[j]] = [out[j], out[i]]
  return out
}
