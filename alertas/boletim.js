// GEO HORUS · Newsletter semanal do Radar (geohorus.com/radar/boletim.html e newsletter.html)
// Mesmo Worker, mesmo banco D1, mesma chave da Brevo e mesmo Turnstile do alerta de editais (worker.js).
// Português e inglês são duas listas separadas: a mesma pessoa pode estar nas duas.
//
// Rotas (POST com origem do site):
//   POST /api/boletim/inscrever   {email, lingua:'pt'|'en', temas[], aceite:true, turnstile}
//   GET  /api/boletim/confirmar?t=TOKEN      confirma e já manda a última edição
//   GET|POST /api/boletim/temas?t=TOKEN      a pessoa troca os temas
//   GET|POST /api/boletim/sair?t=TOKEN       apaga da lista (POST = 1 clique, List-Unsubscribe)
//   GET  /api/boletim/ver?l=pt[&ed=AAAA-MM-DD]   a edição no navegador
//
// Envio: só sai a edição apontada em boletim/atual.json da main, a partir da data dela e por 3 dias.
// Pôr o arquivo na main É a aprovação: sem o "pode publicar" do Paulo, nada é enviado.

export const CRON_BOLETIM = '*/10 9-20 * * THU-SAT'; // de quinta 6h às 17h50 de sábado (Brasília), POR_RODADA de cada vez
const POR_RODADA = 20;   // plano grátis da Cloudflare: 50 chamadas externas por rodada
const DIAS_NO_AR = 3;

export const TEMAS = {
  pt: { noticias: 'Notícias e novidades', ferramentas: 'Ferramentas e plugins', cursos: 'Cursos grátis', concursos: 'Concursos', vagas: 'Vagas e bolsas', editais: 'Editais e chamadas', eventos: 'Eventos' },
  en: { noticias: 'News', ferramentas: 'Tools and plugins', cursos: 'Free courses', vagas: 'Jobs and PhDs', editais: 'Funding calls', eventos: 'Events' },
};
const PAG = { pt: '/radar/boletim.html', en: '/radar/newsletter.html' };
const T = {
  pt: {
    nome: 'Radar GEO HORUS', sub: 'Toda quinta, geo e meio ambiente',
    invalido: 'Link inválido', invalido_tx: 'Este link não vale mais. Se quiser receber, faça a inscrição de novo.',
    conf_ass: 'Confirme sua inscrição no Radar GEO HORUS', conf_tx: 'Falta um clique para você receber o Radar GEO HORUS toda quinta-feira.', conf_bt: 'Confirmar meu e-mail',
    conf_rod: 'Se não foi você, ignore esta mensagem. Sem a confirmação, nada é enviado e o pedido é apagado em 30 dias.',
    ja_ass: 'Você já recebe o Radar GEO HORUS', ja_tx: 'Este e-mail já está na lista. Se quiser mudar os assuntos que recebe, use o botão abaixo.', ja_bt: 'Escolher meus assuntos', ja_rod: 'Se não foi você que pediu, ignore: nada mudou na sua inscrição.',
    ok_tit: 'E-mail confirmado', ok_tx: 'Você está na lista. O Radar chega toda quinta-feira de manhã.', ok_ult: 'A última edição já está a caminho da sua caixa de entrada.',
    tem_tit: 'Seus assuntos', tem_tx: 'Marque o que você quer receber. Deixe tudo marcado para receber a edição completa.', tem_bt: 'Salvar', tem_ok: 'Pronto, seus assuntos foram salvos.', tem_zero: 'Marque pelo menos um assunto. Para não receber mais nada, use "Sair da lista".',
    sair_tit: 'Sair da lista', sair_tx: 'Seu e-mail será apagado desta lista. O alerta do mapa de editais é outra lista e não muda.', sair_bt: 'Sair da lista', sair_ok: 'Pronto. Seu e-mail foi apagado e você não recebe mais o Radar.',
    voltar: 'Voltar ao Radar', dica: 'Dica da semana', assuntos: 'Seus assuntos', todos: 'todos', mudar: 'Mudar assuntos', sair: 'Sair da lista', navegador: 'Ver no navegador',
    rodape: 'Prazo muda. Confira sempre na página de quem publicou.', porque: 'Você recebe este e-mail porque se inscreveu em geohorus.com e confirmou o endereço.', quem: 'Paulo Santos Neto, geógrafo', sem_ed: 'A primeira edição sai na próxima quinta-feira.',
    msg_ok: 'Falta um passo: abra o e-mail que mandamos agora e clique em confirmar. Se não achar, olhe no spam.',
    e_email: 'Confira o e-mail digitado.', e_aceite: 'Marque a caixa de aceite para receber.', e_robo: 'Não deu para confirmar que você não é um robô. Recarregue a página e tente de novo.', e_muitas: 'Muitas tentativas. Tente de novo daqui a 1 hora.', e_envio: 'Não conseguimos mandar o e-mail de confirmação agora. Tente mais tarde.',
  },
  en: {
    nome: 'GEO HORUS Radar', sub: 'GIS and environment, every Thursday',
    invalido: 'This link has expired', invalido_tx: 'This link no longer works. If you would like the newsletter, please sign up again.',
    conf_ass: 'Confirm your GEO HORUS Radar subscription', conf_tx: 'One click and the GEO HORUS Radar will reach you every Thursday.', conf_bt: 'Confirm my email',
    conf_rod: 'If this was not you, ignore this message. Unless you confirm, we send nothing and delete the request after 30 days.',
    ja_ass: 'You already get the GEO HORUS Radar', ja_tx: 'This address is already on the list. To change the topics you receive, use the button below.', ja_bt: 'Choose my topics', ja_rod: 'If this was not you, ignore this message. Your subscription has not changed.',
    ok_tit: 'Email confirmed', ok_tx: 'You are on the list. The Radar goes out every Thursday morning, Brazil time.', ok_ult: 'The latest issue is on its way to your inbox.',
    tem_tit: 'Your topics', tem_tx: 'Tick what you want to receive. Leave everything ticked for the full issue.', tem_bt: 'Save', tem_ok: 'Your topics have been saved.', tem_zero: 'Tick at least one topic. To stop all emails, use "Unsubscribe".',
    sair_tit: 'Unsubscribe', sair_tx: 'We will delete your address from this list.', sair_bt: 'Unsubscribe', sair_ok: 'Your address has been deleted. You will not get the Radar any more.',
    voltar: 'Back to the Radar', dica: 'Tip of the week', assuntos: 'Your topics', todos: 'all', mudar: 'Change topics', sair: 'Unsubscribe', navegador: 'View in browser',
    rodape: 'Deadlines change. Always check the original page.', porque: 'You get this email because you signed up at geohorus.com and confirmed your address.', quem: 'Paulo Santos Neto, geographer', sem_ed: 'The first issue goes out next Thursday.',
    msg_ok: 'One more step: open the email we just sent and click to confirm. If you cannot find it, check your spam folder.',
    e_email: 'Please check the email address.', e_aceite: 'Please tick the consent box first.', e_robo: 'We could not confirm you are not a robot. Reload the page and try again.', e_muitas: 'Too many attempts. Please try again in an hour.', e_envio: 'We could not send the confirmation email just now. Please try again later.',
  },
};
const C = { ink: '#0B3439', agua: '#1F766C', red: '#D8262E', muted: '#4F6968', line: '#D5E0DF', soft: '#E3EEEC', bg: '#F3F6F6' };
const temasDe = (l, v) => [...new Set((Array.isArray(v) ? v : []).filter((x) => Object.hasOwn(TEMAS[l], x)))];
const TOKEN = /^[a-f0-9]{48}$/;

/* ---------- rotas ---------- */
export async function boletim(req, url, env, ctx, u) { // u = funções do worker.js: json, esc, novoToken, sha, limitado, turnstileOk
  const p = url.pathname.replace(/\/+$/, '').slice('/api/boletim/'.length);
  if (p === 'inscrever' && req.method === 'POST') return inscrever(req, env, u);
  if (p === 'ver' && req.method === 'GET') return ver(url, env, u);
  if (p === 'confirmar' || p === 'temas' || p === 'sair') {
    const t = url.searchParams.get('t') || '';
    const g = TOKEN.test(t) ? await env.DB.prepare('SELECT * FROM boletim WHERE token=?').bind(t).first() : null;
    if (!g) return pagina(url.searchParams.get('l') === 'en' ? 'en' : 'pt', 'invalido', (x) => `<p>${x.invalido_tx}</p>`, env, 404);
    if (p === 'confirmar' && req.method === 'GET') return confirmar(g, env, ctx, u);
    if (p === 'temas') return temas(req, g, env);
    if (p === 'sair') return sair(req, g, env);
  }
  return u.json({ ok: false }, 404);
}

async function inscrever(req, env, u) {
  if ((req.headers.get('content-type') || '').indexOf('application/json') !== 0) return u.json({ ok: false }, 415);
  if ((req.headers.get('origin') || '') !== env.SITE) return u.json({ ok: false }, 403);
  const txt = await req.text();
  if (txt.length > 4000) return u.json({ ok: false }, 413);
  let d; try { d = JSON.parse(txt); } catch { return u.json({ ok: false }, 400); }
  if (!d || typeof d !== 'object') return u.json({ ok: false }, 400);
  const l = d.lingua === 'en' ? 'en' : 'pt';
  const x = T[l];
  const erro = (m, s) => u.json({ ok: false, erro: m }, s);

  const email = String(d.email || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(email)) return erro(x.e_email, 400);
  if (d.aceite !== true) return erro(x.e_aceite, 400);
  const lista = temasDe(l, d.temas);
  const ip = req.headers.get('cf-connecting-ip') || '';
  if (!(await u.turnstileOk(env, d.turnstile, ip))) return erro(x.e_robo, 400);
  if (await u.limitado(env, 'bip:' + (await u.sha(ip)), 5) || await u.limitado(env, 'bem:' + (await u.sha(email)), 3)) return erro(x.e_muitas, 429);

  const agora = new Date().toISOString();
  // Quem já confirmou não muda por aqui: outra pessoa que digite este e-mail não altera nada.
  const novo = await env.DB.prepare(
    `INSERT INTO boletim (email, lingua, temas, token, criado_em, aceite_versao) VALUES (?,?,?,?,?,?)
     ON CONFLICT(email, lingua) DO UPDATE SET temas=excluded.temas, criado_em=excluded.criado_em, aceite_versao=excluded.aceite_versao WHERE confirmado=0
     RETURNING token`).bind(email, l, gravar(l, lista), u.novoToken(), agora, env.ACEITE_VERSAO_BOLETIM).first();
  const g = novo || await env.DB.prepare('SELECT token FROM boletim WHERE email=? AND lingua=?').bind(email, l).first();
  const k = novo ? 'conf' : 'ja';
  const link = `${env.SITE}/api/boletim/${novo ? 'confirmar' : 'temas'}?t=${g.token}`;
  const ok = await enviar(env, l, email, x[k + '_ass'], moldura(l, `
    <p style="margin:0 0 18px">${x[k + '_tx']}</p>
    <p style="margin:0 0 22px"><a href="${link}" style="display:inline-block;background:${C.ink};color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">${x[k + '_bt']}</a></p>
    <p style="margin:0;font-size:13px;color:${C.muted}">${x[k + '_rod']}</p>`, ''), `${x[k + '_tx']}\n\n${link}\n\n${x[k + '_rod']}`);
  if (!ok) return erro(x.e_envio, 502);
  return u.json({ ok: true, msg: x.msg_ok }); // resposta igual para e-mail novo ou antigo
}
/* todos marcados = '' (assim um assunto criado no futuro também chega) */
const gravar = (l, lista) => (lista.length === Object.keys(TEMAS[l]).length ? '' : lista.join(','));

async function confirmar(g, env, ctx, u) {
  const agora = new Date().toISOString();
  const r = await env.DB.prepare('UPDATE boletim SET confirmado=1, confirmado_em=? WHERE id=? AND confirmado=0').bind(agora, g.id).run();
  let ed = null;
  if (r.meta.changes) {
    ed = await edicaoAtual(env).catch(() => null);
    if (ed && ed[g.lingua] && ed.id <= hoje()) {
      g.confirmado = 1;
      ctx.waitUntil(mandarPara([g], ed, env, u));
    } else ed = null;
  }
  return pagina(g.lingua, 'ok_tit', (x) => `<p>${x.ok_tx}${ed ? ' ' + x.ok_ult : ''}</p><p><a href="/api/boletim/temas?t=${g.token}">${x.mudar}</a></p>`, env);
}

async function temas(req, g, env) {
  const l = g.lingua;
  let aviso = '';
  if (req.method === 'POST') {
    const lista = temasDe(l, new URLSearchParams((await req.text()).slice(0, 2000)).getAll('tema'));
    if (lista.length) {
      g.temas = gravar(l, lista);
      await env.DB.prepare('UPDATE boletim SET temas=? WHERE id=?').bind(g.temas, g.id).run();
    }
    aviso = lista.length ? 'tem_ok' : 'tem_zero';
  }
  const meus = g.temas ? g.temas.split(',') : Object.keys(TEMAS[l]);
  return pagina(l, 'tem_tit', (x) => `${aviso ? `<p role="status" style="background:${C.soft};padding:10px 12px;border-radius:8px"><b>${x[aviso]}</b></p>` : ''}<p>${x.tem_tx}</p>
    <form method="post" action="/api/boletim/temas?t=${g.token}">
    ${Object.entries(TEMAS[l]).map(([k, n]) => `<label style="display:block;padding:9px 0"><input type="checkbox" name="tema" value="${k}"${meus.includes(k) ? ' checked' : ''}> ${n}</label>`).join('')}
    ${botao(x.tem_bt)}</form><p style="margin-top:26px"><a href="/api/boletim/sair?t=${g.token}">${x.sair}</a></p>`, env);
}

async function sair(req, g, env) {
  if (req.method === 'POST') {
    await env.DB.prepare('DELETE FROM boletim WHERE id=?').bind(g.id).run();
    return pagina(g.lingua, 'sair_tit', (x) => `<p>${x.sair_ok}</p>`, env);
  }
  // GET mostra um botão: antivírus de e-mail que abre os links não tira ninguém da lista.
  return pagina(g.lingua, 'sair_tit', (x) => `<p>${x.sair_tx}</p><form method="post" action="/api/boletim/sair?t=${g.token}">${botao(x.sair_bt)}</form>`, env);
}

async function ver(url, env, u) {
  const l = url.searchParams.get('l') === 'en' ? 'en' : 'pt';
  const id = url.searchParams.get('ed') || '';
  const ed = await (/^\d{4}-\d\d-\d\d$/.test(id) ? lerEdicao(env, id) : edicaoAtual(env)).catch(() => null);
  if (!ed || !ed[l]) return pagina(l, 'nome', (x) => `<p>${x.sem_ed}</p>`, env, 404);
  return html(montar(ed, l, '', null, env, u.esc).html, 'public, max-age=600');
}

/* ---------- envio ---------- */
const hoje = () => new Date().toISOString().slice(0, 10);
async function ler(env, arq) {
  const r = await fetch(env.BOLETIM_URL + arq, { cf: { cacheTtl: 300 } });
  if (!r.ok) throw new Error(arq + ' ' + r.status);
  return r.json();
}
const lerEdicao = (env, id) => ler(env, id + '.json');
const edicaoAtual = async (env) => lerEdicao(env, (await ler(env, 'atual.json')).id);

export async function rodarBoletim(env, u) {
  await env.DB.prepare('DELETE FROM boletim WHERE confirmado=0 AND criado_em < ?').bind(new Date(Date.now() - 30 * 864e5).toISOString()).run();
  const ed = await edicaoAtual(env);
  const idade = (Date.parse(hoje()) - Date.parse(ed.id)) / 864e5;
  if (!(idade >= 0 && idade < DIAS_NO_AR)) return;
  const usados = (await env.DB.prepare('SELECT COUNT(*) AS n FROM boletim WHERE enviado_em >= ?').bind(hoje()).first()).n;
  const cabe = Math.min(POR_RODADA, Number(env.LIMITE_DIA_BOLETIM) - usados);
  if (cabe <= 0) return;
  const linguas = ['pt', 'en'].filter((l) => ed[l]);
  const gente = (await env.DB.prepare(
    `SELECT * FROM boletim WHERE confirmado=1 AND lingua IN (${linguas.map(() => '?').join(',')}) AND (ultima_edicao IS NULL OR ultima_edicao < ?) ORDER BY id LIMIT ?`)
    .bind(...linguas, ed.id, cabe).all()).results;
  if (gente.length) await mandarPara(gente, ed, env, u);
}

/* Marca antes de mandar e desmarca se a Brevo recusar: se a rodada cair no meio, ninguém recebe duas vezes. */
async function mandarPara(gente, ed, env, u) {
  const agora = new Date().toISOString();
  const marca = env.DB.prepare('UPDATE boletim SET ultima_edicao=?, enviado_em=? WHERE id=? AND (ultima_edicao IS NULL OR ultima_edicao < ?)');
  const r = await env.DB.batch(gente.map((g) => marca.bind(ed.id, agora, g.id, ed.id)));
  const vez = gente.filter((g, i) => r[i].meta.changes);
  const falhou = [];
  for (const g of vez) {
    const m = montar(ed, g.lingua, g.temas, g.token, env, u.esc);
    if (m && !(await enviar(env, g.lingua, g.email, ed[g.lingua].assunto, m.html, m.txt, g.token))) falhou.push(g);
  }
  if (falhou.length) {
    const volta = env.DB.prepare('UPDATE boletim SET ultima_edicao=?, enviado_em=? WHERE id=?');
    await env.DB.batch(falhou.map((g) => volta.bind(g.ultima_edicao || null, g.enviado_em || null, g.id)));
  }
  console.log('boletim', ed.id, 'enviados', vez.length - falhou.length, 'falhas', falhou.length);
}

async function enviar(env, l, para, assunto, htmlContent, textContent, token) {
  if (!env.BREVO_KEY) { console.error('BREVO_KEY ausente'); return false; }
  const headers = token ? { 'List-Unsubscribe': `<${env.SITE}/api/boletim/sair?t=${token}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined;
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: { name: T[l].nome, email: env.REMETENTE }, replyTo: { email: env.RESPONDER_PARA }, to: [{ email: para }], subject: assunto, htmlContent, textContent, headers, tags: ['boletim-' + l] }),
  }).catch((e) => ({ ok: false, status: e.message }));
  if (!r.ok) console.error('brevo', r.status);
  return r.ok;
}

/* ---------- a edição ----------
   ed[l] = {assunto, previa, abertura:[parágrafos], dica:{titulo, texto, link, link_txt}, blocos:[{tema, itens:[{titulo, meta, texto, link}], mais:{texto, link}}]}
   token null = versão do navegador, sem link pessoal. Se nenhum bloco combina com os assuntos da pessoa, devolve null (semana sem e-mail). */
export function montar(ed, l, temasTxt, token, env, esc) {
  const x = T[l]; const e = ed[l];
  const meus = temasTxt ? temasTxt.split(',') : null;
  const blocos = e.blocos.filter((b) => b.itens.length && (!meus || meus.includes(b.tema)));
  if (!blocos.length) return null;
  const abs = (h) => new URL(h, env.SITE + '/radar/').href;
  const a = (h, t, st = '') => `<a href="${esc(abs(h))}" style="color:${C.agua};${st}">${esc(t)}</a>`;
  const ver = `${env.SITE}/api/boletim/ver?l=${l}&ed=${ed.id}`;
  const item = (i) => `<tr><td style="padding:14px 0;border-top:1px solid ${C.line}">
    <div style="font-size:16px;line-height:1.35;font-weight:bold">${a(i.link, i.titulo, `color:${C.ink};text-decoration:underline`)}</div>
    ${i.meta ? `<div style="font-size:13px;color:${C.red};font-weight:bold;margin-top:4px">${esc(i.meta)}</div>` : ''}
    ${i.texto ? `<div style="margin-top:4px">${esc(i.texto)}</div>` : ''}</td></tr>`;
  const bloco = (b) => `<h2 style="font-size:19px;line-height:1.25;margin:30px 0 8px;color:${C.ink}">${esc(TEMAS[l][b.tema])}</h2>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:15px;line-height:1.5">${b.itens.map(item).join('')}</table>
    ${b.mais ? `<p style="margin:2px 0 0;font-size:14px">${a(b.mais.link, b.mais.texto, 'font-weight:bold')}</p>` : ''}`;
  const d = e.dica;
  const corpo = `${e.abertura.map((p) => `<p style="margin:0 0 12px">${esc(p)}</p>`).join('')}
    ${d ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:18px"><tr><td style="background:${C.soft};border-radius:10px;padding:18px 20px">
      <div style="font-size:13px;color:${C.agua};font-weight:bold">${x.dica}</div>
      <div style="font-size:18px;line-height:1.3;font-weight:bold;margin:4px 0 6px">${esc(d.titulo)}</div>
      <div style="overflow-wrap:anywhere">${esc(d.texto)}</div>${d.link ? `<div style="margin-top:8px;font-size:14px">${a(d.link, d.link_txt, 'font-weight:bold')}</div>` : ''}</td></tr></table>` : ''}
    ${blocos.map(bloco).join('')}
    <p style="margin:30px 0 0;font-size:14px;color:${C.muted}">${x.rodape}</p>`;
  const nomes = meus ? meus.map((m) => TEMAS[l][m]).join(', ') : x.todos;
  const t = `${env.SITE}/api/boletim/`;
  const pe = token
    ? `${x.porque}<br>${x.assuntos}: ${nomes}. ${a(`${t}temas?t=${token}`, x.mudar)} · ${a(`${t}sair?t=${token}`, x.sair)} · ${a(ver, x.navegador)}`
    : a(PAG[l], l === 'en' ? 'Get this by email every Thursday' : 'Receba toda quinta no seu e-mail', 'font-weight:bold');
  const txt = [e.abertura.join('\n'), d ? `${x.dica}: ${d.titulo}\n${d.texto}${d.link ? '\n' + abs(d.link) : ''}` : '',
    ...blocos.map((b) => `== ${TEMAS[l][b.tema]} ==\n\n` + b.itens.map((i) => [i.titulo, i.meta, i.texto, abs(i.link)].filter(Boolean).join('\n')).join('\n\n')),
    x.rodape, token ? `${x.mudar}: ${t}temas?t=${token}\n${x.sair}: ${t}sair?t=${token}` : ''].filter(Boolean).join('\n\n');
  return { html: moldura(l, corpo, pe, esc(e.previa || ''), esc(e.assunto), data(ed.id, l)), txt };
}
function data(iso, l) {
  const [a, m, d] = iso.split('-').map(Number);
  return l === 'en'
    ? `${d} ${'January February March April May June July August September October November December'.split(' ')[m - 1]} ${a}`
    : `${d} de ${'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ')[m - 1]} de ${a}`;
}

/* ---------- moldura do e-mail e das páginas ---------- */
function moldura(l, corpo, pe, previa = '', titulo = '', quando = '') {
  const x = T[l];
  return `<!doctype html><html lang="${l === 'en' ? 'en' : 'pt-BR'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${titulo || x.nome}</title></head>
<body style="margin:0;padding:0;background:${C.bg}">
<div style="display:none;max-height:0;overflow:hidden">${previa}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${C.bg}"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border-radius:12px;font-family:Arial,Helvetica,sans-serif;color:${C.ink}">
<tr><td style="background:${C.ink};border-radius:12px 12px 0 0;padding:22px 26px;color:#ffffff">
  <div style="font-size:22px;font-weight:bold">${x.nome}</div><div style="font-size:14px;color:#cfe6e1;margin-top:3px">${x.sub}${quando ? ' · ' + quando : ''}</div></td></tr>
<tr><td style="padding:24px 26px 28px;font-size:15px;line-height:1.55">${titulo ? `<h1 style="font-size:24px;line-height:1.25;margin:0 0 14px">${titulo}</h1>` : ''}${corpo}</td></tr>
<tr><td style="border-top:1px solid ${C.line};padding:18px 26px 22px;font-size:12.5px;line-height:1.6;color:${C.muted}">${pe ? pe + '<br><br>' : ''}GEO HORUS · ${x.quem} · <a href="https://geohorus.com/" style="color:${C.agua}">geohorus.com</a> · <a href="https://geohorus.com/privacidade/#${l === 'en' ? 'newsletter-en' : 'lista'}" style="color:${C.agua}">${l === 'en' ? 'Privacy' : 'Privacidade'}</a></td></tr>
</table></td></tr></table></body></html>`;
}
const botao = (t) => `<button type="submit" style="background:${C.ink};color:#fff;border:0;padding:12px 20px;border-radius:8px;font:bold 16px Arial,sans-serif;cursor:pointer;margin-top:10px">${t}</button>`;
function pagina(l, titulo, corpo, env, s = 200) {
  const x = T[l];
  return html(moldura(l, `${corpo(x)}<p style="margin:24px 0 0"><a href="${env.SITE}/radar/${l === 'en' ? 'en.html' : ''}" style="color:${C.agua}">${x.voltar}</a></p>`, '', '', x[titulo]), 'no-store', s);
}
const html = (h, cache, s = 200) => new Response(h, { status: s, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': cache, 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'x-robots-tag': 'noindex',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'", 'referrer-policy': 'no-referrer' } });
