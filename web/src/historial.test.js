import { describe, it, expect } from 'vitest'
import { armarEntrada, restaurar, huella } from './historial.js'
import { ESTILO_DEFECTO, FORMATOS } from './renderer.js'

const horizontal = { ...ESTILO_DEFECTO, width: FORMATOS.horizontal.width, height: FORMATOS.horizontal.height, own_line: false, width_pct: 0.98 }
const icono = { id: 'a', tipo: 'icono', icono: 'chef-hat', color: '#8a1ad8', grosor: 2, x: 0.3, y: 0.2, tam: 0.1, rot: 45, flip: true, delante: true }
const subida = { id: 'b', subida: true, origen: 'foto-1', miniatura: 'data:image/png;base64,AAA', quitarFondo: true, tolerancia: 18, x: 0.5, y: 0.5, tam: 0.3, rot: 0 }
const estado = { texto: 'Hola\nmundo bonito', marks: ['', 'accent', 'strong'], st: horizontal, capas: [icono, subida] }

describe('historial de portadas', () => {
  it('al abrir una entrada vuelve la portada completa: texto, resaltado, estilo, formato e imagenes', () => {
    const r = restaurar(armarEntrada(estado, null, { 'foto-1': new Blob(['x']) }))
    expect(r.texto).toBe('Hola\nmundo bonito')
    expect(r.marks).toEqual(['', 'accent', 'strong'])
    expect(r.st).toEqual(horizontal)
    expect(r.capas).toEqual([icono, subida])
  })

  it('una foto subida cuyo archivo no se guardo se descarta en vez de dejar un hueco', () => {
    const r = restaurar(armarEntrada(estado, null, {}))
    expect(r.capas.map((c) => c.id)).toEqual(['a'])
  })

  it('una entrada de una version vieja o danada se completa con el estilo por defecto', () => {
    const r = restaurar({ texto: 5, marks: ['raro', 'accent'], st: { width_pct: 'mucho', tracking: -0.01 }, capas: [null, { id: 3 }] })
    expect(r.texto).toBe('')
    expect(r.marks).toEqual(['', 'accent'])
    expect(r.st.width_pct).toBe(ESTILO_DEFECTO.width_pct)
    expect(r.st.tracking).toBe(-0.01)
    expect(r.st.width).toBe(FORMATOS.vertical.width)
    expect(r.capas).toEqual([])
  })

  it('descargar dos veces la misma portada da la misma huella; cambiar algo la cambia', () => {
    expect(huella(estado)).toBe(huella({ ...estado, capas: estado.capas.map((c) => ({ ...c })) }))
    expect(huella(estado)).not.toBe(huella({ ...estado, texto: 'Otra' }))
    expect(huella(estado)).not.toBe(huella({ ...estado, capas: [{ ...icono, x: 0.31 }, subida] }))
  })

  it('la entrada guarda copias: editar despues la portada no cambia lo guardado', () => {
    const st = { ...horizontal }
    const e = armarEntrada({ ...estado, st }, null, {})
    st.width_pct = 0.5
    expect(e.st.width_pct).toBe(0.98)
  })
})
