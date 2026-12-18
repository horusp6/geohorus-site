/* Solum Retifica · Conferência sem internet (v2, 09/12/2026)
   Roda no próprio celular, antes do envio, os mesmos tipos de filtro que o CAR pré-preenchido
   aplica online: contorno válido, sobreposição com o vizinho, APP de beira de rio e faixa a recompor.
   Lições da análise do módulo offline 3.9 (relatório da equipe, 06 a 09/12/2026):
   - distâncias em METROS (o módulo 3.9 fazia o buffer da APP em graus);
   - faixas que se cruzam são UNIDAS antes de medir (o 3.9 somava faixas sobrepostas e contava área em dobro);
   - mede e mostra o tempo de cálculo, porque velocidade no campo é requisito. */
'use strict';

/* Bloco 1. Faixas da lei usadas na conferência (Lei 12.651/2012) */
const APP_RIO_M = 30;               // art. 4º, I, a: rio com menos de 10 m de largura → 30 m em cada margem
const RL_PCT = 20;                  // art. 12, II: 20 % fora da Amazônia Legal (Mata Atlântica e Caatinga)

/* Bloco 2. Auxiliares de geometria em metros (turf trabalha em graus; o buffer recebe a unidade em metros) */
function linhasDosRios(c) {
  if (!c.rios || !c.rios.features) return [];
  const ls = [];
  c.rios.features.forEach(f => turf.flattenEach(f, g => { if (g.geometry && /LineString/.test(g.geometry.type)) ls.push(g); }));
  return ls;
}
// Faixa de largura "m" em volta de cada rio, já UNIDA numa só (sem contar cruzamentos duas vezes)
function faixaUnida(linhas, m) {
  const polys = linhas.map(l => turf.buffer(l, m, {units: 'meters', steps: 8})).filter(Boolean);
  if (!polys.length) return {unida: null, somaIngenua: 0, pedacos: []};
  let unida = polys[0];
  for (let i = 1; i < polys.length; i++) { const u = turf.union(turf.featureCollection([unida, polys[i]])); if (u) unida = u; }
  return {unida: unida.geometry, pedacos: polys.map(p => p.geometry)};
}
function areaDentro(g, imovel) { if (!g) return 0; const r = intersec(g, imovel); return areaHa(r); }

/* Bloco 3. A conferência em si. Devolve mensagens (ok / alerta / erro), números e o tempo gasto */
function conferirSemInternet(c, e) {
  const t0 = performance.now();
  const imovel = e.geomNova || c.geom_a, viz = e.geomVizNova || c.geom_b;
  const itens = [], num = {};

  // 1) Contorno válido
  const k = turf.kinks(feat(imovel)).features.length;
  itens.push(k ? {t: 'erro', m: `O contorno se cruza em ${k} ponto(s). Corrija antes de enviar.`} : {t: 'ok', m: 'Contorno válido (não se cruza).'});

  // 2) Sobreposição com o vizinho
  num.sobrep = areaHa(intersec(imovel, viz));
  itens.push(num.sobrep < 0.05 ? {t: 'ok', m: `Não entra no vizinho (${n(num.sobrep, 3)} ha, dentro da tolerância de desenho de 0,05 ha).`}
    : {t: e.decisao === 'contestar' ? 'alerta' : 'erro', m: `Ainda entra ${n(num.sobrep)} ha no vizinho.${e.decisao === 'contestar' ? ' Você contestou: a analista decide com as provas.' : ''}`});

  // 3) APP de beira de rio (30 m) e faixa mínima a recompor (5, 8 ou 15 m), em metros e unidas
  const linhas = linhasDosRios(c);
  if (linhas.length) {
    const app = faixaUnida(linhas, APP_RIO_M);
    num.app = areaDentro(app.unida, imovel);
    num.appSomaIngenua = app.pedacos.reduce((s, p) => s + areaDentro(p, imovel), 0);
    const f = faixaRecompor(c.mf_a), rec = faixaUnida(linhas, f.m);
    num.recompor = areaDentro(rec.unida, imovel); num.faixa_m = f.m;
    num.geomApp = app.unida ? intersec(app.unida, imovel) : null; num.geomRec = rec.unida ? intersec(rec.unida, imovel) : null;
    itens.push({t: 'ok', m: `APP de beira de rio (${APP_RIO_M} m de cada lado): ${n(num.app)} ha dentro do desenho final. A APP da FBDS no desenho original tem ${n(c.app_ha)} ha (pode incluir nascentes e outras feições; conferir a diferença).`});
    if (num.appSomaIngenua - num.app > 0.01)
      itens.push({t: 'ok', m: `Faixas que se cruzam foram unidas: somar cada rio separado daria ${n(num.appSomaIngenua)} ha (${n(num.appSomaIngenua - num.app)} ha contados em dobro).`});
    itens.push({t: c.app_sem_mata_ha > 0 ? 'alerta' : 'ok', m: `Se o uso na beira do rio já existia antes de 22/07/2008, a faixa mínima a recompor é de ${f.m} m: ${n(num.recompor)} ha neste desenho (art. 61-A ${f.par}).`});
  } else {
    itens.push({t: 'ok', m: 'Nenhum rio da base de referência a menos de 200 m do imóvel.'});
  }

  // 4) Reserva Legal: só informa (o protótipo não tem a camada de vegetação de 2008)
  num.rl = areaHa(imovel) * RL_PCT / 100;
  itens.push({t: 'ok', m: `Reserva Legal de referência: ${RL_PCT} % = ${n(num.rl)} ha. Como o imóvel tem até 4 módulos fiscais, vale a vegetação nativa que existia em 22/07/2008, mesmo que seja menos (art. 67).`});

  // 5) Mudança de área
  const dif = 100 * (areaHa(imovel) - c.area_a_ha) / c.area_a_ha;
  itens.push(Math.abs(dif) > 15 ? {t: 'alerta', m: `A área mudou ${n(dif, 1)} %. Mudança grande: confira com o documento do imóvel.`} : {t: 'ok', m: `Área: ${n(c.area_a_ha)} → ${n(areaHa(imovel))} ha (${n(dif, 1)} %).`});

  num.ms = performance.now() - t0;
  num.bloqueia = itens.some(x => x.t === 'erro');
  return {itens, num};
}
