# -*- coding: utf-8 -*-
"""
Motor de render de portadas Zentivy (9:16).

No depende de la interfaz: recibe texto + estilo y devuelve una imagen PIL.
Se usa desde la app, desde el modo lote y desde cualquier script.
"""
from __future__ import annotations

import json
import os
import re
import sys
from dataclasses import dataclass, asdict
from functools import lru_cache

from PIL import Image, ImageDraw, ImageFont

# ---------------------------------------------------------------- rutas


def base_dir() -> str:
    """Carpeta de recursos; funciona igual en .py y en el .exe de PyInstaller."""
    if getattr(sys, "frozen", False):
        return getattr(sys, "_MEIPASS", os.path.dirname(sys.executable))
    return os.path.dirname(os.path.abspath(__file__))


FONTS_DIR = os.path.join(base_dir(), "fonts")
ASSETS_DIR = os.path.join(base_dir(), "assets")

# Tipografias incluidas con la app: nombre visible -> archivo
BUNDLED_FONTS = {
    "Montserrat ExtraBold": "Montserrat-ExtraBold.ttf",
    "Montserrat Black": "Montserrat-Black.ttf",
    "Montserrat Bold": "Montserrat-Bold.ttf",
    "Inter Black": "Inter-Black.otf",
    "Inter ExtraBold": "Inter-ExtraBold.otf",
    "Manrope ExtraBold": "Manrope-ExtraBold.ttf",
    "Poppins Bold": "Poppins-Bold.ttf",
}


@lru_cache(maxsize=1)
def system_fonts() -> dict:
    """Tipografias instaladas en el equipo (en Windows, C:\\Windows\\Fonts)."""
    dirs = []
    if os.name == "nt":
        dirs.append(os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts"))
        la = os.environ.get("LOCALAPPDATA")
        if la:
            dirs.append(os.path.join(la, "Microsoft", "Windows", "Fonts"))
    else:
        dirs += ["/usr/share/fonts", os.path.expanduser("~/.fonts"),
                 os.path.expanduser("~/.local/share/fonts")]
    out = {}
    for d in dirs:
        if not os.path.isdir(d):
            continue
        for root, _, files in os.walk(d):
            for fn in files:
                if fn.lower().endswith((".ttf", ".otf")):
                    nombre = os.path.splitext(fn)[0].replace("_", " ")
                    out.setdefault(nombre, os.path.join(root, fn))
    return out


def font_names() -> list:
    """Lista para el desplegable: primero las incluidas, luego las del sistema."""
    props = list(BUNDLED_FONTS)
    sist = sorted(n for n in system_fonts() if n not in BUNDLED_FONTS)
    return props + ["--- instaladas en este equipo ---"] + sist


def font_path(nombre: str) -> str:
    if nombre in BUNDLED_FONTS:
        return os.path.join(FONTS_DIR, BUNDLED_FONTS[nombre])
    p = system_fonts().get(nombre)
    if p and os.path.exists(p):
        return p
    return os.path.join(FONTS_DIR, BUNDLED_FONTS["Montserrat ExtraBold"])


@lru_cache(maxsize=256)
def load_font(nombre: str, size: int):
    try:
        return ImageFont.truetype(font_path(nombre), size)
    except OSError:
        return ImageFont.truetype(
            os.path.join(FONTS_DIR, BUNDLED_FONTS["Montserrat ExtraBold"]), size)


# ---------------------------------------------------------------- colores
MORADO = "#8A1AD8"           # morado de marca
MORADO_CLARO = "#B44DF7"
MORADO_OSCURO = "#6B0AAC"
MORADO_EJEMPLOS = "#6E2AEF"  # el de las portadas de referencia
NEGRO = "#111111"
BLANCO = "#FFFFFF"
FONDO_CLARO = "#FFFFFF"
FONDO_HUESO = "#F5F4F2"
OSCURO = "#1C0A2E"

SWATCHES = [MORADO, MORADO_EJEMPLOS, MORADO_CLARO, MORADO_OSCURO,
            NEGRO, OSCURO, BLANCO, FONDO_HUESO]

# --------------------------------------------------------------- logos
LOGO_MODES = [
    ("auto", "Automatico (segun el fondo)"),
    ("negro", "Negro"),
    ("blanco", "Blanco"),
    ("color-claro", "A color, para fondo claro"),
    ("color-oscuro", "A color, para fondo oscuro"),
    ("tinte", "De un solo color..."),
]

LOGO_FILES = {
    "negro": "logo-negro.png",
    "blanco": "logo-blanco.png",
    "color-claro": "logo-color-claro.png",
    "color-oscuro": "logo-color-oscuro.png",
    "tinte": "logo-blanco.png",
}

LOGO_ALIGNS = [("izquierda", "Izquierda"), ("centro", "Centro"),
               ("derecha", "Derecha")]

# ------------------------------------------------------------ ornamentos
ORNAMENTS = ["barra", "barras3", "linea", "puntos", "punto", "mas", "destello",
             "diamante", "chevron", "flecha", "monograma", "ninguno"]

ORNAMENT_LABELS = {
    "barra": "Barra vertical (como los ejemplos)",
    "barras3": "Tres barras",
    "linea": "Linea horizontal",
    "puntos": "Tres puntos",
    "punto": "Un punto",
    "mas": "Signo mas",
    "destello": "Destello",
    "diamante": "Rombo",
    "chevron": "Chevron",
    "flecha": "Flecha diagonal",
    "monograma": "Monograma Z",
    "ninguno": "Ninguno",
}

# ---------------------------------------------------------------- estilo


@dataclass
class Style:
    # lienzo
    width: int = 1080
    height: int = 1920
    bg: str = FONDO_CLARO

    # texto
    font: str = "Montserrat ExtraBold"
    text_color: str = NEGRO
    font_size: int = 0          # 0 = automatico
    max_size: int = 150
    min_size: int = 52          # por debajo de esto se permite partir lineas
    width_pct: float = 0.84     # ancho maximo del bloque de texto
    line_spacing: float = 1.06
    tracking: float = -0.025    # espaciado entre letras, en em
    block_center_pct: float = 0.475
    uppercase: bool = False

    # resaltados
    accent_bg: str = MORADO
    accent_fg: str = BLANCO
    strong_bg: str = NEGRO
    strong_fg: str = BLANCO
    pad_x_pct: float = 0.22     # relleno horizontal de la caja (x tamano de letra)
    radius_pct: float = 0.20    # redondeo de la caja (x alto de la caja)
    own_line: bool = True       # la palabra resaltada va sola en su linea

    # logo
    logo: bool = True
    logo_mode: str = "auto"          # ver LOGO_MODES
    logo_tint: str = MORADO          # color cuando logo_mode == "tinte"
    logo_align: str = "centro"       # izquierda | centro | derecha
    logo_width_pct: float = 0.255
    logo_top_pct: float = 0.062
    logo_margin_pct: float = 0.075   # margen lateral si no va centrado
    logo_file: str = ""              # compatibilidad, ya no se usa

    # ornamentos
    ornament: str = "barra"
    ornament_color: str = NEGRO
    ornament_size_pct: float = 0.036
    ornament_gap_pct: float = 0.066


PRESETS = {
    "Claro (como los ejemplos)": dict(
        bg=FONDO_CLARO, text_color=NEGRO, accent_bg=MORADO, accent_fg=BLANCO,
        strong_bg=NEGRO, strong_fg=BLANCO, ornament_color=NEGRO),
    "Blanco hueso": dict(
        bg=FONDO_HUESO, text_color=NEGRO, accent_bg=MORADO, accent_fg=BLANCO,
        strong_bg=NEGRO, strong_fg=BLANCO, ornament_color=NEGRO),
    "Oscuro de marca": dict(
        bg=OSCURO, text_color=BLANCO, accent_bg=MORADO, accent_fg=BLANCO,
        strong_bg=BLANCO, strong_fg=OSCURO, ornament_color=BLANCO),
    "Morado pleno": dict(
        bg=MORADO, text_color=BLANCO, accent_bg=OSCURO, accent_fg=BLANCO,
        strong_bg=BLANCO, strong_fg=MORADO, ornament_color=BLANCO),
}

# ------------------------------------------------- palabras y resaltado

STOPWORDS = {
    "a", "al", "algo", "ante", "asi", "así", "aun", "aún", "cada", "como", "cómo",
    "con", "cual", "cuál", "de", "del", "desde", "donde", "dónde", "e", "el", "ella",
    "ellos", "en", "entre", "era", "es", "esa", "ese", "eso", "esta", "este", "esto",
    "ha", "hace", "hasta", "hay", "la", "las", "le", "les", "lo", "los", "mas", "más",
    "me", "mi", "mis", "mucho", "muy", "ni", "no", "o", "para", "pero", "por", "que",
    "qué", "se", "sea", "ser", "si", "sí", "sin", "sobre", "solo", "sólo", "son", "su",
    "sus", "tan", "te", "tiene", "tu", "tus", "un", "una", "uno", "unos", "unas", "y",
    "ya", "yo",
}


def split_words(text: str) -> list:
    return [w for w in re.split(r"\s+", text.strip()) if w]


def _clean(word: str) -> str:
    return re.sub(r"[^\wáéíóúüñÁÉÍÓÚÜÑ]", "", word, flags=re.UNICODE).lower()


def auto_accent(words: list) -> int:
    """Palabra morada: la palabra con contenido mas cercana al centro de la frase.

    Es la regla que siguen las portadas de referencia:
    Cotizaciones [faciles] y rapidas / registra y lleva el [control] total...
    """
    if not words:
        return -1
    cand = [i for i, w in enumerate(words)
            if len(_clean(w)) >= 3 and _clean(w) not in STOPWORDS]
    if not cand:
        cand = list(range(len(words)))
    centro = (len(words) - 1) / 2.0
    return min(cand, key=lambda i: (abs(i - centro), -len(_clean(words[i]))))


def auto_strong(words: list, accent: int) -> int:
    """Palabra fuerte (caja negra): la palabra con contenido mas larga que quede
    separada de la morada. Devuelve -1 si la frase es demasiado corta."""
    if len(words) < 4:
        return -1
    cand = [i for i, w in enumerate(words)
            if i != accent and len(_clean(w)) >= 4 and _clean(w) not in STOPWORDS
            and abs(i - accent) >= 2]
    if not cand:
        return -1
    despues = [i for i in cand if i > accent]     # se prefiere la segunda mitad
    return max(despues or cand, key=lambda i: len(_clean(words[i])))


def auto_marks(text: str, con_negro: bool = False) -> list:
    """Lista de marcas por palabra: '', 'accent' (morado) o 'strong' (negro)."""
    words = split_words(text)
    marks = [""] * len(words)
    a = auto_accent(words)
    if a >= 0:
        marks[a] = "accent"
    if con_negro:
        s = auto_strong(words, a)
        if s >= 0:
            marks[s] = "strong"
    return marks

# ------------------------------------------------------------ texto/tracking

_MEASURE = ImageDraw.Draw(Image.new("L", (4, 4)))


def text_width(text: str, font, tr: float = 0.0) -> float:
    if not text:
        return 0.0
    if not tr:
        return _MEASURE.textlength(text, font=font)
    return (sum(_MEASURE.textlength(c, font=font) for c in text)
            + tr * (len(text) - 1))


def draw_text(draw, x, base, text, font, fill, tr: float = 0.0):
    if not tr:
        draw.text((x, base), text, font=font, fill=fill, anchor="ls")
        return
    for ch in text:
        draw.text((x, base), ch, font=font, fill=fill, anchor="ls")
        x += _MEASURE.textlength(ch, font=font) + tr

# ------------------------------------------------------------ maquetado


@dataclass
class Line:
    text: str
    kind: str = ""      # "", "accent", "strong"
    w: float = 0.0


def _segments(words, marks, own_line=True):
    """Parte la frase en bloques: tramos normales y palabras resaltadas."""
    segs, buf = [], []
    for w, m in zip(words, marks):
        if m and own_line:
            if buf:
                segs.append((buf[:], ""))
                buf = []
            segs.append(([w], m))
        else:
            buf.append(w)
    if buf:
        segs.append((buf[:], ""))
    return segs


def _wrap(words, font, max_w, tr):
    out, cur = [], []
    for w in words:
        prueba = " ".join(cur + [w])
        if cur and text_width(prueba, font, tr) > max_w:
            out.append(Line(" ".join(cur)))
            cur = [w]
        else:
            cur.append(w)
    if cur:
        out.append(Line(" ".join(cur)))
    return out


def layout(words, marks, font, max_w, tr=0.0, own_line=True, wrap=False) -> list:
    """Arma las lineas.

    wrap=False deja cada tramo en una sola linea (es el aspecto de las portadas
    de referencia); wrap=True lo parte si no cabe.
    """
    lines = []
    for ws, kind in _segments(words, marks, own_line):
        if kind or not wrap:
            lines.append(Line(" ".join(ws), kind))
        else:
            lines += _wrap(ws, font, max_w, tr)
    for ln in lines:
        ln.w = text_width(ln.text, font, tr)
    return lines

# --------------------------------------------------------- ornamentos


@lru_cache(maxsize=64)
def _asset(nombre: str, ancho: int, tinte: str = ""):
    """Carga y escala un PNG de assets, con cache. tinte != '' lo recolorea."""
    im = Image.open(os.path.join(ASSETS_DIR, nombre)).convert("RGBA")
    if ancho and ancho != im.width:
        alto = max(1, round(ancho * im.height / im.width))
        im = im.resize((ancho, alto), Image.LANCZOS)
    if tinte:
        t = Image.new("RGBA", im.size, tinte)
        t.putalpha(im.split()[3])
        im = t
    return im


def logo_image(st: "Style", ancho: int):
    modo = st.logo_mode if st.logo_mode in LOGO_FILES else (
        "negro" if _is_light(st.bg) else "blanco")
    return _asset(LOGO_FILES[modo], ancho,
                  st.logo_tint if modo == "tinte" else "")


def _is_light(hex_color: str) -> bool:
    h = hex_color.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    try:
        r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    except ValueError:
        return False
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150


def draw_ornament(img, draw, kind, cx, cy, size, color, arriba=True):
    """Dibuja el ornamento centrado en (cx, cy). size = alto de referencia."""
    s = max(6.0, float(size))
    if kind == "ninguno":
        return
    if kind == "barra":
        w = max(3, round(s * 0.095))
        draw.rounded_rectangle([cx - w / 2, cy - s / 2, cx + w / 2, cy + s / 2],
                               radius=w / 2, fill=color)
    elif kind == "barras3":
        w = max(3, round(s * 0.085))
        gap = s * 0.30
        for k in (-1, 0, 1):
            h = s if k == 0 else s * 0.62
            x = cx + k * gap
            draw.rounded_rectangle([x - w / 2, cy - h / 2, x + w / 2, cy + h / 2],
                                   radius=w / 2, fill=color)
    elif kind == "linea":
        h = max(3, round(s * 0.10))
        w = s * 1.6
        draw.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2],
                               radius=h / 2, fill=color)
    elif kind == "puntos":
        r = s * 0.10
        gap = s * 0.42
        for k in (-1, 0, 1):
            draw.ellipse([cx + k * gap - r, cy - r, cx + k * gap + r, cy + r], fill=color)
    elif kind == "punto":
        r = s * 0.17
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
    elif kind == "mas":
        t = max(3, round(s * 0.13))
        draw.rounded_rectangle([cx - t / 2, cy - s / 2, cx + t / 2, cy + s / 2],
                               radius=t / 2, fill=color)
        draw.rounded_rectangle([cx - s / 2, cy - t / 2, cx + s / 2, cy + t / 2],
                               radius=t / 2, fill=color)
    elif kind == "destello":
        r = s * 0.62
        k = s * 0.13
        draw.polygon([(cx, cy - r), (cx + k, cy - k), (cx + r, cy), (cx + k, cy + k),
                      (cx, cy + r), (cx - k, cy + k), (cx - r, cy), (cx - k, cy - k)],
                     fill=color)
    elif kind == "diamante":
        r = s * 0.42
        draw.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=color)
    elif kind == "chevron":
        t = max(3, round(s * 0.12))
        w, h = s * 0.62, s * 0.34
        if arriba:
            draw.line([(cx - w, cy - h), (cx, cy + h), (cx + w, cy - h)],
                      fill=color, width=t, joint="curve")
        else:
            draw.line([(cx - w, cy + h), (cx, cy - h), (cx + w, cy + h)],
                      fill=color, width=t, joint="curve")
    elif kind == "flecha":
        t = max(3, round(s * 0.13))
        d = s * 0.44
        draw.line([(cx - d, cy + d), (cx + d * 0.72, cy - d * 0.72)],
                  fill=color, width=t)
        p = s * 0.34
        draw.polygon([(cx + d, cy - d), (cx + d - p, cy - d + p * 0.12),
                      (cx + d - p * 0.12, cy - d + p)], fill=color)
    elif kind == "monograma":
        try:
            base = _asset("mono-blanco.png", 0)
            w = max(1, round(s * 1.3 * base.width / base.height))
            mono = _asset("mono-blanco.png", w, color)
        except OSError:
            return
        img.alpha_composite(mono, (int(cx - mono.width / 2),
                                   int(cy - mono.height / 2)))

# ------------------------------------------------------------- render


def render(text: str, marks=None, st: Style | None = None) -> Image.Image:
    st = st or Style()
    if st.uppercase:
        text = text.upper()
    words = split_words(text)
    if marks is None:
        marks = auto_marks(text)
    marks = (list(marks) + [""] * len(words))[:len(words)]

    img = Image.new("RGBA", (st.width, st.height), st.bg)
    draw = ImageDraw.Draw(img)
    max_w = st.width * st.width_pct

    # ---- logo
    logo_bottom = st.height * st.logo_top_pct
    if st.logo:
        try:
            lw = max(1, int(st.width * st.logo_width_pct))
            logo = logo_image(st, lw)
            top = int(st.height * st.logo_top_pct)
            marg = int(st.width * st.logo_margin_pct)
            if st.logo_align == "izquierda":
                x = marg
            elif st.logo_align == "derecha":
                x = st.width - marg - logo.width
            else:
                x = (st.width - logo.width) // 2
            img.alpha_composite(logo, (x, top))
            logo_bottom = top + logo.height
        except OSError:
            pass

    if not words:
        return img.convert("RGB")

    # ---- tamano de letra
    alto_util = st.height * 0.58

    def probar(size, wrap):
        font = load_font(st.font, size)
        tr = st.tracking * size
        lines = layout(words, marks, font, max_w, tr, st.own_line, wrap)
        asc, desc = font.getmetrics()
        alto = asc + desc + (len(lines) - 1) * size * st.line_spacing
        ok = max((l.w for l in lines), default=0) <= max_w and alto <= alto_util
        return ok, font, lines, tr

    def mayor_que_quepa(lo, hi, wrap):
        """Busqueda binaria del tamano mas grande que cabe. -1 si ninguno."""
        mejor = -1
        while lo <= hi:
            mid = (lo + hi) // 2
            if probar(mid, wrap)[0]:
                mejor = mid
                lo = mid + 1
            else:
                hi = mid - 1
        return mejor

    if st.font_size > 0:
        size = max(8, int(st.font_size))
        _, font, lines, tr = probar(size, True)
    else:
        size = mayor_que_quepa(st.min_size, st.max_size, False)
        wrap = False
        if size < 0:                       # el texto no cabe en una linea por tramo
            wrap = True
            size = max(24, mayor_que_quepa(24, st.max_size, True))
        _, font, lines, tr = probar(size, wrap)

    # ---- posicion vertical, centrada sobre la tinta real del texto
    paso = size * st.line_spacing
    n = len(lines)

    def bbox(txt):
        if not txt:
            return (0, -size * 0.72, 0, size * 0.21)
        return font.getbbox(txt, anchor="ls")

    top_off = bbox(lines[0].text)[1]                     # negativo
    bot_off = paso * (n - 1) + bbox(lines[-1].text)[3]
    y0 = st.height * st.block_center_pct - (top_off + bot_off) / 2
    cap_top = y0 + top_off
    ink_bot = y0 + bot_off
    asc, desc = font.getmetrics()

    # ---- lineas
    for i, ln in enumerate(lines):
        base = y0 + i * paso
        x = (st.width - ln.w) / 2
        if ln.kind:
            pad = size * st.pad_x_pct
            top = base - asc * 0.86
            bot = base + desc * 0.80
            rad = (bot - top) * st.radius_pct
            bg = st.accent_bg if ln.kind == "accent" else st.strong_bg
            fg = st.accent_fg if ln.kind == "accent" else st.strong_fg
            draw.rounded_rectangle([x - pad, top, x + ln.w + pad, bot],
                                   radius=rad, fill=bg)
            draw_text(draw, x, base, ln.text, font, fg, tr)
        else:
            draw_text(draw, x, base, ln.text, font, st.text_color, tr)

    # ---- ornamentos arriba y abajo
    if st.ornament != "ninguno":
        osz = st.height * st.ornament_size_pct
        gap = st.height * st.ornament_gap_pct
        cy_arr = max(cap_top - gap, logo_bottom + osz * 0.95)
        cy_aba = min(ink_bot + gap, st.height - osz)
        draw_ornament(img, draw, st.ornament, st.width / 2, cy_arr,
                      osz, st.ornament_color, arriba=True)
        draw_ornament(img, draw, st.ornament, st.width / 2, cy_aba,
                      osz, st.ornament_color, arriba=False)

    return img.convert("RGB")

# ----------------------------------------------------- utilidades varias


def scaled(st: Style, k: float) -> Style:
    """Copia del estilo a otra escala (para la vista previa rapida)."""
    from copy import copy
    s2 = copy(st)
    s2.width = max(2, int(round(st.width * k)))
    s2.height = max(2, int(round(st.height * k)))
    s2.font_size = int(round(st.font_size * k)) if st.font_size else 0
    s2.max_size = max(8, int(round(st.max_size * k)))
    s2.min_size = max(6, int(round(st.min_size * k)))
    return s2


def slug(text: str, largo: int = 45) -> str:
    t = text.lower()
    for a, b in zip("áéíóúüñ", "aeiouun"):
        t = t.replace(a, b)
    t = re.sub(r"[^a-z0-9]+", "-", t).strip("-")
    return (t[:largo].rstrip("-") or "portada")


def save_style(st: Style, path: str):
    try:
        with open(path, "w", encoding="utf-8") as f:
            json.dump(asdict(st), f, ensure_ascii=False, indent=2)
    except OSError:
        pass


def load_style(path: str) -> Style:
    st = Style()
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        for k, v in data.items():
            if hasattr(st, k):
                setattr(st, k, v)
    except (OSError, ValueError):
        pass
    return st


if __name__ == "__main__":
    frases = ["Cotizaciones faciles y rapidas",
              "registra y lleva el control total de tus clientes",
              "como hacer el cobro de un servcio",
              "Gestiona tus ventas rapido y facil"]
    for f in frases:
        render(f, auto_marks(f)).save(f"/tmp/{slug(f)}.png")
        print("ok", slug(f))
