# Portadas Zentivy

Generador de portadas 9:16 (1080 x 1920) para Reels, TikTok e historias, y
16:9 (1920 x 1080) en la versión web. Se escribe una frase y la app compone la portada con el logotipo
Zentivy arriba, la palabra clave resaltada en morado, una segunda palabra
opcional en caja negra y una figura decorativa arriba y abajo del bloque de
texto.

![muestra](docs/muestras.png)

Hay dos versiones del mismo generador:

- **Web** (`web/`): se usa desde el navegador, sin instalar nada. Agrega el
  formato horizontal y una biblioteca de imágenes e iconos que se arrastran
  sobre la portada. Cómo correrla y publicarla en Vercel: [web/README.md](web/README.md).
- **Escritorio** (raíz del repo): app para Windows con PySide6 (interfaz) +
  Pillow (render). Es la original y lo que sigue en este documento.

## Estructura

```
app.py                 interfaz PySide6 (unica capa de UI)
renderer.py            motor de render con Pillow, sin dependencias de UI
requirements.txt       PySide6-Essentials, Pillow
assets/                logotipos Zentivy, monograma e icono de la app
fonts/                 tipografias empaquetadas (OFL)
installer/portadas.iss guion de Inno Setup 6
INSTALAR.bat           instala la app en este equipo, en un clic
installer/preparar.ps1 preparador con ventana grafica (autoinstala lo que falte)
installer/desinstalar.ps1  desinstalador, se copia junto a la app instalada
scripts/run.bat        ejecuta la app en modo desarrollo (con consola)
scripts/build.bat      genera dist\ con la app y el instalador
GUIA.txt               manual de usuario, se instala junto a la app
```

`renderer.py` no importa nada de PySide6: se puede usar desde cualquier
script o proceso por lotes.

## Desarrollo

```bat
py -m pip install -r requirements.txt
py app.py
```

o `scripts\run.bat`.

## Instalar en un clic

`INSTALAR.bat` lanza `installer/preparar.ps1`, un preparador con ventana
grafica (PowerShell + WinForms, sin consola) que:

1. busca un Python usable — descarta el stub de `WindowsApps`, que solo abre la
   Microsoft Store, y valida cada candidato con `--version`;
2. si falta Python o Inno Setup, los instala solo: primero con `winget` y, si
   el equipo no lo tiene, descargando los instaladores de python.org y
   jrsoftware.org;
3. copia el proyecto a `%TEMP%`, compila con PyInstaller y genera el
   instalador con Inno Setup;
4. **instala la app directamente** en `%LOCALAPPDATA%\Programs\Portadas Zentivy`,
   con accesos directos en Escritorio y menu Inicio y entrada en "Agregar o
   quitar programas" (`installer/desinstalar.ps1` como UninstallString).

El paso 4 existe porque lanzar el instalador de Inno recien compilado suele
chocar con el antivirus al extraerse en `%TEMP%` (*Error 5: Acceso denegado*).
Instalando en directo eso no ocurre; el `.exe` del instalador queda como
archivo para llevar la app a otro equipo.

`preparar.ps1` detecta la estructura, asi que el mismo archivo funciona aqui
(codigo en la raiz, script en `installer/`) y en la copia de distribucion
(codigo en `_archivos/`). Si se edita, hay que copiarlo a las dos.

## Build

```bat
scripts\build.bat
```

Genera en `dist\`:

- `Instalar Portadas Zentivy.exe` — instalador Inno Setup con asistente en
  espanol, acceso directo, menu Inicio y desinstalador. Requiere Inno Setup 6
  (`winget install -e --id JRSoftware.InnoSetup`); si no esta, el script deja
  la carpeta de la app en `dist\Portadas Zentivy\`.

Detalles del build que conviene no romper:

- **`--onedir`, no `--onefile`.** El onefile descomprime ~80 MB en `%TEMP%`
  en cada arranque (3-6 s); el onedir abre casi al instante y el instalador
  se encarga de que el usuario vea un solo icono igual.
- **El proyecto se copia a `%TEMP%\zentivy-portadas-build\src` antes de
  compilar.** PyInstaller calcula rutas relativas entre el script y el
  `--specpath`, y falla con `ValueError: path is on mount 'G:', start on
  mount 'C:'` si estan en unidades distintas. Copiar primero lo evita y
  ademas deja el repositorio limpio.
- `Compression=lzma2/fast` en el .iss: comprime en una fraccion del tiempo de
  `lzma2/max` a cambio de unos pocos MB.
- Se excluyen los modulos Qt que no se usan (QtQml, QtQuick, QtMultimedia,
  QtWebEngine, QtSql, ...) y `tkinter`.

## API del motor

```python
import renderer as R

st = R.Style(
    ornament="destello",          # ver R.ORNAMENTS
    accent_bg=R.MORADO,           # #8A1AD8
    font="Montserrat ExtraBold",  # ver R.font_names()
    logo_mode="tinte",            # ver R.LOGO_MODES
    logo_tint=R.MORADO,
    logo_align="izquierda",       # ver R.LOGO_ALIGNS
    logo_top_pct=0.062,
)

texto = "Gestiona tus ventas rapido y facil"
marks = R.auto_marks(texto, con_negro=True)   # ['', '', 'accent', '', '', 'strong']
R.render(texto, marks, st).save("portada.png")
```

Puntos clave:

- `Style` es un dataclass; toda la geometria va en porcentajes del lienzo, asi
  que `R.scaled(st, 0.5)` da una vista previa identica a la mitad de tamano
  (es lo que usa la interfaz para refrescar en ~55 ms).
- `auto_marks` elige la palabra morada con la regla observada en las portadas
  de referencia: la palabra con contenido mas cercana al centro de la frase.
  La palabra negra opcional es la mas larga de la segunda mitad.
- `layout()` intenta primero dejar cada tramo en una sola linea (el aspecto de
  las portadas modelo) y solo parte lineas si el texto no cabe ni al tamano
  minimo.
- Las palabras resaltadas siempre ocupan su propia linea (`own_line`).
- El tracking negativo se dibuja caracter por caracter, porque Pillow no tiene
  letter-spacing.
- `R.PRESETS` trae los cuatro esquemas de color; `R.system_fonts()` lista las
  tipografias instaladas en el equipo para el desplegable.
- El logo tiene seis modos (`R.LOGO_MODES`): automatico segun el fondo, negro,
  blanco, a color para fondo claro, a color para fondo oscuro, y tenido a
  cualquier color (se recolorea la silueta blanca). Posicion con `logo_align`
  y `logo_top_pct`.

### Rendimiento del render

Un render completo tarda ~29 ms y la vista previa a media escala ~24 ms
(antes 91 y 55). Lo que lo bajo:

- **Busqueda binaria del tamano de letra** en lugar de bajar de 2 en 2 desde
  `max_size`: 7 iteraciones en vez de ~50. El predicado "cabe" es monotono
  respecto al tamano, asi que la binaria da el mismo resultado.
- **`_asset()` con `lru_cache`** por (archivo, ancho, tinte): el logo y el
  monograma se abren y escalan una sola vez, no en cada render.

Si se agregan campos al `Style` que afecten a las imagenes, hay que incluirlos
en la clave del cache.

## Notas

- La interfaz guarda el ultimo estilo en
  `%APPDATA%\ZentivyPortadas\estilo.json`.
- El `.exe` se compila en modo ventana, sin consola. Para lanzar la app con
  Python sin ventana negra existe la variante `pythonw` / `pyw`.
- Las portadas originales usan una tipografia de pago (tipo Gilroy o Proxima
  Nova ExtraBold). Se empaquetan las alternativas libres mas cercanas y el
  desplegable ofrece tambien las tipografias del sistema.

## Licencias de las tipografias

Montserrat, Inter, Manrope y Poppins se distribuyen bajo SIL Open Font
License 1.1, que permite empaquetarlas con la aplicacion.
