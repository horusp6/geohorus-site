/* ============================================================================
   PradMotor: modelo de crescimento e regeneração, árvore por árvore.
   Não depende do jogo nem da tela: roda no navegador, no Node ou dentro de outra ferramenta.

   Cada árvore é um indivíduo: espécie, posição, idade, altura, copa, vigor genético, qualidade da muda, origem e estado.
   Passo de 1 mês. Área de 100 x 100 m (1 ha), em malha de 2 m para luz, capim e solo.
   A mata vizinha fica do lado y < 0; o riacho, do lado y > 100.

   Origem dos números: revisao/*.json. O código entre colchetes (ex.: [A15]) é a ficha.
   [N] = estimativa nossa: a literatura dá só a direção. Não citar os [N] como dado publicado.
   ============================================================================ */
(function (raiz) {
'use strict';
const N = 50, CEL = 2, LADO = 100, NC = N * N;

/* ---------- espécies ----------
   g: P pioneira/recobridora, S secundária, T tardia
   H,k,p: altura H·(1-e^(-k·anos))^p, ajuste nosso sobre pontos medidos [A15 A17 A20 A33-A40 A51 A54 A59]
   a,b: copa em m² = 10^(a + b·log10(altura)); aroeira e capixingui de [A14], ingá ajustada a A14 e A20, demais [N]
   tau: densidade da copa (luz que passa = e^-tau); ingá e aroeira de [B29], demais [N]
   lc: luz mínima para crescer (0 a 1) [N, ordem segue A41-A62]
   enc: encharcamento 0 não aguenta, 1 aguenta um pouco, 2 vai bem [F58-F63, A42-A52]
   seca: 0 sente muito, 1 normal, 2 aguenta [N]
   via: quem espalha a semente · sg: semente grande · mat: anos até frutificar
   fr: meses de fruto no Nordeste quando há fonte [F37-F43] · vida: anos · for: preferência da saúva [C03 C17]
   ad: ganho com adubo em solo pobre [F64-F68, C58] */
const SP = {
 embauba:   {n:'Embaúba',c:'Cecropia pachystachya',g:'P',H:15,k:.13,p:1,a:-.55,b:1.55,tau:.75,lc:.24,enc:2,seca:0,via:'ave',mat:4,fr:[5,6,7,8],fl:[1,2,3],vida:25,for:.3,ad:.4},
 aroeira:   {n:'Aroeira-pimenteira',c:'Schinus terebinthifolia',g:'P',H:7.5,k:.27,p:1,a:.1,b:1.2,tau:1.1,lc:.2,enc:1,seca:2,via:'ave',mat:2,fr:[6,7,8],fl:[4,5],vida:22,for:1,ad:.4},
 capixingui:{n:'Capixingui',c:'Croton floribundus',g:'P',H:10.5,k:.18,p:1,a:-.4755,b:2.1516,tau:1.7,lc:.2,enc:0,seca:1,via:'explode',mat:3,fr:[12,1,2,3],fl:[10,11],vida:22,for:1,ad:.45},
 inga:      {n:'Ingá-mirim',c:'Inga marginata',g:'P',H:12.5,k:.135,p:1,a:.204,b:1.45,tau:2.6,lc:.12,enc:2,seca:0,via:'ave',sg:1,mat:4,fr:[12,1,2,3],fl:[9,10],vida:40,for:1,ad:.25,fixa:1},
 urucum:    {n:'Urucum',c:'Bixa orellana',g:'P',H:4.5,k:.35,p:1,a:-.1,b:1.5,tau:1.3,lc:.2,enc:1,seca:1,via:'ave',mat:2,fr:[1,2,3],fl:[10,11],vida:20,for:1,ad:.4},
 paupombo:  {n:'Cupiúba',c:'Tapirira guianensis',g:'S',H:18,k:.075,p:1.25,a:-.35,b:1.65,tau:1.7,lc:.1,enc:2,seca:0,via:'ave',mat:6,fr:[4,5,6,7],fl:[11,12],vida:60,for:1,ad:.15},
 jenipapo:  {n:'Jenipapo',c:'Genipa americana',g:'S',H:14,k:.1,p:1.35,a:-.5,b:1.6,tau:1.5,lc:.12,enc:1.5,seca:1,via:'cutia',sg:1,mat:6,fr:[2,3,4,5],fl:[10,11],vida:80,for:1,ad:.2},
 munguba:   {n:'Munguba',c:'Pachira aquatica',g:'S',H:12,k:.1,p:1.2,a:-.3,b:1.6,tau:1.6,lc:.13,enc:2,seca:0,via:'cutia',sg:1,mat:6,fr:[1,2],fl:[9,10],vida:60,for:1,ad:.15},
 araca:     {n:'Araçá',c:'Psidium cattleyanum',g:'S',H:6.5,k:.12,p:1.1,a:-.2,b:1.4,tau:1.5,lc:.1,enc:1,seca:1,via:'ave',mat:4,fr:[2,3,4,5],fl:[10,11],vida:50,for:1,ad:.15,ferrugem:1},
 pitanga:   {n:'Pitanga',c:'Eugenia uniflora',g:'S',H:7,k:.1,p:1.05,a:-.15,b:1.4,tau:1.8,lc:.07,enc:1,seca:1,via:'ave',mat:4,fr:[10,11,12],fl:[8,9],vida:50,for:1,ad:.1,ferrugem:1},
 caja:      {n:'Cajá',c:'Spondias mombin',g:'S',H:24,k:.065,p:1.1,a:-.35,b:1.55,tau:1.3,lc:.18,enc:1,seca:1,via:'cutia',sg:1,mat:7,fr:[5,6,7,8],fl:[1,2],vida:90,for:1,ad:.15},
 visgueiro: {n:'Visgueiro',c:'Parkia pendula',g:'S',H:28,k:.065,p:1.1,a:-.2,b:1.6,tau:1.2,lc:.18,enc:0,seca:1,via:'cutia',sg:1,mat:10,fr:[10,11,12,1],fl:[7,8],vida:120,for:1,ad:.1},
 cedro:     {n:'Cedro',c:'Cedrela fissilis',g:'S',H:23,k:.05,p:1.2,a:-.6,b:1.6,tau:1.4,lc:.1,enc:0,seca:1,via:'vento',mat:10,fr:[7,8],fl:[10,11],vida:150,for:2,ad:.1,broca:1},
 pauferro:  {n:'Pau-ferro',c:'Libidibia ferrea',g:'S',H:14,k:.07,p:1.2,a:-.35,b:1.6,tau:1.2,lc:.16,enc:0,seca:2,via:'cutia',mat:7,fr:[7,8,9,10],fl:[12,1],vida:90,for:1,ad:.1},
 oiti:      {n:'Oiti',c:'Moquilea tomentosa',g:'T',H:14,k:.07,p:1.2,a:-.3,b:1.65,tau:2.2,lc:.07,enc:1,seca:2,via:'cutia',sg:1,mat:7,fr:[1,2,3],fl:[7,8],vida:120,for:1,ad:.05},
 jatoba:    {n:'Jatobá',c:'Hymenaea courbaril',g:'T',H:21,k:.055,p:1.2,a:-.53,b:1.8,tau:1.8,lc:.06,enc:0,seca:2,via:'cutia',sg:1,mat:10,fr:[8,9,10],fl:[2,3],vida:200,for:1,ad:.03},
 ipe:       {n:'Ipê-amarelo',c:'Handroanthus serratifolius',g:'T',H:18,k:.045,p:1.3,a:-.55,b:1.65,tau:1.1,lc:.1,enc:0,seca:2,via:'vento',mat:8,fr:[11,12],fl:[9,10],vida:150,for:1,ad:.05},
 piuva:     {n:'Ipê-roxo',c:'Handroanthus impetiginosus',g:'T',H:17,k:.045,p:1.3,a:-.55,b:1.65,tau:1.1,lc:.1,enc:0,seca:2,via:'vento',mat:8,fr:[10,11],fl:[7,8],vida:150,for:1,ad:.05},
 paubrasil: {n:'Pau-brasil',c:'Paubrasilia echinata',g:'T',H:15,k:.045,p:1.2,a:-.45,b:1.6,tau:1.6,lc:.04,enc:0,seca:1,via:'explode',mat:8,fr:[10,11,12,1],fl:[8,9],vida:200,for:1,ad:.03},
 jacaranda: {n:'Jacarandá-da-bahia',c:'Dalbergia nigra',g:'T',H:19,k:.055,p:1.2,a:-.5,b:1.6,tau:1.2,lc:.1,enc:0,seca:1,via:'vento',mat:9,fr:[8,9],fl:[10,11],vida:150,for:1,ad:.05,fixa:1},
 sucupira:  {n:'Sucupira',c:'Bowdichia virgilioides',g:'T',H:14,k:.05,p:1.2,a:-.45,b:1.6,tau:1.2,lc:.14,enc:0,seca:2,via:'vento',mat:9,fr:[12,1,2,3,4],fl:[9,10],vida:120,for:1,ad:.03,fixa:1},
 // só chegam pela mata vizinha (não estão à venda nem no viveiro). Todas com ocorrência em AL (Flora e Funga do Brasil). Crescimento [N]
 murici:    {n:'Murici-da-mata',c:'Byrsonima sericea',g:'S',H:12,k:.08,p:1.1,a:-.35,b:1.6,tau:1.5,lc:.14,enc:1,seca:2,via:'ave',mat:6,fr:[2,3,4],fl:[10,11],vida:50,for:1,ad:.05,mata:1},
 crindiuva: {n:'Crindiúva',c:'Trema micranthum',g:'P',H:8,k:.28,p:1,a:-.2,b:1.6,tau:1.1,lc:.24,enc:1,seca:1,via:'ave',mat:2,fr:[1,2,3,4,5],fl:[11,12],vida:14,for:1,ad:.3,mata:1.4},
 lacre:     {n:'Lacre',c:'Vismia guianensis',g:'P',H:6,k:.2,p:1,a:-.3,b:1.6,tau:1.2,lc:.2,enc:1,seca:1,via:'ave',mat:3,fr:[1,2,3],fl:[10,11],vida:20,for:1,ad:.2,mata:1.2},
 camboata:  {n:'Camboatá',c:'Cupania oblongifolia',g:'S',H:11,k:.075,p:1.15,a:-.45,b:1.6,tau:1.7,lc:.08,enc:1,seca:1,via:'ave',mat:7,fr:[10,11,12],fl:[4,5],vida:60,for:1,ad:.05,mata:1},
 mundururu: {n:'Mundururu',c:'Miconia prasina',g:'S',H:5,k:.14,p:1,a:-.3,b:1.5,tau:1.4,lc:.08,enc:1,seca:0,via:'ave',mat:3,fr:[2,3,4,5],fl:[9,10],vida:25,for:1,ad:.05,mata:1.4},
 cafezinho: {n:'Cafezinho-do-mato',c:'Casearia sylvestris',g:'S',H:7,k:.1,p:1,a:-.35,b:1.5,tau:1.4,lc:.08,enc:1,seca:1,via:'ave',mat:4,fr:[9,10,11],fl:[7,8],vida:40,for:1,ad:.05,mata:1.2},
 carrapeta: {n:'Carrapeta',c:'Guarea guidonia',g:'T',H:15,k:.06,p:1.2,a:-.35,b:1.6,tau:2,lc:.05,enc:2,seca:0,via:'ave',mat:8,fr:[11,12,1],fl:[2,3],vida:90,for:1,ad:.05,mata:.7},
 imbiriba:  {n:'Imbiriba',c:'Eschweilera ovata',g:'T',H:16,k:.045,p:1.2,a:-.5,b:1.6,tau:1.8,lc:.04,enc:1,seca:1,via:'cutia',sg:1,mat:10,fr:[2,3,4],fl:[9,10],vida:150,for:1,ad:.03,mata:.8},
 sambacuim: {n:'Sambacuim',c:'Didymopanax morototoni',g:'S',H:18,k:.09,p:1.1,a:-.75,b:1.5,tau:1,lc:.18,enc:0,seca:1,via:'ave',mat:7,fr:[3,4,5],fl:[10,11],vida:50,for:1,ad:.1,mata:.8},
 praiba:    {n:'Praíba',c:'Simarouba amara',g:'S',H:20,k:.08,p:1.1,a:-.6,b:1.55,tau:1.2,lc:.14,enc:0,seca:1,via:'ave',mat:7,fr:[2,3,4],fl:[10,11],vida:70,for:1,ad:.1,mata:.8},
 louro:     {n:'Louro',c:'Ocotea glomerata',g:'T',H:15,k:.06,p:1.15,a:-.45,b:1.6,tau:1.7,lc:.05,enc:1,seca:0,via:'ave',mat:8,fr:[1,2,3],fl:[8,9],vida:100,for:1,ad:.03,mata:.9},
 conduru:   {n:'Conduru',c:'Brosimum guianense',g:'T',H:17,k:.045,p:1.2,a:-.5,b:1.6,tau:1.8,lc:.04,enc:1,seca:1,via:'ave',mat:10,fr:[1,2],fl:[9,10],vida:150,for:1,ad:.03,mata:.7},
 caboata:   {n:'Caboatã-de-rego',c:'Cupania racemosa',g:'S',H:10,k:.075,p:1.1,a:-.45,b:1.55,tau:1.6,lc:.07,enc:1,seca:1,via:'ave',mat:6,fr:[11,12,1],fl:[5,6],vida:60,for:1,ad:.05,mata:.9},
 // exótica invasora: precisa ser controlada
 leucena:   {n:'Leucena (invasora)',c:'Leucaena leucocephala',g:'P',H:9,k:.25,p:1,a:-.4,b:1.6,tau:1,lc:.2,enc:0,seca:2,via:'explode',mat:2,fr:[7,8,9,10],fl:[2,3],vida:30,for:.3,ad:.2,exotica:1}
};
const NATIVAS = Object.keys(SP).filter(s => !SP[s].exotica);
const DA_MATA = NATIVAS.filter(s => SP[s].mata || ['embauba','aroeira','paupombo','jenipapo','inga','pitanga','caja','visgueiro','sucupira','ipe'].includes(s));

/* ---------- terreno ---------- */
const ZONAS = {
 mata:   {n:'Beira da mata',     comp:.35, fert:.5,  capim:.5,  cap:110, desc:'Encostada no fragmento, com plantinhas nascendo sozinhas.'},
 encosta:{n:'Encosta',           comp:.75, fert:.25, capim:.85, cap:60,  desc:'Pasto velho pisado, com um rasgo de erosão.'},
 margem: {n:'Margem do riacho',  comp:.4,  fert:.55, capim:.95, cap:120, desc:'Braquiária alta até a beira da água.'},
 brejo:  {n:'Nascente e brejo',  comp:.2,  fert:.6,  capim:.65, cap:220, desc:'Chão escuro e mole em volta do olho d’água.'}
};
// chão que existe mas não se planta (área real): mata em pé, água, construção ou fora da divisa. Fica escondido de quem percorre ZONAS
Object.defineProperty(ZONAS, 'fora', {value: {n: 'Fora do plantio', comp: .4, fert: .4, capim: 0, cap: 100, desc: ''}, enumerable: false});
function zonaDe(x, y) {
  if (y < 22) return 'mata';
  const borda = 60 + 6 * Math.sin(x / 11);
  if (x < 36 && y > 56 - 5 * Math.cos(x / 9)) return 'brejo';
  return y < borda ? 'encosta' : 'margem';
}
// chuva média mensal, mm. Forma do regime da Zona da Mata de Alagoas (chuva de abril a agosto). Valores arredondados [N]
const CHUVA = [0, 60, 75, 130, 200, 270, 290, 270, 165, 95, 50, 40, 45];
const ETP = 115;

/* ---------- manchas de solo ----------
   Dentro de cada parte o chão muda de um ponto para outro. A direção de cada efeito é a dos manuais de solo
   (areia guarda pouca água e pouco nutriente, barro segura água e endurece, cascalho é raso); os valores são do jogo [N].
   fert, comp: quanto soma no começo · agua: quanto o solo guarda · capim: até onde a braquiária fecha · vigor: ritmo de crescimento */
const SOLOS = [
 {k: 'comum',    n: 'Terra comum',   fert: .01,  comp: 0,    agua: 1,    capim: 1,  vigor: 1,   d: 'Nem boa nem ruim. A planta cresce no ritmo normal.'},
 {k: 'areia',    n: 'Areia',         fert: -.2,  comp: -.18, agua: .7,   capim: .72, vigor: .87,  d: 'Solta, mas não segura água nem adubo. A muda sente a seca primeiro aqui.'},
 {k: 'barro',    n: 'Barro',         fert: .02,  comp: .2,   agua: 1.12, capim: 1,  vigor: .95,   d: 'Segura água e endurece quando seca. A raiz desce devagar.'},
 {k: 'boa',      n: 'Terra preta',   fert: .22,  comp: -.12, agua: 1.15, capim: 1.05, vigor: 1.1, d: 'Escura, fofa e cheia de matéria orgânica. É onde tudo cresce mais.'},
 {k: 'cascalho', n: 'Cascalho',      fert: -.14, comp: .1,   agua: .66,  capim: .6,  vigor: .8,  d: 'Raso e pedregoso. Só as mais rústicas arrancam.'}];
/* quanto de cada mancha cabe em cada parte: [areia, barro, terra preta, cascalho] */
const MISTURA = {mata: [.1, .1, .3, .03], encosta: [.17, .27, .07, .15], margem: [.26, .1, .24, .02], brejo: [.1, .08, .34, 0], fora: [0, 0, 0, 0]};
/* ruído suave preso à semente: não usa o sorteio da partida */
function ruido(sem, x, y) { const h = (i, j) => (mist(sem, i, j) >>> 0) / 4294967296, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; }
function manchas(E) { const S = E.solo = new Array(NC).fill(0), campo = [1, 2, 3, 4].map(k => { const o = new Float32Array(NC); for (let c = 0; c < NC; c++) { const x = c % N, y = c / N | 0; o[c] = ruido(E.base + k * 977, x / 6.5, y / 6.5) * .72 + ruido(E.base + k * 1301, x / 2.4, y / 2.4) * .28; } return o; });
  for (const z of [...Object.keys(ZONAS), 'fora']) { const cs = []; for (let c = 0; c < NC; c++) if (E.zona[c] === z) cs.push(c); MISTURA[z].forEach((q, i) => { if (!q || !cs.length) return; const livres = cs.filter(c => !S[c]).sort((a, b) => campo[i][b] - campo[i][a]); for (const c of livres.slice(0, Math.round(cs.length * q))) S[c] = i + 1; }); }
  for (let c = 0; c < NC; c++) { const s = SOLOS[S[c]]; if (!S[c] && E.zona[c] === 'fora') continue; E.fert[c] = cl(E.fert[c] + s.fert, .05, .85); E.comp[c] = cl(E.comp[c] + s.comp, .05, 1); if (!E.real) E.cap[c] = cl(E.cap[c] * (s.capim < 1 ? .5 + s.capim / 2 : 1), .05, 1); } return E; }
const soloEm = (E, c) => SOLOS[E.solo ? E.solo[c] : 0];

/* ---------- relevo ----------
   Cada sítio tem o seu: morro na mata, um ombro na encosta, a grota do rasgo de erosão e a baixa da nascente. Presos à semente; formas do jogo [N].
   Área real: a altura vem do modelo de elevação lido no satélite. Fica fora de E de propósito, porque dá para refazer sempre igual.
   umi: quanto o lugar guarda de água em relação à média da parte (topo seca antes, baixa junta) · decl: declive, em metro por metro */
const SITIO = {x0: -26, y0: -26, x1: 126, y1: 118};
const liso = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
function alturaSitio(b, x, y) { if (y > 100) return y < 108.5 ? -.8 : -.8 + 2.6 * liso(108.5, 118, y); const q = k => ruido(b + 5000, k, 0), sino = (cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2), some = 1 - liso(74, 97, y);
  let h = 13 * Math.pow(cl(1 - y / 104, 0, 1.24), 1.15); h += (7 + 4 * q(1)) * sino(70 + 22 * q(2), 2 + 16 * q(3), 25, 22) + (4 + 3 * q(4)) * sino(12 + 20 * q(5), 26 + 12 * q(6), 17, 15) - 2.6 * sino(16, 78, 24, 17) * liso(40, 70, y);
  h += some * ((ruido(b + 5100, x / 23 + 9, y / 23 + 9) - .5) * 5.5 + (ruido(b + 5200, x / 9 + 9, y / 9 + 9) - .5) * 1.1); const eixo = 62 + (y - 30) * .09 + 2.4 * Math.sin(y / 9), d = (x - eixo) / (6 + y * .03); return h - 3 * Math.exp(-d * d) * liso(14, 36, y) * (1 - liso(66, 92, y)); }
const _rel = new WeakMap();
function relevo(E) { let R = _rel.get(E); if (R) return R; const T = E.real;
  if (T) { let a = 1e9, b = -1e9; for (const v of T.alt) { a = Math.min(a, v); b = Math.max(b, v); } R = {a: T.alt, x0: -T.jan, y0: -T.jan, pas: T.pas, w: T.nj, h: T.nj}; }
  else { const w = SITIO.x1 - SITIO.x0 + 1, h = SITIO.y1 - SITIO.y0 + 1, a = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = alturaSitio(E.base, SITIO.x0 + i, SITIO.y0 + j); R = {a, x0: SITIO.x0, y0: SITIO.y0, pas: 1, w, h}; }
  R.min = 1e9; R.max = -1e9; for (const v of R.a) { if (v < R.min) R.min = v; if (v > R.max) R.max = v; }
  R.alt = (x, y) => { const u = cl((x - R.x0) / R.pas, 0, R.w - 1.001), v = cl((y - R.y0) / R.pas, 0, R.h - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, c = j * R.w + i, a = R.a; return (a[c] * (1 - f) + a[c + 1] * f) * (1 - g) + (a[c + R.w] * (1 - f) + a[c + R.w + 1] * f) * g; };
  const cota = R.cota = new Float32Array(NC), decl = R.decl = new Float32Array(NC), umi = R.umi = new Float32Array(NC); for (let c = 0; c < NC; c++) { const x = c % N * 2 + 1, y = (c / N | 0) * 2 + 1, h = cota[c] = R.alt(x, y); decl[c] = Math.hypot(R.alt(x + 2, y) - R.alt(x - 2, y), R.alt(x, y + 2) - R.alt(x, y - 2)) / 4; let m = 0; for (let k = 0; k < 8; k++) m += R.alt(x + 12 * Math.cos(k * .785), y + 12 * Math.sin(k * .785)) / 8; umi[c] = 1 + cl((m - h) / 2.5, -1, 1) * .14; }
  for (const z of [...Object.keys(ZONAS), 'fora']) { let t = 0, n = 0; for (let c = 0; c < NC; c++) if (E.zona[c] === z) { t += umi[c]; n++; } if (n) for (let c = 0; c < NC; c++) if (E.zona[c] === z) umi[c] *= n / t; }
  _rel.set(E, R); return R; }

/* ---------- utilidades ---------- */
function rng(E) { let t = (E.sem = (E.sem + 0x6D2B79F5) | 0); t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const gauss = E => { let u = 0; for (let i = 0; i < 6; i++) u += rng(E); return (u - 3) / .707; };
const poisson = (E, m) => { if (m <= 0) return 0; if (m > 30) return Math.max(0, Math.round(m + gauss(E) * Math.sqrt(m))); const L = Math.exp(-m); let k = 0, p = 1; do { k++; p *= rng(E); } while (p > L); return k - 1; };
const cel = (x, y) => (cl(y / CEL | 0, 0, N - 1)) * N + cl(x / CEL | 0, 0, N - 1);
const altura = (sp, anos) => { const s = SP[sp]; return s.H * Math.pow(1 - Math.exp(-s.k * anos), s.p); };
const areaCopa = (sp, h) => h < .15 ? .01 : Math.pow(10, SP[sp].a + SP[sp].b * Math.log10(h)) ;
// sorteio separado por assunto: cada mês e cada assunto partem de um ponto que só depende da semente do caso.
// Mudar uma decisão não embaralha a chuva, o fogo nem a sorte das outras plantas.
const mist = (a, b, c) => { let h = Math.imul(a ^ 0x9E3779B9, 374761393) + Math.imul(b + 1, 668265263) + Math.imul(c + 7, 1274126177) | 0; h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); return (h ^ h >>> 16) | 0; };
const ASS = {ano: 1, clima: 2, terra: 3, fogo: 4, bicho: 5, acao: 6};
const assunto = (E, k) => { E.sem = mist(E.base, E.t, ASS[k]); };
const lugar = t => (t.x * 10 | 0) * 1009 + (t.y * 10 | 0);
const pick = (E, arr) => arr[rng(E) * arr.length | 0];

const LIM = [.5, 1, 2, 3, 4.5, 6, 8, 10, 13, 16, 20, 99], NL = LIM.length;
const camada = h => { let i = 0; while (h > LIM[i]) i++; return i; };

/* ---------- criar ---------- */
function criar(op) {
  op = op || {};
  const E = {v: 2, base: (op.semente || 12345) | 0, sem: (op.semente || 12345) | 0, prim: {}, mes: op.ini || op.mes || 9, ini: op.ini || 0, ano: 1, t: 0, prox: 1,
    arv: [], mortas: [], cap: new Float32Array(NC), comp: new Float32Array(NC), fert: new Float32Array(NC), eros: new Float32Array(NC),
    coroa: new Float32Array(NC), luzC: new Float32Array(NC), cob: new Float32Array(NC), zona: [], agua: {mata: 80, encosta: 40, margem: 100, brejo: 200},
    chuva: 60, seca: 0, enc: {mata: 0, encosta: 0, margem: 0, brejo: 0}, fauna: {}, ninhos: [], gado: true, cerca: false, aceiro: 0, palicada: false, poleiros: [],
    real: op.real || null, clima: op.real && op.real.clima || null, log: [], mortes: {}, chegadas: {}, hist: [], paisagem: op.paisagem || 1, seco: 1, leuc: op.leucena === false ? 0 : 1};
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const c = j * N + i, x = i * CEL + 1, y = j * CEL + 1, z = E.real ? E.real.zona[c] : zonaDe(x, y), Z = ZONAS[z];
    E.zona[c] = z;
    const r = () => (rng(E) - .5);
    E.comp[c] = cl(Z.comp + r() * .25, 0, 1); E.fert[c] = cl(Z.fert + r() * .2, .05, 1); E.cap[c] = cl(Z.capim + r() * .25, .05, 1);
  }
  if (E.real) return criarReal(E, op);
  // rasgo de erosão na encosta
  if (op.manchas !== false) manchas(E);
  E.gully = []; { let x = 62, y = 30; while (y < 56) { E.gully.push(cel(x, y)); x += (rng(E) - .45) * 3; y += 2; } }
  for (const c of E.gully) { E.eros[c] = .8; E.cap[c] *= .2; }
  // formigueiros
  for (const [x, y] of [[24, 40], [71, 47], [52, 12], [80, 78]]) E.ninhos.push({x: x + (rng(E) - .5) * 8, y: y + (rng(E) - .5) * 8, f: 1, visto: 0});
  // regenerantes que já estão lá, abafados pelo capim e pelo gado
  const dens = {mata: .20, encosta: .012, margem: .06, brejo: .07}; // por m²: 2.000, 120, 600 e 700 por ha [ordem de B38]
  for (let c = 0; c < NC; c++) { const n = poisson(E, dens[E.zona[c]] * 4); for (let q = 0; q < n; q++) {
      const x = (c % N + rng(E)) * CEL, y = ((c / N | 0) + rng(E)) * CEL, z = E.zona[c];
      let sp = null; for (let t = 0; t < 12 && !sp; t++) { const s = pick(E, DA_MATA); if (z === 'brejo' ? SP[s].enc >= 1.5 : z === 'encosta' ? SP[s].seca >= 1 : true) sp = s; }
      const t = nova(E, sp || 'aroeira', x, y, 'regen', {h: .2 + rng(E) * rng(E) * 1.4, via: 'mata', idade: 6 + rng(E) * 30 | 0}); t.velha = 1;
  } }
  if (E.leuc) for (let i = 0; i < 5; i++) nova(E, 'leucena', 84 + rng(E) * 10, 62 + rng(E) * 8, 'regen', {h: 1 + rng(E) * 1.5, via: 'explode', idade: 20});
  luz(E);
  return op.corte ? cortar(E, op.corte) : E;
}
/* área real (area-real.js): capim, solo nu e distância da mata vêm do satélite; regenerantes, solo e formigueiros são estimados [N] */
function criarReal(E, op) {
  const T = E.real, livre = c => T.zona[c] !== 'fora'; E.gully = []; E.paisagem = T.paisagem; E.leuc = 0;
  for (let c = 0; c < NC; c++) { if (!livre(c)) { E.cap[c] = 0; continue; } E.cap[c] = cl(T.cap[c] + (rng(E) - .5) * .2, .05, 1); E.fert[c] = cl(E.fert[c] + (T.fert || 0), .05, 1); if (T.cel[c] === 5) { E.eros[c] = .4; E.comp[c] = cl(E.comp[c] + .2, 0, 1); } }
  if (op.manchas !== false) manchas(E);
  for (let i = 0, q = 0; i < 200 && q < 4; i++) { const x = rng(E) * 100, y = rng(E) * 100; if (livre(cel(x, y))) { E.ninhos.push({x, y, f: 1, visto: 0}); q++; } }
  for (let c = 0; c < NC; c++) if (livre(c)) { const z = E.zona[c], alto = T.cel[c] === 2; for (let q = poisson(E, T.reg[c] * 4); q > 0; q--) { let sp = null; for (let t = 0; t < 12 && !sp; t++) { const s = pick(E, DA_MATA); if (z === 'brejo' ? SP[s].enc >= 1.5 : z === 'encosta' ? SP[s].seca >= 1 : true) sp = s; }
    const t = nova(E, sp || 'aroeira', (c % N + rng(E)) * CEL, ((c / N | 0) + rng(E)) * CEL, 'regen', {h: alto ? .4 + rng(E) * rng(E) * 3.6 : .2 + rng(E) * rng(E) * 1.4, via: 'mata', idade: 6 + rng(E) * (alto ? 50 : 30) | 0}); t.velha = 1; } }
  luz(E); return E;
}
const plantavel = (E, c) => E.zona[c] !== 'fora';
const area = E => E.real || E.corte ? (E.real || E).zona.reduce((a, z) => a + (z !== 'fora'), 0) : NC; // células de plantio
/* projeto menor: fica só com algumas partes do sítio; o resto continua pasto dos outros */
function cortar(E, zs) { E.corte = zs.slice(); for (let c = 0; c < NC; c++) if (!zs.includes(E.zona[c])) { E.zona[c] = 'fora'; E.cap[c] = 0; E.eros[c] = 0; }
  const dentroC = a => plantavel(E, cel(a.x, a.y)); E.arv = E.arv.filter(dentroC); E.ninhos = E.ninhos.filter(dentroC); E.gully = E.gully.filter(c => plantavel(E, c)); if (!E.gully.length) E.palicada = true; luz(E); return E; }
/* onde cai a semente que sai da mata vizinha. Padrão: a mata é o lado de cima. Área real: qualquer beira de mata mapeada */
function daBeira(E, esc) {
  if (!E.real) return {x: rng(E) * 100, y: -Math.log(1 - rng(E) * .98) * esc};
  const F = E.real.fonte; if (!F.length) return {x: -1, y: -1};
  for (let i = 0; i < 5; i++) { const p = pick(E, F), a = rng(E) * 6.28, d = -Math.log(1 - rng(E) * .98) * esc + 3, x = p[0] + Math.cos(a) * d, y = p[1] + Math.sin(a) * d; if (x >= 0 && y >= 0 && x < LADO && y < LADO && plantavel(E, cel(x, y))) return {x, y}; }
  return {x: -1, y: -1};
}
function nova(E, sp, x, y, orig, o) {
  o = o || {};
  const t = {id: E.prox++, sp, x: +cl(x, .1, 99.9).toFixed(1), y: +cl(y, .1, 99.9).toFixed(1), h: o.h || .1, cp: .8, id0: o.idade || 0, m: 0, // m = meses na área
    ind: 1, // cada uma cresce do seu jeito: variação individual de 25 a 40% [N, faixa de A15-A20]
    o: orig, v: 1, L: 1, desf: 0, raiz: 0, qg: o.qg || 1, qs: o.qs || 1, ad: o.ad || 0, adm: o.adm || 0, hg: o.hg || 0, lote: o.lote || 0, via: o.via || '', mae: o.mae || 0, fx: 1, lim: '', sec: 0};
  const g = E.sem; E.sem = mist(E.base, lugar(t), 91); t.ind = cl(1 + gauss(E) * .3, .4, 1.9); E.sem = g;
  E.arv.push(t); return t;
}

/* ---------- luz ---------- */
const PER = new Float32Array(NC * NL);
function luz(E) {
  PER.fill(0); E.cob.fill(0);
  for (const t of E.arv) {
    const s = SP[t.sp], A = areaCopa(t.sp, t.h) * t.cp * (1 - .7 * t.desf), l = camada(t.h * .8), ta = s.tau * cl(.35 + t.h / 5, .35, 1) * (1 - .6 * t.desf);
    t.A = A;
    if (A <= 4) { const c = cel(t.x, t.y), f = A / 4; PER[c * NL + l] += -Math.log(1 - f * (1 - Math.exp(-ta))); if (t.h > 1.5) E.cob[c] += f; continue; }
    const r = Math.sqrt(A / Math.PI), i0 = Math.floor((t.x - r) / CEL), i1 = Math.floor((t.x + r) / CEL), j0 = Math.floor((t.y - r) / CEL), j1 = Math.floor((t.y + r) / CEL);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const dx = i * CEL + 1 - t.x, dy = j * CEL + 1 - t.y, d = Math.sqrt(dx * dx + dy * dy), f = cl((r - d) / 1.6 + .5, 0, 1); if (f <= 0) continue;
      const c = j * N + i; PER[c * NL + l] += -Math.log(1 - f * (1 - Math.exp(-ta))); if (t.h > 1.5) E.cob[c] += f;
    }
  }
  for (let c = 0; c < NC; c++) { // sombra da mata vizinha na borda
    let ac = 0; for (let l = NL - 1; l >= 0; l--) { const k = c * NL + l, v = PER[k]; PER[k] = ac + v * .5; ac = Math.min(ac + v, 3.1); }
    const y = (c / N | 0) * CEL; E.luzC[c] = Math.exp(-ac) * ((E.real ? E.real.dm[c] < 6 : y < 4) ? .75 : 1); if (E.cob[c] > 1) E.cob[c] = 1;
  }
}
const luzEm = (E, x, y, h) => Math.exp(-PER[cel(x, y) * NL + camada(h * .8)]);
const luzPlanta = (E, t) => luzEm(E, t.x, t.y, t.h);

/* ---------- adubação verde nas entrelinhas ----------
   Leguminosa semeada entre as linhas: cobre o chão, segura o mato e devolve nitrogênio. A direção é da Embrapa (Documentos 122);
   ciclo, cobertura, ganho e renda são do jogo [N]. E.av[zona] = {k: qual, i: idade em meses, f: quanto pegou} */
const VERDES = {
  feijao:   {n: 'Feijão-de-corda', c: 'Vigna unguiculata', m: 3, cob: .62, fert: .010, kg: 520, preco: 5.2, sem: 380, colhe: 5, d: 'Fica pronto em 3 meses. Cobre bem o chão e dá feijão para vender.'},
  amendoim: {n: 'Amendoim', c: 'Arachis hypogaea', m: 4, cob: .7, fert: .012, kg: 700, preco: 5, sem: 620, colhe: 8, d: 'Leva 4 meses. Rasteiro, não disputa luz com a muda. Rende mais, mas dá mais trabalho para colher.'},
  porco:    {n: 'Feijão-de-porco', c: 'Canavalia ensiformis', m: 5, cob: .95, fert: .026, kg: 0, preco: 0, sem: 520, colhe: 2, d: 'Não se vende. Fecha o chão, abafa o capim e é o que mais aduba: a equipe corta e deixa ali mesmo.'},
  guandu:   {n: 'Guandu', c: 'Cajanus cajan', m: 8, cob: .8, fert: .02, kg: 380, preco: 5.5, sem: 340, colhe: 5, d: 'Arbusto que fica 8 meses. A raiz funda ajuda a afrouxar a terra dura, e o andu vai para a panela.'}
};
const crescido = (a, V) => cl((a.i + .6) / Math.min(3, V.m - .5), 0, 1);
/* quanto do chão a adubação verde cobre neste ponto agora */
function verdeEm(E, c) { const a = E.av && E.av[E.zona[c]]; if (!a) return 0; const V = VERDES[a.k]; return V.cob * a.f * crescido(a, V) * cl((E.luzC[c] - .2) / .4, 0, 1); }

/* ---------- respostas ---------- */
const fLuz = (s, L) => { const lc = s.lc; return L <= lc ? 0 : (1 - Math.exp(-2.2 * (L - lc))) / (1 - Math.exp(-2.2 * (1 - lc))); };
function fatores(E, t) { // o que está ajudando ou freando esta planta agora
  const s = SP[t.sp], c = cel(t.x, t.y), z = E.zona[c], h = t.h, peq = cl(1 - h / 2.2, 0, 1);
  const L = luzPlanta(E, t), F = {};
  F.luz = fLuz(s, L);
  // capim: coroa limpa só o entorno; o capim em volta ainda pesa (altura x 0,56 em B03; abafada x 0,3 em C49)
  const g = E.cap[c], co = E.coroa[c]; F.capim = 1 - peq * g * (co > .3 ? .52 : .9);
  // água
  const so = soloEm(E, c), cap = ZONAS[z].cap, W = E.chuva >= ETP ? 1 : cl((E.agua[z] / cap * .75 + E.chuva / ETP * .5) * so.agua * relevo(E).umi[c], 0, 1), grande = cl(h / 5, 0, 1);
  let fa = .3 + .7 * W; fa = fa + (1 - fa) * (grande * .6 + s.seca * .12 + (t.hg > 0 ? .2 : 0)); if (t.rg > 0) fa = Math.max(fa, .85); F.agua = cl(fa, 0, 1);
  const e = E.enc[z]; if (e > 0) { const pen = s.enc >= 2 ? 0 : s.enc >= 1.5 ? .35 : s.enc >= 1 ? .4 : .8; F.enc = 1 - pen * e; } else F.enc = 1;
  if (z === 'brejo' && s.enc < 1) F.enc = Math.min(F.enc, .6);
  // solo: fertilidade, compactação (x 1-0,3c), adubo só pega em pioneira [F64-F69]
  const pobre = cl(1 - E.fert[c] * 1.6, 0, 1); let fs = 1 - pobre * (s.g === 'P' ? .35 : s.g === 'S' ? .2 : .1) * (s.fixa ? .5 : 1);
  if (t.adm > 0) fs *= t.ad < 0 ? 1 + t.ad : 1 + s.ad * pobre * t.ad;
  F.solo = fs * so.vigor * (1 - .3 * E.comp[c] * cl(1.2 - h / 12, .3, 1)) * (1 - .4 * E.eros[c]);
  F.muda = t.qg; F.praga = 1 - .75 * t.desf; if (s.ferrugem && z !== 'encosta') F.praga *= .93;
  F.raiz = 1 - .6 * t.raiz;
  return F;
}
const KG = 2.15; // corrige a média do ano: as curvas são de campo com seca e capim já embutidos [N, calibrado em calibrar.js]

/* ---------- um mês ---------- */
function passo(E, op) {
  op = op || {};
  const ev = []; E.mes++; if (E.mes > 12) { E.mes = 1; E.ano++; assunto(E, 'ano'); E.seco = cl(1 + gauss(E) * .16, .6, 1.4); if (E.seco < .78) ev.push({k: 'anoseco'}); } E.t++;
  const m = E.mes; assunto(E, 'clima'); E.chuva = Math.round((E.clima || CHUVA)[m] * E.seco * cl(1 + gauss(E) * .3, .3, 1.9));
  for (const z in ZONAS) { const cap = ZONAS[z].cap; E.agua[z] = cl(E.agua[z] + E.chuva * (z === 'encosta' ? .75 : 1) - ETP * (.4 + .6 * E.agua[z] / cap), 0, cap); }
  E.enc.brejo = E.chuva > 150 ? 1 : E.chuva > 85 ? .5 : .15; E.enc.margem = E.chuva > 260 ? .6 : E.chuva > 200 ? .25 : 0;
  E.seca = E.chuva < 60 ? 1 - E.chuva / 90 : 0;

  // --- capim [B06-B08, C52] ---
  const rc = E.chuva > 100 ? .16 : E.chuva > 60 ? .08 : .03;
  let cobM = 0;
  for (let c = 0; c < NC; c++) {
    if (!plantavel(E, c)) continue; const S = 1 - E.luzC[c], z = E.zona[c]; cobM += E.cob[c];
    let alvo = (z === 'brejo' ? .75 : 1) * soloEm(E, c).capim * Math.exp(-1.6 * S) * (S > .65 ? cl(1 - (S - .65) / .3, .03, 1) : 1) * (1 - .75 * E.eros[c]);
    const vd = E.av ? verdeEm(E, c) : 0; if (vd) alvo *= 1 - .75 * vd;
    if (E.gado) alvo = Math.min(alvo, .55);
    const g = E.cap[c]; E.cap[c] = g < alvo ? Math.min(alvo, g + rc * (g + .12) * 1.1) : g + (alvo - g) * .12;
    if (E.coroa[c] > 0) E.coroa[c] = Math.max(0, E.coroa[c] - (E.chuva > 100 ? .3 : .12));
    // solo
    const nu = 1 - Math.max(E.cap[c], E.cob[c] * .9, vd);
    if (z === 'encosta') { const chu = E.chuva > 180 ? 1 : 0; E.eros[c] = cl(E.eros[c] + (nu > .6 ? .03 * chu * cl(relevo(E).decl[c] / .16, .6, 1.5) : 0) * (E.palicada ? .08 : 1) - (E.cob[c] > .5 || E.cap[c] > .6 ? .008 : 0) - (E.palicada ? .012 : 0), 0, 1); }
    E.comp[c] = cl(E.comp[c] + (E.gado ? .004 : -.0015 * (1 + E.cob[c])), .05, 1);
    E.fert[c] = cl(E.fert[c] + .0012 * E.cob[c] - .002 * E.eros[c], .05, .85);
    if (vd) { const V = VERDES[E.av[z].k]; E.fert[c] = cl(E.fert[c] + V.fert * vd, .05, .85); E.comp[c] = cl(E.comp[c] - (E.av[z].k === 'guandu' ? .014 : .006) * vd, .05, 1); }
  }
  cobM /= area(E); E.cobM = cobM;
  if (E.av) for (const z in E.av) if (++E.av[z].i >= VERDES[E.av[z].k].m) ev.push({k: 'colhe', z});
  assunto(E, 'terra');
  // a voçoroca cresce encosta acima se ninguém segura a enxurrada [C62]
  if (!E.palicada && E.chuva > 230 && rng(E) < .5) { const c = pick(E, E.gully), d = c + pick(E, [1, -1, N, -N]); if (d > 0 && d < NC && E.zona[d] === 'encosta' && E.cob[d] < .5 && !E.gully.includes(d)) { E.gully.push(d); E.eros[d] = .8; E.cap[d] *= .3; } }

  // --- formiga ---
  for (const n of E.ninhos) n.f = cl(n.f + .025, 0, 1.4);
  if (m === 11 && rng(E) < .5 && E.ninhos.length < 7) { const x = rng(E) * 100, y = rng(E) * 60; if (!E.corte || plantavel(E, cel(x, y))) E.ninhos.push({x, y, f: .25, visto: 0}); } // revoada da tanajura

  luz(E);
  // --- árvore por árvore ---
  const vivas = [], mort = (t, causa) => { if (t.mi > 0) return; t.v = 0; t.causa = causa; t.quando = E.t; E.mortes[causa] = (E.mortes[causa] || 0) + 1; if (t.h > .25 || t.o === 'plantio') E.mortas.push(t); if (t.o === 'plantio') ev.push({k: 'morte', causa, id: t.id, a: t}); };
  let brocas = 0, cortes = 0;
  for (const t of E.arv) {
    const s = SP[t.sp], c = cel(t.x, t.y), z = E.zona[c]; t.m++; if (t.mi > 0) { t.mi--; E.coroa[c] = 1; } // a muda de quem joga é cuidada de perto nos dois primeiros anos [N]
    E.sem = mist(E.base, E.t, lugar(t)); const F = fatores(E, t), L = luzPlanta(E, t); t.L = L;
    // crescimento em altura: taxa da curva da espécie na altura atual, vezes os fatores
    let taxa = s.p * s.k * t.h * (Math.pow(s.H / t.h, 1 / s.p) - 1) / 12; if (t.h >= s.H * .995) taxa = 0;
    const pegou = t.o === 'plantio' ? (t.m < 3 ? .4 : 1) : t.id0 || t.m > 9 ? 1 : .12 + .088 * t.m; // plântula demora a arrancar: primeiro a raiz [N]
    const f = F.luz * F.capim * F.agua * F.enc * F.solo * F.muda * F.praga * F.raiz; t.fx = f;
    t.h = Math.min(s.H * cl(.8 + t.ind * .2, .7, 1.2), t.h + taxa * f * t.ind * KG * pegou);
    let pior = 1, qual = ''; for (const k in F) if (F[k] < pior) { pior = F[k]; qual = k; } t.lim = pior < .8 ? qual : ''; if (!t.m2 && t.h >= 2) t.m2 = E.t;
    t.cp += (cl(.35 + .75 * L, .4, 1) - t.cp) * .12; // copa apertada fica estreita
    t.desf = Math.max(0, t.desf - .18); if (t.adm > 0) t.adm--; if (t.hg > 0) t.hg--; if (t.rg > 0) t.rg--;
    if (s.enc < 1 && E.enc[z] > .4 && t.h < 4) t.raiz = cl(t.raiz + .13 * E.enc[z], 0, 1); else t.raiz = Math.max(0, t.raiz - .015);

    // risco de morrer neste mês, por causa
    const r = rng(E); let ac = 0; const cai = (p, nome) => { if (t.v && r >= ac && r < ac + p) mort(t, nome); ac += p; };
    if (t.o === 'regen' && FAUNA[t.via] && !t.velha && t.m <= 12) cai(CAI.ano1, 'acaso'); const nova_ = t.o === 'plantio' && t.m <= 12, peq = cl(1 - t.h / 1.6, 0, 1), mole = t.o === 'plantio' ? 1 / t.qs : 1.1;
    if (nova_ && t.m <= 3) cai(.012 * mole * mole, t.qs < .8 ? 'mudaruim' : 'pegamento');
    if (E.seca > 0 && peq > 0) cai(E.seca * peq * (.034 + (nova_ && t.m < 5 ? .06 : 0)) * (z === 'brejo' ? .15 : z === 'margem' ? .5 : z === 'encosta' ? 1.25 : 1) * [1.5, 1, .5][Math.round(s.seca)] * (t.hg > 0 ? .65 : 1) * (t.rg > 0 ? .2 : 1) * mole / soloEm(E, c).agua, t.raiz > .4 ? 'raizpodre' : 'seca');
    if (t.raiz > .25) cai((E.seca > 0 ? .1 : .025) * t.raiz, 'raizpodre');
    if (E.enc[z] > .4 && s.enc < 2 && t.h < 2) cai((s.enc < 1 ? .05 : .012) * E.enc[z], 'encharcou');
    if (t.h < 1.2) { const g = E.cap[c]; if (g > .6 && E.coroa[c] < .15 && !E.gado) cai((t.velha ? .006 : .06) * (g - .4) / .6 * (t.sp === 'cedro' ? 2 : 1) * peq, 'capim'); }
    if (E.gado && t.h < 2) cai(t.o === 'plantio' ? .11 : .03, 'gado');
    if (E.eros[c] > .6 && t.h < 1.5 && E.chuva > 150) cai(.05, 'enxurrada');
    if (L < s.lc) cai((s.g === 'P' ? .07 : .011) * cl(1.3 - t.h / 20, .3, 1), 'sombra');
    const id = (t.id0 + t.m) / 12; if (s.g === 'P' && id > s.vida * .45) cai(.004 + .012 * cl((id - s.vida * .45) / (s.vida * .55), 0, 2.5), 'velhice');
    cai(t.h > 2.5 ? .0008 : .0022, 'acaso');
    if (t.adm > 0 && t.ad < -.4) cai(.02, 'calcario');
    // saúva [C01-C03]: corta muda pequena perto do formigueiro
    if (t.v && t.h < 2.5) { let pr = 0; for (const n of E.ninhos) { const d2 = (n.x - t.x) ** 2 + (n.y - t.y) ** 2; pr += n.f * .2 * Math.exp(-d2 / 420); } pr = Math.min(.3, pr) * s.for * (t.o === 'plantio' ? 1 : .35); if (rng(E) < pr) { t.desf = 1; t.cort = E.t; t.nc = (t.nc || 0) + 1; cortes++; if (rng(E) < (t.m < 8 ? .14 : .05) * mole) mort(t, 'formiga'); } }
    // broca-do-cedro: só a pleno sol [C18-C22]
    if (t.v && s.broca && t.h > .8 && t.h < 8 && rng(E) < (L > .75 ? .06 : L > .45 ? .018 : .002)) { t.h *= .88; t.broca = 1; t.desf = Math.max(t.desf, .4); brocas++; }
    if (t.v) vivas.push(t);
  }
  E.arv = vivas; if (E.mortas.length > 2500) E.mortas.splice(0, E.mortas.length - 2500);
  if (cortes > 25) ev.push({k: 'formiga', n: cortes}); if (brocas > 2) ev.push({k: 'broca', n: brocas});

  // --- fogo: vem do canavial e do pasto vizinhos, no tempo seco [C41-C43] ---
  assunto(E, 'fogo');
  if (!op.semfogo && [10, 11, 12, 1, 2].includes(m) && E.chuva < 70) { let gm = 0; for (let c = 0; c < NC; c++) gm += E.cap[c]; gm /= area(E);
    if (rng(E) < .022 * cl(gm * 1.6, .1, 1.3) * (E.aceiro > 0 ? .3 : 1)) { const q = fogo(E, mort); ev.push({k: 'fogo', n: q}); } }
  if (E.aceiro > 0) E.aceiro--;

  assunto(E, 'bicho'); dispersar(E, ev); assunto(E, 'acao');
  luz(E);
  return ev;
}
function fogo(E, mort) { // entra pela direita e corre no capim seco
  const q = new Set(), fila = []; if (E.real) { const b = []; for (let c = 0; c < NC; c++) { const i = c % N, j = c / N | 0; if (plantavel(E, c) && E.cap[c] >= .3 && (!i || !j || i === N - 1 || j === N - 1)) b.push(c); } if (b.length) { const c0 = pick(E, b); for (const c of b) if (Math.abs(c % N - c0 % N) + Math.abs((c / N | 0) - (c0 / N | 0)) < 10) fila.push(c); } } else for (let j = 12; j < 34; j++) fila.push(j * N + N - 1); let n = 0;
  while (fila.length && q.size < NC * .4) { const c = fila.shift(); if (q.has(c) || E.cap[c] < .3 || rng(E) > E.cap[c] * 1.05 || E.zona[c] === 'brejo') continue; q.add(c); const i = c % N, j = c / N | 0; if (i > 0) fila.push(c - 1); if (i < N - 1) fila.push(c + 1); if (j > 0) fila.push(c - N); if (j < N - 1) fila.push(c + N); }
  for (const c of q) E.cap[c] = .08;
  const v = []; for (const t of E.arv) { if (q.has(cel(t.x, t.y)) && rng(E) < (t.h < 2 ? .85 : t.h < 5 ? .55 : .2)) { mort(t, 'fogo'); n++; } else { if (q.has(cel(t.x, t.y))) t.qf = E.t; v.push(t); } } E.arv = v; E.queimou = {t: E.t, c: [...q]}; return n;
}

/* ---------- bichos e sementes ----------
   Cada visita é um evento: o bicho comeu numa árvore (ou na mata) e largou a semente noutro lugar.
   Aves pousam em copa ou poleiro; quase nada cai no pasto aberto [F83]. Dispersor grande quase não volta [F79]. */
const FAUNA = {
 bemtevi:  {n:'Bem-te-vi',      cob:0,   h:0,  peso:1.2, v:'ave', r:40},
 sanhaco:  {n:'Sanhaço',        cob:.08, h:1.5,peso:2,   v:'ave', r:45},
 sabia:    {n:'Sabiá',          cob:.12, h:2,  peso:2,   v:'ave', r:40},
 saira:    {n:'Saíra',          cob:.3,  h:4,  peso:1.4, v:'ave', r:30},
 morcego:  {n:'Morcego',        cob:.1,  h:2.5,peso:1.8, v:'ave', r:60},
 sagui:    {n:'Sagui',          cob:.45, h:5,  peso:.9,  v:'ave', g:1, r:20},
 jacu:     {n:'Jacu',           cob:.8,  h:10, peso:.15,  v:'ave', g:1, r:35},
 cutia:    {n:'Cutia',          cob:.55, h:5,  peso:.6,  v:'cutia', g:1, r:18},
 quati:    {n:'Quati',          cob:.75, h:9,  peso:.2,  v:'cutia', g:1, r:40},
 raposa:   {n:'Raposinha',      cob:.12, h:0,  peso:.22, v:'cutia', g:1, r:55},
 gamba:    {n:'Gambá',          cob:.2,  h:2.5,peso:.3,  v:'cutia', g:1, r:22},
 teiu:     {n:'Teiú',           cob:.3,  h:0,  peso:.22, v:'cutia', g:1, r:22},
 jabuti:   {n:'Jabuti',         cob:.55, h:5,  peso:.12, v:'cutia', g:1, r:14},
 aracari:  {n:'Araçari',        cob:.5,  h:7,  peso:.4,  v:'ave', g:1, r:45}
};
// quem come o fruto de quem, só com fonte lida: fauna-e-fruto/especie-bicho.json e Atlantic Frugivory (Bello et al. 2017, doi 10.1002/ecy.1818),
// mesma espécie de planta e mesmo grupo de bicho. O que não está aqui aparece na tela sem nome de bicho
const PAR = {
 aroeira: ['sabia', 'bemtevi', 'sanhaco', 'saira', 'jacu', 'sagui', 'raposa', 'quati', 'morcego', 'aracari'], embauba: ['morcego', 'sagui', 'saira', 'bemtevi', 'sanhaco', 'sabia', 'jacu', 'gamba', 'aracari'],
 jenipapo: ['morcego', 'teiu', 'sanhaco'], araca: ['morcego', 'sanhaco', 'raposa', 'sagui', 'jacu'], jatoba: ['cutia'], inga: ['jacu'], pitanga: ['sabia', 'sanhaco', 'teiu', 'jacu', 'morcego', 'saira'],
 paupombo: ['sabia', 'sanhaco', 'saira', 'bemtevi'], cafezinho: ['saira', 'sabia', 'bemtevi', 'sanhaco', 'jacu'], camboata: ['saira', 'sanhaco', 'sabia', 'bemtevi'], carrapeta: ['sabia', 'bemtevi', 'sanhaco'],
 crindiuva: ['sabia', 'sanhaco', 'saira', 'bemtevi', 'jacu', 'morcego'], mundururu: ['bemtevi', 'saira', 'sanhaco', 'sabia'], murici: ['sanhaco', 'sabia'], sambacuim: ['sanhaco', 'jacu', 'sabia', 'saira']};
/* chance da semente largada por bicho num lugar perfeito, e morte da plantinha no primeiro ano. Calibrado para sobrar perto de
   duas ou três em cada cem depois de um ano. Referência: semente posta à mão em restauração tropical germina em média 24% e vinga 11%
   (Ceccon, González e Martorell 2016, meta-análise); a largada por bicho cai em qualquer lugar, então aqui fica abaixo disso [N] */
const CAI = {miuda: .2, grande: .4, ano1: .05};
const temPar = (sp, b) => !!(PAR[sp] && PAR[sp].includes(b));
function presentes(E) { const hd = E.hd || 0, cob = E.cobM || 0, out = {}; for (const k in FAUNA) { const f = FAUNA[k]; let p = f.cob === 0 ? 1 : cl((cob - f.cob * .6) / (f.cob * .8), 0, 1) * (f.h ? cl(hd / f.h - .3, 0, 1) : 1); if (k === 'cutia' || k === 'quati') p *= .7 * E.paisagem; if (p > .05) out[k] = p; } return out; }
let motivo = ''; // o que mais pesou contra a última semente que não pegou
function nasce(E, sp, x, y, via, mae, forca) { // a semente caiu: vira plântula?
  motivo = 'fora';
  if (x < 0 || y < 0 || x >= LADO || y >= LADO) return null;
  if (E.arv.length > 7200) return null;
  const c = cel(x, y), s = SP[sp], L = E.luzC[c], z = E.zona[c]; if (z === 'fora') return null;
  let p = forca || 1, pior = .5; const pesa = (v, q) => { p *= v; if (v < pior) { pior = v; motivo = q; } }; motivo = 'sorte';
  pesa(Math.exp(-2.4 * E.cap[c]), 'capim'); // tirar metade do capim dá 2 a 3 vezes mais [B43]
  if (s.g === 'P') pesa(cl((L - .12) / .5, 0, 1), 'sombra'); else if (s.g === 'S') { pesa(cl(L / .15, .15, 1), 'sombra'); if (L > .8) pesa(.5, 'sol'); } else if (L > .7) pesa(.3, 'sol');
  if (E.enc[z] > .4 && s.enc < 1) pesa(.1, 'agua'); if (E.gado) pesa(.4, 'gado'); if (E.eros[c] > .6) pesa(.2, 'enxurrada'); if (E.chuva < 60) pesa(.35, 'seca');
  if (rng(E) > p) return null;
  const t = nova(E, sp, x, y, 'regen', {h: .12 + rng(E) * .1, via, mae: mae ? mae.id : 0}); if (mae) { mae.nf = (mae.nf || 0) + 1; if (mae.o === 'plantio') t.mp = 1; } E.chegadas[via] = (E.chegadas[via] || 0) + 1; return t;
}
function dispersar(E, ev) {
  const m = E.mes, alt = []; let hs = E.arv.filter(t => t.h > 2).map(t => t.h).sort((a, b) => b - a); E.hd = hs.length > 20 ? hs[hs.length * .1 | 0] : 0; // altura do dossel = as 10% mais altas
  const frut = E.arv.filter(t => { const s = SP[t.sp]; t.fru = 0; if ((t.id0 + t.m) / 12 < s.mat * .8 || t.h < s.H * .22 || !s.fr.includes(m)) return false; t.fru = 1; if (!t.fl) { t.fl = E.t; if (t.o === 'plantio' && !E.prim.flor) { E.prim.flor = E.t; ev.push({k: 'prim', q: 'flor', id: t.id}); } } return true; });
  const F = E.fauna = presentes(E), pousos = E.arv.filter(t => t.h > 2.2);
  const daMata = DA_MATA.filter(s => SP[s].fr.includes(m)); // o que está em fruto na mata vizinha
  E.visitas = [];
  for (const k in F) { const f = FAUNA[k], q = poisson(E, f.peso * F[k] * 14 * (.5 + .5 * E.paisagem) * (.1 + Math.min(1, frut.length / 80) * .35 + E.cobM * .85));
    if (!E.chegou) E.chegou = {}; if (q && !E.chegou[k]) { E.chegou[k] = E.t; ev.push({k: 'bicho', b: k}); }
    for (let i = 0; i < q; i++) {
      let mae = null, sp = null; const den = frut.filter(t => f.v === 'cutia' ? SP[t.sp].via === 'cutia' || SP[t.sp].via === 'ave' : (SP[t.sp].via === 'ave' || f.g && !SP[t.sp].sg));
      if (den.length && rng(E) < .45) { for (let j = 0; j < 4 && !(mae && temPar(mae.sp, k)); j++) mae = pick(E, den); sp = mae.sp; }
      else { const op = daMata.filter(s => f.v === 'cutia' ? SP[s].via === 'cutia' || SP[s].via === 'ave' : SP[s].via === 'ave'); if (!op.length) continue; const w = op.map(s => SP[s].mata || .8); let r = rng(E) * w.reduce((a, b) => a + b, 0), j = 0; while ((r -= w[j]) > 0) j++; sp = op[j]; }
      // onde larga: poleiro, copa ou chão perto da mata
      let x, y; const perto = mae || (E.real ? (p => ({x: p[0], y: p[1]}))(E.real.fonte.length ? pick(E, E.real.fonte) : [50, -200]) : {x: rng(E) * 100, y: 0});
      if (E.poleiros.length && f.v === 'ave' && !f.g && rng(E) < cl(E.poleiros.length / (E.poleiros.length + pousos.length * .15), 0, .6)) { const p = pick(E, E.poleiros); x = p.x + gauss(E) * 1.2; y = p.y + gauss(E) * 1.2; }
      else if (pousos.length) { let b = null, bd = 1e9; for (let t = 0; t < 5; t++) { const p = pick(E, pousos), d = Math.hypot(p.x - perto.x, p.y - perto.y) / f.r + rng(E) * 1.2 - p.h * .03; if (d < bd) { bd = d; b = p; } } if (bd > 3) continue; x = b.x + gauss(E) * 2; y = b.y + gauss(E) * 2; }
      else { const p = daBeira(E, 8); x = p.x; y = p.y; }
      if (f.v === 'cutia' && mae) { const a = rng(E) * 6.28, d = 3 + rng(E) * f.r; x = mae.x + Math.cos(a) * d; y = mae.y + Math.sin(a) * d; }
      // quantas sementes caem, e por que se perdem as que não pegam [N]
      const n = SP[sp].sg ? 1 : 4 + (rng(E) * 5 | 0); let pegou = 0; const pq = {}; if (mae && !mae.co) { mae.co = E.t; mae.coq = k; if (mae.o === 'plantio' && !E.prim.comeu) { E.prim.comeu = E.t; ev.push({k: 'prim', q: 'comeu', id: mae.id}); } }
      for (let q2 = 0; q2 < n; q2++) if (nasce(E, sp, x + gauss(E) * .8, y + gauss(E) * .8, k, mae, SP[sp].sg ? CAI.grande : CAI.miuda)) pegou++; else pq[motivo] = (pq[motivo] || 0) + 1;
      E.sorte = E.sorte || {l: 0, n: 0}; E.sorte.l += n; E.sorte.n += pegou; const q = Object.keys(pq).sort((a, b) => pq[b] - pq[a])[0] || '';
      if (E.visitas.length < 60) E.visitas.push({b: k, sp, mae: mae ? mae.id : 0, x: +x.toFixed(1), y: +y.toFixed(1), n: pegou, l: n, q});
    }
  }
  // vento, fruto que estoura e queda embaixo da mãe
  for (const s of daMata) if (SP[s].via === 'vento') for (let i = poisson(E, 3); i > 0; i--) { const p = daBeira(E, 14); nasce(E, s, p.x, p.y, 'vento', 0, .5); }
  for (const t of frut) { const s = SP[t.sp]; const q = s.via === 'vento' ? .10 : s.exotica ? .5 : s.via === 'explode' ? .10 : .06; if (rng(E) < q) { const a = rng(E) * 6.28, d = s.via === 'vento' ? 4 - 14 * Math.log(1 - rng(E) * .98) : s.via === 'explode' ? 2 + rng(E) * 7 : 1 + rng(E) * 2.5; nasce(E, t.sp, t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, s.via === 'vento' ? 'vento' : s.via === 'explode' ? 'estouro' : 'queda', t, .5); } }
  // chuva de sementes miúda da mata, muito perto da borda
  for (let i = poisson(E, 5 * E.paisagem); i > 0; i--) { if (!daMata.length) break; const s = pick(E, daMata), p = E.real ? daBeira(E, 6) : {x: rng(E) * 100, y: rng(E) * rng(E) * 18}; nasce(E, s, p.x, p.y, 'mata', 0, .6); }
}

/* ---------- medir (a verdade) e amostrar (o que a equipe enxerga) ---------- */
function medir(E, zona) {
  let n = 0, cob = 0, cap = 0; for (let c = 0; c < NC; c++) if (zona ? E.zona[c] === zona : plantavel(E, c)) { n++; cob += E.cob[c]; cap += E.cap[c]; }
  const ha = n * 4 / 1e4, R = {ha, cob: cob / n, capim: cap / n, vivas: 0, plantadas: 0, regen: 0, regenHa: 0, espRegen: 0, esp: 0, hdom: 0, inv: 0}, sr = new Set(), se = new Set(), hs = [];
  for (const t of E.arv) { if (zona && E.zona[cel(t.x, t.y)] !== zona) continue; R.vivas++; if (SP[t.sp].exotica) { R.inv++; continue; } if (t.h >= .5) se.add(t.sp); if (t.o === 'plantio') R.plantadas++; else if (t.h >= .5 && t.h < 6) { R.regen++; sr.add(t.sp); } if (t.h > 1.5) hs.push(t.h); }
  hs.sort((a, b) => b - a); R.hdom = hs.length ? hs[hs.length * .1 | 0] : 0; R.espRegen = sr.size; R.esp = se.size; R.regenHa = R.regen / ha; R.plantHa = R.plantadas / ha; return R;
}
function parcela(E, x, y, deitada, C) { C = C || 25; // 25 x 4 m, como na portaria paulista usada de régua [D]
  const w = deitada ? C : 4, h = deitada ? 4 : C, x0 = cl(x - w / 2, 0, LADO - w), y0 = cl(y - h / 2, 0, LADO - h), r = {x: x0, y: y0, w, h, regen: 0, esp: {}, plantadas: 0, cob: 0, capim: 0, inv: 0, todas: 0}; let n = 0;
  for (let j = 0; j < C; j++) { const c = cel(deitada ? x0 + j + .5 : x0 + 2, deitada ? y0 + 2 : y0 + j + .5); r.cob += rng(E) < E.cob[c] ? 1 : 0; r.capim += E.cap[c]; n++; }
  for (const t of E.arv) if (t.x >= x0 && t.x < x0 + w && t.y >= y0 && t.y < y0 + h) { if (SP[t.sp].exotica) { r.inv++; continue; } if (t.h >= .5) { r.todas++; if (t.o === 'plantio') r.plantadas++; else if (t.h < 6) { r.regen++; r.esp[t.sp] = (r.esp[t.sp] || 0) + 1; } } }
  r.cob /= n; r.capim /= n; return r;
}

/* ---------- ações do manejo ---------- */
const dentro = (E, c, z) => !z || z === 'tudo' ? plantavel(E, c) : E.zona[c] === z;
const acoes = {
  cercar(E) { E.cerca = true; E.gado = false; },
  soltarGado(E) { if (!E.cerca) E.gado = true; },
  rocar(E, z, efic, corte) { let n = 0; for (let c = 0; c < NC; c++) if (dentro(E, c, z)) E.cap[c] *= 1 - .6 * efic; // foice corta muda também
    if (corte) { const v = []; for (const t of E.arv) { if (dentro(E, cel(t.x, t.y), z) && t.h < 1.2 && E.coroa[cel(t.x, t.y)] < .3 && rng(E) < corte) { t.v = 0; t.causa = 'foice'; t.quando = E.t; E.mortes.foice = (E.mortes.foice || 0) + 1; E.mortas.push(t); n++; } else v.push(t); } E.arv = v; } return n; },
  coroar(E, z, efic, soRegen) { for (const t of E.arv) if (t.h < 2.5 && !SP[t.sp].exotica) { const c = cel(t.x, t.y); if (dentro(E, c, z)) { E.coroa[c] = Math.max(E.coroa[c], efic); E.cap[c] *= 1 - .22 * efic; } } },
  capinaTotal(E, z, efic) { for (let c = 0; c < NC; c++) if (dentro(E, c, z)) { E.cap[c] *= 1 - .88 * efic; E.coroa[c] = Math.max(E.coroa[c], .8 * efic); } },
  isca(E, efic, todos) { let n = 0; for (const f of E.ninhos) if (todos || f.visto) { f.f *= 1 - efic; n++; } E.ninhos = E.ninhos.filter(f => f.f > .06); return n; },
  subsolar(E, z) { for (let c = 0; c < NC; c++) if (dentro(E, c, z)) E.comp[c] *= .45; },
  poleirar(E, z, n) { for (let i = 0, q = 0; i < 900 && q < n; i++) { const x = rng(E) * 100, y = rng(E) * 100; if (dentro(E, cel(x, y), z)) { E.poleiros.push({x, y}); q++; } } },
  invasora(E) { const a = E.arv.length; E.arv = E.arv.filter(t => !SP[t.sp].exotica || rng(E) < .06); return a - E.arv.length; },
  /* aguar as mudas pequenas à mão: segura por dois meses */
  regar(E, z) { let n = 0; for (const t of E.arv) if (t.o === 'plantio' && t.h < 2.5 && dentro(E, cel(t.x, t.y), z)) { t.rg = 2; n++; } return n; },
  adubar(E, z, forca, sp) { let n = 0; for (const t of E.arv) if (t.o === 'plantio' && t.h < 3 && dentro(E, cel(t.x, t.y), z)) { t.ad = forca; t.adm = 18; n++; } return n; }
};
/* covas de um arranjo: 'total' 3x2; 'adensa' nos vazios; 'ilhas' = nucleação em grupos de 13 */
function covas(E, z, modo) {
  const out = [], j = () => (rng(E) - .5) * .5, gu = {};
  /* quem já ocupa o chão, guardado por quadrado de 2 m para a procura ser rápida */
  for (const t of E.arv) if ((t.h > .4 || t.o === 'plantio') && !SP[t.sp].exotica) { const k = cel(t.x, t.y); (gu[k] = gu[k] || []).push(t.x, t.y); }
  const livre = (x, y, r) => { const i = x / CEL | 0, l = y / CEL | 0; for (let b = l - 1; b <= l + 1; b++) for (let a = i - 1; a <= i + 1; a++) { const q = a >= 0 && b >= 0 && a < N && b < N && gu[b * N + a]; if (q) for (let u = 0; u < q.length; u += 2) if (Math.abs(q[u] - x) < r && Math.abs(q[u + 1] - y) < r) return false; } return true; };
  if (modo === 'total') for (let y = 1; y < 100; y += 3) for (let x = 1; x < 100; x += 2) { if (E.zona[cel(x, y)] === z && !E.gully.includes(cel(x, y)) && livre(x, y, .6)) out.push({x: x + j(), y: y + j()}); }
  if (modo === 'adensa') for (let y = 1.5; y < 100; y += 3) for (let x = 1.5; x < 100; x += 3) { if (E.zona[cel(x, y)] === z && !E.gully.includes(cel(x, y)) && livre(x, y, 1.5)) out.push({x: x + j(), y: y + j()}); }
  if (modo === 'ilhas') for (let y = 5; y < 100; y += 11) for (let x = 6; x < 100; x += 11) for (let a = 0; a < 13; a++) { const X = x + (a % 4) * 1.1 - 1.6, Y = y + (a / 4 | 0) * 1.1 - 1.6; if (X > 0 && Y > 0 && X < 100 && Y < 100 && E.zona[cel(X, Y)] === z && !E.gully.includes(cel(X, Y))) out.push({x: X, y: Y, il: 1}); }
  return out;
}
function plantar(E, lista) { // lista: [{sp,x,y,h,qg,qs,ad,adm,hg,lote}]
  for (const p of lista) { const c = cel(p.x, p.y); E.coroa[c] = 1; E.cap[c] *= .75; const t = nova(E, p.sp, p.x, p.y, 'plantio', p); t.h0 = t.h; t.quem = E.t; }
  luz(E); return lista.length; }
function semear(E, z, mix, porM2) { // muvuca: sementes misturadas direto no chão [A10, B49]
  let n = 0; for (let c = 0; c < NC; c++) if (E.zona[c] === z) for (let i = poisson(E, porM2 * 4); i > 0; i--) { const sp = pick(E, mix), g = Math.exp(-2 * E.cap[c]) * (E.chuva > 90 ? 1 : .3) * (E.enc[z] > .4 && SP[sp].enc < 1 ? .1 : 1); if (rng(E) < g) { nova(E, sp, (c % N + rng(E)) * CEL, ((c / N | 0) + rng(E)) * CEL, 'semeadura', {h: .1, via: 'muvuca'}); n++; } } luz(E); return n; }

/* ---------- salvar ---------- */
const CAMPOS = ['id', 'sp', 'x', 'y', 'h', 'cp', 'id0', 'm', 'ind', 'o', 'desf', 'raiz', 'qg', 'qs', 'ad', 'adm', 'hg', 'lote', 'via', 'mae', 'velha', 'broca', 'cort', 'causa', 'quando', 'por', 'fl', 'co', 'coq', 'nf', 'nc', 'qf', 'mp', 'm2', 'rg', 'mi'];
const r2 = v => typeof v === 'number' ? +v.toFixed(2) : v;
function exportar(E) { const o = {}; for (const k in E) if (!['arv', 'mortas'].includes(k)) o[k] = E[k] instanceof Float32Array ? Array.from(E[k], v => Math.round(v * 100)) : E[k]; const pa = t => CAMPOS.map(k => t[k] === undefined || t[k] === 0 || t[k] === '' ? 0 : r2(t[k])); o.arv = E.arv.map(pa); o.mortas = E.mortas.slice(-900).map(pa); return JSON.stringify(o); }
function importar(s) { const o = typeof s === 'string' ? JSON.parse(s) : s; for (const k of ['cap', 'comp', 'fert', 'eros', 'coroa', 'luzC', 'cob']) o[k] = Float32Array.from(o[k], v => v / 100); const un = v => a => { const t = {v, L: 1, fx: 1, lim: '', sec: 0}; CAMPOS.forEach((k, i) => t[k] = a[i] === undefined ? 0 : a[i]); if (!t.via) t.via = ''; return t; }; o.arv = o.arv.map(un(1)); o.mortas = o.mortas.map(un(0)); o.visitas = o.visitas || []; if (o.base == null) o.base = o.sem; o.prim = o.prim || {}; luz(o); return o; }

const API = {CAI, relevo, cortar, PAR, VERDES, verdeEm, SOLOS, soloEm, manchas, plantavel, area, mist, temPar, SP, NATIVAS, DA_MATA, ZONAS, FAUNA, N, CEL, LADO, CHUVA, criar, passo, luz, luzPlanta, fatores, altura, areaCopa, medir, parcela, acoes, covas, plantar, semear, exportar, importar, zonaDe, cel, rng, pick, poisson, cl};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.PradMotor = API;
})(typeof self !== 'undefined' ? self : this);
