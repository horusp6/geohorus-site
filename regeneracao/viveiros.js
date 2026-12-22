// Viveiros credenciados: produtores de mudas inscritos no RENASEM (MAPA), consulta pública.
// Dados em dados/viveiros/renasem-mudas.json (script 08). Pessoa física: só município e nº RENASEM (sem CPF nem nome).
// Telefone: só de empresa não MEI, buscado na hora nos dados públicos do CNPJ (Receita Federal, via BrasilAPI); não fica guardado.
let VIV_DADOS = null, VIV_CAMADA = null;
const VIV_NATIVA = /NATIV|FLOREST|AMBIENT|ECOL[OÓ]G|RESTAURA|BOT[AÂ]NI|\bMATA\b|BIOMA|ARB[OÓ]RE|CAATINGA|CERRADO|AMAZ[OÔ]N|SEMENTES? (DO|DA|DE) |REFLOREST/i;
const VIV_PRIV = /\bUSINA\b|A[CÇ][UÚ]CAR|[ÁA]LCOOL|DESTILARIA|SUCROALCOOL|SUCROENERG/i;   // usinas: produzem para uso próprio, não vendem
const VIV_INST = /PREFEITURA|MUNIC[IÍ]PIO D|SECRETARIA|UNIVERSIDADE|INSTITUTO|FUNDA[CÇ][AÃ]O|EMBRAPA|EMPRESA BRASILEIRA|ESTADO D[OE]|COMPANHIA|ASSOCIA[CÇ][AÃ]O|COOPERATIVA|CENTRO DE/i;

async function carregarViveiros() {
  if (!VIV_DADOS) VIV_DADOS = fetch('dados/viveiros/renasem-mudas.json').then(r => { if (!r.ok) throw new Error('lista de viveiros não carregou'); return r.json(); });
  return VIV_DADOS;
}
function distKm(la1, lo1, la2, lo2) { const r = Math.PI / 180, a = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); }
function vivTipo(v) { return v.tipo === 'F' ? 'pessoa física' : VIV_INST.test(v.nome) ? 'instituição' : 'empresa'; }

// lista ordenada por distância até a sede do município do viveiro
async function viveirosPerto(lat, lon, uf, { n = 15, soNativas = false, vencidos = false } = {}) {
  const D = await carregarViveiros(), hoje = new Date().toISOString().slice(0, 10);
  const todos = D.v.map(([u, m, ren, val, tipo, nome, cnpj]) => { const mu = D.mun[m]; return { uf: u, mun: mu[0], lat: mu[1], lon: mu[2], ren, val, tipo, nome: nome || '', cnpj: cnpj || '', km: distKm(lat, lon, mu[1], mu[2]) }; })
    .filter(v => vencidos || !v.val || v.val >= hoje);
  todos.forEach(v => { v.priv = v.tipo === 'J' && VIV_PRIV.test(v.nome); v.nativa = !v.priv && v.tipo === 'J' && VIV_NATIVA.test(v.nome); v.inst = !v.priv && v.tipo === 'J' && VIV_INST.test(v.nome); });
  const base = (soNativas ? todos.filter(v => v.nativa || v.inst) : todos).filter(v => !v.priv);
  base.sort((a, b) => a.km - b.km);
  const privados = todos.filter(v => v.priv && v.km <= 150).sort((a, b) => a.km - b.km);
  const noUF = todos.filter(v => v.uf === uf && !v.priv), perto = base[0];
  return { lista: base.slice(0, n), privados, ufs: D.ufs || [], total: todos.length, noUF: noUF.length, noUFnativas: noUF.filter(v => v.nativa || v.inst).length, ate50: base.filter(v => v.km <= 50).length, ate100: base.filter(v => v.km <= 100).length, maisPerto: perto, consulta: D.consulta, fonte: D.fonte, todos };
}

// telefone público do CNPJ (empresas fora do MEI e ativas). Retorna null se não houver.
const VIV_TEL = {};
async function telefoneCNPJ(cnpj) {
  if (!/^\d{14}$/.test(cnpj)) return null;
  if (!(cnpj in VIV_TEL)) VIV_TEL[cnpj] = (async () => {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 8000);
    try {
      const r = await fetch('https://brasilapi.com.br/api/cnpj/v1/' + cnpj, { signal: ac.signal, referrerPolicy: 'no-referrer' }); if (!r.ok) return null;
      const d = await r.json(); if (d.opcao_pelo_mei || !/ATIVA/i.test(d.descricao_situacao_cadastral || '')) return { mei: !!d.opcao_pelo_mei, tel: '' };
      const f = x => { x = String(x || '').replace(/\D/g, ''); return x.length >= 10 ? `(${x.slice(0, 2)}) ${x.slice(2, -4)}-${x.slice(-4)}` : ''; };
      const em = String(d.email || '').trim().toLowerCase();
      return { tel: [f(d.ddd_telefone_1), f(d.ddd_telefone_2)].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · '), email: /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(em) ? em : '', fantasia: d.nome_fantasia || '' };
    } catch (e) { return null; } finally { clearTimeout(t); }
  })();
  return VIV_TEL[cnpj];
}
const fmtCNPJ = c => c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
const fmtData = d => d ? d.split('-').reverse().join('/') : '–';
const fmtKm = k => k < 10 ? k.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km' : Math.round(k) + ' km';
const vivNome = v => v.tipo === 'F' ? 'Produtor pessoa física' : v.nome;

function vivCentro(r) { let x = 0, y = 0, n = 0; for (const p of r.polis) for (const [a, b] of p[0]) { x += a; y += b; n++; } return [y / n, x / n]; }

// pre = prefixo dos elementos: 'viv' (aba Relatório) ou 'vivp' (aba Projeto)
const vivSite = (v, t) => v.tipo !== 'J' ? '' : `<a href="https://www.google.com/search?q=${encodeURIComponent(`${(t && t.fantasia) || v.nome} ${v.mun} ${v.uf} mudas`)}" target="_blank" rel="noopener noreferrer">procurar site</a>`;
async function mostrarViveiros(pre = 'viv') {
  const r = window.regeneracao && window.regeneracao.estado(); if (!r) return;
  const out = $(pre + '-res'), [lat, lon] = vivCentro(r), soN = $(pre + '-nat').checked;
  out.innerHTML = '<p class="sub">Procurando…</p>';
  for (let i = 0; i < 20 && !r.bases; i++) await new Promise(s => setTimeout(s, 500));   // bases oficiais ainda chegando
  const uf = r.bases && r.bases.uf;
  if (!uf && !r.bases) (async () => { for (let i = 0; i < 360 && !r.bases; i++) await new Promise(s => setTimeout(s, 500)); if (r.bases && r.bases.uf && window.regeneracao.estado() === r && $(pre + '-res') && $(pre + '-res').innerHTML) mostrarViveiros(pre); })();
  try {
    const x = await viveirosPerto(lat, lon, uf, { n: 15, soNativas: soN });
    out.innerHTML = `<p>${uf ? `<b>${x.noUF.toLocaleString('pt-BR')}</b> produtores de mudas com inscrição válida no RENASEM em ${esc(uf)} (${x.noUFnativas} com nome de viveiro florestal, ambiental ou de instituição).` : 'Estado ainda não identificado (as bases oficiais estão chegando).'}${uf && x.ufs.length && !x.ufs.includes(uf) ? ` <b>A lista desta prévia ainda cobre só ${x.ufs.join(', ')}; ${esc(uf)} entra na próxima atualização.</b>` : ''} ${x.ate50} a até 50 km e ${x.ate100} a até 100 km da área${soN ? ', contando só os de nome florestal, ambiental ou de instituição' : ''}.</p>
      <div class="viv-rol" tabindex="0" role="region" aria-label="Lista de viveiros"><table class="viv"><tr><th>Município</th><th>Distância da área</th><th>Produtor</th><th>Contato</th><th>Site</th></tr>${x.lista.map((v, i) => `<tr><td>${esc(v.mun)}/${v.uf}</td><td>${fmtKm(v.km)}</td><td>${esc(vivNome(v))}${v.nativa ? ' <span class="tag-n">florestal/nativas</span>' : v.inst ? ' <span class="tag-n">instituição</span>' : ''}<br><small>RENASEM ${esc(v.ren)}, até ${fmtData(v.val)}${v.cnpj ? ` · CNPJ ${fmtCNPJ(v.cnpj)}` : ''}</small></td><td id="${pre}-t${i}">${v.cnpj ? '<small>buscando…</small>' : '<small>pela consulta do RENASEM</small>'}</td><td id="${pre}-s${i}">${vivSite(v)}</td></tr>`).join('')}</table></div>
      ${x.privados.length ? `<p class="sub"><b>Possíveis viveiros privados</b> (usinas com produção de mudas para uso próprio; em geral não vendem, por isso sem contato): ${x.privados.map(v => `${esc(v.nome)} (${esc(v.mun)}/${v.uf}, ${fmtKm(v.km)})`).join('; ')}.</p>` : ''}
      <p class="fonte">Fonte: MAPA, RENASEM, consulta pública de inscritos, atividade “Produtor de Mudas” (consultado em ${fmtData(x.consulta)}${x.ufs.length < 27 ? '; estados nesta versão: ' + x.ufs.join(', ') : ''}). Distância em linha reta até a sede do município do produtor. O RENASEM traz produtores de mudas de qualquer espécie (frutíferas, café, cana, eucalipto): ligue e pergunte por mudas nativas e pela lista de espécies. Telefone e e-mail: só de empresas fora do MEI, como estão nos dados públicos do CNPJ (Receita Federal, via BrasilAPI). Produtor pessoa física aparece sem nome nem CPF (LGPD); o contato sai na <a href="https://sistemasweb.agricultura.gov.br/renasem/" target="_blank" rel="noopener">consulta do RENASEM</a> pelo número. A Lei nº 10.711/2003 (arts. 8º e 19) exige que quem produz e vende mudas esteja inscrito no RENASEM.</p>`;
    x.lista.forEach(async (v, i) => { if (!v.cnpj) return; const t = await telefoneCNPJ(v.cnpj), el = $(pre + '-t' + i); if (!el) return;
      el.innerHTML = t && (t.tel || t.email) ? [t.tel && esc(t.tel), t.email && `<a href="mailto:${esc(t.email)}">${esc(t.email)}</a>`, t.fantasia && `<small>${esc(t.fantasia)}</small>`].filter(Boolean).join('<br>') : t && t.mei ? '<small>MEI: pela consulta do RENASEM</small>' : '<small>sem telefone público</small>';
      const s = $(pre + '-s' + i); if (s && t && t.fantasia) s.innerHTML = vivSite(v, t); });
    camadaViveiros(x.todos);
  } catch (e) { out.innerHTML = `<p class="nota">${esc(e.message)}</p>`; }
}

// camada no mapa: um círculo por município, tamanho pelo nº de produtores
function camadaViveiros(todos) {
  const mapa = window.regeneracao && window.regeneracao.mapa; if (!mapa || VIV_CAMADA) return;
  const g = {}; todos.forEach(v => { const k = v.mun + '/' + v.uf; (g[k] = g[k] || { lat: v.lat, lon: v.lon, n: 0, nat: 0, nomes: [] }).n++; if (v.nativa || v.inst) g[k].nat++; if (v.tipo === 'J' && g[k].nomes.length < 6) g[k].nomes.push(v.nome); });
  VIV_CAMADA = L.layerGroup(Object.entries(g).map(([k, o]) => L.circleMarker([o.lat, o.lon], { radius: 4 + Math.min(10, Math.sqrt(o.n) * 1.6), color: '#fff', weight: 1, fillColor: o.nat ? '#2e7d32' : '#c77700', fillOpacity: .85, pmIgnore: true })
    .bindPopup(`<b>${esc(k)}</b><br>${o.n} produtor(es) de mudas no RENASEM${o.nat ? `, ${o.nat} com nome florestal, ambiental ou de instituição` : ''}${o.nomes.length ? '<br><small>' + o.nomes.map(esc).join('<br>') + (o.n > o.nomes.length ? '<br>…' : '') + '</small>' : ''}`)));
  VIV_CAMADA.addTo(mapa);
  const c = window.regeneracao.ctl && window.regeneracao.ctl(); if (c && c.addOverlay) c.addOverlay(VIV_CAMADA, 'Viveiros RENASEM (por município)');
}

// bloco do PRAD: os 10 mais próximos, com telefone de empresa quando houver
async function viveirosPRAD(r) {
  const [lat, lon] = vivCentro(r), x = await viveirosPerto(lat, lon, r.bases && r.bases.uf, { n: 10 });
  await Promise.all(x.lista.map(async v => { v.tel = v.cnpj ? await Promise.race([telefoneCNPJ(v.cnpj), new Promise(s => setTimeout(() => s(null), 9000))]) : null; }));
  return x;
}

function iniciarViveiros() {
  const b = $('b-viv'); if (!b) return;
  b.onclick = () => mostrarViveiros('viv'); $('viv-nat').onchange = () => { if ($('viv-res').innerHTML) mostrarViveiros('viv'); };
}
iniciarViveiros();

// aba Projeto: o mesmo botão, perto de onde se decide o plantio
function ligarViveirosProjeto() {
  const b = $('b-vivp'); if (!b) return;
  b.onclick = () => mostrarViveiros('vivp'); $('vivp-nat').onchange = () => { if ($('vivp-res').innerHTML) mostrarViveiros('vivp'); };
}
