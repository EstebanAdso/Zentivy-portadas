// Historial de portadas descargadas, en IndexedDB del navegador (aguanta las fotos subidas, el localStorage no).
import { ESTILO_DEFECTO, FORMATOS, formatoDe } from './renderer.js'

export const MAX_HISTORIAL = 40
const BD = 'portadas-zentivy'
const TABLA = 'historial'

// Lo que define la portada: si dos descargas lo comparten, son la misma entrada.
export function huella({ texto, marks, st, capas }) {
  const sinVolatiles = capas.map(({ miniatura: _m, ...c }) => c)
  return JSON.stringify({ texto, marks, st, capas: sinVolatiles })
}

export function armarEntrada(estado, miniatura, archivos, ahora = Date.now()) {
  return {
    id: `${ahora}-${Math.random().toString(36).slice(2, 8)}`,
    fecha: ahora,
    texto: estado.texto,
    marks: [...estado.marks],
    st: { ...estado.st },
    capas: estado.capas.map((c) => ({ ...c })),
    huella: huella(estado),
    miniatura,
    archivos,
  }
}

// Devuelve un estado valido aunque la entrada venga de una version vieja o este danada.
export function restaurar(entrada) {
  const st = { ...ESTILO_DEFECTO }
  for (const k of Object.keys(st)) if (typeof entrada?.st?.[k] === typeof st[k]) st[k] = entrada.st[k]
  const f = FORMATOS[formatoDe(st)]
  const archivos = entrada?.archivos || {}
  const capas = (Array.isArray(entrada?.capas) ? entrada.capas : [])
    .filter((c) => c && typeof c.id === 'string' && (!c.subida || archivos[c.origen]))
  return {
    texto: typeof entrada?.texto === 'string' ? entrada.texto : '',
    marks: Array.isArray(entrada?.marks) ? entrada.marks.map((m) => (m === 'accent' || m === 'strong' ? m : '')) : [],
    st: { ...st, width: f.width, height: f.height },
    capas,
    archivos,
  }
}

function abrir() {
  return new Promise((ok, mal) => {
    const pet = indexedDB.open(BD, 1)
    pet.onupgradeneeded = () => pet.result.createObjectStore(TABLA, { keyPath: 'id' }).createIndex('fecha', 'fecha')
    pet.onsuccess = () => ok(pet.result)
    pet.onerror = () => mal(pet.error)
  })
}

async function conTabla(modo, fn) {
  const db = await abrir()
  try {
    return await new Promise((ok, mal) => {
      const tx = db.transaction(TABLA, modo)
      const res = fn(tx.objectStore(TABLA))
      tx.oncomplete = () => ok(res?.result ?? res)
      tx.onerror = () => mal(tx.error)
    })
  } finally {
    db.close()
  }
}

export const listar = async () => (await conTabla('readonly', (t) => t.getAll())).sort((a, b) => b.fecha - a.fecha)

export const borrar = (id) => conTabla('readwrite', (t) => t.delete(id))

export const borrarTodo = () => conTabla('readwrite', (t) => t.clear())

// Si la ultima entrada es la misma portada, se actualiza en vez de duplicarla; se queda con las MAX_HISTORIAL mas nuevas.
export async function guardar(entrada) {
  const previas = await listar()
  const igual = previas.find((e) => e.huella === entrada.huella)
  const sobran = previas.filter((e) => e !== igual).slice(MAX_HISTORIAL - 1)
  await conTabla('readwrite', (t) => {
    if (igual) t.delete(igual.id)
    for (const e of sobran) t.delete(e.id)
    t.put(entrada)
  })
}
