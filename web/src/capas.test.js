import { describe, it, expect } from 'vitest'
import { nuevaCapa, cajaCapa, puntoDentro, capaEn, anguloDesde, correrOrden, ordenDibujo } from './capas.js'
import { buscar, BIBLIOTECA } from './biblioteca.js'

const V = { width: 1080, height: 1920 }
const H = { width: 1920, height: 1080 }

describe('capas de imagen', () => {
  it('una capa nueva cae en el hueco libre de cada formato', () => {
    expect(nuevaCapa({ src: '/a.svg' }, V, '1')).toMatchObject({ x: 0.5, y: 0.8, delante: true, rot: 0 })
    expect(nuevaCapa({ src: '/a.svg' }, H, '1')).toMatchObject({ x: 0.82, y: 0.6 })
  })

  it('el tamaño se mide contra el lado corto y respeta la proporcion', () => {
    const c = { x: 0.5, y: 0.5, tam: 0.5, rot: 0 }
    expect(cajaCapa(c, 200, 100, V)).toMatchObject({ cx: 540, cy: 960, w: 540, h: 270 })
    expect(cajaCapa(c, 200, 100, H).w).toBe(540)
  })

  it('el clic cuenta dentro de la caja girada y no en su esquina vacia', () => {
    const caja = { cx: 0, cy: 0, w: 100, h: 10, rot: 90 }
    expect(puntoDentro(0, 45, caja)).toBe(true)
    expect(puntoDentro(45, 0, caja)).toBe(false)
  })

  it('al tocar dos superpuestas se elige la de encima del texto', () => {
    const caja = { cx: 0, cy: 0, w: 10, h: 10, rot: 0 }
    const lista = [{ id: 'delante', delante: true, caja }, { id: 'detras', delante: false, caja }]
    expect(ordenDibujo(lista).map((c) => c.id)).toEqual(['detras', 'delante'])
    expect(capaEn(0, 0, lista)).toBe('delante')
    expect(capaEn(50, 50, lista)).toBeNull()
  })

  it('el giro se pega a 45 grados cuando pasa cerca', () => {
    expect(anguloDesde(0, 0, 0, -10)).toBe(0)
    expect(anguloDesde(0, 0, 10, 0.5)).toBe(90)
    expect(anguloDesde(0, 0, 10, -5)).toBe(63)
  })

  it('cambiar el orden no se sale de la lista', () => {
    const l = [{ id: 'a' }, { id: 'b' }]
    expect(correrOrden(l, 'a', 1).map((c) => c.id)).toEqual(['b', 'a'])
    expect(correrOrden(l, 'a', -1)).toBe(l)
  })
})

describe('biblioteca', () => {
  it('busca sin importar tildes ni mayusculas', () => {
    expect(buscar('HAMBURGUESA').map((i) => i.id)).toContain('hamburger')
    expect(buscar('cafe').map((i) => i.id)).toContain('hot_beverage')
  })

  it('cada imagen apunta a su archivo local, sin ids repetidos', () => {
    expect(new Set(BIBLIOTECA.map((i) => i.id)).size).toBe(BIBLIOTECA.length)
    expect(BIBLIOTECA.every((i) => i.src.startsWith('/biblioteca/'))).toBe(true)
  })
})
