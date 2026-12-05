# Portadas Zentivy (web)

Versión web del generador de portadas 9:16 (1080 × 1920). Todo corre en el navegador: `src/renderer.js` es el port a Canvas 2D de `../renderer.py`, con las mismas medidas, y `src/palabras.js` tiene el resaltado automático.

```bash
npm install
npm run dev      # desarrollo
npm test         # reglas de resaltado
npm run build    # sitio estático en dist/
```

## Publicar

Es un sitio estático: en Vercel, importar el repo con **Root Directory = `web`** (Vite se detecta solo). No hay servidor, base de datos ni claves.

## Seguridad

- No hay backend que atacar: nadie puede pedirle al servidor que genere nada, porque cada portada se dibuja en el navegador de quien la hace. Por eso no hace falta rate limit; el tráfico a los archivos estáticos ya lo protege la mitigación de DDoS de Vercel.
- `vercel.json` pone cabeceras de seguridad (CSP estricta, sin iframes, `nosniff`) y `noindex`; `robots.txt` bloquea buscadores. La URL no aparece en Google, pero quien la tenga puede entrar.
- Topes en la app: 200 caracteres por frase y 60 frases por lote.
- El estilo se guarda en el `localStorage` de cada navegador.

## Historial

Cada «Descargar PNG» guarda la portada en el **IndexedDB** del navegador (`src/historial.js`): texto, resaltado, estilo, formato, imágenes con su posición y, de las fotos subidas, el archivo, para que se rearme completa. La pestaña **Historial** las lista con miniatura; tocar una la abre para seguir editándola. Se quedan las últimas 40, y descargar otra vez la misma portada actualiza su entrada en vez de duplicarla. Vive solo en ese navegador: otro equipo, otro navegador o borrar los datos del sitio empiezan de cero.

## Imágenes

- Biblioteca: 166 iconos de **Microsoft Fluent Emoji** (licencia MIT, `public/biblioteca/LICENSE-fluent-emoji.txt`), en SVG: fondo transparente y nítidos a cualquier tamaño. El índice con nombres en español y categorías está en `src/biblioteca.js`.
- Iconos de línea: **Lucide** (licencia ISC), ~1.700 iconos. 149 elegidos con nombre en español en `src/iconos.js`; buscando, también aparecen los demás por su nombre en inglés. Se recolorean y cambian de grosor al dibujarlos, y el paquete se carga aparte, solo al abrir esa pestaña.
- Para agregar más ilustraciones: copiar el SVG a `public/biblioteca/<id>.svg` y sumar su fila en `ITEMS`.
- Imágenes propias (PNG, JPG o WEBP, máximo 15 MB): se reducen a 1600 px. Si los bordes no son transparentes, se activa «Quitar el fondo liso» (`src/quitarFondo.js`): rellena desde los bordes el color del fondo, así que no borra el blanco que está dentro del objeto. Sirve para fondos lisos, no para fotos con escenario.
- Fuentes: Montserrat, Inter, Manrope y Poppins, licencia SIL OFL 1.1 (`public/fonts/OFL.txt`).
- Las de la biblioteca y los iconos se recuerdan entre visitas; las subidas no, para no llenar el `localStorage`.
