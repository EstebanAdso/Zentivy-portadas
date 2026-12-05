// Iconos de linea de Lucide (licencia ISC): se cargan aparte y se recolorean al dibujarlos.

export const CATEGORIAS_ICONOS = ['Cocina y comida', 'Bebidas', 'Comercio', 'Personas y reacciones', 'Tecnología', 'Lugares y servicios', 'Símbolos']

const ITEMS = [
  ['chef-hat', 'Gorro de chef', 0], ['utensils', 'Cubiertos', 0], ['utensils-crossed', 'Cubiertos cruzados', 0],
  ['cooking-pot', 'Olla', 0], ['soup', 'Sopa', 0], ['pizza', 'Pizza', 0], ['sandwich', 'Sándwich', 0],
  ['beef', 'Carne', 0], ['drumstick', 'Pollo', 0], ['fish', 'Pescado', 0], ['egg', 'Huevo', 0],
  ['egg-fried', 'Huevo frito', 0], ['salad', 'Ensalada', 0], ['croissant', 'Croissant', 0], ['wheat', 'Trigo', 0],
  ['cake', 'Torta', 0], ['cake-slice', 'Porción de torta', 0], ['cookie', 'Galleta', 0], ['donut', 'Dona', 0],
  ['ice-cream-cone', 'Helado', 0], ['ice-cream-bowl', 'Copa de helado', 0], ['candy', 'Dulce', 0],
  ['popcorn', 'Crispetas', 0], ['apple', 'Manzana', 0], ['cherry', 'Cereza', 0], ['grape', 'Uvas', 0],
  ['banana', 'Banano', 0], ['citrus', 'Limón', 0], ['carrot', 'Zanahoria', 0], ['flame', 'Llama', 0],
  ['microwave', 'Microondas', 0], ['refrigerator', 'Nevera', 0],
  ['coffee', 'Café', 1], ['cup-soda', 'Gaseosa', 1], ['beer', 'Cerveza', 1], ['wine', 'Vino', 1],
  ['martini', 'Coctel', 1], ['glass-water', 'Vaso de agua', 1], ['milk', 'Leche', 1],
  ['shopping-cart', 'Carrito', 2], ['shopping-bag', 'Bolsa de compra', 2], ['store', 'Tienda', 2],
  ['receipt', 'Recibo', 2], ['wallet', 'Billetera', 2], ['credit-card', 'Tarjeta', 2], ['banknote', 'Billete', 2],
  ['coins', 'Monedas', 2], ['piggy-bank', 'Alcancía', 2], ['hand-coins', 'Pago', 2], ['badge-percent', 'Descuento', 2],
  ['percent', 'Porcentaje', 2], ['tag', 'Etiqueta', 2], ['tags', 'Etiquetas', 2], ['gift', 'Regalo', 2],
  ['package', 'Paquete', 2], ['boxes', 'Cajas', 2], ['warehouse', 'Bodega', 2], ['truck', 'Camión de reparto', 2],
  ['bike', 'Bicicleta', 2], ['chart-line', 'Gráfica de línea', 2], ['trending-up', 'Tendencia al alza', 2],
  ['chart-column', 'Gráfica de barras', 2], ['calculator', 'Calculadora', 2], ['clipboard-list', 'Lista', 2],
  ['file-text', 'Documento', 2], ['briefcase', 'Maletín', 2], ['scan-barcode', 'Escáner', 2], ['barcode', 'Código de barras', 2],
  ['qr-code', 'Código QR', 2], ['shirt', 'Camiseta', 2], ['glasses', 'Gafas', 2], ['watch', 'Reloj', 2],
  ['scissors', 'Tijeras', 2], ['footprints', 'Huellas', 2],
  ['users', 'Clientes', 3], ['user', 'Persona', 3], ['handshake', 'Apretón de manos', 3], ['heart', 'Corazón', 3],
  ['thumbs-up', 'Me gusta', 3], ['smile', 'Sonrisa', 3], ['party-popper', 'Celebración', 3], ['baby', 'Bebé', 3],
  ['paw-print', 'Huella de mascota', 3], ['dumbbell', 'Pesa', 3],
  ['laptop', 'Portátil', 4], ['smartphone', 'Celular', 4], ['monitor', 'Monitor', 4], ['printer', 'Impresora', 4],
  ['camera', 'Cámara', 4], ['video', 'Video', 4], ['wifi', 'Wifi', 4], ['settings', 'Ajustes', 4],
  ['wrench', 'Llave inglesa', 4], ['hammer', 'Martillo', 4], ['lock', 'Candado', 4], ['key', 'Llave', 4],
  ['shield-check', 'Seguridad', 4], ['instagram', 'Instagram', 4], ['facebook', 'Facebook', 4], ['youtube', 'YouTube', 4],
  ['house', 'Casa', 5], ['building-2', 'Edificio', 5], ['map-pin', 'Ubicación', 5], ['phone', 'Teléfono', 5],
  ['message-circle', 'Mensaje', 5], ['mail', 'Correo', 5], ['clock', 'Horario', 5], ['calendar', 'Calendario', 5],
  ['megaphone', 'Megáfono', 5], ['bell', 'Campana', 5], ['car', 'Carro', 5], ['bus', 'Bus', 5], ['plane', 'Avión', 5],
  ['fuel', 'Gasolina', 5], ['hotel', 'Hotel', 5], ['bed-double', 'Cama', 5], ['sofa', 'Sofá', 5], ['lamp', 'Lámpara', 5],
  ['stethoscope', 'Salud', 5], ['pill', 'Pastilla', 5], ['syringe', 'Jeringa', 5], ['graduation-cap', 'Educación', 5],
  ['book-open', 'Libro', 5], ['paintbrush', 'Pincel', 5], ['palette', 'Paleta', 5], ['music', 'Música', 5],
  ['ticket', 'Boleta', 5], ['tent', 'Carpa', 5],
  ['star', 'Estrella', 6], ['sparkles', 'Destellos', 6], ['sparkle', 'Destello', 6], ['zap', 'Rayo', 6],
  ['rocket', 'Cohete', 6], ['award', 'Premio', 6], ['trophy', 'Trofeo', 6], ['crown', 'Corona', 6], ['gem', 'Diamante', 6],
  ['lightbulb', 'Bombillo', 6], ['target', 'Objetivo', 6], ['check', 'Chulo', 6], ['circle-check', 'Chulo en círculo', 6],
  ['x', 'Equis', 6], ['plus', 'Más', 6], ['arrow-right', 'Flecha', 6], ['arrow-up-right', 'Flecha diagonal', 6],
  ['flower', 'Flor', 6], ['leaf', 'Hoja', 6], ['sun', 'Sol', 6], ['moon', 'Luna', 6],
]

export const ICONOS = ITEMS.map(([id, nombre, c]) => ({ id, nombre, categoria: CATEGORIAS_ICONOS[c] }))

export const pascal = (id) => id.split('-').map((p) => p[0].toUpperCase() + p.slice(1)).join('')

let cargando = null
export const cargarLucide = () => (cargando ??= import('lucide').then((m) => m.icons))

const sinTildes = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// En espanol sobre la lista elegida; si se escribe algo, tambien por el nombre en ingles entre todos los de Lucide.
export function buscarIconos(texto, categoria, todos) {
  const q = sinTildes(texto.trim())
  const propios = ICONOS.filter((i) => (!categoria || i.categoria === categoria) && (!q || sinTildes(i.nombre).includes(q)))
  if (!q || !todos) return propios
  const ya = new Set(propios.map((i) => i.id))
  const ingles = Object.keys(todos)
    .map((k) => k.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([a-z])([0-9])/g, '$1-$2').toLowerCase())
    .filter((id) => !ya.has(id) && id.replace(/-/g, ' ').includes(q))
    .slice(0, 120)
    .map((id) => ({ id, nombre: id.replace(/-/g, ' '), categoria: '' }))
  return [...propios, ...ingles]
}

const COLOR_VALIDO = /^#[0-9a-fA-F]{6}$/
export const colorValido = (c) => COLOR_VALIDO.test(c || '')

const attrs = (o) => Object.entries(o).map(([k, v]) => ` ${k}="${String(v).replace(/[&"<>]/g, '')}"`).join('')

// SVG de un icono de Lucide con color y grosor propios; null si no existe.
export function svgIcono(todos, id, color, grosor) {
  const nodo = todos?.[pascal(id)]
  if (!nodo) return null
  const hijos = nodo[2].map(([tag, a]) => `<${tag}${attrs(a)}/>`).join('')
  const c = colorValido(color) ? color : '#111111'
  const g = Math.min(4, Math.max(0.5, Number(grosor) || 2))
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round">${hijos}</svg>`
}

export const urlSvg = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
