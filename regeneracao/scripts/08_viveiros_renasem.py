"""Monta dados/viveiros/renasem-mudas.json a partir da consulta pública do RENASEM (MAPA).

Entrada: texto exportado da consulta pública (https://sistemasweb.agricultura.gov.br/renasem/,
"Consultar Renasems", atividade "Produtor de Mudas", uma UF por vez), com as colunas
UF | Município | Renasem | Validade | CPF/CNPJ | Nome
e a tabela de municípios com a sede (lat/lon) de kelvins/municipios-brasileiros (MIT, dados IBGE).

LGPD: pessoa física (CPF) entra só com município, nº RENASEM e validade; o nome e o CPF não são gravados.
Empresa (CNPJ) entra com razão social e CNPJ, que são públicos. Telefone não é gravado: o app busca na hora,
só para empresa fora do MEI, nos dados públicos do CNPJ.

Uso: python3 08_viveiros_renasem.py renasem.tsv municipios.csv saida.json AAAA-MM-DD
"""
import csv, json, re, sys, unicodedata

def chave(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().upper()
    t = re.sub(r"[^A-Z ]", " ", t)
    return re.sub(r"\s+", " ", t).strip()

# grafias que diferem entre o RENASEM e o IBGE
APELIDOS = {
    ('PB', 'SANTA TERESINHA'): 'SANTA TEREZINHA', ('BA', 'SANTA TERESINHA'): 'SANTA TERESINHA',
    ('SP', 'MOJI MIRIM'): 'MOGI MIRIM', ('SP', 'MOJI GUACU'): 'MOGI GUACU', ('SP', 'MOGI MIRIM'): 'MOGI MIRIM',
    ('RN', 'ASSU'): 'ACU', ('RN', 'AUGUSTO SEVERO'): 'CAMPO GRANDE', ('PE', 'BELEM DE SAO FRANCISCO'): 'BELEM DO SAO FRANCISCO',
    ('MG', 'SAO THOME DAS LETRAS'): 'SAO TOME DAS LETRAS', ('MG', 'BRASOPOLIS'): 'BRAZOPOLIS', ('TO', 'SAO VALERIO DA NATIVIDADE'): 'SAO VALERIO',
    ('PA', 'ELDORADO DOS CARAJAS'): 'ELDORADO DO CARAJAS', ('PA', 'SANTA ISABEL DO PARA'): 'SANTA IZABEL DO PARA',
    ('PE', 'LAGOA DO ITAENGA'): 'LAGOA DE ITAENGA', ('SC', 'PICARRAS'): 'BALNEARIO PICARRAS', ('RS', 'SANTANA DO LIVRAMENTO'): "SANT ANA DO LIVRAMENTO",
}

def main(tsv, mun_csv, saida, data):
    UF = {'11': 'RO', '12': 'AC', '13': 'AM', '14': 'RR', '15': 'PA', '16': 'AP', '17': 'TO', '21': 'MA', '22': 'PI', '23': 'CE', '24': 'RN', '25': 'PB', '26': 'PE', '27': 'AL', '28': 'SE', '29': 'BA', '31': 'MG', '32': 'ES', '33': 'RJ', '35': 'SP', '41': 'PR', '42': 'SC', '43': 'RS', '50': 'MS', '51': 'MT', '52': 'GO', '53': 'DF'}
    sede = {}
    with open(mun_csv, encoding='utf-8-sig') as f:
        for m in csv.DictReader(f):
            sede[(UF[m['codigo_uf']], chave(m['nome']))] = (m['nome'], round(float(m['latitude']), 4), round(float(m['longitude']), 4))
    mun, idx, v, falta, vistos = [], {}, [], {}, set()
    for linha in open(tsv, encoding='utf-8'):
        p = [x.strip() for x in linha.rstrip('\n').split('|')]
        if len(p) < 6 or not re.fullmatch(r'[A-Z]{2}', p[0]):
            continue
        uf, nm, ren, val, doc, nome = p[:6]
        if ren in vistos:
            continue
        vistos.add(ren)
        k = (uf, APELIDOS.get((uf, chave(nm)), chave(nm)))
        if k not in sede:
            falta[k] = falta.get(k, 0) + 1
            continue
        if k not in idx:
            idx[k] = len(mun); mun.append(list(sede[k]))
        d = re.sub(r'\D', '', doc)
        val_iso = '-'.join(reversed(val.split('/'))) if re.fullmatch(r'\d{2}/\d{2}/\d{4}', val) else ''
        if '*' not in doc and len(d) >= 11 and len(d) != 11:   # CNPJ (CPF vem mascarado com *)
            v.append([uf, idx[k], ren, val_iso, 'J', re.sub(r'\s+', ' ', nome), d if len(d) == 14 else ''])
        else:  # pessoa física: sem nome nem documento
            v.append([uf, idx[k], ren, val_iso, 'F'])
    out = {'fonte': 'MAPA, RENASEM, consulta pública de inscritos (atividade Produtor de Mudas)', 'consulta': data,
           'licenca': 'dado público (Lei 10.711/2003); pessoa física sem nome nem CPF (LGPD)', 'ufs': sorted({x[0] for x in v}), 'mun': mun, 'v': v}
    json.dump(out, open(saida, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(v), 'registros,', len(mun), 'municípios;', sum(1 for x in v if x[4] == 'J'), 'empresas')
    if falta:
        print('sem sede encontrada:', sum(falta.values()), sorted(falta.items(), key=lambda x: -x[1])[:40])

if __name__ == '__main__':
    main(*sys.argv[1:5])
