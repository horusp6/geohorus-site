// Contorno com IA · GEO HORUS
// Trabalhador (Web Worker) que roda o SlimSAM no próprio aparelho com transformers.js.
// Recebe a imagem da tela, calcula a "leitura" da imagem (embeddings) uma vez
// e depois responde a cada toque com uma máscara do objeto.
import { SamModel, AutoProcessor, RawImage, Tensor, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1';

env.allowLocalModels = false;            // o modelo vem do Hugging Face e fica no cache do navegador
const MODELO = 'Xenova/slimsam-77-uniform'; // SAM destilado e podado (~25 MB no total)

let modelo = null, proc = null;          // modelo e pré-processador
let entradas = null, emb = null;         // imagem pré-processada e embeddings da vista atual
let W = 0, H = 0;                        // tamanho da imagem capturada (px)

const avisar = (t, extra = {}) => postMessage({ t, ...extra });

// 1) Carrega o modelo uma vez, mandando o progresso do download para a página
async function carregar() {
  if (modelo) return;
  const arquivos = {};
  const prog = p => {
    if (p.status === 'progress' && p.file) {
      arquivos[p.file] = [p.loaded || 0, p.total || 0];
      let a = 0, b = 0; for (const k in arquivos) { a += arquivos[k][0]; b += arquivos[k][1]; }
      avisar('baixando', { feito: a, total: b });
    }
  };
  // o servidor da IA às vezes responde "muitos pedidos" (429): espera e tenta de novo antes de desistir
  for (let k = 0; ; k++) {
    try {
      const partes = await Promise.all([
        // codificador quantizado (leve); decodificador em fp32 (contorno mais fiel)
        SamModel.from_pretrained(MODELO, { dtype: { vision_encoder: 'q8', prompt_encoder_mask_decoder: 'fp32' }, device: 'wasm', progress_callback: prog }),
        AutoProcessor.from_pretrained(MODELO),
      ]);
      [modelo, proc] = partes; return;
    } catch (e) {
      if (k === 3) { console.error(e); throw new Error('O servidor da IA está ocupado ou a internet caiu. Espere um minuto e toque de novo.'); }
      await new Promise(r => setTimeout(r, 4000 * (k + 1)));
    }
  }
}

// 2) Decodifica uma máscara a partir de pontos [x, y, rótulo] em px da imagem (1 = incluir, 0 = tirar).
//    O SAM devolve 3 opções de tamanho (parte, objeto, conjunto). Guardamos as 3, ordenadas da menor
//    para a maior, para o usuário trocar o tamanho sem a IA recalcular.
let ultimo = null;                                         // { dados, n, ordem: [{k, area, nota}] }
async function decodificar(pts, nivel = 'auto') {
  const rs = entradas.reshaped_input_sizes[0];            // [altura, largura] redimensionadas
  const pp = pts.map(p => [p[0] / W * rs[1], p[1] / H * rs[0]]);
  const input_points = new Tensor('float32', Float32Array.from(pp.flat()), [1, 1, pp.length, 2]);
  const input_labels = new Tensor('int64', BigInt64Array.from(pts.map(p => BigInt(p[2]))), [1, 1, pts.length]);
  const saida = await modelo({ ...emb, input_points, input_labels });
  const masks = await proc.post_process_masks(saida.pred_masks, entradas.original_sizes, entradas.reshaped_input_sizes);
  const sc = saida.iou_scores.data, n = W * H, d = masks[0].data, ordem = [];
  for (let k = 0; k < sc.length; k++) { let a = 0; for (let i = k * n; i < (k + 1) * n; i++) a += d[i] ? 1 : 0; ordem.push({ k, area: a, nota: sc[k] }); }
  ordem.sort((a, b) => a.area - b.area);
  ultimo = { dados: d, n, ordem };
  return escolher(nivel);
}
// nivel: 'auto' = maior nota da IA; 0, 1, 2 = menor, médio, maior
function escolher(nivel) {
  const { dados, n, ordem } = ultimo;
  let r = 0;
  if (nivel === 'auto') { for (let i = 1; i < ordem.length; i++) if (ordem[i].nota > ordem[r].nota) r = i; } else r = Math.min(+nivel, ordem.length - 1);
  const { k, area, nota } = ordem[r], m = new Uint8Array(n);
  for (let i = 0; i < n; i++) m[i] = dados[k * n + i] ? 1 : 0;
  return { mask: m, nota, area, nivel: r };
}

// 3) "Achar parecidos": compara o vetor da IA do exemplo com o resto da imagem
async function parecidos(mExemplo, limiar, maximo) {
  const E = emb.image_embeddings, [, C, gh, gw] = E.dims, d = E.data;
  const rs = entradas.reshaped_input_sizes[0];
  const lado = 1024;                                       // o SAM trabalha num quadrado de 1024 px
  const centro = (i, j) => [((j + .5) * lado / gw) * W / rs[1], ((i + .5) * lado / gh) * H / rs[0]];
  // vetor médio das células cujo centro cai dentro do exemplo
  const v = new Float32Array(C); let nc = 0;
  for (let i = 0; i < gh; i++) for (let j = 0; j < gw; j++) {
    const [x, y] = centro(i, j); if (x >= W || y >= H) continue;
    if (mExemplo.mask[(y | 0) * W + (x | 0)]) { for (let c = 0; c < C; c++) v[c] += d[c * gh * gw + i * gw + j]; nc++; }
  }
  if (!nc) return { rotulos: mExemplo.mask, n: 1 };
  let nv = 0; for (let c = 0; c < C; c++) nv += v[c] * v[c]; nv = Math.sqrt(nv) || 1;
  // mapa de semelhança (cosseno) por célula
  const sim = new Float32Array(gh * gw).fill(-1);
  for (let i = 0; i < gh; i++) for (let j = 0; j < gw; j++) {
    const [x, y] = centro(i, j); if (x >= W || y >= H) continue;
    let s = 0, n2 = 0;
    for (let c = 0; c < C; c++) { const e = d[c * gh * gw + i * gw + j]; s += e * v[c]; n2 += e * e; }
    sim[i * gw + j] = s / (nv * (Math.sqrt(n2) || 1));
  }
  // picos locais acima do limiar
  const picos = [];
  for (let i = 0; i < gh; i++) for (let j = 0; j < gw; j++) {
    const s = sim[i * gw + j]; if (s < limiar) continue;
    let max = true;
    for (let a = -1; a <= 1 && max; a++) for (let b = -1; b <= 1; b++) {
      const ii = i + a, jj = j + b; if ((a || b) && ii >= 0 && jj >= 0 && ii < gh && jj < gw && sim[ii * gw + jj] > s) { max = false; break; }
    }
    if (max) picos.push([s, ...centro(i, j)]);
  }
  picos.sort((a, b) => b[0] - a[0]);
  const alvo = picos.slice(0, maximo);
  // decodifica cada pico e aceita se o tamanho for parecido com o do exemplo
  const uniao = Uint8Array.from(mExemplo.mask); let n = 1;
  for (let k = 0; k < alvo.length; k++) {
    const [, x, y] = alvo[k];
    avisar('achando', { feito: k + 1, total: alvo.length });
    if (uniao[(y | 0) * W + (x | 0)]) continue;
    const r = await decodificar([[x, y, 1]]);
    if (r.nota < .8 || r.area < mExemplo.area * .25 || r.area > mExemplo.area * 4) continue;
    let sobre = 0; for (let i = 0; i < r.mask.length; i++) if (r.mask[i] && uniao[i]) sobre++;
    if (sobre > r.area * .3) continue;
    for (let i = 0; i < r.mask.length; i++) if (r.mask[i]) uniao[i] = 1;
    n++;
  }
  return { rotulos: uniao, n };
}

onmessage = async e => {
  const m = e.data;
  try {
    if (m.t === 'ler') {                                   // nova vista: calcula os embeddings
      await carregar();
      avisar('lendo');
      W = m.w; H = m.h;
      const img = new RawImage(new Uint8ClampedArray(m.px), W, H, 4).rgb();
      entradas = await proc(img);
      emb = await modelo.get_image_embeddings(entradas);
      avisar('lido', { id: m.id });
    } else if (m.t === 'contornar') {
      const r = await decodificar(m.pts);
      postMessage({ t: 'mascara', id: m.id, mask: r.mask, nota: r.nota, nivel: r.nivel }, [r.mask.buffer]);
    } else if (m.t === 'tamanho') {                        // troca o tamanho sem recalcular
      const r = escolher(m.nivel);
      postMessage({ t: 'mascara', id: m.id, mask: r.mask, nota: r.nota, nivel: r.nivel }, [r.mask.buffer]);
    } else if (m.t === 'parecidos') {
      // exemplo = um objeto só: se a IA pegou um bloco grande (ex.: a mata inteira), usa a opção menor
      let ex = await decodificar([[m.x, m.y, 1]]);
      if (ex.area > W * H * .03) ex = escolher(0);
      const r = await parecidos(ex, m.limiar, m.maximo);
      postMessage({ t: 'mascara', id: m.id, mask: r.rotulos, n: r.n }, [r.rotulos.buffer]);
    }
  } catch (err) {
    avisar('erro', { msg: String(err && err.message || err) });
  }
};
