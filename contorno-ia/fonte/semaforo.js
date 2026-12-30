// semaforo.js · regra ÚNICA do semáforo "Está recuperando?" da GEO HORUS
// Usada pelo Monitor de Regeneração (regeneracao/) e pelo Contorno com IA (contorno-ia/, carregar /regeneracao/semaforo.js).
// Entrada: serie = [{ p: 'AAAA-chuva' | 'AAAA-seca', rel: verde da área ÷ verde da mata vizinha }], inicio = ano, meta = anos (0 = sem meta).
// Saída: { cor: 'ok' | 'mid' | 'bad', t: título, p: explicação, det: números usados }.
'use strict';
(function () {
  const mediana = a => { const s = Float64Array.from(a).sort(); const k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
  const theilSen = (xs, ys) => { const s = []; for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) s.push((ys[j] - ys[i]) / (xs[j] - xs[i])); return s.length ? mediana(s) : NaN; };
  const pct = x => Math.round(x * 100) + '%';
  function semaforoRecuperacao(serie, inicio, meta) {
    const sec = serie.filter(s => s.p.endsWith('seca') && Number.isFinite(s.rel)).map(s => ({ ano: +s.p.slice(0, 4), rel: s.rel }));
    const uso = sec.filter(s => s.ano >= inicio);
    if (uso.length < 3) return { cor: 'mid', t: 'Série curta demais', p: 'Há poucos anos com imagem limpa depois do início escolhido.', det: {} };
    const atual = (uso.at(-1).rel + (uso.at(-2)?.rel ?? uso.at(-1).rel)) / 2, ini = uso[0].rel;
    const ult = uso.slice(-6), inc = theilSen(ult.map(s => s.ano), ult.map(s => s.rel));
    const pico = Math.max(...uso.slice(-4, -1).map(s => s.rel)), queda = uso.at(-1).rel - pico;
    const base = `Hoje a área tem ${pct(atual)} do verde da mata vizinha (em ${uso[0].ano} tinha ${pct(ini)}).`;
    const det = { atual, ini, inc, queda };
    // Lavoura (cana, roça) cai e volta a cada colheita: 2+ quedas e 2+ subidas de >= 15 pontos nos anos secos da série toda.
    // Sem esta regra um talhão receberia "Queda forte" ou "Está recuperando" conforme o ano da colheita (revisão de 05/12/2026).
    let quedas = 0, subidas = 0;
    for (let i = 1; i < sec.length; i++) { const d = sec[i].rel - sec[i - 1].rel; if (d <= -0.15) quedas++; else if (d >= 0.15) subidas++; }
    det.quedas = quedas; det.subidas = subidas;
    if (quedas >= 2 && subidas >= 2) return { cor: 'mid', t: 'Parece lavoura (cai e volta)', p: base + ` O verde caiu e voltou ${Math.min(quedas, subidas)} vezes: padrão de colheita (cana, roça) ou de corte repetido, não de mata se recuperando. Confira em campo ou na imagem.`, det };
    if (queda <= -0.2) return { cor: 'bad', t: 'Queda forte no último ano', p: base + ' Caiu de repente: pode ser corte, fogo, roçada ou colheita. Vale vistoriar.', det };
    if (meta > 0) {
      const anos = uso.at(-1).ano - inicio, esperado = Math.min(.9, ini + (.9 - ini) * anos / meta);
      det.esperado = esperado;
      if (atual >= esperado - .05) return { cor: 'ok', t: 'No ritmo da meta', p: base + ` A meta pedia uns ${pct(esperado)} a esta altura.`, det };
      if (atual >= esperado - .15) return { cor: 'mid', t: 'Um pouco atrás da meta', p: base + ` A meta pedia uns ${pct(esperado)}.`, det };
      return { cor: 'bad', t: 'Bem atrás da meta', p: base + ` A meta pedia uns ${pct(esperado)}. Vale vistoriar.`, det };
    }
    if (atual >= .9) return { cor: 'ok', t: 'Já parece mata', p: base, det };
    if (inc >= .02 && atual >= ini + .08) return { cor: 'ok', t: 'Está recuperando', p: base + ` Sobe cerca de ${Math.round(inc * 100)} pontos por ano.`, det };
    if (atual < .75 && inc < .01 && uso.length >= 5) return { cor: 'bad', t: 'Sem sinal de recuperação', p: base + ' Faz anos que não sobe.', det };
    return { cor: 'mid', t: 'Devagar ou inconclusivo', p: base + ' A curva oscila; olhe o gráfico e, se precisar, vá a campo.', det };
  }
  (typeof window !== 'undefined' ? window : globalThis).semaforoRecuperacao = semaforoRecuperacao;
})();
