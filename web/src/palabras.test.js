import { describe, it, expect } from 'vitest'
import { autoMarks, autoAccent, autoStrong, splitWords, slug, siguienteMarca } from './palabras.js'

describe('resaltado automatico (mismo criterio que renderer.py)', () => {
  it('elige la palabra con contenido mas cercana al centro', () => {
    expect(autoMarks('Cotizaciones faciles y rapidas')).toEqual(['', 'accent', '', ''])
  })

  it('ignora las palabras vacias aunque esten en el centro', () => {
    const w = splitWords('registra y lleva el control total de tus clientes')
    expect(w[autoAccent(w)]).toBe('control')
  })

  it('la palabra negra solo aparece si se pide y la frase tiene 4 o mas palabras', () => {
    expect(autoMarks('Gestiona tus ventas rapido y facil')).not.toContain('strong')
    expect(autoMarks('Gestiona tus ventas rapido y facil', true)).toContain('strong')
    expect(autoStrong(splitWords('ventas rapidas hoy'), 0)).toBe(-1)
  })

  it('la negra queda separada al menos dos palabras de la morada', () => {
    const marks = autoMarks('registra y lleva el control total de tus clientes', true)
    expect(Math.abs(marks.indexOf('strong') - marks.indexOf('accent'))).toBeGreaterThanOrEqual(2)
  })

  it('texto vacio no marca nada', () => {
    expect(autoMarks('   ')).toEqual([])
  })
})

describe('utilidades', () => {
  it('slug quita tildes y simbolos', () => {
    expect(slug('Cotizaciones fáciles y rápidas!')).toBe('cotizaciones-faciles-y-rapidas')
    expect(slug('¿?')).toBe('portada')
  })

  it('los toques ciclan normal, morado, negro', () => {
    expect([siguienteMarca(''), siguienteMarca('accent'), siguienteMarca('strong')]).toEqual(['accent', 'strong', ''])
  })
})
