#!/usr/bin/env python3
"""Gera radar/en.html (versão em inglês do Radar, endereço geohorus.com/radar/en.html; o Worker só serve arquivo solto em /radar/, sem subpasta) a partir de radar/index.html.
Só troca o cabeçalho (título, descrição, prévia do LinkedIn) e os textos fixos; o radar.js traduz o resto.
Uso: python3 -I radar/scripts/gerar_en.py   (rodar sempre que mexer em radar/index.html)"""
import re
from pathlib import Path

R = Path(__file__).resolve().parents[1]
e = (R / "index.html").read_text(encoding="utf-8")


def troca(a, b):
    global e
    assert a in e, "não achei: " + a[:60]
    e = e.replace(a, b, 1)


troca('<html lang="pt-BR">', '<html lang="en" data-idioma="en">')
troca("<head>", "<head>\n<!-- Versão em inglês do Radar (/radar/en.html). Gerada por radar/scripts/gerar_en.py a partir de ../index.html: não editar à mão. -->")
e = re.sub(r"<title>.*?</title>", "<title>GEO HORUS Radar · funding calls, news, video lessons and free courses on restoration and geospatial work</title>", e, count=1)
e = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="Open funding calls in Europe and North America, news from official sources, video lessons and free courses on environment, restoration and geospatial work. Updated every day by GEO HORUS.">', e, count=1)
troca('<link rel="canonical" href="https://geohorus.com/radar/">', '<link rel="canonical" href="https://geohorus.com/radar/en.html">')
e = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="GEO HORUS Radar">', e, count=1)
e = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="Open funding calls, news, video lessons and free courses on restoration and geospatial work, for Brazil, Europe and North America.">', e, count=1)
troca('<meta property="og:image"', '<meta property="og:url" content="https://geohorus.com/radar/en.html">\n<meta property="og:locale" content="en_GB">\n<meta property="og:image"')
# <base href="/radar/">: a página /radar/en.html acha radar.js, os .json, ../img e ../mapa-editais igual à /radar/ (CSP passa a aceitar base da própria casa)
troca("base-uri 'none'", "base-uri 'self'")
troca('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/radar/">')
for a, b in [(">Início<", ">Home<"), (">Mapa de editais<", ">Brazil funding map<"),
             ("Editais abertos de restauração, notícias de fontes oficiais, videoaulas e cursos gratuitos de meio ambiente e geoprocessamento. Tudo num lugar, com link para a fonte.",
              "Open funding calls, news from official sources, video lessons and free courses on the environment, restoration and geospatial work. One place, with a link to every source."),
             (">Ver oportunidades de:<", ">Show opportunities in:<"), (">Brasil<", ">Brazil<"), (">Europa<", ">Europe<"),
             (">América do Norte<", ">North America<"), (">carregando…<", ">loading…<"),
             ('aria-pressed="true" lang="pt-BR">PT', 'aria-pressed="false" lang="pt-BR">PT'),
             ('aria-pressed="false" lang="en">English', 'aria-pressed="true" lang="en">English')]:
    troca(a, b)
(R / "en.html").write_text(e, encoding="utf-8")
print("ok: radar/en.html")
