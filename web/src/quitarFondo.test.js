import { describe, it, expect } from 'vitest'
import { quitarFondo, bordeTransparente } from './quitarFondo.js'

// Imagen 5x5 blanca con un cuadro rojo de 3x3 en el centro y un punto blanco dentro del rojo.
function imagen() {
  const w = 5, h = 5, d = new Uint8ClampedArray(w * h * 4)
  for (let p = 0; p < w * h; p++) {
    const x = p % w, y = Math.floor(p / w)
    const rojo = x >= 1 && x <= 3 && y >= 1 && y <= 3 && !(x === 2 && y === 2)
    d.set(rojo ? [220, 20, 20, 255] : [255, 255, 255, 255], p * 4)
  }
  return { d, w, h }
}
const alfa = (d, x, y) => d[(y * 5 + x) * 4 + 3]

describe('quitar fondo liso', () => {
  it('vuelve transparente el fondo que toca los bordes', () => {
    const { d, w, h } = imagen()
    expect(quitarFondo(d, w, h, 20)).toBe(16)
    expect(alfa(d, 0, 0)).toBe(0)
    expect(alfa(d, 1, 1)).toBe(255)
  })

  it('no toca el blanco encerrado dentro del objeto', () => {
    const { d, w, h } = imagen()
    quitarFondo(d, w, h, 20)
    expect(alfa(d, 2, 2)).toBe(255)
  })

  it('reconoce una imagen que ya viene sin fondo', () => {
    const { d, w, h } = imagen()
    expect(bordeTransparente(d, w, h)).toBe(false)
    quitarFondo(d, w, h, 20)
    expect(bordeTransparente(d, w, h)).toBe(true)
  })
})
