import { describe, it, expect } from 'vitest'
import { tokens, maquetar } from './maquetado.js'

// Cada letra mide 10 y el espacio 10: el ancho de una linea se calcula a mano.
const medir = (t) => t.length * 10
const base = { pad: 5, espacio: 10, medir, wrap: true }
const textos = (lineas) => lineas.map((l) => l.texto)
const frase = 'Del primer pedido al cierre de caja'

describe('maquetado de la frase', () => {
  it('con el resaltado aparte, la palabra marcada queda sola en su linea', () => {
    const t = tokens(frase, ['', '', 'accent'])
    expect(textos(maquetar(t, { ...base, maxW: 1000, ownLine: true }))).toEqual(['Del primer', 'pedido', 'al cierre de caja'])
  })

  it('con el resaltado en linea, un ancho mayor reparte la frase en menos lineas', () => {
    const t = tokens(frase, ['', '', 'accent'])
    const angosto = maquetar(t, { ...base, maxW: 200, ownLine: false })
    const ancho = maquetar(t, { ...base, maxW: 400, ownLine: false })
    expect(ancho.length).toBeLessThan(angosto.length)
    expect(Math.max(...ancho.map((l) => l.w))).toBeLessThanOrEqual(400)
  })

  it('con mas ancho entran mas palabras en la primera linea', () => {
    const t = tokens('Cotizaciones faciles y rapidas Cotizaciones')
    expect(textos(maquetar(t, { ...base, maxW: 250, ownLine: false }))).toEqual(['Cotizaciones faciles y', 'rapidas Cotizaciones'])
    expect(textos(maquetar(t, { ...base, maxW: 310, ownLine: false }))).toEqual(['Cotizaciones faciles y rapidas', 'Cotizaciones'])
  })

  it('ninguna linea pasa del ancho elegido', () => {
    const lineas = maquetar(tokens('uno dos tres cuatro cinco seis siete'), { ...base, maxW: 190, ownLine: false })
    expect(lineas.every((l) => l.w <= 190)).toBe(true)
  })

  it('la caja resaltada dentro de la linea suma su relleno al ancho', () => {
    const [l] = maquetar(tokens('ab cd', ['', 'accent']), { ...base, maxW: 1000, ownLine: false })
    expect(l.runs.map((r) => r.kind)).toEqual(['', 'accent'])
    expect(l.w).toBe(20 + 20 + 2 * 5 + 10)
  })

  it('el salto de linea escrito por el usuario siempre corta', () => {
    const t = tokens('Zentivy Restaurantes\nDel primer pedido')
    expect(textos(maquetar(t, { ...base, maxW: 5000, ownLine: false }))).toEqual(['Zentivy Restaurantes', 'Del primer pedido'])
    expect(t.map((k) => k.parrafo)).toEqual([0, 0, 1, 1, 1])
  })

  it('las marcas siguen el orden de las palabras aunque haya saltos de linea', () => {
    expect(tokens('a b\nc', ['', 'accent', 'strong']).map((k) => k.kind)).toEqual(['', 'accent', 'strong'])
  })

  it('sin permiso de partir, cada tramo queda en una sola linea', () => {
    const t = tokens(frase, ['', '', 'accent'])
    expect(maquetar(t, { ...base, wrap: false, maxW: 10, ownLine: true })).toHaveLength(3)
  })
})
