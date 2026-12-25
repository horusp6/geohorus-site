#!/usr/bin/env python3
"""
Radar GEO HORUS: atualiza radar/novidades.json a partir da lista FECHADA de fontes em radar/fontes.json.

Regras (Paulo, 07/12/2026):
- Só lê as fontes da lista (feeds RSS/Atom oficiais e canais oficiais do YouTube). Nada de busca solta.
- Guarda só TÍTULO, DATA, FONTE e LINK (e a capa do vídeo no YouTube). Não copia texto nem vídeo de ninguém:
  o resumo do feed é usado só para decidir o tema e é descartado.
- Não usa chave, senha nem token. Só a biblioteca padrão do Python (nada para instalar).

Uso:  python3 -I radar/scripts/atualizar_radar.py            (lê e grava em radar/)
      python3 -I radar/scripts/atualizar_radar.py --pasta X   (outra pasta, para teste)
"""
import argparse
import datetime as dt
import email.utils
import html
import json
import re
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

# ---------------------------------------------------------------- limites
UA = "RadarGEOHORUS/1.0 (+https://geohorus.com/radar/)"
TEMPO_MAX = 25                 # segundos por fonte
BYTES_MAX = 3 * 1024 * 1024    # 3 MB por feed; acima disso a fonte é ignorada
DIAS_NOTICIA = 60              # notícia mais velha que isso sai da página
DIAS_VIDEO = 180
MAX_POR_FONTE = 8              # para uma fonte muito ativa não tomar a página
MAX_NOTICIAS = 60            # por região (br, eu, na, int)
MAX_VIDEOS = 30              # por região

NS = {
    "atom": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
    "media": "http://search.yahoo.com/mrss/",
    "rss1": "http://purl.org/rss/1.0/",
    "dc": "http://purl.org/dc/elements/1.1/",
}
DIAS_CANDIDATO = 45            # edital "para conferir" sai da lista depois disso
MAX_AVISOS = 3                 # no máximo 3 avisos (issues) por rodada, para nunca virar spam


# ---------------------------------------------------------------- utilidades
def normalizar(txt):
    """minúsculas e sem acento, para comparar palavras ('Restauração' -> 'restauracao')."""
    txt = unicodedata.normalize("NFKD", txt or "")
    return "".join(c for c in txt if not unicodedata.combining(c)).lower()


def limpar_texto(txt, limite=220):
    """tira tags HTML e entidades, junta espaços e corta. Saída é texto puro."""
    txt = re.sub(r"<[^>]*>", " ", txt or "")
    txt = html.unescape(txt)
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt[:limite].rstrip() + ("…" if len(txt) > limite else "")


def link_seguro(url):
    """aceita só http(s) com domínio; qualquer outra coisa (javascript:, data:) vira None."""
    try:
        p = urllib.parse.urlsplit((url or "").strip())
    except ValueError:
        return None
    if p.scheme not in ("http", "https") or not p.netloc:
        return None
    return urllib.parse.urlunsplit(p)


def ler_data(txt):
    """RSS usa 'Mon, 07 Dec 2026 10:00:00 -0300'; Atom usa ISO 8601. Devolve datetime em UTC ou None."""
    if not txt:
        return None
    txt = txt.strip()
    try:
        d = email.utils.parsedate_to_datetime(txt)
    except (TypeError, ValueError, IndexError):
        d = None
    if d is None:
        try:
            d = dt.datetime.fromisoformat(txt.replace("Z", "+00:00"))
        except ValueError:
            d = None
    if d is None:
        # alguns portais estaduais usam data brasileira: 'Qua, 16/12/2026 10:30:00' (hora de Brasília)
        m = re.search(r"(\d{1,2})/(\d{1,2})/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?", txt)
        if not m:
            return None
        try:
            d = dt.datetime(int(m.group(3)), int(m.group(2)), int(m.group(1)), int(m.group(4) or 12), int(m.group(5) or 0),
                            tzinfo=dt.timezone(dt.timedelta(hours=-3)))
        except ValueError:
            return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=dt.timezone.utc)
    return d.astimezone(dt.timezone.utc)


def baixar(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml"})
    with urllib.request.urlopen(req, timeout=TEMPO_MAX) as r:
        dados = r.read(BYTES_MAX + 1)
    if len(dados) > BYTES_MAX:
        raise ValueError("feed maior que o limite")
    # recusa DTD/entidades declaradas: um feed normal não precisa disso
    if b"<!DOCTYPE" in dados[:2000] or b"<!ENTITY" in dados:
        raise ValueError("feed com DTD/entidades, ignorado por segurança")
    return dados


def filho(el, *nomes):
    for n in nomes:
        x = el.find(n, NS)
        if x is not None:
            return x
    return None


def texto(el, *nomes):
    x = filho(el, *nomes)
    return (x.text or "") if x is not None else ""


# ---------------------------------------------------------------- leitura dos feeds
def ler_feed(dados):
    """Lê RSS 2.0 ou Atom. Devolve lista de dicts com titulo, link, data, apoio (texto só para tema), video_id."""
    raiz = ET.fromstring(dados)
    itens = []
    if raiz.tag.endswith("rss") or raiz.find("channel") is not None:
        for it in raiz.iter("item"):
            cats = " ".join((c.text or "") for c in it.findall("category"))
            itens.append({
                "titulo": texto(it, "title"),
                "link": texto(it, "link"),
                "data": ler_data(texto(it, "pubDate")),
                "apoio": texto(it, "description") + " " + cats,
            })
    elif raiz.find("rss1:item", NS) is not None:  # RSS 1.0 / RDF (ex.: notícias do Ibama no gov.br)
        for it in raiz.findall("rss1:item", NS):
            if texto(it, "dc:type").strip() in ("Image", "File", "Folder"):  # gov.br mistura fotos e arquivos com as notícias
                continue
            itens.append({
                "titulo": texto(it, "rss1:title"),
                "link": texto(it, "rss1:link") or it.get("{http://www.w3.org/1999/02/22-rdf-syntax-ns#}about", ""),
                "data": ler_data(texto(it, "dc:date")),
                "apoio": texto(it, "rss1:description") + " " + texto(it, "dc:subject"),
            })
    else:  # Atom (YouTube e outros)
        for en in raiz.findall("atom:entry", NS):
            link = ""
            for l in en.findall("atom:link", NS):
                if l.get("rel", "alternate") == "alternate":
                    link = l.get("href", "")
                    break
            desc = texto(en, "media:group/media:description", "atom:summary", "atom:content")
            itens.append({
                "titulo": texto(en, "atom:title"),
                "link": link,
                "data": ler_data(texto(en, "atom:published", "atom:updated")),
                "apoio": desc,
                "video_id": texto(en, "yt:videoId"),
            })
    return itens


def achar_temas(txt, temas, minimo=1):
    """temas citados no texto pelo menos 'minimo' vezes, somando todas as palavras do tema."""
    t = normalizar(txt)
    achados = []
    for chave, cfg in temas.items():
        n = sum(len(re.findall(r"(?<![a-z0-9])" + re.escape(termo) + r"(?![a-z0-9])", t)) for termo in cfg["termos"])
        if n >= minimo:
            achados.append(chave)
    return achados


def titulo_excluido(titulo, excluir):
    t = normalizar(titulo)
    return any(x in t for x in excluir)


def video_removido(video_id):
    """True só quando o YouTube diz que o vídeo não existe mais (404). Na dúvida (erro, bloqueio), fica."""
    url = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote("https://www.youtube.com/watch?v=" + video_id, safe="")
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=TEMPO_MAX):
            return False
    except urllib.error.HTTPError as e:
        return e.code == 404
    except Exception:
        return False


def eh_regiao(txt, regiao):
    t = normalizar(txt)
    return any(re.search(r"(?<![a-z])" + re.escape(r) + r"(?![a-z])", t) for r in regiao)


# ---------------------------------------------------------------- principal
def processar(fontes, cfg, tipo, agora, ocultar, relatorio):
    dias = DIAS_NOTICIA if tipo == "noticia" else DIAS_VIDEO
    limite_data = agora - dt.timedelta(days=dias)
    saida = []
    excluir = [normalizar(x) for x in cfg.get("excluir_titulo", [])]
    for f in fontes:
        url = f["url"] if tipo == "noticia" else "https://www.youtube.com/feeds/videos.xml?channel_id=" + urllib.parse.quote(f["canal"])
        try:
            brutos = ler_feed(baixar(url))
        except Exception as e:  # uma fonte fora do ar não derruba as outras
            relatorio["erro"].append({"fonte": f["id"], "motivo": type(e).__name__ + ": " + str(e)[:120]})
            continue
        n = 0
        for b in brutos:
            titulo = limpar_texto(b["titulo"], 200)
            link = link_seguro(b["link"])
            if not titulo or not link or link in ocultar or b["data"] is None or b["data"] < limite_data:
                continue
            # tema: vale o que está no TÍTULO; o resumo só decide se entra e completa quando o título não diz nada
            temas_tit = achar_temas(titulo, cfg["temas"])
            # fonte de fora tem resumo longo: uma palavra solta (ex.: "wetlands" numa foto de garça) não basta, precisa aparecer 2 vezes
            minimo = 1 if f.get("area", "br") == "br" else 2
            temas_tudo = temas_tit or achar_temas(titulo + " " + b["apoio"], cfg["temas"], minimo)
            if f.get("filtrar", True) and not temas_tudo:
                continue
            # fonte muito ampla (ex.: canal geral da NASA ou da ESA): só entra se o TÍTULO for do tema
            if f.get("filtrar") == "titulo" and not temas_tit:
                continue
            # portal de governo (secretaria, FAP): só entra edital/chamada no TÍTULO
            if f.get("filtrar") == "editais" and "editais" not in temas_tit:
                continue
            # concurso público, licitação etc. não são financiamento: ficam de fora em qualquer fonte
            if titulo_excluido(titulo, excluir):
                continue
            temas = temas_tit or temas_tudo[:2]
            apoio_norm = normalizar(b["apoio"])
            item = {
                "titulo": titulo,
                "link": link,
                "data": b["data"].strftime("%Y-%m-%d"),
                "fonte": f["id"],
                "fonte_nome": f["nome"],
                "temas": temas,
                # Nordeste/AL: no título, ou Alagoas citada no resumo
                "regiao": bool(f.get("nordeste")) or eh_regiao(titulo, cfg["regiao"]) or "alagoas" in apoio_norm,
                # "chamada" = edital/prêmio/chamada no TÍTULO: vai para o quadro "não conferidas" da aba Editais
                "chamada": "editais" in temas_tit,
                # região do público no Radar: br (padrão), eu, na ou int (Europa e América do Norte)
                "area": f.get("area", "br"),
            }
            vid = (b.get("video_id") or "").strip()
            if tipo == "video":
                if not re.fullmatch(r"[A-Za-z0-9_-]{6,20}", vid):
                    continue
                item["video_id"] = vid
                item["link"] = "https://www.youtube.com/watch?v=" + vid
            saida.append(item)
            n += 1
            if n >= MAX_POR_FONTE:
                break
        relatorio["ok"].append({"fonte": f["id"], "itens": n})
    return saida


def juntar(novos, antigos, dias, agora, ocultar, maximo, excluir=()):
    """mantém itens antigos ainda dentro do prazo (o feed só mostra os últimos), sem repetir link."""
    limite = (agora - dt.timedelta(days=dias)).strftime("%Y-%m-%d")
    por_link = {}
    for it in antigos + novos:  # novos por último: atualizam título/tema
        if it.get("link") in ocultar or it.get("data", "") < limite or titulo_excluido(it.get("titulo", ""), excluir):
            continue
        por_link[it["link"]] = it
    # o limite vale por região, para as fontes de fora não empurrarem as do Brasil para fora da página
    por_area = {}
    for it in sorted(por_link.values(), key=lambda x: (x["data"], x["titulo"]), reverse=True):
        por_area.setdefault(it.get("area", "br"), []).append(it)
    lista = [it for grupo in por_area.values() for it in grupo[:maximo]]
    return sorted(lista, key=lambda x: (x["data"], x["titulo"]), reverse=True)


def editais_para_conferir(noticias, antigos, editais, agora, excluir=()):
    """Chamadas do Brasil que apareceram nas fontes e ainda NÃO estão no editais.json do mapa.
    Só sugere: nada entra no mapa sem a conferência de uma pessoa na fonte oficial."""
    conhecidos_links = {e.get("link", "") for e in editais}
    nomes = [normalizar(e.get("curto", "")).split(" (")[0].strip() for e in editais]
    nomes = [n for n in nomes if len(n) >= 6]
    limite = (agora - dt.timedelta(days=DIAS_CANDIDATO)).strftime("%Y-%m-%d")
    hoje = agora.strftime("%Y-%m-%d")
    recente = (agora - dt.timedelta(days=7)).strftime("%Y-%m-%d")
    vistos = {c["link"]: c for c in antigos if c.get("visto_em", "") >= limite and not titulo_excluido(c["titulo"], excluir)}
    novos = []
    for n in noticias:
        if not n.get("chamada") or n.get("area", "br") != "br" or n["link"] in conhecidos_links:
            continue
        t = normalizar(n["titulo"])
        if any(nm in t for nm in nomes):
            continue
        if n["link"] not in vistos:
            c = {"titulo": n["titulo"], "link": n["link"], "data": n["data"], "fonte_nome": n["fonte_nome"], "visto_em": hoje}
            vistos[n["link"]] = c
            if n["data"] >= recente:  # só avisa o que é recente; item velho entra na lista sem aviso
                novos.append(c)
    lista = sorted(vistos.values(), key=lambda c: (c["visto_em"], c["data"]), reverse=True)
    return lista, novos


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pasta", default=str(Path(__file__).resolve().parents[1]), help="pasta com fontes.json (padrão: radar/)")
    ap.add_argument("--novos", help="grava aqui (JSON) os editais para conferir que apareceram nesta rodada, para o aviso do GitHub")
    args = ap.parse_args()
    pasta = Path(args.pasta)

    cfg = json.loads((pasta / "fontes.json").read_text(encoding="utf-8"))
    ocultar = set(cfg.get("ocultar", []))
    excluir = [normalizar(x) for x in cfg.get("excluir_titulo", [])]
    agora = dt.datetime.now(dt.timezone.utc)
    rel = {"ok": [], "erro": []}

    noticias = processar(cfg["noticias"], cfg, "noticia", agora, ocultar, rel)
    videos = processar(cfg["videos"], cfg, "video", agora, ocultar, rel)

    arq = pasta / "novidades.json"
    antigo = json.loads(arq.read_text(encoding="utf-8")) if arq.exists() else {}

    if not rel["ok"]:
        print("Nenhuma fonte respondeu; novidades.json não foi alterado.", file=sys.stderr)
        return 1

    noticias_final = juntar(noticias, antigo.get("noticias", []), DIAS_NOTICIA, agora, ocultar, MAX_NOTICIAS, excluir)
    arq_ed = pasta.parent / "mapa-editais" / "editais.json"
    editais = json.loads(arq_ed.read_text(encoding="utf-8")).get("editais", []) if arq_ed.exists() else []
    conferir, novos_conf = editais_para_conferir(noticias_final, antigo.get("editais_para_conferir", []), editais, agora, excluir)
    if args.novos:
        Path(args.novos).write_text(json.dumps(novos_conf[:MAX_AVISOS], ensure_ascii=False), encoding="utf-8")

    videos_final = [v for v in juntar(videos, antigo.get("videos", []), DIAS_VIDEO, agora, ocultar, MAX_VIDEOS, excluir)
                    if not video_removido(v["video_id"])]

    saida = {
        "atualizado": agora.strftime("%Y-%m-%dT%H:%MZ"),
        "_aviso": "Gerado pelo robô radar/scripts/atualizar_radar.py. Não editar à mão: para tirar um item, use 'ocultar' em fontes.json.",
        "temas": {k: v["rotulo"] for k, v in cfg["temas"].items()},
        "temas_en": {k: v.get("rotulo_en", v["rotulo"]) for k, v in cfg["temas"].items()},
        "noticias": noticias_final,
        # chamadas vistas nas fontes que ainda não estão no mapa: só para a GEO HORUS conferir, nunca entram sozinhas
        "editais_para_conferir": conferir,
        "videos": videos_final,
        "fontes_ok": rel["ok"],
        "fontes_erro": rel["erro"],
    }
    arq.write_text(json.dumps(saida, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(saida['noticias'])} notícias, {len(saida['videos'])} vídeos, {len(conferir)} editais para conferir ({len(novos_conf)} novos); fontes com erro: {[e['fonte'] for e in rel['erro']]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
