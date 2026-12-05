import { describe, it, expect } from 'vitest'
import { icons } from 'lucide'
import { ICONOS, buscarIconos, svgIcono, pascal } from './iconos.js'

describe('iconos de linea', () => {
  it('todos los de la lista existen en Lucide y sin repetir', () => {
    expect(ICONOS.filter((i) => !icons[pascal(i.id)]).map((i) => i.id)).toEqual([])
    expect(new Set(ICONOS.map((i) => i.id)).size).toBe(ICONOS.length)
  })

  it('el gorro de chef se encuentra en espanol y sin tildes', () => {
    expect(buscarIconos('chef', '', icons)[0].id).toBe('chef-hat')
    expect(buscarIconos('cafe', '', icons).map((i) => i.id)).toContain('coffee')
  })

  it('si no esta en la lista busca por el nombre en ingles de Lucide', () => {
    expect(buscarIconos('anchor', '', icons).map((i) => i.id)).toContain('anchor')
  })

  it('el svg lleva el color y el grosor pedidos', () => {
    const svg = svgIcono(icons, 'chef-hat', '#8A1AD8', 3)
    expect(svg).toContain('stroke="#8A1AD8"')
    expect(svg).toContain('stroke-width="3"')
  })

  it('un color que no es hexadecimal no se cuela en el svg', () => {
    const svg = svgIcono(icons, 'chef-hat', '"><script>', 2)
    expect(svg).not.toContain('<script>')
    expect(svg).toContain('stroke="#111111"')
  })

  it('un icono que no existe devuelve null', () => {
    expect(svgIcono(icons, 'no-existe', '#000000', 2)).toBeNull()
  })
})
