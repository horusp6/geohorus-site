#!/usr/bin/env python3
"""Grava as listas do Radar DENTRO do HTML, para o Google e os robôs de IA (ChatGPT, Claude, Perplexity) lerem.
Eles recebem a página sem rodar JavaScript; antes disso viam as páginas vazias (27/12/2026, pedido do Paulo).

O que faz:
  - preenche os trechos <!--LISTA:nome--> ... <!--/LISTA--> das páginas do Radar com o conteúdo dos .json;
  - preenche <!--DADOS--> ... <!--/DADOS--> com os dados estruturados (schema.org) da página;
  - grava sitemap.xml na raiz do repositório (o Worker entrega em geohorus.com/sitemap.xml).
Quem abre a página num navegador não nota: o .js de cada página troca o trecho pela lista com filtros.
O que venceu fica de fora, com a mesma regra dos .js (comum, vagas e cursos).

Roda sozinho no GitHub (.github/workflows/radar-listas.yml) quando um .json do Radar muda e uma vez por dia.
Uso à mão: python3 -I radar/scripts/gerar_listas.py     Só biblioteca padrão."""
import datetime as dt
import html
import json
import re
from pathlib import Path

R = Path(__file__).resolve().parents[1]
RAIZ = R.parent
SITE = "https://geohorus.com/"
HOJE = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=3)).date()
DIAS_VAGA_SEM_PRAZO = 21  # mesma regra do vagas.js
MES = {"pt": "jan fev mar abr mai jun jul ago set out nov dez".split(), "en": "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()}
MES_LONGO = {"pt": "Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro".split(),
             "en": "January February March April May June July August September October November December".split()}


def ler(nome):
    return json.loads((R / nome).read_text(encoding="utf-8"))


J = {n: ler(n + ".json") for n in ("concursos", "vagas", "eventos", "ferramentas", "tendencias", "cursos-lista", "cursos", "dados", "internacional")}
J["editais"] = ler("../mapa-editais/editais.json")

e = lambda s: html.escape(str(s if s is not None else ""), quote=True)


def dias(iso):
    return (dt.date.fromisoformat(iso[:10]) - HOJE).days


def data(iso, ln="pt", ano=True):
    a, m, d = map(int, iso[:10].split("-"))
    return f"{d} {MES[ln][m - 1]}" + (f" {a}" if ano else "")


def mes_longo(iso, ln):
    a, m = map(int, iso[:7].split("-"))
    return f"{MES_LONGO[ln][m - 1]} {a}" if ln == "en" else f"{MES_LONGO[ln][m - 1]} de {a}"


def c(x, k, ln):
    return (ln == "en" and x.get(k + "_en")) or x.get(k) or ""


def fora(url, texto, cls=""):
    if not str(url or "").startswith("https://") and not str(url or "").startswith("http://"):
        return e(texto)
    return f'<a href="{e(url)}"{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} target="_blank" rel="noopener noreferrer">{e(texto)}</a>'


def dl(*pares):
    s = "".join(f"<dt>{e(r)}</dt><dd>{e(v)}</dd>" for r, v in pares if v)
    return f"<dl>{s}</dl>" if s else ""


def p(texto, cls="txt", antes=""):
    return f'<p class="{cls}">{f"<strong>{e(antes)}</strong> " if antes else ""}{e(texto)}</p>' if texto else ""


def linha(x, lado, corpo):
    forte, fraco = lado
    return f'<article class="linha" id="{e(x["id"])}"><div class="lado"><b>{e(forte)}</b><span>{e(fraco)}</span></div><div class="corpo">{corpo}</div></article>'


def grupos(lista, classe="fila"):
    return "\n".join(f'<section class="grupo"><h2>{e(n)}<span class="n">{len(i)}</span></h2><div class="{classe}">' + "\n".join(i) + "</div></section>" for n, i in lista if i)


def quando(D, ln):
    if not D.get("atualizado"):
        return ""
    return f'<p class="quando">{"List checked on" if ln == "en" else "Lista conferida em"} {data(D["atualizado"], ln)}.</p>\n'


def por_mes(lista, chave, sem_data, ln):
    g = {}
    for x in lista:
        g.setdefault(mes_longo(x[chave], ln) if x.get(chave) else sem_data, []).append(x)
    return g.items()


# ---------- o que está valendo hoje (mesma regra dos .js) ----------
def concursos():
    ids = {x["id"] for x in J["concursos"]["concursos"]}
    todos = list(J["concursos"]["concursos"]) + [
        {**v, "orgao": v["empregador"]} for v in J["vagas"]["vagas"] if v["tipo"] == "concurso" and v["id"] not in ids]
    s = []
    for x in todos:
        sit = x.get("situacao")
        if sit not in ("previsto", "suspenso"):
            if x.get("prazo") and dias(x["prazo"]) < 0:
                continue
            sit = "em_breve" if x.get("abre") and dias(x["abre"]) > 0 else "aberto"
        s.append({**x, "sit": sit})
    return sorted(s, key=lambda x: (x["abre"] if x["sit"] == "em_breve" else x.get("prazo")) or "9")


def vagas():
    ab = [v for v in J["vagas"]["vagas"] if (dias(v["prazo"]) >= 0 if v.get("prazo") else dias(v["conferido"]) >= -DIAS_VAGA_SEM_PRAZO)]
    return sorted(ab, key=lambda v: "2" + v["abre"] if v.get("abre") and dias(v["abre"]) > 0 else "0" + v["prazo"] if v.get("prazo") else "1")


def eventos():
    return sorted((x for x in J["eventos"]["eventos"] if not x.get("inicio") or dias(x.get("fim") or x["inicio"]) >= 0), key=lambda x: x.get("inicio") or "9")


def cursos():
    ab = [x for x in J["cursos-lista"]["cursos"] if not x.get("inscricao_ate") or dias(x["inscricao_ate"]) >= 0]
    return sorted(ab, key=lambda x: (not x.get("destaque"), x["nome"].lower()))


def editais(ln):
    """Brasil (mapa de editais) em português; em inglês, também Europa e América do Norte. Sem os 'para acompanhar'."""
    tx = lambda v: (v.get(ln) or v.get("pt") or "") if isinstance(v, dict) else (v or "")
    l = [dict(id=x["id"], nome=x["nome"], quem=x["financiador"], status=x["status"], prazo=x.get("prazo"), valor=x.get("valor"), pede=x.get("quem"), link=x["link"]) for x in J["editais"]["editais"]]
    if ln == "en":
        l = [dict(id=x["id"], nome=tx(x["nome"]), quem=tx(x["financiador"]), status=x["status"], prazo=x.get("prazo"), valor=tx(x.get("valor")), pede=tx(x.get("quem")), link=x["link"]) for x in J["internacional"]["chamadas"]] + l
    return sorted((x for x in l if x["status"] != "acompanhar" and not (x["prazo"] and dias(x["prazo"]) < 0)), key=lambda x: x["prazo"] or "9")


# ---------- listas ----------
def html_concursos(ln):
    nomes = [("aberto", "Inscrição aberta"), ("em_breve", "Abre em breve"), ("previsto", "Previstos, ainda sem edital"), ("suspenso", "Suspensos")]

    def item(x):
        lado = {"aberto": (data(x["prazo"], ano=False), "fim da inscrição") if x.get("prazo") else ("Aberto", ""), "em_breve": (data(x["abre"], ano=False) if x.get("abre") else "", "abre a inscrição"),
                "previsto": ("Previsto", "sem data"), "suspenso": ("Suspenso", "sem data")}[x["sit"]]
        insc = (f'{data(x["abre"])} a {data(x["prazo"])}' if x.get("abre") else f'até {data(x["prazo"])}') if x.get("prazo") else ""
        local = x.get("local") or ""
        return linha(x, lado, f'<h3>{fora(x["link"], x["titulo"])}</h3><p class="onde"><strong>{e(x["orgao"])}</strong>{", " + e(local) if local and local not in x["orgao"] else ""}</p>'
                     + dl(("Vagas", x.get("vagas")), ("Paga", x.get("paga")), ("Inscrição", insc), ("Pede", x.get("pede")), ("Taxa", x.get("taxa")), ("Prova", data(x["prova"]) if x.get("prova") else ""))
                     + p(x.get("obs"), "obs") + p(f'Fonte: {x["fonte"]}. Conferido em {data(x["conferido"])}', "fonte"))
    L = concursos()
    return quando(J["concursos"], ln) + grupos([(n, [item(x) for x in L if x["sit"] == k]) for k, n in nomes])


def html_eventos(ln):
    en = ln == "en"

    def item(x):
        ini, fim = x.get("inicio"), x.get("fim")
        lado = (data(ini, ln, False), (("to " if en else "até ") + data(fim, ln, False)) if fim and fim != ini else ("one day" if en else "um dia")) if ini else ("", "date to come" if en else "data a sair")
        pais = c(x, "pais", ln)
        local = c(x, "local", ln)
        resumo = x.get("resumo_ate") and dias(x["resumo_ate"]) >= 0
        return linha(x, lado, f'<h3>{fora(x["link"], c(x, "nome", ln))}</h3><p class="onde"><strong>{e(local)}</strong>{", " + e(pais) if x["regiao"] != "br" and pais and pais not in local else ""}</p>'
                     + p(c(x, "o_que", ln)) + p(c(x, "obs", ln), "obs")
                     + dl(("Abstracts by" if en else "Trabalhos até", data(x["resumo_ate"], ln) if resumo else ""), ("Price" if en else "Preço", c(x, "preco", ln)), ("Organiser" if en else "Organiza", c(x, "organiza", ln))))
    g = por_mes(eventos(), "inicio", "Confirmed, date to come" if en else "Confirmado, falta a data", ln)
    return quando(J["eventos"], ln) + grupos([(n, [item(x) for x in l]) for n, l in g])


def html_ferramentas(ln):
    en = ln == "en"
    custo = {"gratis": "Free" if en else "Grátis", "gratis_limite": "Free with limits" if en else "Grátis com limite"}

    def item(x):
        rot = ("Coming soon" if en else "Em breve") if x.get("status") == "em_breve" else custo.get(x["custo"], "Paid" if en else "Pago")
        return (f'<article class="ferr" id="{e(x["id"])}"><div class="cab"><h3>{fora(x.get("link"), c(x, "nome", ln))}</h3><span class="tag">{e(rot)}</span></div>'
                + p(c(x, "serve", ln)) + p(c(x, "comecar", ln), "comeco", "To start:" if en else "Para começar:")
                + p(c(x, "atencao", ln), "comeco", "Note:" if en else "Atenção:")
                + p(("Made by " if en else "Quem faz: ") + c(x, "quem", ln) + (f'. {"Licence" if en else "Licença"}: {x["licenca"]}' if x.get("licenca") else ""), "fonte") + "</article>")
    F = J["ferramentas"]
    return quando(F, ln) + grupos([(c(k, "nome", ln), [item(x) for x in F["ferramentas"] if x["categoria"] == k["id"]]) for k in F["categorias"]], "duas")


def html_tendencias(ln):
    en = ln == "en"
    T = J["tendencias"]
    temas = {k["id"]: c(k, "nome", ln) for k in T["temas"]}

    def item(x):
        lado = (MES[ln][int(x["data"][5:7]) - 1] if x.get("so_mes") else data(x["data"], ln, False), temas.get(x["tema"], ""))
        return linha(x, lado, f'<h3>{fora(x["link"], c(x, "titulo", ln))}</h3>' + p(c(x, "o_que", ln)) + p(c(x, "muda", ln), "txt", "What it changes for you:" if en else "O que muda para você:")
                     + p(c(x, "teste", ln), "teste", "Try it:" if en else "Para testar:") + f'<p class="fonte">{"Source" if en else "Fonte"}: {fora(x["link"], c(x, "fonte", ln))}</p>')
    return quando(T, ln) + grupos([(n, [item(x) for x in l]) for n, l in por_mes(T["tendencias"], "data", "", ln)])


def html_vagas(ln):
    en = ln == "en"
    tipo = {"emprego": "Job", "concurso": "Public exam", "bolsa": "Fellowship or PhD"} if en else {"emprego": "Emprego", "concurso": "Concurso", "bolsa": "Bolsa ou doutorado"}
    modo = {"remoto": "Remote", "hibrido": "Hybrid", "presencial": "On site"} if en else {"remoto": "Remoto", "hibrido": "Híbrido", "presencial": "Presencial"}

    def item(v):
        prazo = (("Apply by " if en else "Até ") + data(v["prazo"], ln)) if v.get("prazo") else ("No closing date given" if en else "Sem prazo divulgado")
        if v.get("abre") and dias(v["abre"]) > 0:
            prazo = ("Opens " if en else "Abre em ") + data(v["abre"], ln)
        onde = f'{c(v, "local", ln)}' + ("" if v["regiao"] == "br" and not en else ", " + c(v, "pais", ln))
        return (f'<article class="card"><div class="meta"><span class="tag">{e(prazo)}</span><span class="tag">{e(tipo[v["tipo"]])}</span>' + (f'<span class="tag">{e(modo[v["modo"]])}</span>' if v.get("modo") else "") + '</div>'
                f'<h3>{fora(v["link"], c(v, "titulo", ln))}</h3><p class="onde"><strong>{e(c(v, "empregador", ln))}</strong> · {e(onde)}</p>'
                + dl(("Pay" if en else "Paga", c(v, "paga", ln)), ("Needs" if en else "Pede", c(v, "pede", ln)), ("Who" if en else "Quem", c(v, "quem", ln)))
                + p(c(v, "obs", ln), "obs") + "</article>")
    L = vagas()
    if en:
        return "\n".join(map(item, L))
    br, mundo = [v for v in L if v["regiao"] == "br"], [v for v in L if v["regiao"] != "br"]  # a página em português abre no Brasil
    s = "\n".join(map(item, br))
    if mundo:
        s += f'\n<details style="grid-column:1/-1"><summary>Vagas fora do Brasil ({len(mundo)})</summary><div class="grade">' + "\n".join(map(item, mundo)) + "</div></details>"
    return s


def html_cursos_lista(ln):
    nome = {a["id"]: a["nome"] for a in J["cursos-lista"]["areas_lista"]}
    prazo = lambda x: "começa na hora" if x["inscricao"] == "imediata" else f'inscrição até {data(x["inscricao_ate"])}' if x.get("inscricao_ate") else ""
    escola = lambda x: x["escola"] if x["escola"].startswith(x["quem"]) else f'{x["quem"]} · {x["escola"]}'
    L = cursos()
    cartao = lambda x: (f'<article class="card"><h3>{fora(x["link"], x["nome"])}</h3><p class="escola">{e(escola(x))}</p><div class="meta"><span class="tag gov">Grátis</span>'
                        + ('<span class="tag">Certificado</span>' if x.get("certificado") else "") + f'<span>{x["horas"]} h</span><span class="tag">{e(prazo(x))}</span></div></article>')
    # os 10 primeiros como na página; os outros fechados numa lista por área, para a página não dar um salto ao carregar
    s = "\n".join(map(cartao, L[:10]))
    por = []
    for i, n in nome.items():
        da = [x for x in L if x["areas"] and x["areas"][0] == i]  # cada curso uma vez só, na área principal
        if da:
            por.append(f"<h3>{e(n)}</h3><ul>" + "".join(f'<li>{fora(x["link"], x["nome"])}, {e(escola(x))}, {x["horas"]} h, {e(prazo(x))}</li>' for x in da) + "</ul>")
    return s + f'\n<details style="grid-column:1/-1"><summary>Todos os {len(L)} cursos, por área</summary>' + "\n".join(por) + "</details>"


def html_secoes(ln):
    en = ln == "en"
    abertos = sum(x["sit"] in ("aberto", "em_breve") for x in concursos())
    vg = [v for v in vagas() if en or (v["regiao"] == "br" and v["tipo"] != "concurso")]
    dados = [x for x in J["dados"]["itens"] if x["tema"] != "programas" and (en or "br" in x["areas"])]
    l = [("Jobs", len(vg), "Jobs, fellowships and PhDs, with the original advert.", "jobs.html"), ("Funding calls", len(editais(ln)), "Money for restoration, research and environmental projects.", "#editais"),
         ("Events", len(eventos()), "Conferences and meetings, with abstract deadlines.", "events.html"), ("Free courses", len(J["cursos"]["cursos"]), "Free schools and platforms in the field.", "#cursos"),
         ("Tools", len(J["ferramentas"]["ferramentas"]), "Software, plugins and apps, and where to start.", "tools.html"), ("What’s new", len(J["tendencias"]["tendencias"]), "Satellites, AI, data and rules: what came out and what it changes.", "trends.html"),
         ("Open data", len(dados), "Where to download boundaries, imagery, terrain, water and soil.", "#dados")] if en else [
         ("Concursos", abertos, "Cargos públicos para geógrafo, analista ambiental, engenheiro e técnico.", "concursos.html"), ("Vagas", len(vg), "Emprego e bolsa no Brasil. Tem lista de fora também.", "vagas.html"),
         ("Editais", len(editais(ln)), "Dinheiro para restauração, pesquisa e projeto ambiental.", "#editais"), ("Eventos", len(eventos()), "Congressos e encontros, com prazo de trabalho.", "eventos.html"),
         ("Cursos grátis", len(cursos()), "Curso por curso, com certificado e filtro por profissão.", "cursos.html"), ("Ferramentas", len(J["ferramentas"]["ferramentas"]), "Programas, plugins e aplicativos, e por onde começar.", "ferramentas.html"),
         ("Tendências", len(J["tendencias"]["tendencias"]), "Satélite, IA, dados e regras: o que saiu e o que muda.", "tendencias.html"), ("Dados abertos", len(dados), "Onde baixar limite, imagem, relevo, água e solo.", "#dados")]
    return "".join(f'<li><a href="{u}"><span class="nome">{e(n)}</span><span class="qt">{q}</span><span class="desc">{e(d)}</span></a></li>' for n, q, d, u in l)


def html_novas(ln):
    T = J["tendencias"]["tendencias"]
    tres = sorted((sorted(T, key=lambda x: not x.get("destaque")))[:3], key=lambda x: x["data"], reverse=True)
    pag = "trends.html" if ln == "en" else "tendencias.html"
    return "".join(f'<li><a href="{pag}#{e(x["id"])}">{e(c(x, "titulo", ln))}</a>{p(c(x, "muda", ln) or c(x, "o_que", ln), "")}<small>{data(x["data"], ln)}, {e(c(x, "fonte", ln))}</small></li>' for x in tres).replace('<p class="">', "<p>")


def html_proximos(ln):
    l = [x for x in eventos() if x.get("inicio") and (ln == "en" or x["regiao"] == "br" or x["modo"] != "presencial")][:5]
    pag = "events.html" if ln == "en" else "eventos.html"
    return "".join(f'<li><span class="qd">{data(x["inicio"], ln, False)}</span><span class="oq"><a href="{pag}#{e(x["id"])}">{e(c(x, "nome", ln))}</a><small>{e(c(x, "local", ln))}</small></span></li>' for x in l)


def html_editais(ln):
    en = ln == "en"

    def item(x):
        prazo = (("until " if en else "até ") + data(x["prazo"], ln)) if x["prazo"] else {"continuo": "open all year" if en else "fluxo contínuo", "em_breve": "opening soon" if en else "abre em breve"}.get(x["status"], "")
        return (f'<article class="card" id="edital-{e(x["id"])}"><h3>{fora(x["link"], x["nome"])}</h3>' + p(x["quem"])
                + dl(("Deadline" if en else "Prazo", prazo), ("Amount" if en else "Valor", x["valor"]), ("Who can apply" if en else "Quem pode", x["pede"])) + "</article>")
    return "\n".join(map(item, editais(ln)))


def html_cursos(ln):
    l = [x for x in J["cursos"]["cursos"] if ln == "en" or "br" in x["areas"]]
    return "\n".join(f'<article class="card"><h3>{fora(x["link"], c(x, "nome", ln))}</h3>{p(c(x, "quem", ln))}{p(c(x, "texto", ln))}{p(c(x, "detalhe", ln))}</article>' for x in l)


def html_dados(ln):
    l = [x for x in J["dados"]["itens"] if x["tema"] != "programas" and x.get("status") != "em_breve" and (ln == "en" or "br" in x["areas"])]
    return "\n".join(f'<article class="card"><h3>{fora(x["link"], c(x, "nome", ln))}</h3>{p(c(x, "quem", ln))}{p(c(x, "texto", ln))}{p(c(x, "como", ln), "como")}</article>' for x in l)


# ---------- dados estruturados (schema.org) ----------
# Regra do Google: JobPosting só em página de UMA vaga, nunca em página de lista. Por isso vagas e concursos entram como lista simples.
QUEM = {"@type": "Organization", "@id": SITE + "#empresa", "name": "GEO HORUS", "url": SITE, "logo": "https://cdn.jsdelivr.net/gh/horusp6/geohorus-site@main/img/og.jpg",
        "founder": {"@type": "Person", "name": "Paulo Santos Neto", "jobTitle": "Geógrafo"}}


def ld_curso(x):
    return {"@type": "Course", "name": x["nome"], "url": x["link"], "inLanguage": "pt-BR", "isAccessibleForFree": True,
            "description": f'Curso grátis de {x["horas"]} horas{" com certificado" if x.get("certificado") else ""}, oferecido por {x["quem"]}.',
            "provider": {"@type": "Organization", "name": x["quem"]}}


def ld_evento(x, ln):
    online = {"@type": "VirtualLocation", "url": x["link"]}
    lugar = {"@type": "Place", "name": c(x, "local", ln), "address": ", ".join(filter(None, [c(x, "local", ln), c(x, "pais", ln)]))}
    modo = {"online": ("OnlineEventAttendanceMode", online), "hibrido": ("MixedEventAttendanceMode", [lugar, online])}.get(x["modo"], ("OfflineEventAttendanceMode", lugar))
    ev = {"@type": "Event", "name": c(x, "nome", ln), "url": x["link"], "startDate": x["inicio"], "endDate": x.get("fim") or x["inicio"], "description": c(x, "o_que", ln),
          "eventAttendanceMode": "https://schema.org/" + modo[0], "location": modo[1]}
    if x.get("organiza"):
        ev["organizer"] = {"@type": "Organization", "name": c(x, "organiza", ln)}
    return ev


def simples(l, nome, link="link"):
    return [{"name": nome(x), "url": x[link]} for x in l if x.get(link)]


def ld(arq, ln, titulo, desc, atual, itens):
    url = SITE + "radar/" + ("" if arq == "index.html" else arq)
    pag = {"@type": "CollectionPage", "@id": url, "url": url, "name": titulo, "description": desc, "inLanguage": "en" if ln == "en" else "pt-BR", "publisher": {"@id": QUEM["@id"]},
           "isPartOf": {"@type": "WebSite", "name": "GEO HORUS", "url": SITE}}
    if atual:
        pag["dateModified"] = atual
    if itens:
        pag["mainEntity"] = {"@type": "ItemList", "numberOfItems": len(itens),
                             "itemListElement": [{"@type": "ListItem", "position": i, **({"item": x} if "@type" in x else x)} for i, x in enumerate(itens, 1)]}
    trilha = [("GEO HORUS", SITE), ("Radar", SITE + ("radar/en.html" if ln == "en" else "radar/"))] + ([] if arq in ("index.html", "en.html") else [(titulo, url)])
    grafo = [QUEM, pag, {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i, "name": n, "item": u} for i, (n, u) in enumerate(trilha, 1)]}]
    txt = json.dumps({"@context": "https://schema.org", "@graph": grafo}, ensure_ascii=False, separators=(",", ":"))
    return '<script type="application/ld+json">' + txt.replace("<", "\\u003c") + "</script>"


def nomes(ln):
    return lambda x: c(x, "titulo", ln) or c(x, "nome", ln)


def com_quem(ln):
    return lambda x: f'{c(x, "titulo", ln)}, {c(x, "empregador", ln) or x.get("orgao", "")}'


inicio = {"secoes": html_secoes, "novas": html_novas, "proximos": html_proximos, "editais": html_editais, "cursos": html_cursos, "dados": html_dados}
atual = lambda *n: max(J[x].get("atualizado") or "" for x in n)
TUDO = atual("concursos", "vagas", "eventos", "ferramentas", "tendencias", "cursos-lista", "editais", "internacional", "dados")
PAGINAS = {  # arquivo: (idioma, {trecho: função}, data da lista, itens dos dados estruturados)
    "concursos.html": ("pt", {"lista": html_concursos}, atual("concursos", "vagas"), lambda: simples(concursos(), com_quem("pt"))),
    "vagas.html": ("pt", {"lista": html_vagas}, atual("vagas"), lambda: simples(vagas(), com_quem("pt"))),
    "jobs.html": ("en", {"lista": html_vagas}, atual("vagas"), lambda: simples(vagas(), com_quem("en"))),
    "eventos.html": ("pt", {"lista": html_eventos}, atual("eventos"), lambda: [ld_evento(x, "pt") for x in eventos() if x.get("inicio")]),
    "events.html": ("en", {"lista": html_eventos}, atual("eventos"), lambda: [ld_evento(x, "en") for x in eventos() if x.get("inicio")]),
    "ferramentas.html": ("pt", {"lista": html_ferramentas}, atual("ferramentas"), lambda: simples(J["ferramentas"]["ferramentas"], nomes("pt"))),
    "tools.html": ("en", {"lista": html_ferramentas}, atual("ferramentas"), lambda: simples(J["ferramentas"]["ferramentas"], nomes("en"))),
    "tendencias.html": ("pt", {"lista": html_tendencias}, atual("tendencias"), lambda: simples(J["tendencias"]["tendencias"], nomes("pt"))),
    "trends.html": ("en", {"lista": html_tendencias}, atual("tendencias"), lambda: simples(J["tendencias"]["tendencias"], nomes("en"))),
    "cursos.html": ("pt", {"lista": html_cursos_lista}, atual("cursos-lista"), lambda: [ld_curso(x) for x in cursos()]),
    "index.html": ("pt", inicio, TUDO, lambda: []),
    "en.html": ("en", inicio, TUDO, lambda: []),
}


def trocar(s, ini, fim, novo, arq):
    i = s.find(ini)
    f = s.find(fim, i)
    if i < 0 or f < 0:
        raise SystemExit(f"{arq}: não achei {ini} ... {fim}")
    return s[:i + len(ini)] + novo + s[f:]


def gravar(arq, novo):
    antigo = arq.read_text(encoding="utf-8") if arq.exists() else ""
    if antigo != novo:
        arq.write_text(novo, encoding="utf-8")
        print("mudou:", arq.relative_to(RAIZ))


def sitemap():
    ed = J["editais"].get("atualizado")
    l = [("", None), ("curso-car", None), ("mapa-editais/", ed), ("mapa-editais/en.html", ed), ("mapa-editais/europa.html", atual("internacional"))]
    l += [("mapa-editais/" + f.name, ed) for f in sorted((RAIZ / "mapa-editais").glob("??.html")) if f.name != "en.html"]
    l += [("radar/" + ("" if a == "index.html" else a), d) for a, (_, _, d, _) in PAGINAS.items()]
    # página nova que o Google pode ler entra AQUI: o robô regrava o sitemap.xml inteiro e apaga o que for posto só nele
    l += [("radar/boletim.html", None), ("radar/newsletter.html", None), ("leis-ambientais/", None), ("privacidade/", None), ("termos/", None)]
    corpo = "\n".join(f"<url><loc>{SITE}{u}</loc>{f'<lastmod>{d}</lastmod>' if d else ''}</url>" for u, d in l)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{corpo}\n</urlset>\n'


if __name__ == "__main__":
    for arq, (ln, trechos, quando_mudou, itens) in PAGINAS.items():
        s = (R / arq).read_text(encoding="utf-8")
        for nome, f in trechos.items():
            s = trocar(s, f"<!--LISTA:{nome}-->", "<!--/LISTA-->", "\n" + f(ln) + "\n", arq)
        titulo = html.unescape(re.search(r'og:title" content="([^"]*)', s).group(1))
        desc = html.unescape(re.search(r'name="description" content="([^"]*)', s).group(1))
        s = trocar(s, "<!--DADOS-->", "<!--/DADOS-->", ld(arq, ln, titulo, desc, quando_mudou, itens()), arq)
        gravar(R / arq, s)
    gravar(RAIZ / "sitemap.xml", sitemap())
    print("ok: listas gravadas em", len(PAGINAS), "páginas")
