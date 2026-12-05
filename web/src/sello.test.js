import { describe, it, expect } from 'vitest'
import { ESTILO_DEFECTO, LOGO_SELLOS } from './renderer.js'
import { restaurar } from './historial.js'

describe('rotulo junto al logo', () => {
  it('por defecto sale solo Zentivy, como hasta ahora', () => {
    expect(ESTILO_DEFECTO.logo_sello).toBe('ninguno')
  })

  it('ofrece Zentivy solo, con Comercios y con Restaurantes', () => {
    expect(LOGO_SELLOS.map(([k]) => k)).toEqual(['ninguno', 'comercios', 'restaurantes'])
  })

  it('una portada del historial vuelve con su rotulo, y una vieja sin el campo sale sin rotulo', () => {
    expect(restaurar({ st: { logo_sello: 'restaurantes' } }).st.logo_sello).toBe('restaurantes')
    expect(restaurar({ st: {} }).st.logo_sello).toBe('ninguno')
  })
})
