# montar.py: junta a página num arquivo só, para a rota /estudos/<pasta>/ do site (um index.html por pasta).
# Uso: python onde-restaurar/montar.py  -> grava estudos/onde-restaurar/index.html
import base64, hashlib, pathlib, re
A = pathlib.Path(__file__).parent; SAIDA = A.parent / 'estudos' / 'onde-restaurar' / 'index.html'
h = (A / 'index.html').read_text(encoding='utf-8')
def bloco(js):  # cada script entra com a sua impressão digital na regra de segurança (CSP), sem liberar 'unsafe-inline'
    assert '</script' not in js.lower(); hs.append("'sha256-" + base64.b64encode(hashlib.sha256(js.encode()).digest()).decode() + "'"); return '<script>' + js + '</script>'
hs = []
css = (A / 'leaflet.min.css').read_text(encoding='utf-8')
h = h.replace('<link rel="stylesheet" href="leaflet.min.css">', '<style>' + re.sub(r'url\((?!data:)[^)]*\)', 'none', css) + '</style>')
dados = ''.join(f'<script type="text/plain" id="dado:dados/{f.name}">{base64.b64encode(f.read_bytes()).decode()}</script>\n' for f in sorted((A / 'dados').iterdir()))
h = h.replace('<script src="leaflet.min.js"></script>', dados + bloco((A / 'leaflet.min.js').read_text(encoding='utf-8')))
h, n = re.subn(r'<script src="onde\.js[^"]*"></script>', lambda m: bloco((A / 'onde.js').read_text(encoding='utf-8')), h); assert n == 1
h = h.replace("script-src 'self'", 'script-src ' + ' '.join(hs)); assert 'src="onde' not in h and 'leaflet.min.js"' not in h
SAIDA.parent.mkdir(parents=True, exist_ok=True); SAIDA.write_text(h, encoding='utf-8'); print(SAIDA, round(SAIDA.stat().st_size / 1e6, 2), 'MB')
