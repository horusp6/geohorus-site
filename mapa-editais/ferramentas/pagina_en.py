#!/usr/bin/env python3
"""Versão em inglês do mapa de editais: mapa-editais/en.html e en-<hash>.js.

O en.html é o mesmo index.html, com lang="en", título, descrição e prévia em inglês e os textos fixos já
traduzidos no HTML (o Google lê). O en-<hash>.js traduz na hora o que o app escreve (pop-ups, listas, legendas),
com o dicionário ferramentas/en.json: "textos" (frase inteira -> tradução) e "regras" (expressão regular -> troca,
com $1, $2 como no JavaScript). Os dados dos editais (nome, valor, prazo) ficam em português, como o financiador
publicou; a página avisa isso. O alerta por e-mail fica de fora (os e-mails são em português).

  python3 -I mapa-editais/ferramentas/pagina_en.py

O paginas_estados.py chama este script no fim, então o robô diário refaz o en.html junto. Mudou o en.json?
O nome do .js muda sozinho (hash); apague o .js antigo um dia depois de publicar.
"""
import hashlib
import html
import json
import re
from html.parser import HTMLParser
from pathlib import Path

PASTA = Path(__file__).resolve().parent.parent
SITE = 'https://geohorus.com/mapa-editais/'
ATRS = ('placeholder', 'aria-label', 'title', 'alt')


def dicionario():
    D = json.loads((PASTA / 'ferramentas' / 'en.json').read_text(encoding='utf-8'))
    regras = [(re.compile(p), re.sub(r'\$(\d)', r'\\\1', r)) for p, r in D['regras']]
    return D, regras


def tradutor(D, regras):
    T = D['textos']

    def tr(s):
        k = s.strip()
        if not k:
            return s
        o = T.get(k)
        if o is None:
            o2 = k
            for p, r in regras:
                o2 = p.sub(r, o2)
            if o2 == k:
                return s
            o = o2
        return s.replace(k, o, 1)
    return tr


class Tradutor(HTMLParser):
    """Reescreve o HTML trocando só o texto visível e alguns atributos; o resto sai igual, byte a byte."""

    def __init__(self, tr):
        super().__init__(convert_charrefs=False)
        self.tr, self.out, self.pula = tr, [], 0

    def handle_starttag(self, tag, attrs):
        raw = self.get_starttag_text()
        if tag in ('script', 'style', 'textarea'):
            self.pula += 1
        else:
            for k, v in attrs:
                if k in ATRS and v and not v.startswith('data:'):
                    t = self.tr(html.unescape(v))
                    if t != html.unescape(v):
                        raw = raw.replace(f'{k}="{v}"', f'{k}="{html.escape(t, quote=True)}"', 1)
        self.out.append(raw)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag in ('script', 'style', 'textarea'):
            self.pula -= 1

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'textarea'):
            self.pula -= 1
        self.out.append(f'</{tag}>')

    def handle_data(self, d):
        if self.pula or not d.strip():
            self.out.append(d)
            return
        t = self.tr(html.unescape(d))
        self.out.append(d if t == html.unescape(d) else html.escape(t, quote=False))

    def handle_entityref(self, n): self.out.append(f'&{n};')
    def handle_charref(self, n): self.out.append(f'&#{n};')
    def handle_comment(self, d): self.out.append(f'<!--{d}-->')
    def handle_decl(self, d): self.out.append(f'<!{d}>')
    def handle_pi(self, d): self.out.append(f'<?{d}>')


JS = r"""/* Versão em inglês do mapa de editais (gerado por ferramentas/pagina_en.py a partir de ferramentas/en.json; não editar à mão) */
(function(){
const D=__DICT__;
const T=D.textos, R=D.regras.map(([p,r])=>[new RegExp(p,'g'),r]);
const MES=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const PT=/[ãõçáéíóúâêô]|\b(de|para|com|não|editais?|aberto|mapa|estado)\b/i;
const MISS=window.GH_EN_MISS=new Set();
function tr(s){const k=s.trim(); if(!k) return s; let o=T[k];
  if(o==null){o=k; for(const [re,rp] of R){re.lastIndex=0; o=o.replace(re,rp);}
    o=o.replace(/\b(\d{2})\/(\d{2})\/(\d{4})\b/g,(m,d,mm,y)=>+mm>=1&&+mm<=12?(+d)+' '+MES[mm-1]+' '+y:m);
    if(o===k){ if(PT.test(k)&&k.length>2) MISS.add(k); return s; } }
  return s.replace(k,o);}
window.GH_EN=tr;
const ATRS=['placeholder','aria-label','title','alt'];
function attrs(el){for(const a of ATRS){const v=el.getAttribute&&el.getAttribute(a); if(v){const t=tr(v); if(t!==v) el.setAttribute(a,t);}}}
const SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','NOSCRIPT']);
function walk(n){
  if(n.nodeType===3){ if(n.parentNode&&SKIP.has(n.parentNode.nodeName)) return; const t=tr(n.data); if(t!==n.data) n.data=t; return; }
  if(n.nodeType!==1||SKIP.has(n.nodeName)) return; attrs(n);
  if(n.classList&&n.classList.contains('notranslate')) return;
  for(let c=n.firstChild;c;c=c.nextSibling) walk(c);}
let busy=false;
const mo=new MutationObserver(list=>{ if(busy) return; busy=true;
  try{ for(const m of list){
    if(m.type==='childList') m.addedNodes.forEach(walk);
    else if(m.type==='characterData') walk(m.target);
    else if(m.type==='attributes') attrs(m.target); } } finally{ busy=false; mo.takeRecords(); } });
function go(){ walk(document.body); document.title=tr(document.title);
  mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATRS}); }
if(document.body) go(); else document.addEventListener('DOMContentLoaded',go);
new MutationObserver(()=>{const t=tr(document.title); if(t!==document.title) document.title=t;}).observe(document.querySelector('title')||document.head,{childList:true,subtree:true,characterData:true});
})();
"""

TITULO = 'Open funding calls for communities and cities in Brazil · GEO HORUS map'
DESC = ('Free interactive map: pick a Brazilian state and who will apply (association, community group, city government, '
        'farmer, researcher) and see the open grants, prizes and loans, with deadlines and official links. Also shows '
        'Indigenous lands, quilombos, traditional territories and land-reform settlements, and the native vegetation around them.')


def trocar_meta(h, prop, valor, attr='property'):
    pad = re.compile(r'(<meta ' + attr + r'="' + re.escape(prop) + r'" content=")[^"]*(")')
    h2, n = pad.subn(lambda m: m.group(1) + html.escape(valor, quote=True) + m.group(2), h, count=1)
    if n != 1:
        raise SystemExit(f'não achei a meta {prop} no index.html')
    return h2


def gerar():
    D, regras = dicionario()
    tr = tradutor(D, regras)
    idx = (PASTA / 'index.html').read_text(encoding='utf-8')
    js = JS.replace('__DICT__', json.dumps(D, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))
    nome_js = 'en-' + hashlib.sha256(js.encode()).hexdigest()[:8] + '.js'
    p_js = PASTA / nome_js
    if not p_js.exists():
        p_js.write_text(js, encoding='utf-8')
    h = idx.replace('<html lang="pt-BR">', '<html lang="en">', 1)
    h = h.replace('<link rel="canonical" href="https://geohorus.com/mapa-editais/">', f'<link rel="canonical" href="{SITE}en.html">', 1)
    h = h.replace('<a href="en.html" hreflang="en" lang="en" style="color:inherit">English</a>',
                  '<a href="./" hreflang="pt-BR" lang="pt-BR" style="color:inherit">Português</a>', 1)
    h = trocar_meta(h, 'og:title', TITULO)
    h = trocar_meta(h, 'og:description', DESC)
    h = trocar_meta(h, 'og:url', SITE + 'en.html')
    h = trocar_meta(h, 'og:image:alt', 'Map of Brazil with Indigenous lands, quilombos and traditional territories')
    h = trocar_meta(h, 'og:locale', 'en_US')
    h = trocar_meta(h, 'description', DESC, attr='name')
    h = re.sub(r'<title>[^<]*</title>', f'<title>{html.escape(TITULO)}</title>', h, count=1)
    # bloco dos estados: em inglês, cada estado abre a lista na própria en.html
    ini, fim = '<!--ESTADOS-->', '<!--/ESTADOS-->'
    B = json.loads((PASTA / 'base.json').read_text(encoding='utf-8'))
    ufs = sorted(B['ufs'], key=lambda u: B['ufs'][u]['nome'])
    nav = ' · '.join(f'<a href="en.html?uf={u}&amp;lista=1">{html.escape(B["ufs"][u]["nome"])}</a>' for u in ufs)
    bloco = ('<details class="seo pad"><summary>Open calls by state</summary>'
             '<p>Each link opens the list of open grants, prizes and loans for that Brazilian state. '
             'Call details are in Portuguese, as published by each funder.</p>'
             f'<nav class="ests" aria-label="Open calls by state">{nav}</nav>'
             '<p><a href="./" hreflang="pt-BR" lang="pt-BR">Ver em português</a></p></details>')
    h = re.sub(re.escape(ini) + '.*?' + re.escape(fim), lambda m: ini + bloco + fim, h, count=1, flags=re.S)
    # o tradutor entra antes do app, para já pegar o que ele escrever
    h = h.replace('<script src="app-', f'<script src="{nome_js}"></script>\n<script src="app-', 1)
    # o alerta é só em português
    h = h.replace('</head>', '<style>#btn-alerta,#cta-alerta,#res-alerta{display:none!important}</style>\n</head>', 1)
    t = Tradutor(tr)
    t.feed(h)
    t.close()
    h = ''.join(t.out)
    p = PASTA / 'en.html'
    antigo = p.read_text(encoding='utf-8') if p.exists() else ''
    if antigo != h:
        p.write_text(h, encoding='utf-8')
        print('en.html mudou;', nome_js)
    else:
        print('en.html igual;', nome_js)


if __name__ == '__main__':
    gerar()
