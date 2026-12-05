// Port de la parte sin dibujo de renderer.py: palabras, resaltado automatico y nombres de archivo.

const STOPWORDS = new Set([
  'a', 'al', 'algo', 'ante', 'asi', 'así', 'aun', 'aún', 'cada', 'como', 'cómo',
  'con', 'cual', 'cuál', 'de', 'del', 'desde', 'donde', 'dónde', 'e', 'el', 'ella',
  'ellos', 'en', 'entre', 'era', 'es', 'esa', 'ese', 'eso', 'esta', 'este', 'esto',
  'ha', 'hace', 'hasta', 'hay', 'la', 'las', 'le', 'les', 'lo', 'los', 'mas', 'más',
  'me', 'mi', 'mis', 'mucho', 'muy', 'ni', 'no', 'o', 'para', 'pero', 'por', 'que',
  'qué', 'se', 'sea', 'ser', 'si', 'sí', 'sin', 'sobre', 'solo', 'sólo', 'son', 'su',
  'sus', 'tan', 'te', 'tiene', 'tu', 'tus', 'un', 'una', 'uno', 'unos', 'unas', 'y',
  'ya', 'yo',
])

export const splitWords = (text) => (text || '').trim().split(/\s+/).filter(Boolean)

const limpiar = (w) => w.replace(/[^\p{L}\p{N}_]/gu, '').toLowerCase()

const conContenido = (w, minimo) => limpiar(w).length >= minimo && !STOPWORDS.has(limpiar(w))

// La palabra con contenido mas cercana al centro de la frase, como en las portadas de referencia.
export function autoAccent(words) {
  if (!words.length) return -1
  let cand = words.map((_, i) => i).filter((i) => conContenido(words[i], 3))
  if (!cand.length) cand = words.map((_, i) => i)
  const centro = (words.length - 1) / 2
  let mejor = cand[0]
  for (const i of cand.slice(1)) {
    const d = Math.abs(i - centro), dm = Math.abs(mejor - centro)
    if (d < dm || (d === dm && limpiar(words[i]).length > limpiar(words[mejor]).length)) mejor = i
  }
  return mejor
}

// La palabra con contenido mas larga separada de la morada; -1 si la frase es corta.
export function autoStrong(words, accent) {
  if (words.length < 4) return -1
  const cand = words.map((_, i) => i)
    .filter((i) => i !== accent && conContenido(words[i], 4) && Math.abs(i - accent) >= 2)
  if (!cand.length) return -1
  const despues = cand.filter((i) => i > accent)
  const lista = despues.length ? despues : cand
  return lista.reduce((m, i) => (limpiar(words[i]).length > limpiar(words[m]).length ? i : m), lista[0])
}

export function autoMarks(text, conNegro = false) {
  const words = splitWords(text)
  const marks = words.map(() => '')
  const a = autoAccent(words)
  if (a >= 0) marks[a] = 'accent'
  if (conNegro) {
    const s = autoStrong(words, a)
    if (s >= 0) marks[s] = 'strong'
  }
  return marks
}

export function slug(text, largo = 45) {
  let t = (text || '').toLowerCase()
  ;[...'áéíóúüñ'].forEach((a, i) => { t = t.replaceAll(a, 'aeiouun'[i]) })
  t = t.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return t.slice(0, largo).replace(/-+$/, '') || 'portada'
}

export const siguienteMarca = (m) => ({ '': 'accent', accent: 'strong', strong: '' })[m] ?? ''
