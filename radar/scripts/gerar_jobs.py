#!/usr/bin/env python3
"""Gera radar/jobs.html (vagas em inglês, geohorus.com/radar/jobs.html) a partir de radar/vagas.html.
Só troca os textos fixos; os cartões saem do vagas.js, que lê os campos *_en do vagas.json.
Uso: python3 -I radar/scripts/gerar_jobs.py   (rodar sempre que mexer em radar/vagas.html; depois, gerar_listas.py)"""
import json
import re
from pathlib import Path

R = Path(__file__).resolve().parents[1]
e = (R / "vagas.html").read_text(encoding="utf-8")
# as listas gravadas no HTML saem daqui e voltam no idioma certo com o gerar_listas.py
e = re.sub(r"(<!--(LISTA:\w+|DADOS)-->).*?(<!--/(?:LISTA|DADOS)-->)", r"\1\3", e, flags=re.S)


def troca(a, b):
    global e
    assert a in e, "não achei: " + a[:60]
    e = e.replace(a, b, 1)


def bloco(ini, fim, novo):
    global e
    i = e.index(ini)
    e = e[:i] + novo + e[e.index(fim, i):]


troca('<html lang="pt-BR">', '<html lang="en">')
troca("<head>", "<head>\n<!-- Gerada por radar/scripts/gerar_jobs.py a partir de vagas.html: não editar à mão. -->")
e = re.sub(r"<title>.*?</title>", "<title>GIS and environmental jobs, Brazil and worldwide · GEO HORUS Radar</title>", e, count=1)
desc = "GIS, remote sensing, environment, restoration and climate jobs in Brazil and worldwide, with closing dates and links to the original advert. Checked every week."
e = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + desc, e, count=1)
troca('rel="canonical" href="https://geohorus.com/radar/vagas.html"', 'rel="canonical" href="https://geohorus.com/radar/jobs.html"')
e = re.sub(r'(og:title" content=")[^"]*', r"\1GIS and environmental jobs", e, count=1)
e = re.sub(r'(og:description" content=")[^"]*', lambda m: m.group(1) + desc, e, count=1)
troca('<nav><a href="/">Site da GEO HORUS</a><a href="/radar/">Radar</a><a href="/mapa-editais/">Mapa de editais</a></nav>',
      '<nav><a href="/">GEO HORUS website</a><a href="/radar/en.html">Radar</a></nav>')
troca('aria-label="Idioma"><a href="vagas.html" lang="pt-BR" aria-current="page">PT</a><a href="jobs.html" lang="en">',
      'aria-label="Language"><a href="vagas.html" lang="pt-BR">PT</a><a href="jobs.html" lang="en" aria-current="page">')
troca("Vagas em geoprocessamento e meio ambiente</h1>", "GIS and environmental jobs</h1>")
troca("Empregos, concursos e bolsas no Brasil e no mundo, com prazo e link do anúncio. A lista é refeita toda semana e a vaga vencida sai sozinha.",
      "Jobs, fellowships and PhDs in Brazil and worldwide, with closing dates and links to the original advert. The list is redone every week and expired vacancies drop off.")
e = re.sub(r'<nav class="menu".*?</nav>', lambda m: json.loads((R / "scripts" / "menu_en.json").read_text(encoding="utf-8"))["vagas"], e, count=1, flags=re.S)  # menu feito por gerar_portal.py
troca("carregando…", "loading…")
troca('aria-label="Onde"', 'aria-label="Where"')
troca('aria-label="Área"', 'aria-label="Field"')
troca('placeholder="Procurar (ex.: QGIS, licenciamento, Alemanha)" aria-label="Procurar vaga"', 'placeholder="Search (e.g. QGIS, ecologist, Germany)" aria-label="Search vacancies"')
troca("Remoto ou híbrido", "Remote or hybrid")
bloco('  <p class="divulgar">', '  <section class="email"', '''  <p class="divulgar"><strong>Hiring in this field?</strong> Send the link to <a href="mailto:paulo@geohorus.com?subject=Vacancy%20for%20the%20Radar">paulo@geohorus.com</a>. Listing is free.</p>

''')
bloco('  <section class="email"', '  <h2 class="sub">', '''  <section class="email" id="receber" aria-labelledby="em-tit">
    <h2 id="em-tit">Get the Radar by email</h2>
    <p>Every Thursday: new jobs, funding calls, free courses, events and tools. You pick the topics and can leave with one click.</p>
    <a class="em-ir" href="newsletter.html">Choose my topics</a>
  </section>

''')
bloco('  <h2 class="sub">', "</main>", '''  <h2 class="sub">More on the Radar</h2>
  <div class="outras">
    <a href="/radar/en.html#editais"><strong>Open funding calls</strong><span>Restoration, environment and research, with deadlines.</span></a>
    <a href="/radar/en.html#cursos"><strong>Free courses</strong><span>GIS, remote sensing and environment.</span></a>
    <a href="tools.html"><strong>Tools</strong><span>Software, plugins and apps, and where to start.</span></a>
  </div>
''')
e = re.sub(r"  <p>A GEO HORUS só divulga.*?</p>", "  <p>GEO HORUS only shares these vacancies. We do not hire for them, take CVs or charge anyone. Each one was checked on the date shown. Confirm the deadline and requirements with the employer, and be wary of any job that asks you for money.</p>", e, count=1)
troca("Paulo Santos Neto, geógrafo", "Paulo Santos Neto, geographer")
troca(">Privacidade<", ">Privacy<")
(R / "jobs.html").write_text(e, encoding="utf-8")
print("ok: radar/jobs.html")
