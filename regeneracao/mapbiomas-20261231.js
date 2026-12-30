// Regenera · uso e cobertura do MapBiomas, Coleção 11 (30 m), no município-base
// Camadas da parte "m" dos tiles (scripts/10): cobertura de 1985, 2008 e 2017–2025 e vegetação secundária de 2017–2025,
// com os códigos oficiais, sem reclassificar. O dado é de 30 m: aqui cada pixel dele se repete na grade de 9,4 m.
let MB11 = null, MB11_BXY = null, anoMB = 2025;
// código da legenda da Coleção 11 → [nome, cor oficial, grupo]. Grupos: n vegetação nativa, u uso humano, s silvicultura, a água, x não observado
const MB_CLS = {
  3: ['Formação florestal', '#1f8d49', 'n'], 4: ['Formação savânica', '#7dc975', 'n'], 5: ['Mangue', '#04381d', 'n'], 6: ['Floresta alagável', '#007785', 'n'], 7: ['Savana alagada', '#228c70', 'n'],
  49: ['Restinga arbórea', '#02d659', 'n'], 12: ['Formação campestre', '#d6bc74', 'n'], 77: ['Formação herbáceo-arbustiva', '#86b074', 'n'], 11: ['Campo alagado e área pantanosa', '#519799', 'n'], 84: ['Marisma', '#81dbbf', 'n'],
  50: ['Restinga herbácea ou arbustiva', '#ffaa5f', 'n'], 32: ['Apicum', '#fc8114', 'n'], 29: ['Afloramento rochoso', '#ad5100', 'n'],
  15: ['Pastagem', '#edde8e', 'u'], 20: ['Cana', '#db7093', 'u'], 39: ['Soja', '#f5b3c8', 'u'], 40: ['Arroz', '#c71585', 'u'], 62: ['Algodão', '#ff69b4', 'u'], 41: ['Outras lavouras temporárias', '#f54ca9', 'u'], 46: ['Café', '#d68fe2', 'u'],
  47: ['Citros', '#9932cc', 'u'], 35: ['Dendê', '#9065d0', 'u'], 48: ['Outras lavouras perenes', '#e6ccff', 'u'], 9: ['Silvicultura', '#7a5900', 's'], 21: ['Mosaico de usos', '#ffefc3', 'u'],
  23: ['Praia, duna e areal', '#ffa07a', 'u'], 24: ['Área urbanizada', '#d4271e', 'u'], 30: ['Mineração', '#9c0027', 'u'], 75: ['Usina fotovoltaica', '#757272', 'u'], 91: ['Parque eólico', '#403d3e', 'u'], 25: ['Outras áreas não vegetadas', '#db4d4f', 'u'],
  33: ['Rio, lago e oceano', '#2532e4', 'a'], 31: ['Aquicultura', '#091077', 'a'],
};
const mbHex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mbG = c => (MB_CLS[c] || [])[2] || 'x';
const temMB = () => !!(MUN && IDX && IDX.mapbiomas && IDX.partes && IDX.partes.m);
const mbFonte = () => `Projeto MapBiomas, Coleção ${IDX.mapbiomas.colecao} (30 m)`;
async function carregarMB() {
  if (!temMB() || !BXY) return null;
  const b = BXY, k = b.join('_'); if (MB11 && MB11_BXY === k) return MB11;
  const v = await lerParte('m', ...b); if (b !== BXY) return carregarMB();   // trocou de bloco no meio: lê de novo
  MB11_BXY = k; return MB11 = v;
}
const mbCob = (ano, i) => { const k = IDX.mapbiomas.cobertura.indexOf(ano), v = k < 0 ? 0 : MB11[k * NN + i]; return v === 255 ? 0 : v; };
const mbSec = (ano, i) => { const k = IDX.mapbiomas.secundaria.indexOf(ano), v = k < 0 ? 0 : MB11[(IDX.mapbiomas.cobertura.length + k) * NN + i]; return v === 255 ? 0 : v; };

// ---------- critérios 1 e 2 do Monitor da Recuperação (factsheet de 23/10/2025, p. 6 a 8) ----------
// 1. classe que predomina hoje: nativa aceita; pastagem, mosaico e água inconclusivo; lavoura, silvicultura e área não vegetada negado
const mbCrit1 = c => mbG(c) === 'n' ? 'A' : [15, 21].includes(c) || 'ax'.includes(mbG(c)) ? 'I' : 'N';
// 2. transição que predomina entre o ano de início e hoje. "Sem transição" também concorre, por área; o factsheet não detalha esse ponto
function mbTrans(c0, c1) {
  const a = mbG(c0), b = mbG(c1);
  if (a === 'x' || b === 'x') return 'x';
  if (b === 's' && a !== 's') return 'silv';
  if (b === 'a' && a !== 'a') return 'agua+';
  if (a === 'a' && b !== 'a') return 'agua-';
  if (a === 'n' && b === 'u') return 'perda';
  if (a !== 'n' && b === 'n') return 'ganho';
  return 'nada';
}
const MB_TRANS = { ganho: ['uso humano → vegetação nativa', 'A'], perda: ['vegetação nativa → uso humano', 'N'], silv: ['ganho de silvicultura', 'N'], 'agua+': ['aumento de água', 'I'], 'agua-': ['redução de água', 'I'], nada: ['sem transição', 'I'], x: ['não observado', 'I'] };
// resultado final pela tabela do factsheet, na ordem ΔEVI, transição, classe (A aceito, I inconclusivo, N negado).
// A combinação "I I A" aparece lá duas vezes, como compatível e como inconclusivo: ficamos com inconclusivo, a leitura mais prudente.
const MB_FINAL = { AAA: 'Muito compatível', IAA: 'Compatível', AIA: 'Compatível', AII: 'Compatível', IAI: 'Compatível', AAI: 'Compatível',
  NNN: 'Não compatível', INN: 'Não compatível', NIN: 'Não compatível', IIN: 'Não compatível', ANN: 'Não compatível', AIN: 'Não compatível', NNI: 'Não compatível' };
const mbFinal = (evi, trans, classe) => MB_FINAL[evi + trans + classe] || 'Inconclusivo';

// resumo da área: classe que predomina, transição e quanto era vegetação nativa em cada ano
async function mbDaArea(r, inicio) {
  if (!temMB() || !r || r.fora || !r.idx || !r.idx.length) return null;
  await carregarMB(); if (!MB11) return null;
  const anos = IDX.mapbiomas.cobertura, fim = anos.at(-1), n = r.idx.length;
  const conta = f => { const o = {}; for (const i of r.idx) { const v = f(i); o[v] = (o[v] || 0) + 1; } return Object.entries(o).map(([k, v]) => [k, v / n]).sort((a, b) => b[1] - a[1]); };
  const cls = conta(i => mbCob(fim, i)).map(([c, f]) => [+c, f]);
  if (!cls.some(([c]) => c)) return null;   // sem dado aqui
  const nativa = anos.map(a => [a, r.idx.reduce((s, i) => s + (mbG(mbCob(a, i)) === 'n'), 0) / n]);
  const trans = anos.includes(inicio) && inicio < fim ? conta(i => mbTrans(mbCob(inicio, i), mbCob(fim, i))) : [];
  const sec = r.idx.reduce((s, i) => s + [3, 5].includes(mbSec(fim, i)), 0) / n;   // 3 secundária, 5 recuperação para secundária
  return { fim, inicio, cls, nativa, trans, sec, px30: Math.round(r.areaHa * 1e4 / 900) };
}

// ---------- painel de mapas ----------
function registrarMB() {
  const ind = { get indisponivel() { return temMB() ? '' : 'Ainda não disponível neste local.'; } };
  registrar('mapbiomas', Object.assign(Object.create(ind), { g: 'veg', n: 'Uso e cobertura (MapBiomas)', precisaBloco: true, so: 'mun',
    extra: () => temMB() ? `<select id="pm-ano-mb" aria-label="Ano do mapa do MapBiomas">${IDX.mapbiomas.cobertura.map(a => `<option ${a === anoMB ? 'selected' : ''}>${a}</option>`).join('')}</select>` : '',
    criar: async () => { await carregarMB(); return overlayGrade(pintar(i => { const c = MB_CLS[mbCob(anoMB, i)]; return c ? [...mbHex(c[1]), 200] : null; }), .85); },
    leg: () => { const v = new Set(); if (MB11) for (let i = 0; i < NN; i++) v.add(mbCob(anoMB, i)); return legItens([...v].filter(c => MB_CLS[c]).map(c => [MB_CLS[c][1], MB_CLS[c][0].toLowerCase()])) + `<p class="fonte">${esc(mbFonte())}, ano ${anoMB}. Árvore plantada em linha pode aparecer como floresta: conferir na imagem.</p>`; } }));
  registrar('mbsec', Object.assign(Object.create(ind), { g: 'veg', n: 'Vegetação secundária 2025 (MapBiomas)', precisaBloco: true, so: 'mun',
    criar: async () => { await carregarMB(); const C = { 2: [31, 90, 60, 170], 3: [150, 215, 60, 210], 5: [255, 235, 90, 220] }; return overlayGrade(pintar(i => C[mbSec(2025, i)] || null), .85); },
    leg: () => legItens([[[31, 90, 60], 'vegetação primária'], [[150, 215, 60], 'vegetação secundária'], [[255, 235, 90], 'recuperação para secundária']]) + `<p class="fonte">${esc(mbFonte())}, desmatamento e vegetação secundária. Primária, aqui, é a que já estava no começo da série do satélite.</p>` }));
}
