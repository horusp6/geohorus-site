#!/usr/bin/env python3
"""
Radar GEO HORUS: confere se os links das listas do Radar e do mapa de editais ainda abrem.

Só LÊ: não muda nenhum arquivo. O resultado separa três casos, porque muito site de governo recusa
acesso de fora do Brasil ou de servidor, e isso NÃO quer dizer que o link quebrou:
  quebrado  = o site respondeu que a página não existe (404 ou 410)
  conferir  = não deu para saber daqui (403, 5xx, tempo esgotado...); abrir num navegador comum antes de mexer
  mudou     = abriu, mas o endereço foi parar na página inicial do site (costuma ser página apagada)

Uso:  python3 -I radar/scripts/conferir_links.py                 (todas as listas)
      python3 -I radar/scripts/conferir_links.py dados cursos     (só estas)
      python3 -I radar/scripts/conferir_links.py --json saida.json
"""
import argparse
import concurrent.futures as cf
import json
import re
import socket
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
LISTAS = {
    "concursos": "radar/concursos.json",
    "cursos": "radar/cursos.json",
    "cursos-lista": "radar/cursos-lista.json",
    "dados": "radar/dados.json",
    "eventos": "radar/eventos.json",
    "ferramentas": "radar/ferramentas.json",
    "internacional": "radar/internacional.json",
    "novidades": "radar/novidades.json",
    "tendencias": "radar/tendencias.json",
    "vagas": "radar/vagas.json",
    "editais": "mapa-editais/editais.json",
}
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
TEMPO_MAX = 25
POR_SITE = 2  # no máximo 2 pedidos ao mesmo tempo por site, para não pesar em ninguém


def endereco_seguro(url):
    """troca acento e espaço por %XX, sem mexer no que já está codificado."""
    p = urllib.parse.urlsplit(url)
    return urllib.parse.urlunsplit((
        p.scheme, p.netloc.encode("idna").decode("ascii") if not p.netloc.isascii() else p.netloc,
        urllib.parse.quote(p.path, safe="/%:@!$&'()*+,;=~-._"),
        urllib.parse.quote(p.query, safe="=&%/:@!$'()*+,;?~-._"), ""))


def links_do_arquivo(caminho):
    """todos os http(s) do JSON, com um nome que ajude a achar o item."""
    achados = []

    def andar(o, nome):
        if isinstance(o, dict):
            nome = o.get("id") or o.get("titulo") or o.get("nome") or nome
            for v in o.values():
                andar(v, nome)
        elif isinstance(o, list):
            for v in o:
                andar(v, nome)
        elif isinstance(o, str) and re.match(r"https?://\S+$", o):
            achados.append((str(nome)[:80], o))

    andar(json.loads(caminho.read_text(encoding="utf-8")), "")
    return achados


def eh_inicio(url):
    return urllib.parse.urlsplit(url).path.strip("/") in ("", "home", "index.html", "index.php", "pt-br")


def conferir(url):
    m = re.fullmatch(r"https://www\.youtube\.com/watch\?v=([A-Za-z0-9_-]{6,20})", url)
    alvo = ("https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(url, safe="")) if m else endereco_seguro(url)
    ultimo = ("conferir", "sem resposta")
    for tentativa in range(2):
        try:
            req = urllib.request.Request(alvo, headers={"User-Agent": UA, "Accept": "text/html,application/xhtml+xml,*/*;q=0.8", "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.7"})
            with urllib.request.urlopen(req, timeout=TEMPO_MAX) as r:
                r.read(2048)
                fim = r.geturl()
            if not m and eh_inicio(fim) and not eh_inicio(alvo):
                return "mudou", "foi para " + fim
            return "ok", ""
        except urllib.error.HTTPError as e:
            if e.code in (404, 410):
                return "quebrado", f"HTTP {e.code}"
            ultimo = ("conferir", f"HTTP {e.code}")
            if e.code in (401, 403):  # insistir não adianta
                return ultimo
        except (urllib.error.URLError, socket.timeout, OSError, ValueError) as e:
            ultimo = ("conferir", str(getattr(e, "reason", e))[:80] or type(e).__name__)
        except Exception as e:  # resposta malformada (http.client): também só pede conferência
            ultimo = ("conferir", type(e).__name__)
        time.sleep(2)
    return ultimo


def conferir_site(urls):
    """links do mesmo site, em fila curta."""
    with cf.ThreadPoolExecutor(POR_SITE) as ex:
        return dict(zip(urls, ex.map(conferir, urls)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("listas", nargs="*", help="quais listas conferir (padrão: todas): " + ", ".join(LISTAS))
    ap.add_argument("--json", help="grava o resultado completo neste arquivo")
    args = ap.parse_args()
    escolhidas = args.listas or list(LISTAS)
    for n in escolhidas:
        if n not in LISTAS:
            ap.error("lista desconhecida: " + n)

    onde = {}
    for n in escolhidas:
        for nome, url in links_do_arquivo(RAIZ / LISTAS[n]):
            onde.setdefault(url, []).append((n, nome))
    por_site = {}
    for url in onde:
        por_site.setdefault(urllib.parse.urlsplit(url).netloc, []).append(url)

    res = {}
    with cf.ThreadPoolExecutor(16) as ex:
        for parte in ex.map(conferir_site, por_site.values()):
            res.update(parte)

    conta = {}
    for url, (estado, motivo) in sorted(res.items(), key=lambda x: (x[1][0], x[0])):
        conta[estado] = conta.get(estado, 0) + 1
        if estado != "ok":
            print(f"{estado:9} {motivo:45} {', '.join(f'{a}:{b}' for a, b in onde[url])}\n          {url}")
    print(f"\n{len(res)} links: " + ", ".join(f"{v} {k}" for k, v in sorted(conta.items())))
    if args.json:
        Path(args.json).write_text(json.dumps(
            [{"link": u, "estado": e, "motivo": m, "onde": [list(x) for x in onde[u]]} for u, (e, m) in res.items()],
            ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
