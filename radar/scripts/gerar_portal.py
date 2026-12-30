#!/usr/bin/env python3
"""Gera as páginas do portal que leem listas em JSON: concursos.html, eventos.html, events.html, ferramentas.html,
tools.html, tendencias.html, trends.html e a inscrição da newsletter (boletim.html e newsletter.html). Também atualiza o menu do Radar em vagas.html e cursos.html
(entre as marcas <!-- menu --> e <!-- /menu -->). Não editar as páginas geradas à mão: mexer aqui.
Uso: python3 -I radar/scripts/gerar_portal.py, depois gerar_jobs.py e por último gerar_listas.py (que grava as listas dentro do HTML)."""
import html
import json
import re
from pathlib import Path

R = Path(__file__).resolve().parents[1]
SITE = "https://geohorus.com/radar/"
JS_COMUM, JS_PORTAL = "comum-20261226.js", "portal.js"  # mexeu no código? nome novo aqui (o site guarda .js por um dia)

MENU = {
    "pt": [("inicio", "Início", "/radar/#inicio"), ("concursos", "Concursos", "concursos.html"), ("vagas", "Vagas", "vagas.html"), ("editais", "Editais", "/radar/#editais"),
           ("eventos", "Eventos", "eventos.html"), ("cursos", "Cursos grátis", "cursos.html"), ("ferramentas", "Ferramentas", "ferramentas.html"), ("tendencias", "Tendências", "tendencias.html"),
           ("dados", "Dados abertos", "/radar/#dados"), ("mapa", "Mapa", "/radar/#mapa"), ("noticias", "Notícias", "/radar/#noticias"), ("videos", "Videoaulas", "/radar/#videos")],
    "en": [("inicio", "Home", "/radar/en.html#inicio"), ("vagas", "Jobs", "jobs.html"), ("editais", "Funding calls", "/radar/en.html#editais"), ("eventos", "Events", "events.html"),
           ("cursos", "Free courses", "/radar/en.html#cursos"), ("ferramentas", "Tools", "tools.html"), ("tendencias", "What’s new", "trends.html"), ("dados", "Open data", "/radar/en.html#dados"),
           ("noticias", "News", "/radar/en.html#noticias"), ("videos", "Video lessons", "/radar/en.html#videos")],
}
MENU_CSS = """.menu{display:flex;gap:2px;border-bottom:1px solid var(--line);margin-top:18px;overflow-x:auto;scrollbar-width:none}
.menu a{font:600 14px var(--f-body);color:var(--muted);text-decoration:none;padding:12px 9px;white-space:nowrap;border-bottom:3px solid transparent}
.menu a:hover{color:var(--ink)}
.menu a[aria-current]{color:var(--ink);border-color:var(--red)}
@media (min-width:1000px){.menu{flex-wrap:wrap}}"""


def menu(lingua, atual):
    rot = "Seções do Radar" if lingua == "pt" else "Radar sections"
    links = "".join(f'<a href="{u}"{" aria-current=" + chr(34) + "page" + chr(34) if i == atual else ""}>{html.escape(n)}</a>' for i, n, u in MENU[lingua])
    return f'<nav class="menu" aria-label="{rot}">{links}</nav>'


CSS = """
:root{
  --bg:#F3F6F6; --panel:#FFFFFF; --ink:#0B3439; --muted:#4F6968; --line:#D5E0DF;
  --soft:#E3EEEC; --agua:#1F766C; --red:#D8262E;
  --st-open:#1F7A4D; --st-watch:#7A5A12;
  --f-head:"Archivo","Helvetica Neue",Arial,sans-serif; --f-body:"Inter",system-ui,Arial,sans-serif;
}
*{box-sizing:border-box}
[hidden]{display:none!important}
html,body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 var(--f-body)}
a{color:var(--agua)}
:focus-visible{outline:3px solid #7fd3c3;outline-offset:2px;border-radius:4px}
.wrap{max-width:1080px;margin:0 auto;padding:0 18px}
header.top{background:var(--ink);color:#fff;padding:14px 0}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.marca{font:800 18px var(--f-head);letter-spacing:.06em;color:#fff;text-decoration:none}
.marca span{color:#7fd3c3}
header.top nav a{color:#cfe6e1;text-decoration:none;font-size:14px;margin-left:16px}
header.top nav a:hover{color:#fff}
.direita{display:flex;align-items:center;gap:14px}
.idioma{display:flex;gap:2px;background:rgba(255,255,255,.08);border-radius:999px;padding:3px}
.idioma a{font:600 14px var(--f-body);color:#cfe6e1;text-decoration:none;border-radius:999px;padding:6px 12px}
.idioma a[aria-current]{background:#fff;color:var(--ink)}
""" + MENU_CSS + """
.hero{padding:28px 0 6px}
.hero h1{font:800 clamp(26px,4.4vw,40px)/1.1 var(--f-head);margin:0 0 8px;text-wrap:balance}
.hero p{margin:0;color:var(--muted);max-width:680px}
.hero .quando{font-size:13px;margin-top:10px}
.busca input{width:100%;font:16px var(--f-body);padding:13px 14px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink);margin:16px 0 12px}
.filtros{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}
.filtros button,.filtros select{font:500 13.5px var(--f-body);border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:999px;padding:0 13px;min-height:40px;cursor:pointer;white-space:nowrap}
.filtros button[aria-pressed="true"]{background:var(--ink);color:#fff;border-color:var(--ink)}
.filtros .n{font-size:12px;opacity:.72;margin-left:6px}
#total{font-size:14px;color:var(--muted);margin:14px 0 0}
.limpar{font:600 14px var(--f-body);color:var(--agua);background:none;border:0;padding:8px 4px;cursor:pointer;text-decoration:underline}
.grupo h2{font:800 20px/1.2 var(--f-head);margin:26px 0 10px}
.grupo h2 .n{font:500 14px var(--f-body);color:var(--muted);margin-left:8px}
.fila{background:var(--panel);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.linha{display:grid;grid-template-columns:128px minmax(0,1fr);gap:4px 20px;padding:18px 20px;border-top:1px solid var(--line)}
.linha:first-child{border-top:0}
.lado b{display:block;font:800 21px/1.15 var(--f-head)}
.lado span{font-size:13px;color:var(--muted)}
.lado.urg b,.lado.urg span{color:#B81E25}
.lado.leve b{font-size:17px;color:var(--muted)}
.corpo{min-width:0}
.linha h3,.ferr h3{font:600 17px/1.3 var(--f-head);margin:0}
h3 a{color:var(--ink);text-decoration-color:#9DBDB8;text-underline-offset:3px;text-decoration-thickness:1px}
h3 a:hover{text-decoration-color:var(--ink)}
.corpo p,.ferr p{margin:6px 0 0;max-width:72ch}
.onde{color:var(--muted)} .onde strong{color:var(--ink);font-weight:600}
.obs{font-size:14px;color:var(--muted)}
.teste{background:var(--soft);border-radius:8px;padding:10px 12px}
.comeco{font-size:14px;color:var(--muted)} .comeco strong{color:var(--ink);font-weight:600}
.fonte{font-size:13px;color:var(--muted)}
dl{margin:8px 0 0;display:grid;grid-template-columns:78px minmax(0,1fr);gap:4px 12px;font-size:14px}
dt{color:var(--muted)} dd{margin:0;overflow-wrap:anywhere}
.etq{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.etq:empty{display:none}
.tag{font-size:12.5px;font-weight:600;border-radius:6px;padding:3px 8px;background:var(--soft);color:var(--ink);white-space:nowrap}
.tag.open{background:#E1F2E8;color:#17633D}
.tag.soon{background:#EDE7F6;color:#5B3E96}
.tag.watch{background:#F4EEDC;color:#6E500E}
.tag.urg{background:#B81E25;color:#fff}
details{margin-top:8px;font-size:14px}
summary{cursor:pointer;color:var(--agua);font-weight:600;padding:6px 0;width:fit-content}
.acoes{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.btn{font:600 14px var(--f-body);text-decoration:none;border-radius:8px;padding:0 14px;min-height:42px;display:inline-flex;align-items:center;border:1px solid var(--ink);background:var(--ink);color:#fff}
.btn.leve{background:transparent;color:var(--ink);border-color:#9DB4B2}
.duas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.ferr{background:var(--panel);padding:16px 18px}
.ferr:last-child:nth-child(odd){grid-column:1/-1}
.ferr .cab{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
.achado{background:#FFF7E0!important}
.aviso{margin:26px 0 6px;color:var(--muted);max-width:72ch}
.email{margin:30px 0 40px;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:22px}
.email h2{font:800 22px/1.2 var(--f-head);margin:0 0 6px}
.email p{margin:0 0 12px;color:var(--muted);max-width:720px}
.email .em-ir{display:inline-block;font:600 15px var(--f-body);background:var(--red);color:#fff;text-decoration:none;border-radius:10px;padding:13px 18px}
footer{border-top:1px solid var(--line);padding:18px 0 30px;font-size:13px;color:var(--muted)}
footer p{margin:0 0 6px}
@media (max-width:700px){
  header.top nav{display:none}
  .filtros{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-right:-18px;padding-right:18px}
  .linha{grid-template-columns:1fr;padding:16px}
  .lado{display:flex;align-items:baseline;gap:8px}
  .lado b{font-size:18px}
  .duas{grid-template-columns:1fr}
}
"""

def email(en):
    tit, txt, bt, arq = (("Get the Radar by email", "Every Thursday: new jobs, funding calls, free courses, events and tools. You pick the topics and can leave with one click.", "Choose my topics", "newsletter.html") if en else
                         ("Receba o Radar no e-mail", "Toda quinta, o que saiu de novo em concursos, vagas, cursos, editais, eventos e ferramentas. Você escolhe os assuntos e sai com um clique.", "Escolher meus assuntos", "boletim.html"))
    return f"""
  <section class="email" id="receber" aria-labelledby="em-tit">
    <h2 id="em-tit">{tit}</h2>
    <p>{txt}</p>
    <a class="em-ir" href="{arq}">{bt}</a>
  </section>"""


mail = lambda assunto: f'<a href="mailto:paulo@geohorus.com?subject={assunto}">paulo@geohorus.com</a>'
PAGINAS = [
    dict(arq="concursos.html", par=None, lingua="pt", pagina="concursos", filtros=["sit", "area", "uf"],
         titulo="Concursos de geografia, geoprocessamento e meio ambiente",
         desc="Concursos públicos e seleções para geógrafo, analista ambiental, fiscal ambiental, engenheiro florestal e técnico, com vagas, salário, taxa e prazo de inscrição.",
         sub="Seleções públicas para geógrafo, analista e fiscal ambiental, engenheiros e técnicos, com salário, taxa e prazo. O que vence sai da lista sozinho.",
         busca="Procurar por cargo, cidade ou órgão",
         aviso="Prazo de concurso muda e concurso é suspenso. Antes de pagar a taxa, confira o edital no site da banca. Viu um que faltou? Mande o link para " + mail("Concurso%20para%20o%20Radar") + ".",
         rodape="A GEO HORUS só divulga: não organiza concurso e não cobra nada. Cada item foi conferido na data indicada."),
    dict(arq="eventos.html", par="events.html", lingua="pt", pagina="eventos", filtros=["onde", "area", "extra"],
         titulo="Eventos de geoprocessamento e meio ambiente",
         desc="Congressos, simpósios e encontros de geoprocessamento, sensoriamento remoto, água, clima, geologia e restauração em 2027, no Brasil e no mundo, com data, local e prazo de trabalhos.",
         sub="Congressos, simpósios e encontros no Brasil e no mundo, com a data, o lugar e até quando dá para mandar trabalho.",
         busca="Procurar por nome, cidade ou assunto",
         aviso="Data de evento muda. Confira no site oficial antes de comprar passagem. Organiza um evento da área? Mande o link para " + mail("Evento%20para%20o%20Radar") + ". Divulgar é grátis.",
         rodape="A GEO HORUS não organiza nem vende inscrição para estes eventos. Cada um foi conferido na data indicada."),
    dict(arq="events.html", par="eventos.html", lingua="en", pagina="eventos", filtros=["onde", "area", "extra"],
         titulo="GIS and environment events",
         desc="Conferences and meetings on GIS, remote sensing, water, climate, geology and restoration in 2027, in Brazil and worldwide, with dates, places and abstract deadlines.",
         sub="Conferences and meetings in Brazil and around the world, with dates, places and how long you still have to send an abstract.",
         busca="Search by name, city or topic",
         aviso="Event dates change. Check the official website before you book travel. Running an event in this field? Send the link to " + mail("Event%20for%20the%20Radar") + ". Listing is free.",
         rodape="GEO HORUS does not run these events or sell tickets. Each one was checked on the date shown."),
    dict(arq="ferramentas.html", par="tools.html", lingua="pt", pagina="ferramentas", filtros=["cat", "tipo"],
         titulo="Ferramentas de geoprocessamento",
         desc="Programas de SIG, plugins do QGIS, imagem de satélite, aplicativos de campo, drone, relevo, Python e R: para que serve cada ferramenta, quanto custa e por onde começar.",
         sub="Programas, plugins, aplicativos e bibliotecas para trabalhar com mapa e meio ambiente. Para que serve, se é grátis e por onde começar.",
         busca="Procurar pelo que você precisa fazer (ex.: relevo, drone, foto)",
         aviso="Usa uma ferramenta boa que não está aqui? Conte para " + mail("Ferramenta%20para%20o%20Radar") + ".",
         rodape="Lista independente: ninguém pagou para aparecer aqui. Preço, versão e licença foram conferidos no site de cada ferramenta na data indicada."),
    dict(arq="tools.html", par="ferramentas.html", lingua="en", pagina="ferramentas", filtros=["cat", "tipo"],
         titulo="GIS and mapping tools",
         desc="GIS software, QGIS plugins, satellite imagery, field apps, drones, terrain, Python and R: what each tool does, what it costs and where to start.",
         sub="Software, plugins, apps and libraries for working with maps and the environment. What each one does, whether it is free and where to start.",
         busca="Search by what you need to do (e.g. terrain, drone, photos)",
         aviso="Using something good that is missing here? Tell us at " + mail("Tool%20for%20the%20Radar") + ".",
         rodape="This is an independent list and nobody paid to be on it. Price, version and licence were checked on each tool's website on the date shown."),
    dict(arq="tendencias.html", par="trends.html", lingua="pt", pagina="tendencias", filtros=["tema", "onde"],
         titulo="O que há de novo em geoprocessamento e meio ambiente",
         desc="Satélites, inteligência artificial, dados do Brasil, programas e regras ambientais: o que saiu, o que muda para quem trabalha na área e o que testar, com a fonte oficial.",
         sub="O que saiu de novo, o que muda para quem trabalha na área e, quando dá, o que testar hoje. Sempre com a fonte de quem publicou.",
         busca="Procurar por satélite, programa ou assunto",
         aviso="Viu uma novidade que faltou? Mande o link para " + mail("Novidade%20para%20o%20Radar") + ".",
         rodape="Os textos são da GEO HORUS e resumem o que cada fonte publicou. Para citar ou decidir, leia a fonte."),
    dict(arq="trends.html", par="tendencias.html", lingua="en", pagina="tendencias", filtros=["tema", "onde"],
         titulo="What’s new in GIS and the environment",
         desc="Satellites, AI, open data, software and environmental rules: what came out, what it changes for people in the field and what to try, with the original source.",
         sub="What came out, what it changes for people who work in the field and, where possible, something to try today. Always with the original source.",
         busca="Search by satellite, software or topic",
         aviso="Did we miss something? Send the link to " + mail("News%20for%20the%20Radar") + ".",
         rodape="GEO HORUS writes these summaries from what each source published. Read the source before you cite it or act on it."),
]
ROT_FILTRO = {"sit": ("Situação", "Status"), "area": ("Área", "Field"), "uf": ("Estado", "State"), "onde": ("Onde", "Where"), "extra": ("Mais filtros", "More filters"), "cat": ("Categoria", "Category"), "tipo": ("Tipo", "Type"), "tema": ("Tema", "Topic")}


def pagina(p):
    en = p["lingua"] == "en"
    t = lambda pt, ing: ing if en else pt
    e = html.escape
    pt_arq, en_arq = (p["par"], p["arq"]) if en else (p["arq"], p["par"])
    alt = f'<link rel="alternate" hreflang="pt-BR" href="{SITE}{pt_arq}">\n<link rel="alternate" hreflang="en" href="{SITE}{en_arq}">\n' if p["par"] else ""
    idioma = (f'<div class="idioma" role="group" aria-label="{t("Idioma", "Language")}"><a href="{pt_arq}" lang="pt-BR"{"" if en else " aria-current=page"}>PT</a><a href="{en_arq}" lang="en"{" aria-current=page" if en else ""}>English</a></div>'
              if p["par"] else "")
    filtros = "\n".join(f'  <div class="filtros" id="f-{k}" role="group" aria-label="{ROT_FILTRO[k][en]}"></div>' for k in p["filtros"])
    nav = '<nav><a href="/">GEO HORUS website</a><a href="/radar/en.html">Radar</a></nav>' if en else '<nav><a href="/">Site da GEO HORUS</a><a href="/radar/">Radar</a><a href="/mapa-editais/">Mapa de editais</a></nav>'
    return f"""<!doctype html>
<html lang="{t('pt-BR', 'en')}" data-pagina="{p['pagina']}">
<head>
<!-- Gerada por radar/scripts/gerar_portal.py: não editar à mão. -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>{e(p['titulo'])} · {t('Radar GEO HORUS', 'GEO HORUS Radar')}</title>
<meta name="description" content="{e(p['desc'])}">
<link rel="canonical" href="{SITE}{p['arq']}">
{alt}<meta property="og:title" content="{e(p['titulo'])}">
<meta property="og:description" content="{e(p['desc'])}">
<meta property="og:url" content="{SITE}{p['arq']}">
<meta property="og:image" content="https://cdn.jsdelivr.net/gh/horusp6/geohorus-site@main/img/og.jpg">
<link rel="icon" type="image/png" href="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAYFBMVEXlFipmDxTiGyKnERycFRphEBLjHCPvHiVlERJXEBGfFRqyFxwwCAh/AH8AAABvExSPFRnrHSSrGBxYERH/AADRGyF+AAFVAACuAACUFRnwHSVuERNuEROXFBntHSSYFRmrcALdAAAAIHRSTlMUJWUYnFap96zWc9YJAgD8/fz9+wH8AwMDz5BwilHSL00wzggAAAHMSURBVHja7ZXbcqMwEER1MzdnRwLGQoDB//+XGUlgg42zm/CSqmUeoKhSHzWDpmGws9gBOAAH4AD8JsCJA6Bt/l2DiIz5nVkXAHnuEQC2aexflI6UiIBBzbqxjA7qus76U7BgHc6LI3WhZtLfGi9lQpA6LSOAE0BTZT33S5rAsFAoeBhytC+4IEzGsZxrjE3MJoLWRg2eYS04EKana9jb+jtLEpKkabkoEQANvwO0Ma26ubClMJo3tondvYn0QlWua2QRELowA4xnSDJ/NvU1fqhboaqq2iCI6RwEgl4QquqsVGW0vp74oFp69vUMSDvA+0Hi+RJggsTUC+IrIE0kuwM+gGcrQlDUekW4rAmd9AZmB9Sp/sWC/sqCAMSnWeDXTYBeASZCxwCfh6mZEA+CrrctJIJU+DqNNiIeAFNvWAhqOlub4+wRH72aCaZ+WPD6cyKiGvFtHngEHZw2ShaAVikZhkku1ZuBEs790C6boAr5Jw7kk/pNIvnZ4UUEEOHK40A5+41Io7XD1ITeE+23MxEd3EITMvg67d6HqiMP9A4c7E9T2UFR5fmeWJegdIY7AJTe7S4H9Pay5bv+TAhyADz+zgfgAByA/wXwCY6w5hAX+LGRAAAAAElFTkSuQmCC">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;800&family=Inter:wght@400;500;600&display=swap">
<style>{CSS}</style>
<!--DADOS--><!--/DADOS-->
</head>
<body>
<header class="top"><div class="wrap">
  <a class="marca" href="/">GEO <span>HORUS</span></a>
  <div class="direita">
    {nav}
    {idioma}
  </div>
</div></header>
<main class="wrap">
  {menu(p['lingua'], p['pagina'])}
  <div class="hero">
    <h1>{e(p['titulo'])}</h1>
    <p>{e(p['sub'])}</p>
    <p class="quando" id="atual-txt">{t('carregando…', 'loading…')}</p>
  </div>
  <div class="busca"><input type="search" id="busca" placeholder="{e(p['busca'])}" aria-label="{e(p['busca'])}"></div>
{filtros}
  <p id="total" role="status"></p>
  <div id="lista"><!--LISTA:lista--><!--/LISTA--></div>
  <noscript><p class="aviso">{t('A busca e os filtros precisam do JavaScript ligado no navegador.', 'Search and filters need JavaScript turned on in your browser.')}</p></noscript>
  <p class="aviso">{p['aviso']}</p>{email(en)}
</main>
<footer><div class="wrap">
  <p>{e(p['rodape'])}</p>
  <p>GEO HORUS · Paulo Santos Neto, {t('geógrafo', 'geographer')} · <a href="/">geohorus.com</a> · <a href="mailto:paulo@geohorus.com">paulo@geohorus.com</a> · <a href="/privacidade/">{t('Privacidade', 'Privacy')}</a> · <a href="/termos/">{t('Termos de uso', 'Terms of use')}</a></p>
</div></footer>
<script src="{JS_COMUM}" defer></script>
<script src="{JS_PORTAL}" defer></script>
</body>
</html>
"""


for p in PAGINAS:
    (R / p["arq"]).write_text(pagina(p), encoding="utf-8")
    print("ok: radar/" + p["arq"])

# ---------- inscrição na newsletter: boletim.html (português) e newsletter.html (inglês) ----------
# Os ids dos assuntos são os mesmos de TEMAS em alertas/boletim.js. Quem envia é o Worker geohorus-alertas.
JS_BOLETIM = "boletim-20261227.js"
ASSUNTOS = {
    "pt": [("noticias", "Notícias e novidades", "Satélite, dado aberto, norma e programa que mudou"), ("ferramentas", "Ferramentas e plugins", "QGIS, Python, aplicativo de campo"),
           ("cursos", "Cursos grátis", "Com certificado e prazo de inscrição"), ("concursos", "Concursos", "Geografia, ambiente e agrárias, com salário e taxa"),
           ("vagas", "Vagas e bolsas", "Brasil e exterior"), ("editais", "Editais e chamadas", "Restauração, meio ambiente e pesquisa"), ("eventos", "Eventos", "Congressos e prazo de resumo")],
    "en": [("noticias", "News", "Satellites, open data, software and rules"), ("ferramentas", "Tools and plugins", "QGIS, Python and field apps"),
           ("cursos", "Free courses", "From NASA, ESA, FAO and universities"), ("vagas", "Jobs and PhDs", "GIS, remote sensing and environment"),
           ("editais", "Funding calls", "Restoration, climate and research"), ("eventos", "Events", "Conferences and abstract deadlines")],
}
CSS_BOLETIM = """
.assina{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:22px;margin:24px 0 40px;align-items:start}
.cx{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:22px}
.cx h2{font:800 20px/1.25 var(--f-head);margin:0 0 6px}
.cx p{margin:0 0 12px;color:var(--muted)}
.cx fieldset{border:0;padding:0;margin:0 0 16px}
.cx legend{font:600 15px var(--f-body);padding:0;margin-bottom:4px}
.tema{display:grid;grid-template-columns:22px minmax(0,1fr);gap:0 10px;padding:9px 0;border-top:1px solid var(--line);cursor:pointer}
.tema input{width:18px;height:18px;margin:3px 0 0;accent-color:var(--agua)}
.tema b{font-weight:600} .tema span{grid-column:2;font-size:13.5px;color:var(--muted)}
.cx .rot{display:block;font:600 15px var(--f-body);margin-bottom:6px}
.cx input[type=email]{width:100%;font:16px var(--f-body);padding:12px 13px;border:1px solid #9DB4B2;border-radius:10px;color:var(--ink);background:#fff}
.aceite{display:flex;gap:10px;align-items:flex-start;font-size:14px;color:var(--muted);margin:14px 0}
.aceite input{width:18px;height:18px;flex:none;margin:2px 0 0;accent-color:var(--agua)}
.cx button{font:600 16px var(--f-body);background:var(--red);color:#fff;border:0;border-radius:10px;padding:14px 22px;cursor:pointer;margin-top:14px}
.cx button[disabled]{opacity:.6;cursor:wait}
#bo-msg{margin:12px 0 0;font-weight:600;color:var(--ink)} #bo-msg.bom{color:#17633D} #bo-msg.ruim{color:#9B1B21}
#bo-ts{min-height:65px}
.cx ul{margin:0 0 14px;padding-left:18px} .cx li{margin:6px 0}
@media (max-width:800px){.assina{grid-template-columns:1fr}}
"""


def pagina_boletim(lingua):
    en = lingua == "en"
    t = lambda pt, ing: ing if en else pt
    p = dict(arq=t("boletim.html", "newsletter.html"), par=t("newsletter.html", "boletim.html"), lingua=lingua, pagina="boletim", filtros=[], busca="", aviso="",
             titulo=t("Radar GEO HORUS toda quinta no seu e-mail", "GEO HORUS Radar by email, every Thursday"),
             desc=t("Newsletter semanal grátis de geoprocessamento e meio ambiente: concursos, vagas, cursos, editais, eventos, plugins e notícias. Você escolhe os assuntos.",
                    "Free weekly newsletter on GIS and the environment: jobs, funding calls, free courses, events, tools and news. You pick the topics."),
             sub=t("Um e-mail por semana com o que apareceu de bom em geoprocessamento e meio ambiente, com prazo e link de quem publicou. É grátis e você escolhe os assuntos.",
                   "One email a week with what is worth knowing in GIS and the environment, with deadlines and links to the source. It is free and you pick the topics."),
             rodape=t("Também existe uma newsletter em inglês, com vagas, chamadas e cursos de fora do Brasil. São listas separadas.",
                      "There is a separate newsletter in Portuguese that covers Brazil in detail."))
    temas = "\n".join(f'        <label class="tema"><input type="checkbox" name="tema" value="{i}" checked><b>{html.escape(n)}</b><span>{html.escape(d)}</span></label>' for i, n, d in ASSUNTOS[lingua])
    corpo = f"""  <div class="assina">
    <form class="cx" id="bo-form" novalidate>
      <fieldset><legend>{t("O que você quer receber", "What would you like to receive?")}</legend>
{temas}
      </fieldset>
      <label class="rot" for="bo-email">{t("Seu e-mail", "Your email")}</label>
      <input type="email" id="bo-email" name="email" autocomplete="email" required>
      <label class="aceite"><input type="checkbox" id="bo-ok" required> <span>{t('Aceito receber o Radar GEO HORUS por e-mail, uma vez por semana. Li a <a href="/privacidade/#lista">política de privacidade</a>.', 'I agree to receive the GEO HORUS Radar by email once a week. I have read the <a href="/privacidade/#newsletter-en">privacy notice</a>.')}</span></label>
      <div id="bo-ts"></div>
      <button type="submit" id="bo-btn">{t("Quero receber", "Sign me up")}</button>
      <p id="bo-msg" role="status"></p>
    </form>
    <aside class="cx">
      <h2>{t("Como funciona", "How it works")}</h2>
      <ul>
        <li>{t("Você confirma o e-mail e recebe na hora a última edição.", "Confirm your email and we send you the latest issue straight away.")}</li>
        <li>{t("As próximas chegam na quinta de manhã. Se não houver nada dos seus assuntos na semana, não mandamos.", "New issues arrive on Thursday morning, Brazil time. If there is nothing on your topics that week, we send nothing.")}</li>
        <li>{t("Todo e-mail tem link para trocar os assuntos ou sair.", "Every email has links to change your topics or unsubscribe.")}</li>
        <li>{t("Seu endereço não é vendido. Quem faz o envio é a Brevo.", "We never sell your address. The emails go out through Brevo.")}</li>
      </ul>
      <a class="btn leve" href="/api/boletim/ver?l={lingua}">{t("Ver a última edição", "Read the latest issue")}</a>
    </aside>
  </div>
"""
    s = pagina(p)
    i, f = s.index('  <div class="busca">'), s.index("</main>")
    s = s[:i] + corpo + s[f:]
    s = re.sub(r'\n    <p class="quando"[^\n]*', "", s)
    ts = "https://challenges.cloudflare.com"  # verificação anti-robô (Turnstile), só nesta página
    s = s.replace("https://static.cloudflareinsights.com;", f"https://static.cloudflareinsights.com {ts}; frame-src {ts};", 1)
    s = s.replace("</style>", CSS_BOLETIM + "</style>", 1)
    return re.sub(r'<script src="[^"]*" defer></script>\n<script src="[^"]*" defer></script>', f'<script src="{JS_BOLETIM}" defer></script>', s)


for l, arq in (("pt", "boletim.html"), ("en", "newsletter.html")):
    (R / arq).write_text(pagina_boletim(l), encoding="utf-8")
    print("ok: radar/" + arq)

# menu nas páginas que já existiam: entra logo no começo do <main>, com o CSS junto
for arq, ident in (("vagas.html", "vagas"), ("cursos.html", "cursos")):
    f = R / arq
    s = f.read_text(encoding="utf-8")
    s = re.sub(r"  <!-- menu -->.*?<!-- /menu -->\n", "", s, flags=re.S)
    assert '<main class="wrap">\n' in s, arq
    s = s.replace('<main class="wrap">\n', f'<main class="wrap">\n  <!-- menu --><style>{MENU_CSS}</style>{menu("pt", ident)}<!-- /menu -->\n', 1)
    f.write_text(s, encoding="utf-8")
    print("ok: menu em radar/" + arq)
(R / "scripts" / "menu_en.json").write_text(json.dumps({"vagas": menu("en", "vagas")}, ensure_ascii=False) + "\n", encoding="utf-8")
