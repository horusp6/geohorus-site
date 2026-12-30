# montar.py: junta index.html, dados.js e o Leaflet num arquivo só em estudos/app-pratagy/index.html (rota /estudos/ do site)
import pathlib, re
A = pathlib.Path(__file__).parent; L = A.parent / 'onde-restaurar'; h = (A / 'index.html').read_text(encoding='utf-8')
le = lambda p: p.read_text(encoding='utf-8')
css = re.sub(r'url\((?!data:)[^)]*\)', 'none', le(L / 'leaflet.min.css'))
for a, b in [('<link rel="stylesheet" href="leaflet.min.css">', '<style>' + css + '</style>'), ('<script src="leaflet.min.js"></script>', '<script>' + le(L / 'leaflet.min.js') + '</script>'),
             ('<script src="dados.js"></script>', '<script>' + le(A / 'dados.js') + '</script>')]:
    assert h.count(a) == 1, a; h = h.replace(a, b)
S = A.parent / 'estudos' / 'app-pratagy' / 'index.html'; S.parent.mkdir(parents=True, exist_ok=True); S.write_text(h, encoding='utf-8'); print(S, S.stat().st_size)
