# montar.py: junta fonte/ num único arquivo HTML (a rota /estudos/<pasta>/ do site serve um index.html por pasta).
# Uso: python contorno-ia/montar.py   -> grava estudos/contorno-ia/index.html
import base64, hashlib, pathlib, urllib.request
AQUI = pathlib.Path(__file__).parent; F = AQUI / 'fonte'; SAIDA = AQUI.parent / 'estudos' / 'contorno-ia' / 'index.html'
LIBS = ['https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', 'https://cdn.jsdelivr.net/npm/d3-array@3.2.4/dist/d3-array.min.js', 'https://cdn.jsdelivr.net/npm/d3-contour@4.0.2/dist/d3-contour.min.js']
CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'
def sri(u):  # impressão digital da biblioteca: se o arquivo mudar no servidor de terceiros, o navegador recusa
    return 'sha384-' + base64.b64encode(hashlib.sha384(urllib.request.urlopen(u).read()).digest()).decode()
ler = lambda n: (F / n).read_text(encoding='utf-8')
def js(n):
    t = ler(n); assert '</script' not in t.lower(), n; return t
h = ler('index.html')
h = h.replace(f'href="{CSS}"', f'href="{CSS}" integrity="{sri(CSS)}" crossorigin="anonymous"')
tags = ''.join(f'<script src="{u}" integrity="{sri(u)}" crossorigin="anonymous"></script>\n' for u in LIBS)
tags += f'<script type="application/json" id="exemplo">{js("exemplo.json")}</script>\n<script type="text/plain" id="codigo-ia">\n{js("ia.js")}</script>\n'
tags += ''.join(f'<script>\n{js(n)}</script>\n' for n in ('semaforo.js', 'serie.js', 'app.js'))
assert '<!--SCRIPTS-->' in h
SAIDA.parent.mkdir(parents=True, exist_ok=True); SAIDA.write_text(h.replace('<!--SCRIPTS-->\n', tags), encoding='utf-8')
print(SAIDA, SAIDA.stat().st_size, 'bytes')
