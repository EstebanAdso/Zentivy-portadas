// Quita un fondo liso (blanco o de un color) rellenando desde los bordes, como un balde de pintura.

const distancia = (d, i, r, g, b) => Math.hypot(d[i] - r, d[i + 1] - g, d[i + 2] - b) / 4.41

export function colorDeBorde(d, w, h) {
  let r = 0, g = 0, b = 0, n = 0
  const suma = (x, y) => {
    const i = (y * w + x) * 4
    if (d[i + 3] < 128) return
    r += d[i]; g += d[i + 1]; b += d[i + 2]; n++
  }
  for (let x = 0; x < w; x++) { suma(x, 0); suma(x, h - 1) }
  for (let y = 1; y < h - 1; y++) { suma(0, y); suma(w - 1, y) }
  return n ? [r / n, g / n, b / n] : null
}

// true si los bordes ya son transparentes: la imagen no necesita que le quiten nada.
export function bordeTransparente(d, w, h) {
  let transp = 0, total = 0
  const ver = (x, y) => { total++; if (d[(y * w + x) * 4 + 3] < 128) transp++ }
  for (let x = 0; x < w; x++) { ver(x, 0); ver(x, h - 1) }
  for (let y = 1; y < h - 1; y++) { ver(0, y); ver(w - 1, y) }
  return total > 0 && transp / total > 0.5
}

// Modifica d en el sitio. tolerancia 0-100; devuelve cuantos pixeles quedaron transparentes.
export function quitarFondo(d, w, h, tolerancia = 20) {
  const ref = colorDeBorde(d, w, h)
  if (!ref) return 0
  const [r, g, b] = ref
  const suave = tolerancia * 1.6
  const visto = new Uint8Array(w * h)
  const cola = new Int32Array(w * h)
  let ini = 0, fin = 0, quitados = 0
  const meter = (p) => { if (!visto[p]) { visto[p] = 1; cola[fin++] = p } }
  for (let x = 0; x < w; x++) { meter(x); meter((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { meter(y * w); meter(y * w + w - 1) }
  while (ini < fin) {
    const p = cola[ini++]
    const i = p * 4
    const dist = distancia(d, i, r, g, b)
    if (dist > suave) continue
    if (dist <= tolerancia) {
      d[i + 3] = 0
      quitados++
    } else {
      d[i + 3] = Math.min(d[i + 3], Math.round((255 * (dist - tolerancia)) / (suave - tolerancia)))
      continue
    }
    const x = p % w, y = (p - x) / w
    if (x > 0) meter(p - 1)
    if (x < w - 1) meter(p + 1)
    if (y > 0) meter(p - w)
    if (y < h - 1) meter(p + w)
  }
  return quitados
}
