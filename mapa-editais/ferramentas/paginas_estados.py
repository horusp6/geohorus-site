#!/usr/bin/env python3
"""Páginas por estado do mapa de editais: mapa-editais/al.html, pe.html ... (27).

Cada página é o próprio mapa (mesmo index.html), com:
  - título, descrição e prévia de link próprios (WhatsApp, LinkedIn e Google leem isso sem rodar JavaScript);
  - a lista dos editais abertos no estado escrita no HTML (para o Google achar);
  - window.GH_PAGE = {uf}, que faz o mapa abrir já no estado e perguntar só "quem vai pedir?".

Os números da prévia mudam com o editais.json e com o dia (edital vencido sai). Por isso o robô diário roda este
script e grava as páginas quando algo muda. Usa só a biblioteca padrão do Python.

  python3 -I mapa-editais/ferramentas/paginas_estados.py            # gera as 27 páginas e o bloco de links do index.html
  python3 -I mapa-editais/ferramentas/paginas_estados.py --imagens  # também refaz as imagens de prévia (precisa de Pillow)
"""
import datetime as dt
import html
import json
import re
import sys
import unicodedata
from pathlib import Path

PASTA = Path(__file__).resolve().parent.parent  # mapa-editais/
RAIZ = PASTA.parent
SITE = 'https://geohorus.com/mapa-editais/'
IMG = 'https://cdn.jsdelivr.net/gh/horusp6/geohorus-site@main/img/estados/{uf}.jpg'
TIPOS = ['restauracao', 'cultura', 'social', 'renda', 'cidade']
INI, FIM = '<!--ESTADOS-->', '<!--/ESTADOS-->'
# artigo de cada estado: "no Pará", "na Bahia", "em Alagoas"
NO = set('AC AP AM CE DF ES MA PA PR PI RJ RN RS TO'.split())
NA = {'BA', 'PB'}


def em(uf, nome):
    return ('no ' if uf in NO else 'na ' if uf in NA else 'em ') + nome


def norm(s):
    s = unicodedata.normalize('NFD', str(s))
    s = re.sub(r'[\u0300-\u036f]', '', s).lower()
    s = re.sub(r'[^a-z ]', '', s)
    return re.sub(r'(.)\1', r'\1', s)


def carregar():
    E = json.loads((PASTA / 'editais.json').read_text(encoding='utf-8'))
    B = json.loads((PASTA / 'base.json').read_text(encoding='utf-8'))
    return E, B


def hoje_brasilia():
    return (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=3)).date().isoformat()


class Regras:
    """Mesma regra do app (okLista): estado, quem vai pedir, todos os tipos."""

    def __init__(self, E, B, hoje):
        # a lista do estado leva também os prêmios e chamadas nacionais marcados "mapa": false (sem lugar no mapa),
        # igual ao app (EDL)
        self.ED = [e for e in E['editais'] if not (e['status'] == 'aberto' and e.get('prazo') and e['prazo'] < hoje)]
        self.LIST = {k: {u + '|' + norm(m) for u, ms in by.items() for m in ms} for k, by in (E.get('listas') or {}).items()}
        self.BIOUF = {}
        for r in B['rows']:
            if r[7]:
                self.BIOUF.setdefault(r[1], set()).add(r[7])

    def serve_uf(self, e, uf):
        o = e.get('onde') or {}
        if o.get('ufs'):
            return uf in o['ufs']
        if o.get('so_lista'):
            return True
        if o.get('municipios_csv'):
            return any(k.startswith(uf + '|') for k in self.LIST.get(o['municipios_csv'], ()))
        if o.get('biomas'):
            return any(b in self.BIOUF.get(uf, ()) for b in o['biomas'])
        return True

    def lista(self, uf, quem=''):
        L = [e for e in self.ED if (not quem or not e.get('publico') or quem in e['publico']) and self.serve_uf(e, uf)]
        return [e for e in L if e['status'] in ('aberto', 'continuo')]

    @staticmethod
    def dinheiro(L):
        return [e for e in L if e.get('modo') not in ('credito', 'certificado')]


def plural(n, um, varios):
    return f'{n} {um if n == 1 else varios}'


def dbr(iso):
    return '/'.join(reversed(iso.split('-'))) if iso else ''


def textos(R, uf, nome, atual):
    org = len(R.dinheiro(R.lista(uf, 'org')))
    com = len(R.dinheiro(R.lista(uf, 'com')))
    pref = len(R.dinheiro(R.lista(uf, 'pref')))
    prod = len(R.dinheiro(R.lista(uf, 'prod')))
    if org:
        titulo = f'{nome}: {plural(org, "edital aberto", "editais abertos")} para associação'
    else:
        titulo = f'{nome}: editais abertos para associações, comunidades e prefeituras'
    outros = []
    if com:
        outros.append(f'{com} para grupo comunitário')
    if pref:
        outros.append(f'{pref} para prefeitura')
    if prod:
        outros.append(f'{prod} para produtor rural')
    desc = (('Também ' + ', '.join(outros[:-1]) + (' e ' if len(outros) > 1 else '') + outros[-1] + '. ') if outros else '') + \
        f'Só dinheiro que não se devolve; empréstimo aparece separado. Valores, prazos e links oficiais, conferidos em {dbr(atual)}. Grátis e sem cadastro.'
    return titulo, desc, org


def bloco_estado(R, uf, nome, atual, ufs):
    L = sorted(R.lista(uf), key=lambda e: ({'aberto': 0, 'continuo': 1}[e['status']], e.get('prazo') or '9'))
    din = R.dinheiro(L)
    cred = [e for e in L if e.get('modo') == 'credito']
    cert = [e for e in L if e.get('modo') == 'certificado']
    esc = lambda s: html.escape(str(s), quote=True)

    def li(e):
        prazo = 'fluxo contínuo' if e['status'] == 'continuo' else ('até ' + dbr(e['prazo']) if e.get('prazo') else 'ver edital')
        return f'<li><a href="{esc(e["link"])}" target="_blank" rel="noopener">{esc(e["curto"])}</a>: {esc(prazo)}. {esc(e["valor"])}</li>'

    h = [f'<details class="seo pad"><summary><h2 id="seo-t">Editais abertos {esc(em(uf, nome))}: a lista</h2></summary>',
         f'<p>{plural(len(din), "fonte de dinheiro aberta", "fontes de dinheiro abertas")} para quem tem projeto {esc(em(uf, nome))}, conferidas em {dbr(atual)}. Toque em “Quem vai pedir?” para ver só as suas.</p>']
    if din:
        h.append('<ul>' + ''.join(li(e) for e in din) + '</ul>')
    if cred:
        h.append('<p><b>Empréstimo</b> (precisa pagar de volta):</p><ul>' + ''.join(li(e) for e in cred) + '</ul>')
    if cert:
        h.append('<p><b>Certificado</b> (não é dinheiro):</p><ul>' + ''.join(li(e) for e in cert) + '</ul>')
    return '\n'.join(h)


def nav_estados(ufs, B, atual_uf=''):
    itens = []
    for u in ufs:
        nome = B['ufs'][u]['nome']
        if u == atual_uf:
            itens.append(f'<b>{html.escape(nome)}</b>')
        else:
            itens.append(f'<a href="{u.lower()}.html">{html.escape(nome)}</a>')
    nav = '<nav class="ests" aria-label="Editais por estado">' + ' · '.join(itens) + '</nav>'
    if atual_uf:  # fecha o <details> aberto em bloco_estado
        return '<h3 class="group-label">Editais por estado</h3>' + nav + '</details>'
    return '<details class="seo pad"><summary>Editais por estado</summary>' + nav + '</details>'


def trocar_meta(h, prop, valor, attr='property'):
    pad = re.compile(r'(<meta ' + attr + r'="' + re.escape(prop) + r'" content=")[^"]*(")')
    h2, n = pad.subn(lambda m: m.group(1) + html.escape(valor, quote=True) + m.group(2), h, count=1)
    if n != 1:
        raise SystemExit(f'não achei a meta {prop} no index.html')
    return h2


def gerar_paginas():
    E, B = carregar()
    hoje = hoje_brasilia()
    R = Regras(E, B, hoje)
    atual = E.get('atualizado', '')
    ufs = sorted(B['ufs'], key=lambda u: norm(B['ufs'][u]['nome']))
    idx_path = PASTA / 'index.html'
    idx = idx_path.read_text(encoding='utf-8')
    if INI not in idx:
        raise SystemExit('o index.html precisa ter <!--ESTADOS--><!--/ESTADOS--> antes do bloco de contato')
    # index.html: só a lista de links dos estados
    novo_idx = re.sub(re.escape(INI) + '.*?' + re.escape(FIM), lambda m: INI + nav_estados(ufs, B) + FIM, idx, flags=re.S)
    mudou = []
    if novo_idx != idx:
        idx_path.write_text(novo_idx, encoding='utf-8')
        mudou.append('index.html')
    base = novo_idx
    for uf in ufs:
        nome = B['ufs'][uf]['nome']
        url = SITE + uf.lower() + '.html'
        titulo, desc, org = textos(R, uf, nome, atual)
        h = base
        h = h.replace('<link rel="canonical" href="https://geohorus.com/mapa-editais/">', f'<link rel="canonical" href="{url}">', 1)
        h = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">', '', h)  # o par pt/en é só da página principal
        h = trocar_meta(h, 'og:title', titulo)
        h = trocar_meta(h, 'og:description', desc)
        h = trocar_meta(h, 'og:url', url)
        h = trocar_meta(h, 'og:image', IMG.format(uf=uf.lower()))
        h = trocar_meta(h, 'og:image:alt', f'Mapa com as comunidades e o título: dinheiro aberto para quem tem projeto {em(uf, nome)}')
        h = trocar_meta(h, 'description', f'{titulo}. {desc}', attr='name')
        h = re.sub(r'<title>[^<]*</title>', lambda m: f'<title>{html.escape(titulo)} · Mapa de editais GEO HORUS</title>', h, count=1)
        ld = {
            '@context': 'https://schema.org', '@type': 'WebPage', 'name': titulo, 'description': desc, 'url': url,
            'inLanguage': 'pt-BR', 'dateModified': atual,
            'about': {'@type': 'State', 'name': nome, 'containedInPlace': {'@type': 'Country', 'name': 'Brasil'}},
            'isPartOf': {'@type': 'WebSite', 'name': 'GEO HORUS', 'url': 'https://geohorus.com/'},
        }
        h = h.replace('</head>', '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace('</', '<\\/') + '</script>\n</head>', 1)
        h = re.sub(re.escape(INI) + '.*?' + re.escape(FIM),
                   lambda m: INI + bloco_estado(R, uf, nome, atual, ufs) + nav_estados(ufs, B, uf) + FIM, h, flags=re.S)
        h = h.replace('<script src="app-', f'<script>window.GH_PAGE={{uf:"{uf}"}}</script>\n<script src="app-', 1)
        p = PASTA / (uf.lower() + '.html')
        antigo = p.read_text(encoding='utf-8') if p.exists() else ''
        if antigo != h:
            p.write_text(h, encoding='utf-8')
            mudou.append(p.name)
    print('páginas que mudaram:', ', '.join(mudou) or 'nenhuma')
    # a versão em inglês sai do mesmo index.html (python -I não põe a pasta do script no caminho: carrega pelo arquivo)
    import importlib.util
    spec = importlib.util.spec_from_file_location('pagina_en', Path(__file__).resolve().parent / 'pagina_en.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.gerar()
    return ufs, B


def gerar_imagens(ufs, B):
    from PIL import Image, ImageDraw, ImageFont  # só aqui: o robô diário não precisa

    def fonte(nome, tam):
        for p in [f'/usr/share/fonts/opentype/inter/{nome}.otf', f'/usr/share/fonts/truetype/dejavu/DejaVuSans{"-Bold" if "Bold" in nome else ""}.ttf']:
            try:
                return ImageFont.truetype(p, tam)
            except OSError:
                pass
        return ImageFont.load_default()

    W, H, S = 1200, 630, 2
    cor = {'fundo': (217, 231, 234), 'ink': (11, 52, 57), 'muted': (83, 108, 107), 'terra': (238, 241, 236),
           'ufout': (205, 214, 210), 'linha': (36, 65, 63), 'A': (79, 109, 154), 'Q': (178, 58, 43), 'T': (19, 131, 106), 'I': (201, 128, 0)}
    feats = {f['properties']['abbrev_state']: f['geometry'] for f in B['states']['features']}
    rows = B['rows']
    saida = RAIZ / 'img' / 'estados'
    saida.mkdir(parents=True, exist_ok=True)

    def aneis(g):
        if g['type'] == 'Polygon':
            return [g['coordinates'][0]]
        return [p[0] for p in g['coordinates']]

    for uf in ufs:
        nome = B['ufs'][uf]['nome']
        im = Image.new('RGB', (W * S, H * S), cor['fundo'])
        d = ImageDraw.Draw(im)
        w0, s0, e0, n0 = B['ufs'][uf]['bbox']
        # área do mapa: metade direita, com margem
        bx0, by0, bx1, by1 = 600 * S, 40 * S, 1160 * S, 590 * S
        import math
        lat0 = math.cos(math.radians((s0 + n0) / 2))
        gw, gh = (e0 - w0) * lat0, (n0 - s0)
        esc = min((bx1 - bx0) / gw, (by1 - by0) / gh) * 0.92
        ox = bx0 + ((bx1 - bx0) - gw * esc) / 2
        oy = by0 + ((by1 - by0) - gh * esc) / 2
        P = lambda lon, lat: (ox + (lon - w0) * lat0 * esc, oy + (n0 - lat) * esc)
        for u2, g in feats.items():  # vizinhos claros
            for a in aneis(g):
                pts = [P(x, y) for x, y in a]
                d.polygon(pts, fill=cor['ufout'] if u2 != uf else cor['terra'], outline=cor['linha'] if u2 == uf else (150, 165, 162))
        for a in aneis(feats[uf]):
            d.line([P(x, y) for x, y in a] + [P(*a[0])], fill=cor['linha'], width=3 * S)
        rr = 3 * S if sum(1 for r in rows if r[1] == uf) < 800 else 2 * S
        for r in rows:
            if r[1] != uf or r[10] is None:
                continue
            x, y = P(r[9], r[10])
            d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=cor.get(r[0], cor['A']))
        # texto à esquerda
        d.rectangle([0, 0, 580 * S, H * S], fill=cor['fundo'])
        f_ey, f_h, f_b, f_u = fonte('Inter-Bold', 15 * S), fonte('Inter-Bold', 52 * S), fonte('Inter-Medium', 24 * S), fonte('Inter-SemiBold', 20 * S)
        d.text((36 * S, 38 * S), f'{nome.upper()} · EDITAIS ABERTOS', font=f_ey, fill=cor['muted'])
        y = 72 * S
        for linha in quebrar(d, f'Dinheiro aberto para quem tem projeto {em(uf, nome)}', f_h, 520 * S):
            d.text((36 * S, y), linha, font=f_h, fill=cor['ink'])
            y += 60 * S
        y += 12 * S
        for linha in quebrar(d, 'Associação, grupo comunitário, prefeitura ou produtor rural: veja quais editais servem para você, com valor, prazo e link oficial.', f_b, 520 * S):
            d.text((36 * S, y), linha, font=f_b, fill=cor['ink'])
            y += 32 * S
        y += 18 * S
        url = f'geohorus.com/mapa-editais/{uf.lower()}.html'
        tw = d.textlength(url, font=f_u)
        d.rounded_rectangle([36 * S, y, 36 * S + tw + 32 * S, y + 46 * S], radius=8 * S, fill=cor['ink'])
        d.text((52 * S, y + 11 * S), url, font=f_u, fill=(255, 255, 255))
        d.text((36 * S, (H - 50) * S), 'GEO HORUS · grátis e sem cadastro', font=fonte('Inter-SemiBold', 16 * S), fill=cor['muted'])
        im = im.resize((W, H), Image.LANCZOS)
        im.save(saida / f'{uf.lower()}.jpg', quality=84)
    print('imagens em', saida)


def quebrar(d, texto, fonte, largura):
    linhas, atual = [], ''
    for p in texto.split():
        t = (atual + ' ' + p).strip()
        if d.textlength(t, font=fonte) <= largura:
            atual = t
        else:
            linhas.append(atual)
            atual = p
    if atual:
        linhas.append(atual)
    return linhas


if __name__ == '__main__':
    ufs, B = gerar_paginas()
    if '--imagens' in sys.argv:
        gerar_imagens(ufs, B)
