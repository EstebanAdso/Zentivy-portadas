import { describe, it, expect } from 'vitest'
import { medidas, formatoDe, FORMATOS, ESTILO_DEFECTO } from './renderer.js'

const vertical = { ...ESTILO_DEFECTO, ...FORMATOS.vertical }
const horizontal = { ...ESTILO_DEFECTO, ...FORMATOS.horizontal }

describe('formatos', () => {
  it('el vertical mide igual que renderer.py', () => {
    expect(medidas(vertical)).toEqual({
      logoAncho: Math.trunc(1080 * 0.255),
      logoTop: Math.trunc(1920 * 0.062),
      logoMargen: Math.trunc(1080 * 0.075),
      figura: 1920 * 0.036,
      separacion: 1920 * 0.066,
      altoTexto: 1920 * 0.58,
    })
  })

  it('en horizontal el logo y la figura conservan su tamaño del vertical', () => {
    const h = medidas(horizontal), v = medidas(vertical)
    expect(h.logoAncho).toBe(v.logoAncho)
    expect(h.figura).toBe(v.figura)
  })

  it('en horizontal la separacion y la altura del logo se acomodan al alto menor', () => {
    expect(medidas(horizontal).separacion).toBeCloseTo(1080 * 0.066)
    expect(medidas(horizontal).logoTop).toBe(Math.trunc(1080 * 0.062))
  })

  it('en horizontal el texto deja sitio al logo y las figuras', () => {
    expect(medidas(horizontal).altoTexto).toBe(1080 * 0.5)
  })

  it('reconoce el formato por las medidas', () => {
    expect(formatoDe(vertical)).toBe('vertical')
    expect(formatoDe(horizontal)).toBe('horizontal')
    expect(formatoDe(ESTILO_DEFECTO)).toBe('vertical')
  })
})
