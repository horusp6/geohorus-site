#!/usr/bin/env python3
"""Gera as páginas do portal que leem listas em JSON: concursos.html, eventos.html, events.html, ferramentas.html,
tools.html, tendencias.html e trends.html. Também atualiza o menu do Radar em vagas.html e cursos.html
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
.email form{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.email input[type=email]{flex:1 1 260px;font:16px var(--f-body);padding:11px 12px;border:1px solid var(--line);border-radius:10px}
.email button{font:600 15px var(--f-body);background:var(--red);color:#fff;border:0;border-radius:10px;padding:13px 18px;cursor:pointer}
.email button[disabled]{opacity:.6;cursor:wait}
.email .ok{font-size:13.5px;color:var(--muted);flex-basis:100%;display:flex;gap:8px;align-items:flex-start}
#em-msg{font-size:14px;margin:10px 0 0;font-weight:600}
#em-msg.bom{color:#17633D} #em-msg.ruim{color:#9B1B21}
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

EMAIL = """
  <section class="email" id="receber" aria-labelledby="em-tit">
    <h2 id="em-tit">Receba o Radar no e-mail</h2>
    <p>A cada 15 dias, concursos, vagas, cursos e editais novos, com o link oficial. Sem propaganda de terceiros e sem repassar o seu e-mail. Para sair, é só responder o e-mail.</p>
    <form id="em-form" novalidate>
      <input type="email" id="em-email" name="email" autocomplete="email" placeholder="seu@email.com" required aria-label="Seu e-mail">
      <button type="submit" id="em-btn">Quero receber</button>
      <label class="ok"><input type="checkbox" id="em-ok" required> <span>Aceito receber a lista da GEO HORUS neste e-mail. Li a <a href="/privacidade/#lista">política de privacidade</a>.</span></label>
      <input type="text" name="site" id="em-site" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
    </form>
    <p id="em-msg" role="status"></p>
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
  <p class="aviso">{p['aviso']}</p>{'' if en else EMAIL}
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
