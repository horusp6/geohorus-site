/* Português e inglês no mesmo código. O texto em português é a chave; a tradução fica em idioma-en.js.
   Uso: T`Baixar ${n} conjuntos` ou T('Cancelar'). O idioma vem do <html lang>. */
'use strict';
{
const GH = window.GH = window.GH || {};
GH.EN = document.documentElement.lang === 'en';
GH.LOC = GH.EN ? 'en-US' : 'pt-BR';
GH.T = function (s, ...v) {
  const k = typeof s === 'string' ? s : s.reduce((a, x, i) => a + (i ? '{' + (i - 1) + '}' : '') + x, '');
  if (GH.EN && GH.DIC_EN[k] === undefined && window.GH_DEPURAR) console.warn('sem tradução: ' + k);
  return ((GH.EN && GH.DIC_EN[k]) || k).replace(/\{(\d+)\}/g, (_, i) => v[i]);
};
GH.num = (v, d = 0) => v.toLocaleString(GH.LOC, { minimumFractionDigits: 0, maximumFractionDigits: d });
const MES_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
GH.data = d => { if (d instanceof Date) d = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, 0)).join('-'); const [a, m, x] = d.split('-'); return GH.EN ? `${+x} ${MES_EN[m - 1]} ${a}` : `${x}/${m}/${a}`; }; // recebe AAAA-MM-DD
/* Unidades: métrico ou americano (acres e milhas). */
GH.unidade = 'metrico';
GH.areaTxt = ha => GH.unidade === 'us' ? (ha < 259000 ? GH.num(ha * 2.4710538, ha < 400 ? 1 : 0) + ' acres' : GH.num(ha / 258.9988) + ' sq mi') : ha < 1e4 ? GH.num(ha, 1) + ' ha' : GH.num(ha / 100) + ' km²';
GH.nomePais = c => { try { return new Intl.DisplayNames([GH.LOC], { type: 'region' }).of(c); } catch { return c; } };
}
