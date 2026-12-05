# -*- coding: utf-8 -*-
"""
Portadas Zentivy - generador de portadas verticales 9:16.

Escribe la frase, la app resalta sola la palabra clave en morado y te deja
cambiar la palabra, el color, la tipografia y la figura decorativa.
"""
from __future__ import annotations

import os
import sys
import traceback

from PySide6.QtCore import Qt, QTimer, QSize, QRect, QPoint
from PySide6.QtGui import QImage, QPixmap, QColor, QAction, QFont, QIcon
from PySide6.QtWidgets import (
    QApplication, QWidget, QMainWindow, QVBoxLayout, QHBoxLayout, QGridLayout,
    QLabel, QPushButton, QComboBox, QSlider, QCheckBox, QPlainTextEdit,
    QFileDialog, QColorDialog, QTabWidget, QScrollArea, QFrame, QLayout,
    QSizePolicy, QMessageBox, QMenu, QProgressBar, QSpinBox,
)

import renderer as R

APP_NAME = "Portadas Zentivy"
MORADO = R.MORADO
CONF_DIR = os.path.join(os.environ.get("APPDATA") or os.path.expanduser("~"),
                        "ZentivyPortadas")
CONF_FILE = os.path.join(CONF_DIR, "estilo.json")

QSS = f"""
QWidget {{ background:#17111F; color:#EDE6F5;
           font-family:'Segoe UI','Poppins',sans-serif; font-size:13px; }}
QLabel#titulo {{ font-size:15px; font-weight:600; color:#FFFFFF; }}
QLabel#seccion {{ font-size:11px; font-weight:600; color:#9C7EC0;
                  letter-spacing:1px; }}
QLabel#ayuda {{ color:#9C8AB4; font-size:11px; }}
QFrame#tarjeta {{ background:#211830; border:1px solid #33254A; border-radius:12px; }}
QPlainTextEdit {{ background:#120D19; border:1px solid #3A2A55; border-radius:9px;
                  padding:8px; font-size:14px; selection-background-color:{MORADO}; }}
QPlainTextEdit:focus {{ border:1px solid {MORADO}; }}
QComboBox, QSpinBox {{ background:#120D19; border:1px solid #3A2A55;
                       border-radius:8px; padding:5px 8px; }}
QComboBox:hover, QSpinBox:hover {{ border:1px solid {MORADO}; }}
QComboBox QAbstractItemView {{ background:#1B1426; selection-background-color:{MORADO};
                               border:1px solid #3A2A55; }}
QPushButton {{ background:#2C2040; border:1px solid #3F2E5C; border-radius:9px;
               padding:7px 13px; }}
QPushButton:hover {{ background:#38284F; border:1px solid {MORADO}; }}
QPushButton#primario {{ background:{MORADO}; border:1px solid {MORADO};
                        font-weight:600; color:#FFFFFF; padding:9px 16px; }}
QPushButton#primario:hover {{ background:#9B2BEA; }}
QSlider::groove:horizontal {{ height:4px; background:#33254A; border-radius:2px; }}
QSlider::handle:horizontal {{ background:{MORADO}; width:14px; height:14px;
                              margin:-6px 0; border-radius:7px; }}
QSlider::sub-page:horizontal {{ background:#6B0AAC; border-radius:2px; }}
QCheckBox::indicator {{ width:15px; height:15px; border-radius:4px;
                        border:1px solid #4A3768; background:#120D19; }}
QCheckBox::indicator:checked {{ background:{MORADO}; border:1px solid {MORADO}; }}
QTabBar::tab {{ background:transparent; padding:8px 16px; color:#9C8AB4; }}
QTabBar::tab:selected {{ color:#FFFFFF; border-bottom:2px solid {MORADO}; }}
QTabWidget::pane {{ border:0; }}
QScrollArea {{ border:0; }}
QProgressBar {{ background:#120D19; border:1px solid #3A2A55; border-radius:7px;
                height:14px; text-align:center; }}
QProgressBar::chunk {{ background:{MORADO}; border-radius:6px; }}
"""


# --------------------------------------------------------- utilidades UI
class FlowLayout(QLayout):
    """Coloca los widgets en filas y salta de linea cuando no caben."""

    def __init__(self, parent=None, spacing=6):
        super().__init__(parent)
        self._items = []
        self.setContentsMargins(0, 0, 0, 0)
        self.setSpacing(spacing)

    def addItem(self, item):
        self._items.append(item)

    def count(self):
        return len(self._items)

    def itemAt(self, i):
        return self._items[i] if 0 <= i < len(self._items) else None

    def takeAt(self, i):
        return self._items.pop(i) if 0 <= i < len(self._items) else None

    def expandingDirections(self):
        return Qt.Orientation(0)

    def hasHeightForWidth(self):
        return True

    def heightForWidth(self, w):
        return self._arrange(QRect(0, 0, w, 0), True)

    def setGeometry(self, rect):
        super().setGeometry(rect)
        self._arrange(rect, False)

    def sizeHint(self):
        return self.minimumSize()

    def minimumSize(self):
        s = QSize()
        for it in self._items:
            s = s.expandedTo(it.minimumSize())
        return s + QSize(4, 4)

    def _arrange(self, rect, solo_medir):
        x, y, alto_fila = rect.x(), rect.y(), 0
        sp = self.spacing()
        for it in self._items:
            sz = it.sizeHint()
            if alto_fila and x + sz.width() > rect.right():
                x = rect.x()
                y += alto_fila + sp
                alto_fila = 0
            if not solo_medir:
                it.setGeometry(QRect(QPoint(x, y), sz))
            x += sz.width() + sp
            alto_fila = max(alto_fila, sz.height())
        return y + alto_fila - rect.y()


class ColorButton(QPushButton):
    """Boton de color con menu de colores de marca + selector libre."""

    def __init__(self, color: str, on_change, parent=None):
        super().__init__(parent)
        self._color = color
        self._cb = on_change
        self.setFixedSize(30, 26)
        self.setCursor(Qt.PointingHandCursor)
        self._pinta()
        self.clicked.connect(self._menu)

    def color(self):
        return self._color

    def set_color(self, c):
        self._color = c
        self._pinta()

    def _pinta(self):
        self.setStyleSheet(
            f"background:{self._color}; border:1px solid #57406F; border-radius:7px;")

    def _menu(self):
        m = QMenu(self)
        for c in R.SWATCHES:
            act = QAction(c, m)
            px = QPixmap(22, 22)
            px.fill(QColor(c))
            act.setIcon(px)
            act.triggered.connect(lambda _=False, cc=c: self._elige(cc))
            m.addAction(act)
        m.addSeparator()
        otro = QAction("Otro color...", m)
        otro.triggered.connect(self._dialogo)
        m.addAction(otro)
        m.exec(self.mapToGlobal(QPoint(0, self.height())))

    def _dialogo(self):
        c = QColorDialog.getColor(QColor(self._color), self, "Elegir color")
        if c.isValid():
            self._elige(c.name().upper())

    def _elige(self, c):
        self.set_color(c)
        self._cb()


def fila(*widgets, stretch=None):
    w = QWidget()
    lay = QHBoxLayout(w)
    lay.setContentsMargins(0, 0, 0, 0)
    lay.setSpacing(8)
    for i, x in enumerate(widgets):
        if isinstance(x, str):
            x = QLabel(x)
        lay.addWidget(x, 1 if (stretch and i in stretch) else 0)
    if not stretch:
        lay.addStretch(1)
    return w


def seccion(texto):
    l = QLabel(texto.upper())
    l.setObjectName("seccion")
    return l


def slider(mini, maxi, val, on_change, ancho=150):
    s = QSlider(Qt.Horizontal)
    s.setRange(mini, maxi)
    s.setValue(val)
    s.setMinimumWidth(ancho)
    s.valueChanged.connect(lambda _: on_change())
    return s


def pil_to_pixmap(im):
    im = im.convert("RGB")
    data = im.tobytes("raw", "RGB")
    qi = QImage(data, im.width, im.height, im.width * 3, QImage.Format_RGB888)
    return QPixmap.fromImage(qi.copy())


# ------------------------------------------------------------- ventana
class Ventana(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle(APP_NAME)
        ico = os.path.join(R.ASSETS_DIR, "icono.png")
        if os.path.exists(ico):
            self.setWindowIcon(QIcon(ico))
        pant = QApplication.primaryScreen().availableGeometry()
        self.resize(min(1250, int(pant.width() * 0.92)),
                    min(880, int(pant.height() * 0.94)))
        self.setMinimumSize(880, 540)
        self.move(pant.center().x() - self.width() // 2,
                  max(pant.top(), pant.center().y() - self.height() // 2))
        self.st = R.load_style(CONF_FILE)
        self.marks = []
        self.chips = []

        self.timer = QTimer(self)
        self.timer.setSingleShot(True)
        self.timer.setInterval(90)
        self.timer.timeout.connect(self._pinta_preview)

        raiz = QWidget()
        self.setCentralWidget(raiz)
        lay = QHBoxLayout(raiz)
        lay.setContentsMargins(16, 14, 16, 14)
        lay.setSpacing(16)

        lay.addWidget(self._panel_izq(), 3)
        lay.addWidget(self._panel_der(), 2)

        self._sincroniza_controles()
        self.txt.setPlainText("Cotizaciones faciles y rapidas")
        self._auto_marks()

    # ---------------------------------------------------- panel izquierdo
    def _panel_izq(self):
        cont = QWidget()
        v = QVBoxLayout(cont)
        v.setContentsMargins(0, 0, 0, 0)
        v.setSpacing(10)

        self.tabs = QTabWidget()
        self.tabs.addTab(self._tab_portada(), "Portada")
        self.tabs.addTab(self._tab_lote(), "Varias a la vez")
        v.addWidget(self.tabs, 1)
        return cont

    def _tab_portada(self):
        pagina = QWidget()
        pv = QVBoxLayout(pagina)
        pv.setContentsMargins(0, 8, 0, 0)
        pv.setSpacing(10)

        # ---- texto
        self.txt = QPlainTextEdit()
        self.txt.setPlaceholderText("Escribe aqui la frase de la portada...")
        self.txt.setFixedHeight(62)
        self.txt.textChanged.connect(self._texto_cambio)
        pv.addWidget(seccion("Texto de la portada"))
        pv.addWidget(self.txt)

        # ---- palabras
        pv.addWidget(seccion("Palabras - haz clic para cambiar el resaltado"))
        ayuda = QLabel("clic 1: morado   ·   clic 2: negro   ·   clic 3: normal")
        ayuda.setObjectName("ayuda")
        pv.addWidget(ayuda)

        marco = QFrame()
        marco.setObjectName("tarjeta")
        mv = QVBoxLayout(marco)
        mv.setContentsMargins(10, 10, 10, 10)
        self.chips_host = QWidget()
        self.chips_lay = FlowLayout(self.chips_host)
        mv.addWidget(self.chips_host)
        pv.addWidget(marco)

        self.chk_negro = QCheckBox("Tambien una palabra en negro")
        self.chk_negro.toggled.connect(lambda _: self._auto_marks())
        b_auto = QPushButton("Elegir solo")
        b_auto.setToolTip("Vuelve a elegir automaticamente las palabras a resaltar")
        b_auto.clicked.connect(self._auto_marks)
        pv.addWidget(fila(self.chk_negro, b_auto))

        # ---- ajustes en scroll
        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        inner = QWidget()
        g = QVBoxLayout(inner)
        g.setContentsMargins(0, 6, 6, 0)
        g.setSpacing(9)

        # estilo
        self.cb_preset = QComboBox()
        self.cb_preset.addItems(list(R.PRESETS))
        self.cb_preset.currentTextChanged.connect(self._aplica_preset)
        g.addWidget(seccion("Estilo"))
        g.addWidget(self.cb_preset)

        self.c_bg = ColorButton(self.st.bg, self._cambio)
        self.c_txt = ColorButton(self.st.text_color, self._cambio)
        self.c_acc = ColorButton(self.st.accent_bg, self._cambio)
        self.c_str = ColorButton(self.st.strong_bg, self._cambio)
        g.addWidget(fila("Fondo", self.c_bg, "   Texto", self.c_txt,
                         "   Morado", self.c_acc, "   Negro", self.c_str))

        # figura
        g.addWidget(seccion("Figura decorativa"))
        self.cb_orn = QComboBox()
        for k in R.ORNAMENTS:
            self.cb_orn.addItem(R.ORNAMENT_LABELS[k], k)
        self.cb_orn.currentIndexChanged.connect(lambda _: self._cambio())
        self.c_orn = ColorButton(self.st.ornament_color, self._cambio)
        g.addWidget(fila(self.cb_orn, self.c_orn, stretch={0}))
        self.sl_orn_size = slider(10, 90, int(self.st.ornament_size_pct * 1000),
                                  self._cambio)
        self.sl_orn_gap = slider(10, 140, int(self.st.ornament_gap_pct * 1000),
                                 self._cambio)
        g.addWidget(fila("Tamano", self.sl_orn_size, stretch={1}))
        g.addWidget(fila("Distancia", self.sl_orn_gap, stretch={1}))

        # tipografia
        g.addWidget(seccion("Tipografia"))
        self.cb_font = QComboBox()
        self.cb_font.addItems(R.font_names())
        self.cb_font.currentTextChanged.connect(self._fuente_cambio)
        g.addWidget(self.cb_font)
        self.sl_track = slider(-90, 40, int(self.st.tracking * 1000), self._cambio)
        self.sl_lead = slider(85, 145, int(self.st.line_spacing * 100), self._cambio)
        self.sl_width = slider(60, 94, int(self.st.width_pct * 100), self._cambio)
        g.addWidget(fila("Espaciado", self.sl_track, stretch={1}))
        g.addWidget(fila("Interlineado", self.sl_lead, stretch={1}))
        g.addWidget(fila("Ancho del texto", self.sl_width, stretch={1}))

        self.chk_auto_size = QCheckBox("Tamano automatico")
        self.chk_auto_size.setChecked(self.st.font_size == 0)
        self.chk_auto_size.toggled.connect(self._auto_size_cambio)
        self.sp_size = QSpinBox()
        self.sp_size.setRange(24, 260)
        self.sp_size.setValue(self.st.font_size or 120)
        self.sp_size.setEnabled(self.st.font_size != 0)
        self.sp_size.valueChanged.connect(lambda _: self._cambio())
        g.addWidget(fila(self.chk_auto_size, self.sp_size))
        self.chk_mayus = QCheckBox("TODO EN MAYUSCULAS")
        self.chk_mayus.toggled.connect(lambda _: self._cambio())
        g.addWidget(self.chk_mayus)

        # logo
        g.addWidget(seccion("Logo"))
        self.chk_logo = QCheckBox("Mostrar el logo")
        self.chk_logo.setChecked(self.st.logo)
        self.chk_logo.toggled.connect(lambda _: self._cambio())
        g.addWidget(self.chk_logo)

        self.cb_logo = QComboBox()
        for k, etq in R.LOGO_MODES:
            self.cb_logo.addItem(etq, k)
        self.cb_logo.currentIndexChanged.connect(self._logo_modo_cambio)
        self.c_logo = ColorButton(self.st.logo_tint, self._cambio)
        self.c_logo.setToolTip("Color del logo cuando eliges 'De un solo color'")
        g.addWidget(fila(self.cb_logo, self.c_logo, stretch={0}))

        self.cb_logo_align = QComboBox()
        for k, etq in R.LOGO_ALIGNS:
            self.cb_logo_align.addItem(etq, k)
        self.cb_logo_align.currentIndexChanged.connect(lambda _: self._cambio())
        g.addWidget(fila("Posicion", self.cb_logo_align, stretch={1}))

        self.sl_logo = slider(14, 45, int(self.st.logo_width_pct * 100), self._cambio)
        self.sl_logo_top = slider(10, 320, int(self.st.logo_top_pct * 1000),
                                  self._cambio)
        g.addWidget(fila("Tamano", self.sl_logo, stretch={1}))
        g.addWidget(fila("Altura", self.sl_logo_top, stretch={1}))

        # composicion
        g.addWidget(seccion("Composicion"))
        self.sl_center = slider(30, 70, int(self.st.block_center_pct * 100),
                                self._cambio)
        g.addWidget(fila("Altura del texto", self.sl_center, stretch={1}))
        g.addStretch(1)

        scroll.setWidget(inner)
        pv.addWidget(scroll, 1)

        # acciones
        b_png = QPushButton("Guardar PNG")
        b_png.setObjectName("primario")
        b_png.clicked.connect(self.guardar_png)
        b_copy = QPushButton("Copiar imagen")
        b_copy.clicked.connect(self.copiar)
        b_png.setShortcut("Ctrl+S")
        b_reset = QPushButton("Restablecer")
        b_reset.clicked.connect(self.restablecer)
        pv.addWidget(fila(b_png, b_copy, b_reset, stretch={0}))
        return pagina

    def _tab_lote(self):
        pagina = QWidget()
        v = QVBoxLayout(pagina)
        v.setContentsMargins(0, 8, 0, 0)
        v.setSpacing(10)
        v.addWidget(seccion("Una frase por linea"))
        ayuda = QLabel("Se usa el mismo estilo de la pestana Portada y la palabra "
                       "clave se elige sola en cada frase.")
        ayuda.setObjectName("ayuda")
        ayuda.setWordWrap(True)
        v.addWidget(ayuda)
        self.txt_lote = QPlainTextEdit()
        self.txt_lote.setPlaceholderText(
            "Cotizaciones faciles y rapidas\n"
            "Gestiona tus ventas rapido y facil\n"
            "Lleva el control total de tus clientes")
        v.addWidget(self.txt_lote, 1)
        self.chk_lote_negro = QCheckBox("Resaltar tambien una palabra en negro")
        v.addWidget(self.chk_lote_negro)
        self.pb = QProgressBar()
        self.pb.setVisible(False)
        v.addWidget(self.pb)
        self.lb_lote = QLabel("")
        self.lb_lote.setObjectName("ayuda")
        v.addWidget(self.lb_lote)
        b = QPushButton("Elegir carpeta y exportar todas")
        b.setObjectName("primario")
        b.clicked.connect(self.exportar_lote)
        v.addWidget(b)
        return pagina

    # ---------------------------------------------------- panel derecho
    def _panel_der(self):
        marco = QFrame()
        marco.setObjectName("tarjeta")
        v = QVBoxLayout(marco)
        v.setContentsMargins(14, 14, 14, 14)
        v.setSpacing(8)
        t = QLabel("Vista previa  ·  1080 x 1920")
        t.setObjectName("seccion")
        v.addWidget(t, 0, Qt.AlignHCenter)
        self.preview = QLabel()
        self.preview.setAlignment(Qt.AlignCenter)
        self.preview.setMinimumSize(230, 410)
        self.preview.setSizePolicy(QSizePolicy.Ignored, QSizePolicy.Ignored)
        v.addWidget(self.preview, 1)
        self.lb_info = QLabel("")
        self.lb_info.setObjectName("ayuda")
        v.addWidget(self.lb_info, 0, Qt.AlignHCenter)
        return marco

    # ---------------------------------------------------------- estado
    def _sincroniza_controles(self):
        for combo, valor in ((self.cb_orn, self.st.ornament),
                             (self.cb_logo, self.st.logo_mode),
                             (self.cb_logo_align, self.st.logo_align)):
            i = combo.findData(valor)
            if i >= 0:
                combo.setCurrentIndex(i)
        self.c_logo.setEnabled(self.st.logo_mode == "tinte")
        if self.st.font in [self.cb_font.itemText(k)
                            for k in range(self.cb_font.count())]:
            self.cb_font.setCurrentText(self.st.font)

    def _lee_controles(self):
        st = self.st
        st.bg = self.c_bg.color()
        st.text_color = self.c_txt.color()
        st.accent_bg = self.c_acc.color()
        st.strong_bg = self.c_str.color()
        st.ornament = self.cb_orn.currentData() or "barra"
        st.ornament_color = self.c_orn.color()
        st.ornament_size_pct = self.sl_orn_size.value() / 1000
        st.ornament_gap_pct = self.sl_orn_gap.value() / 1000
        f = self.cb_font.currentText()
        if not f.startswith("---"):
            st.font = f
        st.tracking = self.sl_track.value() / 1000
        st.line_spacing = self.sl_lead.value() / 100
        st.width_pct = self.sl_width.value() / 100
        st.font_size = 0 if self.chk_auto_size.isChecked() else self.sp_size.value()
        st.uppercase = self.chk_mayus.isChecked()
        st.logo = self.chk_logo.isChecked()
        st.logo_mode = self.cb_logo.currentData() or "auto"
        st.logo_tint = self.c_logo.color()
        st.logo_align = self.cb_logo_align.currentData() or "centro"
        st.logo_width_pct = self.sl_logo.value() / 100
        st.logo_top_pct = self.sl_logo_top.value() / 1000
        st.block_center_pct = self.sl_center.value() / 100
        return st

    def _cambio(self):
        self.timer.start()

    def _logo_modo_cambio(self, _=0):
        self.c_logo.setEnabled(self.cb_logo.currentData() == "tinte")
        self._cambio()

    def _fuente_cambio(self, txt):
        if txt.startswith("---"):
            self.cb_font.setCurrentText(self.st.font)
            return
        self._cambio()

    def _auto_size_cambio(self, on):
        self.sp_size.setEnabled(not on)
        self._cambio()

    def _aplica_preset(self, nombre):
        p = R.PRESETS.get(nombre)
        if not p:
            return
        self.c_bg.set_color(p["bg"])
        self.c_txt.set_color(p["text_color"])
        self.c_acc.set_color(p["accent_bg"])
        self.c_str.set_color(p["strong_bg"])
        self.c_orn.set_color(p["ornament_color"])
        self.st.accent_fg = p["accent_fg"]
        self.st.strong_fg = p["strong_fg"]
        self._cambio()

    # ---------------------------------------------------------- palabras
    def texto(self):
        return self.txt.toPlainText().strip()

    def _texto_cambio(self):
        palabras = R.split_words(self.texto())
        if len(palabras) != len(self.marks):
            self._auto_marks()
        else:
            self._construye_chips()
            self._cambio()

    def _auto_marks(self):
        self.marks = R.auto_marks(self.texto(), self.chk_negro.isChecked())
        self._construye_chips()
        self._cambio()

    def _construye_chips(self):
        while self.chips_lay.count():
            it = self.chips_lay.takeAt(0)
            w = it.widget()
            if w:
                w.setParent(None)
        self.chips = []
        palabras = R.split_words(self.texto())
        self.marks = (list(self.marks) + [""] * len(palabras))[:len(palabras)]
        for i, p in enumerate(palabras):
            b = QPushButton(p)
            b.setCursor(Qt.PointingHandCursor)
            b.clicked.connect(lambda _=False, k=i: self._cicla(k))
            self.chips.append(b)
            self.chips_lay.addWidget(b)
        self._pinta_chips()
        self.chips_host.updateGeometry()

    def _pinta_chips(self):
        for b, m in zip(self.chips, self.marks):
            if m == "accent":
                b.setStyleSheet(f"background:{self.c_acc.color()};"
                                "border:0; border-radius:8px; padding:5px 10px;"
                                "color:#FFFFFF; font-weight:600;")
            elif m == "strong":
                b.setStyleSheet(f"background:{self.c_str.color()};"
                                "border:1px solid #57406F; border-radius:8px;"
                                "padding:5px 10px; color:#FFFFFF; font-weight:600;")
            else:
                b.setStyleSheet("")

    def _cicla(self, i):
        if i >= len(self.marks):
            return
        orden = ["", "accent", "strong"]
        self.marks[i] = orden[(orden.index(self.marks[i]) + 1) % 3]
        self._pinta_chips()
        self._cambio()

    # ---------------------------------------------------------- preview
    def _pinta_preview(self):
        st = self._lee_controles()
        try:
            im = R.render(self.texto(), self.marks, R.scaled(st, 0.5))
        except Exception:
            traceback.print_exc()
            return
        px = pil_to_pixmap(im)
        self.preview.setPixmap(px.scaled(self.preview.size(), Qt.KeepAspectRatio,
                                         Qt.SmoothTransformation))
        n = len(R.split_words(self.texto()))
        self.lb_info.setText(f"{n} palabras  ·  {st.font}"
                             + ("  ·  tamano automatico" if st.font_size == 0
                                else f"  ·  {st.font_size} px"))

    def resizeEvent(self, e):
        super().resizeEvent(e)
        self.timer.start()

    # ---------------------------------------------------------- acciones
    def guardar_png(self):
        st = self._lee_controles()
        nombre = R.slug(self.texto()) + ".png"
        ruta, _ = QFileDialog.getSaveFileName(self, "Guardar portada", nombre,
                                              "Imagen PNG (*.png)")
        if not ruta:
            return
        try:
            R.render(self.texto(), self.marks, st).save(ruta)
            self.lb_info.setText("Guardada: " + os.path.basename(ruta))
        except Exception as e:
            QMessageBox.warning(self, APP_NAME, f"No se pudo guardar:\n{e}")

    def copiar(self):
        st = self._lee_controles()
        im = R.render(self.texto(), self.marks, st)
        QApplication.clipboard().setPixmap(pil_to_pixmap(im))
        self.lb_info.setText("Imagen copiada al portapapeles")

    def restablecer(self):
        self.st = R.Style()
        self.c_bg.set_color(self.st.bg)
        self.c_txt.set_color(self.st.text_color)
        self.c_acc.set_color(self.st.accent_bg)
        self.c_str.set_color(self.st.strong_bg)
        self.c_orn.set_color(self.st.ornament_color)
        self.sl_orn_size.setValue(int(self.st.ornament_size_pct * 1000))
        self.sl_orn_gap.setValue(int(self.st.ornament_gap_pct * 1000))
        self.sl_track.setValue(int(self.st.tracking * 1000))
        self.sl_lead.setValue(int(self.st.line_spacing * 100))
        self.sl_width.setValue(int(self.st.width_pct * 100))
        self.sl_logo.setValue(int(self.st.logo_width_pct * 100))
        self.sl_logo_top.setValue(int(self.st.logo_top_pct * 1000))
        self.c_logo.set_color(self.st.logo_tint)
        self.sl_center.setValue(int(self.st.block_center_pct * 100))
        self.chk_auto_size.setChecked(True)
        self.chk_mayus.setChecked(False)
        self.chk_logo.setChecked(True)
        self._sincroniza_controles()
        self._auto_marks()

    def exportar_lote(self):
        frases = [l.strip() for l in self.txt_lote.toPlainText().splitlines()
                  if l.strip()]
        if not frases:
            QMessageBox.information(self, APP_NAME,
                                    "Escribe al menos una frase, una por linea.")
            return
        carpeta = QFileDialog.getExistingDirectory(self, "Carpeta de destino")
        if not carpeta:
            return
        st = self._lee_controles()
        con_negro = self.chk_lote_negro.isChecked()
        self.pb.setVisible(True)
        self.pb.setMaximum(len(frases))
        hechas, errores = 0, 0
        for i, f in enumerate(frases, 1):
            try:
                im = R.render(f, R.auto_marks(f, con_negro), st)
                im.save(os.path.join(carpeta, f"{i:02d}-{R.slug(f)}.png"))
                hechas += 1
            except Exception:
                errores += 1
                traceback.print_exc()
            self.pb.setValue(i)
            QApplication.processEvents()
        self.pb.setVisible(False)
        self.lb_lote.setText(f"{hechas} portadas exportadas en {carpeta}"
                             + (f"  ({errores} con error)" if errores else ""))

    def closeEvent(self, e):
        try:
            os.makedirs(CONF_DIR, exist_ok=True)
            R.save_style(self._lee_controles(), CONF_FILE)
        except OSError:
            pass
        super().closeEvent(e)


def main():
    if os.name == "nt":
        try:
            import ctypes
            ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(
                "Zentivy.Portadas.1")
        except Exception:
            pass
    app = QApplication(sys.argv)
    app.setApplicationName(APP_NAME)
    app.setApplicationDisplayName(APP_NAME)
    ico = os.path.join(R.ASSETS_DIR, "icono.png")
    if os.path.exists(ico):
        app.setWindowIcon(QIcon(ico))
    app.setStyleSheet(QSS)
    app.setFont(QFont("Segoe UI", 10))
    v = Ventana()
    v.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
