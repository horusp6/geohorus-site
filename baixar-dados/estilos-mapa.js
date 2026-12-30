/* Como cada dado aparece no mapa impresso: título, cores e classes.
   As cores oficiais vêm de padroes-cartograficos.json (IBGE, SGB, INSPIRE/CORINE, USGS/NLCD e legenda de cada produto).
   Onde nenhuma norma define a cor, a escolha é nossa e o mapa diz isso. */
'use strict';
{
const GH = window.GH, T = GH.T;
const c = (v, cor, nome) => ({ v: [].concat(v), cor, nome });
const faixa = (ate, cor, nome) => ({ ate, cor, nome });
const HIPSO = ['#4E8D60', '#79AC6F', '#A7C784', '#D4DC9C', '#F0E2A6', '#E8C58A', '#D6A473', '#BD8463', '#9C6A57'];
const RAMPAS = {
  verde: ['#F3EFC8', '#CBDD9A', '#93C077', '#559F5C', '#2A7A48', '#0F5132'],
  calor: ['#FFF3B8', '#FDD37A', '#F9A54F', '#EC6F3B', '#C93A32', '#861B34'],
  agua: ['#EAF3F6', '#BFDDE8', '#86BFD6', '#4B99C0', '#2571A3', '#114A7C'],
  terra: ['#FBF0D2', '#F0D39A', '#DDAE68', '#BF8347', '#965A33', '#663725'],
  radar: ['#1C2529', '#475459', '#76838A', '#A5B0B5', '#D0D7DA', '#F7F9FA'],
  muda: ['#A6432F', '#DB8D64', '#F3D9BE', '#CFE3D0', '#7DB58C', '#2C7A4F']
};
const NDVI = [faixa(0, '#8A6A4F', 'Abaixo de 0'), faixa(.2, '#D6BC82', '0 a 0,2'), faixa(.4, '#F0E896', '0,2 a 0,4'), faixa(.6, '#A9CF78', '0,4 a 0,6'), faixa(.8, '#4F9B4E', '0,6 a 0,8'), faixa(Infinity, '#0F5B2C', 'Acima de 0,8')];
const UMIDADE = [faixa(-.2, '#A6611A', 'Abaixo de -0,2: seco'), faixa(0, '#DFC27D', '-0,2 a 0'), faixa(.2, '#C7E9F1', '0 a 0,2'), faixa(.4, '#6BAED6', '0,2 a 0,4'), faixa(Infinity, '#08519C', 'Acima de 0,4: muito úmido ou água')];
const NBR = [faixa(-.1, '#7F2704', 'Abaixo de -0,1: queimado ou solo'), faixa(.1, '#D94801', '-0,1 a 0,1'), faixa(.3, '#FDAE6B', '0,1 a 0,3'), faixa(.5, '#A1D99B', '0,3 a 0,5'), faixa(Infinity, '#238B45', 'Acima de 0,5: vegetação densa')];
const EMBRAPA = [faixa(3, '#3A8F5C', '0 a 3%: plano'), faixa(8, '#A6CF7E', '3 a 8%: suave ondulado'), faixa(20, '#F3E08A', '8 a 20%: ondulado'), faixa(45, '#F0A35E', '20 a 45%: forte ondulado'), faixa(75, '#D2553F', '45 a 75%: montanhoso'), faixa(Infinity, '#7A2E3B', 'Acima de 75%: escarpado')];
const FAO = [faixa(2, '#3A8F5C', '0 a 2%: plano'), faixa(5, '#A6CF7E', '2 a 5%: muito suave'), faixa(10, '#F3E08A', '5 a 10%: suave'), faixa(15, '#F4C36B', '10 a 15%: moderado'), faixa(30, '#F0A35E', '15 a 30%: moderado a forte'), faixa(60, '#D2553F', '30 a 60%: forte'), faixa(Infinity, '#7A2E3B', 'Acima de 60%: muito forte')];
/* Nomes das classes de cada produto; a cor original vem de padroes-cartograficos.json. */
const NOMES = {
  esa_worldcover: { 10: 'Árvores', 20: 'Arbustos', 30: 'Campo e pastagem', 40: 'Agricultura', 50: 'Área construída', 60: 'Solo exposto', 70: 'Neve e gelo', 80: 'Água', 90: 'Área úmida herbácea', 95: 'Mangue', 100: 'Musgos e liquens' },
  esri_lulc_anual: { 1: 'Água', 2: 'Árvores', 4: 'Vegetação alagada', 5: 'Agricultura', 7: 'Área construída', 8: 'Solo exposto', 9: 'Neve e gelo', 10: 'Nuvem', 11: 'Campo, pasto e arbustos' },
  esa_cci_lc: { 10: 'Agricultura de sequeiro', 11: 'Agricultura de sequeiro, herbácea', 12: 'Agricultura de sequeiro, árvores ou arbustos', 20: 'Agricultura irrigada', 30: 'Mosaico com mais agricultura', 40: 'Mosaico com mais vegetação natural', 50: 'Floresta latifoliada perene', 60: 'Floresta latifoliada decídua', 61: 'Floresta latifoliada decídua fechada', 62: 'Floresta latifoliada decídua aberta', 70: 'Floresta de coníferas perene', 71: 'Floresta de coníferas perene fechada', 72: 'Floresta de coníferas perene aberta', 80: 'Floresta de coníferas decídua', 81: 'Floresta de coníferas decídua fechada', 82: 'Floresta de coníferas decídua aberta', 90: 'Floresta mista', 100: 'Mosaico com mais árvores e arbustos', 110: 'Mosaico com mais campo', 120: 'Arbustos', 121: 'Arbustos perenes', 122: 'Arbustos decíduos', 130: 'Campo', 140: 'Musgos e liquens', 150: 'Vegetação esparsa', 151: 'Árvores esparsas', 152: 'Arbustos esparsos', 153: 'Herbáceas esparsas', 160: 'Floresta alagada, água doce', 170: 'Floresta alagada, água salgada', 180: 'Vegetação alagada', 190: 'Área urbana', 200: 'Solo exposto', 201: 'Solo exposto consolidado', 202: 'Solo exposto não consolidado', 210: 'Água', 220: 'Neve e gelo' }
};
const NOME_PRODUTO = { esa_worldcover: 'ESA WorldCover', esri_lulc_anual: 'Esri / Impact Observatory', esa_cci_lc: 'ESA CCI Land Cover', nlcd_2021: 'NLCD 2021', usda_cdl: 'USDA CDL 2021' };
const FOGO = [c([7, 8, 9], '#D8262E', 'Fogo'), c(5, '#EFE3B4', 'Sem fogo'), c(3, '#2B7BB9', 'Água'), c(4, '#C8C8C8', 'Nuvem'), c([0, 1, 2, 6], '#A9A9A9', 'Sem leitura')];
const intervalo = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const PERDA = [{ ...c(0, '#EDEFEE', 'Sem perda registrada'), vazada: true }, c(intervalo(1, 5), '#FBD28A', '2001 a 2005'), c(intervalo(6, 10), '#F5A458', '2006 a 2010'), c(intervalo(11, 15), '#E36A3D', '2011 a 2015'), c(intervalo(16, 20), '#B93133', '2016 a 2020'), c(intervalo(21, 40), '#6E1435', '2021 em diante')];
const COPA = [faixa(10, '#EFE9CF', '0 a 10%'), faixa(30, '#CBDD9A', '10 a 30%'), faixa(50, '#93C077', '30 a 50%'), faixa(75, '#469255', '50 a 75%'), faixa(Infinity, '#0F5132', '75 a 100%')];
const AGUA = [{ ...faixa(1, '#EDEFEE', 'Sem água registrada'), vazada: true }, faixa(25, '#BFDDE8', '1 a 25% do tempo'), faixa(50, '#86BFD6', '25 a 50%'), faixa(75, '#4B99C0', '50 a 75%'), faixa(Infinity, '#114A7C', '75 a 100% (água permanente)')];
const MESES = [{ ...faixa(1, '#EDEFEE', 'Sem água no ano'), vazada: true }, faixa(4, '#BFDDE8', '1 a 3 meses'), faixa(7, '#86BFD6', '4 a 6 meses'), faixa(10, '#4B99C0', '7 a 9 meses'), faixa(Infinity, '#114A7C', '10 a 12 meses')];
const QUEIMA = [c(0, '#EFE9CF', 'Não queimou'), c(intervalo(1, 366), '#C4312B', 'Queimou no mês'), c([-1, -2], '#C8C8C8', 'Água ou sem leitura')];
const RELEVO = new Set(['cop_dem30', 'cop_dem90', 'nasadem', 'alos_aw3d30', 'usgs_3dep']);

/* ---------- Padrão cartográfico ---------- */
let P = null, SGB = {};
GH.usarPadroes = (json, sgb) => { P = json; SGB = sgb || {}; GH.PADROES = json.padroes; };
GH.padraoDe = (escolha, area) => P.padroes.find(p => p.id === escolha) || (area && P.padroes.find(p => p.paises.includes(area.pais))) || P.padroes.find(p => p.id === 'produto');
GH.nomePadrao = p => p.nome[GH.EN ? 'en' : 'pt'];
const cita = (p, tema) => { const n = p.normas.find(x => x.tema === tema && x.curto); return n ? n.curto[GH.EN ? 'en' : 'pt'] : ''; };
const citaLegenda = l => { const f = P.legendas[l].fonte; return `${f.orgao}, ${f.titulo.replace(/, \d\. ed\./, '')}${f.ano ? ' (' + f.ano + ')' : ''}`; };

/* Uso e cobertura: as classes do produto entram nas classes e cores da norma escolhida; várias podem virar uma só. */
function usoDaTerra(id, padrao) {
  const conv = P.produtos[id], leg = { nlcd_2021: 'nlcd' }[id] || id, orig = P.legendas[leg].classes, base = { titulo: 'Uso e cobertura da terra', tipo: 'classes' };
  const nativa = !padrao.uso_solo || !conv || (id === 'nlcd_2021' && padrao.id === 'us_usgs');
  if (nativa) return { ...base, classes: Object.entries(orig).map(([v, x]) => c(+v, x.cor || x, x.nome || NOMES[id][v])).filter(x => x.nome), /* sem nome: valor "sem dado" do produto */ legenda: 'Classes de cobertura', norma: T`Classes e cores: legenda original de ${NOME_PRODUTO[id]}.` };
  const U = padrao.uso_solo, soma = new Map();
  for (const [v, k] of Object.entries(conv)) { const q = U.usa[k], x = U.classes[q]; if (!x) { soma.set('nuvem', c(+v, '#C8C8C8', 'Nuvem')); continue; } if (soma.has(q)) soma.get(q).v.push(+v); else soma.set(q, { ...c(+v, x.cor, x.codigo + ' ' + x.nome[GH.EN ? 'en' : 'pt']), pronto: true }); }
  return { ...base, classes: [...soma.values()], legenda: 'Classes de cobertura', norma: T`Classes e cores: ${cita(padrao, 'uso_solo')}, aplicadas às classes de ${NOME_PRODUTO[id]}.` };
}

/* Devolve {titulo, tipo: foto | classes | faixas | auto | relevo, ...} para uma saída de imagem. */
GH.estiloImagem = function (id, saida, rotulo, nBandas, padrao) {
  const e = estilo(id, saida, rotulo, nBandas, padrao); if (!e.norma && e.tipo !== 'foto') e.norma = T('Cores deste tema: escolha da GEO HORUS.'); return e;
};
function estilo(id, saida, rotulo, nBandas, padrao) {
  if (id === 'naip') return nBandas >= 3 ? { titulo: 'Foto aérea', tipo: 'foto' } : { titulo: 'Vigor da vegetação (NDVI)', tipo: 'faixas', classes: NDVI, legenda: 'NDVI, de menor a maior vigor', nota: 'NDVI de foto aérea sem calibração: compare só dentro desta imagem.' };
  if (nBandas >= 3) return { titulo: /falsa/.test(saida) || /falsa/i.test(rotulo) ? 'Imagem de satélite em falsa cor' : id === 'landsat_marco_2008' ? 'Imagem do marco de 2008' : 'Imagem de satélite', tipo: 'foto', esticar: /falsa/.test(saida + rotulo), nota: /falsa/.test(saida) ? 'Falsa cor: vegetação aparece em vermelho.' : '' };
  if ((/ndvi/.test(saida) && saida !== 'gndvi') || id === 'bdc_s2_ndvi') return { titulo: 'Vigor da vegetação (NDVI)', tipo: 'faixas', classes: NDVI, legenda: 'NDVI, de menor a maior vigor' };
  if (saida === 'evi') return { titulo: 'Vigor da vegetação (EVI)', tipo: 'faixas', classes: NDVI, legenda: 'EVI, de menor a maior vigor' };
  if (saida === 'savi' || saida === 'msavi') return { titulo: saida === 'savi' ? 'Vigor da vegetação com correção do solo (SAVI)' : 'Vigor da vegetação com correção do solo (MSAVI)', tipo: 'faixas', classes: NDVI, legenda: 'De menor a maior vigor' };
  if (saida === 'gndvi' || saida === 'ndre') return { titulo: saida === 'gndvi' ? 'Clorofila da vegetação (GNDVI)' : 'Clorofila e nitrogênio (NDRE)', tipo: 'faixas', classes: NDVI, legenda: 'De menos a mais clorofila' };
  if (saida === 'ndmi' || saida === 'ndwi') return { titulo: saida === 'ndmi' ? 'Umidade da vegetação (NDMI)' : 'Água na superfície (NDWI)', tipo: 'faixas', classes: UMIDADE, legenda: 'Do mais seco ao mais úmido' };
  if (saida === 'nbr') return { titulo: 'Área queimada (NBR)', tipo: 'faixas', classes: NBR, legenda: 'Valores baixos: queimado ou solo exposto' };
  if (saida === 'ci_green') return { titulo: 'Índice de clorofila (CIgreen)', tipo: 'auto', cores: RAMPAS.verde, legenda: 'CIgreen' };
  if ((RELEVO.has(id) && saida !== 'declividade') || saida === 'altitude') return { titulo: 'Relevo e altitude', tipo: 'relevo', cores: HIPSO, un: 'm', legenda: 'Altitude (m)' };
  if (saida === 'declividade') return padrao.id === 'br_ibge' ? { titulo: 'Declividade do terreno', tipo: 'faixas', classes: EMBRAPA, legenda: 'Declividade, classes da Embrapa', norma: T('Classes: Embrapa, Sistema Brasileiro de Classificação de Solos. Cores: escolha da GEO HORUS.') } : { titulo: 'Declividade do terreno', tipo: 'faixas', classes: FAO, legenda: 'Declividade, classes da FAO', norma: T('Classes: FAO, Guidelines for soil description (2006). Cores: escolha da GEO HORUS.') };
  if (NOME_PRODUTO[id]) return id === 'usda_cdl' ? { ...usoDaTerra(id, { id: 'produto' }), titulo: 'Culturas agrícolas', legenda: 'Cultura' } : usoDaTerra(id, padrao);
  if (id === 'alos_fnf') { const k = P.legendas.alos_fnf.classes; return { titulo: 'Floresta e não floresta', tipo: 'classes', classes: [c(1, k[1], 'Floresta densa (copa acima de 90%)'), c(2, k[2], 'Floresta aberta (copa de 10 a 90%)'), c(3, k[3], 'Não floresta'), c(4, k[4], 'Água')], legenda: 'Classes do radar ALOS', norma: T`Classes e cores: legenda original de ${'JAXA ALOS PALSAR'}.` }; }
  if (saida === 'ano_da_perda') return { titulo: 'Perda de cobertura de árvores', tipo: 'classes', classes: PERDA, legenda: 'Período da perda' };
  if (saida === 'cobertura_arborea_2000') return { titulo: 'Cobertura de árvores em 2000', tipo: 'faixas', classes: COPA, legenda: 'Copa das árvores no pixel' };
  if (saida === 'ocorrencia') return { titulo: 'Presença de água desde 1984', tipo: 'faixas', classes: AGUA, legenda: 'Frequência de água', vazio: AGUA[0] };
  if (saida === 'sazonalidade') return { titulo: 'Meses com água por ano', tipo: 'faixas', classes: MESES, legenda: 'Duração da água', vazio: MESES[0] };
  if (id === 'modis_fogo_8d') return { titulo: 'Focos de fogo em 8 dias', tipo: 'classes', classes: FOGO, legenda: 'Leitura do satélite' };
  if (id === 'modis_queimadas_mes') return { titulo: 'Área queimada no mês', tipo: 'classes', classes: QUEIMA, legenda: 'Situação' };
  const auto = (titulo, rampa, legenda) => ({ titulo, tipo: 'auto', cores: RAMPAS[rampa], legenda });
  if (id === 'soilgrids') return auto({ ph: 'pH do solo', argila: 'Argila no solo', areia: 'Areia no solo', carbono_solo: 'Carbono orgânico no solo' }[saida], saida === 'ph' ? 'muda' : saida === 'argila' || saida === 'areia' ? 'terra' : 'verde', rotulo + ', 0-5 cm');
  if (/^lst_/.test(saida)) return auto(/noite/.test(saida) ? 'Temperatura da superfície à noite' : 'Temperatura da superfície de dia', 'calor', 'Temperatura (°C)');
  if (saida === 'et' || saida === 'pet') return auto(saida === 'et' ? 'Evapotranspiração real' : 'Evapotranspiração potencial', 'agua', 'mm por ano');
  if (/_db$/.test(saida)) return auto(T`Imagem de radar ${saida.replace('_db', '').toUpperCase()}`, 'radar', rotulo || saida);
  if (saida === 'mudanca') return { ...auto('Mudança da biomassa no ano', 'muda', rotulo), zero: true };
  if (saida === 'biomassa') return auto('Biomassa da vegetação', 'verde', rotulo);
  if (id === 'hgb_carbono') return { ...auto(saida === 'abaixo' ? 'Carbono nas raízes' : 'Carbono na vegetação', 'verde', 'Toneladas de carbono por hectare, 2010'), fator: .1 };
  if (id === 'io_biodiversidade') return auto('Integridade da biodiversidade', 'verde', 'Índice de 0 a 1');
  if (id === 'modis_npp_anual') return auto(T`Produtividade da vegetação (${saida.toUpperCase()})`, 'verde', rotulo);
  if (id === 'modis_lai_8d') return auto(saida === 'lai' ? 'Área de folhas por área de chão' : 'Luz absorvida pela vegetação (FPAR)', 'verde', rotulo);
  return auto(rotulo || 'Mapa', 'verde', rotulo || 'Valor');
};

/* Data como sai no mapa: produto anual mostra só o ano; o mensal, mês e ano. */
const ANUAIS = new Set(['esri_lulc_anual', 'alos_fnf', 'alos_palsar', 'modis_et_anual', 'modis_npp_anual', 'esa_cci_lc', 'nlcd_2021', 'usda_cdl', 'chloris_biomassa', 'io_biodiversidade']);
GH.dataMapa = function (id, data) {
  if (!data) return ''; const m = data.match(/^mosaico_(\S+)_a_(\S+)/), [a, mes] = data.split('-');
  if (m) return T`Imagens de ${GH.data(m[1])} a ${GH.data(m[2])}`;
  return ANUAIS.has(id) ? T`Ano: ${a}` : id === 'modis_queimadas_mes' ? T`Mês: ${mes}/${a}` : T`Data: ${GH.data(data)}`;
};

/* Cores oficiais dos mapas temáticos do Brasil: recebem os atributos e devolvem [classe, cor]. */
const AGUA_COR = '#A8D6FF', titulo1 = s => { s = String(s).trim(); return s[0].toUpperCase() + (s === s.toUpperCase() ? s.slice(1).toLowerCase() : s.slice(1)); };
const clareia = (h, q) => '#' + [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16); return Math.round(q > 0 ? v + (255 - v) * q : v * (1 + q)).toString(16).padStart(2, '0'); }).join('');
function solo(p) {
  const L = P.legendas.solo_sibcs, n = p.legenda_2 || p.legenda || p.ordem; if (!n) return null; if (/[áa]gua/i.test(n)) return [titulo1(n), L.outras["Corpos d'água"]]; if (/urban/i.test(n)) return [titulo1(n), L.outras['Área urbana']]; if (/duna/i.test(n)) return [titulo1(n), L.outras.Dunas]; if (/afloram/i.test(n)) return [titulo1(n), L.outras.Afloramentos];
  let k = (String(p.cod_simbol || p.legenda || '').match(/^[A-Z]+/) || [''])[0]; while (k && !L.classes[k]) k = k.slice(0, -1); return k ? [k + ' ' + n.toLowerCase().replace(/(^|[\s-])\p{L}/gu, x => x.toUpperCase()), L.classes[k].cor] : null;
}
function vegetacao(p) {
  const L = P.legendas.vegetacao_ibge, k = String(p.cd_leg_2 || p.leg_uantr || p.leg_uveg || ''), n = p.legenda_2 || p.nm_uantr || p.nm_uveg || p.nm_contat; if (!n) return null; if (/agua/i.test(k) || /corpo d/i.test(n)) return [titulo1(n), AGUA_COR];
  if (/^A[gcp]$/.test(k)) return ['Agropecuária', L.classes.Ag]; if (/^(Iu|Ai)$/.test(k)) return ['Influência urbana ou antrópica', L.classes.Iu]; if (/contato/i.test(n) || k.length === 3) return [titulo1(n), L.contato];
  const x = L.classes[k.slice(0, 2)] || L.classes[k[0]]; return x ? [titulo1(n), x] : null;
}
const idadeDe = t => { const v = String(t || '').split(/\s+/).reverse(), K = P.legendas.geologia_idade.classes, s = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/mm|ll/g, m => m[0]).replace(/y/g, 'i').slice(0, 7); for (const x of v) for (const k in K) if (s(k) === s(x)) return K[k]; return null; };
function geologia(p) { const n = p.nm_unidade || p.legenda; if (!n) return null; if (/corpo d/i.test(n)) return [titulo1(n), AGUA_COR]; const x = idadeDe(p.nm_tempo_g); return x ? [titulo1(n), x] : null; }
function litologia(p) { const n = p.nome || p.sigla; return n && SGB[p.sigla] ? [titulo1(n), SGB[p.sigla]] : null; }
function bioma(p) { const n = p.bioma || p.nm_bioma, x = n && P.legendas.biomas_ibge.classes[n]; return x ? [n, x] : null; }

/* Vetores que viram um mapa próprio, colorido por classe: título, campo(s) da classe e cores fixas. */
const RISCO = { Alta: '#C93A32', 'Média': '#F0A35E', Baixa: '#F3E08A', 'Muito alto': '#861B34', Alto: '#D2553F' };
const TEMAS = {
  ibge_pedologia: { titulo: 'Tipos de solo', campos: ['legenda', 'ordem'], oficial: solo, de: 'solo_sibcs', legenda: 'Classe de solo (SiBCS)' },
  ibge_geologia: { titulo: 'Geologia', campos: ['nm_unidade', 'legenda'], oficial: geologia, de: 'geologia_idade', variar: true, legenda: 'Unidade geológica' },
  ibge_geomorfologia: { titulo: 'Formas do relevo', campos: ['forma', 'nm_unidade', 'legenda'], legenda: 'Forma do relevo' },
  sgb_litoestratigrafia: { titulo: 'Unidades de rocha', campos: ['nome', 'sigla'], oficial: litologia, de: 'geologia_sgb', legenda: 'Unidade litoestratigráfica' },
  ibge_vegetacao: { titulo: 'Vegetação', campos: ['nm_uantr', 'nm_uveg', 'nm_contat', 'nm_pretet', 'legenda_2'], oficial: vegetacao, de: 'vegetacao_ibge', legenda: 'Vegetação e uso' },
  ibge_biomas: { titulo: 'Biomas', campos: ['bioma'], oficial: bioma, de: 'biomas_ibge', legenda: 'Bioma' },
  sgb_suscetibilidade: { titulo: 'Suscetibilidade a desastres', campos: ['classe'], por: 'processo', cores: RISCO, legenda: 'Processo e classe' },
  inpe_prodes: { titulo: 'Desmatamento PRODES', campos: ['year'], anos: true, legenda: 'Ano do desmatamento' },
  inpe_deter: { titulo: 'Alertas de desmatamento (DETER)', campos: ['classname', 'CLASSNAME'], legenda: 'Tipo de alerta' },
  icmbio_areas_prioritarias: { titulo: 'Áreas prioritárias para conservação', campos: ['importancia', 'ImportBio', 'Import_bio', 'IMPORTANCI'], legenda: 'Importância biológica' },
  nwi_wetlands: { titulo: 'Áreas úmidas', campos: ['WETLAND_TYPE'], cores: { 'Freshwater Emergent Wetland': '#7FC319', 'Freshwater Forested/Shrub Wetland': '#008737', 'Freshwater Pond': '#678BC0', Lake: '#12007C', Riverine: '#008FBF', 'Estuarine and Marine Deepwater': '#007C87', 'Estuarine and Marine Wetland': '#66C2A5', Other: '#B38753' }, legenda: 'Tipo de área úmida', citar: 'National Wetlands Inventory (USFWS)' },
  wbd_bacias: { titulo: 'Bacias hidrográficas', campos: ['name'], legenda: 'Microbacia (HUC 12)' },
  effis_queimadas: { titulo: 'Áreas queimadas', campos: ['FIREDATE'], anos: true, legenda: 'Ano do incêndio' },
  padus: { titulo: 'Áreas protegidas', campos: ['MngTp_Desc'], legenda: 'Quem administra' },
  // 28/12/2026: fontes novas do catálogo (SGB, Embrapa e OpenStreetMap), um mapa por tema como no plugin 0.6
  sgb_geodiversidade: { titulo: 'Geodiversidade', campos: ['nome_unida', 'unigeo'], legenda: 'Unidade geológico-ambiental' },
  sgb_hidrogeologia: { titulo: 'Água subterrânea', campos: ['potenc', 'dom'], legenda: 'Potencial hidrogeológico' },
  sgb_litoestratigrafia_250k: { titulo: 'Unidades de rocha', campos: ['nome', 'sigla'], oficial: litologia, de: 'geologia_sgb', legenda: 'Unidade litoestratigráfica' },
  embrapa_erodibilidade: { titulo: 'Erodibilidade do solo', campos: ['erod_um'], legenda: 'Erodibilidade (fator K)' },
  embrapa_agua_disponivel: { titulo: 'Água disponível no solo', campos: ['c1_ord'], legenda: 'Classe de água disponível' },
  embrapa_aptidao_agricola: { titulo: 'Aptidão agrícola', campos: ['apt_comp1'], legenda: 'Grupo de aptidão' },
  embrapa_zae_cana: { titulo: 'Zoneamento da cana', campos: ['aptd_edafo'], legenda: 'Aptidão para cana' },
  osm_uso_solo: { titulo: 'Uso do solo (OpenStreetMap)', campos: ['class'], legenda: 'Uso marcado no OpenStreetMap', citar: '© colaboradores do OpenStreetMap' }
};
GH.temaVetor = id => { const t = TEMAS[id]; return t && { ...t, clareia, norma: t.de ? T`Cores: ${citaLegenda(t.de)}.` + (t.variar ? ' ' + T('Unidades da mesma idade variam no tom.') : '') : t.citar ? T`Cores: ${t.citar}.` : T('Cores deste tema: escolha da GEO HORUS.') }; };

/* Os outros vetores entram juntos no mapa da área: [cor nossa, nome, traço do padrão que define a cor, modo].
   modo: cheia (polígono pintado) | so (só o contorno, tracejado) | vazio (polígono claro). */
const TRACOS = {
  ibge_drenagem: ['#2B7BB9', 'Rios e córregos', 'agua_linha'], ibge_massas_dagua: ['#2B7BB9', "Massas d'água", 'agua_area', 'cheia'], ana_massa_dagua: ['#5DA5D0', "Massas d'água (ANA)", 'agua_area', 'cheia'], ibge_ottobacias: ['#1F766C', 'Bacias hidrográficas', 'bacia', 'so'],
  mma_cnuc: ['#7B4EA0', 'Unidades de conservação', 'protegida'], anm_processos: ['#B06A1C', 'Processos minerários'], ibge_area_edificada: ['#D4271E', 'Área urbana', 'urbano', 'cheia'], ibge_municipios: ['#5A6B6C', 'Municípios', 'limite', 'so'], ibge_localidades: ['#0B3439', 'Cidades e povoados'],
  ibge_rodovias: ['#A33A2A', 'Rodovias e ferrovias', 'rodovia'], dnit_snv: ['#D8262E', 'Rodovias federais (SNV)'], ibge_energia: ['#6B5B95', 'Energia e dutos'], sgb_siagas: ['#1B5E9B', 'Poços'], ana_outorgas: ['#0E8C8C', 'Outorgas de água'], sgb_risco: ['#C2185B', 'Setores de risco'],
  icmbio_cavernas: ['#4A3728', 'Cavernas'], gbif_ocorrencias: ['#2E8B57', 'Registros de espécies'], inpe_focos: ['#E3501E', 'Focos de calor'], embrapa_perfis_solo: ['#8D6E3F', 'Perfis de solo'],
  osm_rios: ['#2B7BB9', 'Rios e córregos', 'agua_linha'], osm_agua: ['#5DA5D0', 'Lagos e rios largos', 'agua_area', 'cheia'], osm_vias: ['#A33A2A', 'Ruas e estradas', 'rodovia'], osm_ferrovias: ['#3A3A3A', 'Ferrovias', 'ferrovia'], osm_edificios: ['#4A4A4A', 'Prédios e casas', '', 'cheia'], osm_servicos: ['#6B5B95', 'Escolas, saúde e serviços'], osm_limites: ['#5A6B6C', 'Limites administrativos', 'limite'], osm_protegidas: ['#7B4EA0', 'Áreas protegidas', 'protegida'],
  sgb_recursos_minerais: ['#B06A1C', 'Ocorrências minerais'], sgb_afloramentos: ['#6D4C41', 'Afloramentos descritos'], anp_pocos: ['#3E2723', 'Poços de petróleo e gás'], anp_infraestrutura: ['#6B5B95', 'Usinas de etanol e gasodutos'],
  minfra_transportes: ['#37474F', 'Portos, ferrovias e aeródromos'], spu_terrenos_marinha: ['#00838F', 'Linha de preamar e terreno de marinha', '', 'so'], spu_mangue_praia_federal: ['#00897B', 'Mangue e praia federal'],
  nhd_rios: ['#2B7BB9', 'Rios e córregos', 'agua_linha'], nhd_agua: ['#5DA5D0', 'Lagos e rios largos', 'agua_area', 'cheia'], tiger_vias: ['#A33A2A', 'Ruas e estradas', 'rodovia'], tiger_ferrovias: ['#3A3A3A', 'Ferrovias', 'ferrovia'], tiger_condados: ['#5A6B6C', 'Condados', 'limite', 'so']
};
GH.tracoVetor = function (id, padrao) { const x = TRACOS[id]; if (!x) return null; const t = padrao.tracos[x[2]]; return { cor: t ? t.cor : x[0], borda: t && t.borda, nome: T(x[1]), modo: x[3] || 'vazio' }; };
GH.tracoBase = (padrao, k) => padrao.tracos[k].cor;
GH.normaTracos = padrao => padrao.id === 'produto' ? T('Cores: escolha da GEO HORUS.') : T`Cores: ${cita(padrao, 'tracos')}.`;
GH.CORES_CLASSE = ['#8FB996', '#E9C46A', '#C98B6B', '#8DA9C4', '#B5A4C7', '#D9D4A7', '#7FA99B', '#E3A587', '#A3B18A', '#C5C3C6', '#D4A5A5', '#6C91A6', '#BFA26B', '#9BC1BC'];
}
