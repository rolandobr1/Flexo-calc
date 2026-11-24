"""Extrae el cajetín de los planos de referencia como SVG vectorial (se corre una sola vez).

Uso: python3 scripts/extraer-cajetin.py <plano-es.pdf> <plano-en.pdf>
Requiere: pip install pymupdf
Los recortes (puntos, 72 por pulgada) deben coincidir con ORIGEN en src/lib/dieline/cajetin.ts.
"""
import sys
from pathlib import Path

import pymupdf

RECORTES = {'es': (170, 1815, 1630, 2100), 'en': (180, 1730, 1615, 2010)}
destino = Path(__file__).resolve().parent.parent / 'src' / 'assets' / 'dieline'
for idioma, pdf in zip(('es', 'en'), sys.argv[1:3]):
    pagina = pymupdf.open(pdf)[0]
    pagina.set_cropbox(pymupdf.Rect(*RECORTES[idioma]))
    (destino / f'cajetin-{idioma}.svg').write_text(pagina.get_svg_image(text_as_path=True))
    print(idioma, 'listo')
