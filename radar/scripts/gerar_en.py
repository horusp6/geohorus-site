#!/usr/bin/env python3
"""Gera radar/en.html (versão em inglês do Radar, endereço geohorus.com/radar/en.html; o Worker só serve arquivo solto em /radar/, sem subpasta) a partir de radar/index.html.
Só troca o cabeçalho (título, descrição, prévia do LinkedIn) e os textos fixos; o radar-AAAAMMDD.js traduz o resto.
Uso: python3 -I radar/scripts/gerar_en.py   (rodar sempre que mexer em radar/index.html; depois, gerar_listas.py)"""
import json
import re
import subprocess
from pathlib import Path

R = Path(__file__).resolve().parents[1]
e = (R / "index.html").read_text(encoding="utf-8")
# as listas gravadas no HTML saem daqui e voltam no idioma certo com o gerar_listas.py
e = re.sub(r"(<!--(LISTA:\w+|DADOS)-->).*?(<!--/(?:LISTA|DADOS)-->)", r"\1\3", e, flags=re.S)


def troca(a, b):
    global e
    assert a in e, "não achei: " + a[:60]
    e = e.replace(a, b, 1)


troca('<html lang="pt-BR">', '<html lang="en" data-idioma="en">')
troca("<head>", "<head>\n<!-- Versão em inglês do Radar (/radar/en.html). Gerada por radar/scripts/gerar_en.py a partir de ../index.html: não editar à mão. -->")
e = re.sub(r"<title>.*?</title>", "<title>GEO HORUS Radar · jobs, funding calls, events, courses and tools for GIS and the environment</title>", e, count=1)
e = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="GIS and environmental jobs, funding calls, events, free courses and tools, with deadlines and a link to every source. Updated every week by GEO HORUS.">', e, count=1)
troca('<link rel="canonical" href="https://geohorus.com/radar/">', '<link rel="canonical" href="https://geohorus.com/radar/en.html">')
e = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="GEO HORUS Radar">', e, count=1)
e = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="Jobs, funding calls, events, free courses and tools for people who work with maps and the environment.">', e, count=1)
troca('<meta property="og:image"', '<meta property="og:url" content="https://geohorus.com/radar/en.html">\n<meta property="og:locale" content="en_GB">\n<meta property="og:image"')
# <base href="/radar/">: a página /radar/en.html acha o .js das abas, os .json, ../img e ../mapa-editais igual à /radar/ (CSP passa a aceitar base da própria casa)
troca("base-uri 'none'", "base-uri 'self'")
troca('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/radar/">')
for a, b in [(">Site da GEO HORUS<", ">GEO HORUS website<"), (">Mapa de editais<", ">Brazil funding map<"),
             ("Concursos, vagas, editais, eventos, cursos grátis e ferramentas para quem trabalha com mapa e meio ambiente. Com o prazo e o link de quem publicou.",
              "Jobs, funding calls, events, free courses and tools for people who work with maps and the environment. Deadlines included, with a link to every source."),
             (">Ver oportunidades de:<", ">Show opportunities in:<"), (">Brasil<", ">Brazil<"), (">Europa<", ">Europe<"),
             (">América do Norte<", ">North America<"), (">carregando…<", ">loading…<"),
             ('aria-pressed="true" lang="pt-BR">PT', 'aria-pressed="false" lang="pt-BR">PT'),
             ('aria-pressed="false" lang="en">English', 'aria-pressed="true" lang="en">English')]:
    troca(a, b)
# textos com data-t: pega o inglês do próprio .js das abas (dicionário T.en; trocar o nome aqui quando o arquivo mudar), pra página já nascer toda em inglês (prévia, robô de busca, sem JS)
bloco = re.search(r"^const T = \{.*?^\};", (R / "radar-20261226b.js").read_text(encoding="utf-8"), re.S | re.M).group(0)
en = json.loads(subprocess.run(["node", "-e", bloco + "\nconst o={};for(const[k,v]of Object.entries(T.en))if(typeof v==='string')o[k]=v;console.log(JSON.stringify(o))"],
                               capture_output=True, text=True, check=True).stdout)
def _tr(m):
    k = m.group(2)
    return m.group(1) + (en[k].replace("&", "&amp;").replace("<", "&lt;") if k in en else m.group(3)) + "<"
e = re.sub(r'(data-t="([a-z_]+)"[^>]*>)([^<]*)<', _tr, e)
troca('<strong>Achou um edital ou tem um problema com CAR, georreferenciamento ou licença?</strong> A GEO HORUS ajuda a montar o mapa, a proposta e a documentação.',
      '<strong>Working on a project in Brazil?</strong> GEO HORUS does satellite mapping, land and environmental data and field surveys in Northeast Brazil.')
e = re.sub(r'id="cta-btn" href="[^"]*"([^>]*)>Falar no WhatsApp<', r'id="cta-btn" href="mailto:paulo@geohorus.com"\1>Email GEO HORUS<', e, count=1)
for a, b in [('vagas.html" id="l-vagas"', 'jobs.html" id="l-vagas"'), ('eventos.html" id="l-eventos"', 'events.html" id="l-eventos"'),
             ('ferramentas.html" id="l-ferramentas"', 'tools.html" id="l-ferramentas"'), ('tendencias.html" id="l-tendencias"', 'trends.html" id="l-tendencias"'),
             ('id="todas-novas" href="tendencias.html"', 'id="todas-novas" href="trends.html"'), ('id="todos-eventos" href="eventos.html"', 'id="todos-eventos" href="events.html"'),
             ('id="dad-ferr" href="ferramentas.html"', 'id="dad-ferr" href="tools.html"'),
             ('placeholder="Procurar em tudo (ex.: QGIS)" aria-label="Procurar em tudo"', 'placeholder="Search everything (e.g. QGIS)" aria-label="Search everything"'),
             ('id="l-concursos"', 'id="l-concursos" hidden'),
             ('<h2 id="cx-tit">Receba o Radar no e-mail<', '<h2 id="cx-tit">Get the Radar by email<'),
             ('Toda quinta, o que saiu de novo em concursos, vagas, cursos, editais, eventos e ferramentas. Você escolhe os assuntos e sai com um clique.', 'Every Thursday: new jobs, funding calls, free courses, events and tools. You pick the topics and can leave with one click.'),
             ('id="cx-ir" href="boletim.html">Escolher meus assuntos<', 'id="cx-ir" href="newsletter.html">Choose my topics<'),
             ('id="hero-mail" href="boletim.html">Receba toda quinta no e-mail<', 'id="hero-mail" href="newsletter.html">Get it by email every Thursday<')]:  # concurso só existe em português; a newsletter em inglês é outra lista
    troca(a, b)
troca(">Privacidade<", ">Privacy<")
# em inglês a região padrão é "Todos os países" (26/12): o botão vai para o começo, marcado
_mundo = re.search(r'\n\s*<button type="button" data-area="mundo"[^\n]*</button>', e).group(0)
e = e.replace(_mundo, '', 1)
troca('<button type="button" data-area="br" aria-pressed="true"', _mundo.strip().replace('aria-pressed="false"', 'aria-pressed="true"') + '\n      <button type="button" data-area="br" aria-pressed="false"')
(R / "en.html").write_text(e, encoding="utf-8")
print("ok: radar/en.html")
