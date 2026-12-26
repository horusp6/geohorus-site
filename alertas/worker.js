// GEO HORUS · Alerta de editais do mapa (geohorus.com/mapa-editais)
// Worker separado, rota geohorus.com/api/alertas/*. Sem dependências.
// Segredos só como "secrets" do Worker: BREVO_KEY, TURNSTILE_SECRET (e, na fase 2, ASAAS_*).
//
// Rotas:
//   POST /api/alertas/inscrever   {email, ufs[], tipos[], quem, aceite:true, turnstile}
//   GET  /api/alertas/confirmar?t=TOKEN
//   GET  /api/alertas/sair?t=TOKEN      (página com botão) | POST = descadastro em 1 clique (List-Unsubscribe)
//   POST /api/alertas/m                 {e, o, uf, q, l}  contagem de uso do mapa (sem cookie, sem IP; só soma +1 no dia)
//   GET  /api/alertas/numeros?dias=30  resumo da contagem; chave no cabeçalho x-painel-chave (só se o segredo PAINEL_CHAVE existir)
// Agendamento diário: manda o resumo de quem está há 7 dias sem receber (grátis) ou 1 dia (pagos).

const UFS = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ');
const TIPOS = ['restauracao', 'cultura', 'social', 'renda', 'cidade'];
const QUEM = ['', 'org', 'com', 'pref', 'pub', 'prod', 'pesq', 'emp'];
const TIPO_NOME = { restauracao: 'Restauração e meio ambiente', cultura: 'Cultura', social: 'Direitos e social', renda: 'Renda e produção', cidade: 'Cidade e gestão pública' };
const INTERVALO_H = { gratis: 24 * 6.5, pro: 20, inst: 20 }; // horas mínimas entre e-mails

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname.replace(/\/+$/, '');
    try {
      if (p === '/api/alertas/inscrever' && req.method === 'POST') return await inscrever(req, env);
      if (p === '/api/alertas/confirmar' && req.method === 'GET') return await confirmar(url, env);
      if (p === '/api/alertas/sair') return await sair(req, url, env);
      if (p === '/api/alertas/m' && req.method === 'POST') return await contar(req, env);
      if (p === '/api/alertas/numeros' && req.method === 'GET') return await numeros(req, url, env);
      return json({ ok: false, erro: 'não encontrado' }, 404);
    } catch (e) {
      console.error('erro', e && e.message);
      return json({ ok: false, erro: 'Erro interno. Tente de novo mais tarde.' }, 500);
    }
  },
  async scheduled(evt, env, ctx) {
    ctx.waitUntil(rodarEnvios(env));
  },
};

/* ---------------- contagem de uso do mapa (26/12/2026) ----------------
   Soma +1 por dia, evento, origem da visita, estado, quem vai pedir e idioma. Não guarda IP, cookie, e-mail
   nem nada que identifique a pessoa: só o total do dia. Serve para saber qual divulgação trouxe gente. */
const EVENTOS = ['abrir', 'lista', 'whats', 'link', 'mapa', 'oficial', 'moldura', 'alerta_form', 'alerta_ok'];
async function contar(req, env) {
  const origem = req.headers.get('origin');
  if (origem && origem !== env.SITE) return new Response(null, { status: 403 });
  const txt = await req.text();
  if (txt.length > 400) return new Response(null, { status: 413 });
  let d; try { d = JSON.parse(txt); } catch { return new Response(null, { status: 400 }); }
  const ev = EVENTOS.includes(d.e) ? d.e : null;
  if (!ev) return new Response(null, { status: 400 });
  const o = String(d.o || 'direto').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 40) || 'direto';
  const uf = UFS.includes(d.uf) ? d.uf : '';
  const q = QUEM.includes(d.q) ? d.q : '';
  const l = d.l === 'en' ? 'en' : 'pt';
  const dia = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // dia de Brasília
  await env.DB.prepare(`INSERT INTO uso (dia, evento, origem, uf, quem, lingua, n) VALUES (?,?,?,?,?,?,1)
    ON CONFLICT (dia, evento, origem, uf, quem, lingua) DO UPDATE SET n = n + 1`).bind(dia, ev, o, uf, q, l).run();
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}
async function numeros(req, url, env) {
  // a chave vem no cabeçalho (não fica em histórico nem em log de endereço); errar 10 vezes numa hora bloqueia o IP por 1 hora
  const chave = req.headers.get('x-painel-chave') || '';
  if (!env.PAINEL_CHAVE) return json({ ok: false, erro: 'não encontrado' }, 404);
  const marca = 'painel-erro:' + (await sha(req.headers.get('cf-connecting-ip') || ''));
  const umaHora = new Date(Date.now() - 36e5).toISOString();
  const erros = await env.DB.prepare('SELECT COUNT(*) AS n FROM limites WHERE chave=? AND quando > ?').bind(marca, umaHora).first();
  if (erros && erros.n >= 10) return json({ ok: false, erro: 'muitas tentativas' }, 429);
  const certa = chave.length >= 20 && (await sha(chave)) === (await sha(env.PAINEL_CHAVE)); // compara os resumos, não o texto
  if (!certa) {
    await env.DB.prepare('INSERT INTO limites (chave, quando) VALUES (?, ?)').bind(marca, new Date().toISOString()).run();
    return json({ ok: false, erro: 'não encontrado' }, 404);
  }
  const dias = Math.min(Math.max(parseInt(url.searchParams.get('dias') || '30', 10) || 30, 1), 400);
  const desde = new Date(Date.now() - 3 * 3600e3 - dias * 864e5).toISOString().slice(0, 10);
  const r = await env.DB.prepare('SELECT dia, evento, origem, uf, quem, lingua, n FROM uso WHERE dia >= ? ORDER BY dia, evento').bind(desde).all();
  const ins = await env.DB.prepare('SELECT COUNT(*) AS n FROM inscritos WHERE confirmado = 1').first();
  return json({ ok: true, desde, linhas: r.results || [], inscritos_confirmados: ins ? ins.n : 0 });
}

/* ---------------- inscrição ---------------- */
async function inscrever(req, env) {
  if ((req.headers.get('content-type') || '').indexOf('application/json') !== 0) return json({ ok: false, erro: 'formato inválido' }, 415);
  const origem = req.headers.get('origin');
  if (origem && origem !== env.SITE) return json({ ok: false, erro: 'origem não permitida' }, 403);
  const txt = await req.text();
  if (txt.length > 4000) return json({ ok: false, erro: 'pedido grande demais' }, 413);
  let d; try { d = JSON.parse(txt); } catch { return json({ ok: false, erro: 'formato inválido' }, 400); }

  const email = String(d.email || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(email)) return json({ ok: false, erro: 'Confira o e-mail.' }, 400);
  if (d.aceite !== true) return json({ ok: false, erro: 'É preciso aceitar o aviso de privacidade.' }, 400);
  const ufs = lista(d.ufs, UFS);
  const tipos = lista(d.tipos, TIPOS);
  const quem = QUEM.includes(d.quem) ? d.quem : '';

  const ip = req.headers.get('cf-connecting-ip') || '';
  if (!(await turnstileOk(env, d.turnstile, ip))) return json({ ok: false, erro: 'Não deu para confirmar que você não é um robô. Recarregue a página e tente de novo.' }, 400);
  if (await limitado(env, 'ip:' + (await sha(ip)), 5) || await limitado(env, 'em:' + (await sha(email)), 3)) {
    return json({ ok: false, erro: 'Muitas tentativas. Tente de novo daqui a 1 hora.' }, 429);
  }

  const agora = new Date().toISOString();
  const antigo = await env.DB.prepare('SELECT token, confirmado FROM inscritos WHERE email = ?').bind(email).first();
  let token;
  const jaConfirmado = !!(antigo && antigo.confirmado);
  if (jaConfirmado) {
    // Quem já confirmou continua recebendo com os filtros atuais. Os novos ficam à parte (colunas novo_*)
    // e só valem depois do clique no link: outra pessoa que digite este e-mail não muda nem apaga nada.
    token = novoToken();
    await env.DB.prepare('UPDATE inscritos SET novo_ufs=?, novo_tipos=?, novo_quem=?, novo_aceite=?, novo_token=?, novo_em=? WHERE email=?')
      .bind(ufs.join(','), tipos.join(','), quem, env.ACEITE_VERSAO, token, agora, email).run();
  } else if (antigo) {
    // Ainda não confirmado: reenvia o mesmo link e recomeça a contar os 30 dias.
    token = antigo.token;
    await env.DB.prepare('UPDATE inscritos SET ufs=?, tipos=?, quem=?, aceite_versao=?, criado_em=? WHERE email=?')
      .bind(ufs.join(','), tipos.join(','), quem, env.ACEITE_VERSAO, agora, email).run();
  } else {
    token = novoToken();
    await env.DB.prepare('INSERT INTO inscritos (email, ufs, tipos, quem, token, criado_em, aceite_versao) VALUES (?,?,?,?,?,?,?)')
      .bind(email, ufs.join(','), tipos.join(','), quem, token, agora, env.ACEITE_VERSAO).run();
  }

  const link = `${env.SITE}/api/alertas/confirmar?t=${token}`;
  const filtros = descreverFiltros(ufs, tipos, quem);
  const semConfirmar = jaConfirmado
    ? 'sem a confirmação, o seu alerta atual continua como está.'
    : 'sem a confirmação, nada será enviado e o pedido é apagado em 30 dias.';
  const mandou = await enviar(env, email, 'Confirme seu alerta de editais', `
    <p>Olá! Recebemos um pedido para avisar este e-mail sobre editais do <b>Mapa de Comunidades e Editais da GEO HORUS</b>.</p>
    <p><b>Seus filtros:</b> ${esc(filtros)}</p>
    <p><a href="${link}" style="display:inline-block;background:#0f3b36;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Confirmar meu e-mail</a></p>
    <p style="color:#666;font-size:13px">Se não foi você, ignore esta mensagem: ${semConfirmar}</p>`,
    `Confirme seu alerta de editais da GEO HORUS: ${link}\nFiltros: ${filtros}\nSe não foi você, ignore esta mensagem: ${semConfirmar}`, null);
  // Se o Brevo falhar, avisa a pessoa em vez de dizer que o e-mail saiu.
  if (!mandou) return json({ ok: false, erro: 'Não conseguimos mandar o e-mail de confirmação agora. Tente de novo mais tarde.' }, 502);

  // Resposta igual para e-mail novo ou antigo (não revela quem já está inscrito).
  return json({ ok: true, msg: 'Pronto! Mandamos um e-mail para confirmar. Confira também a caixa de spam.' });
}

/* ---------------- confirmar / sair ---------------- */
async function confirmar(url, env) {
  const t = url.searchParams.get('t') || '';
  if (!/^[a-f0-9]{48}$/.test(t)) return pagina('Link inválido', '<p>Este link não é válido. Faça a inscrição de novo no mapa.</p>', env, 400);
  await env.DB.prepare('UPDATE inscritos SET confirmado=1, confirmado_em=? WHERE token=? AND confirmado=0').bind(new Date().toISOString(), t).run();
  // Troca de filtros de quem já era inscrito. novo_em vazio = já aplicado (abrir o link de novo não dá erro).
  await env.DB.prepare('UPDATE inscritos SET ufs=novo_ufs, tipos=novo_tipos, quem=novo_quem, aceite_versao=novo_aceite, novo_em=NULL WHERE novo_token=? AND novo_em IS NOT NULL').bind(t).run();
  const existe = await env.DB.prepare('SELECT confirmado FROM inscritos WHERE token=? OR novo_token=?').bind(t, t).first();
  if (!existe) return pagina('Link vencido', '<p>Não achamos este pedido. Ele pode ter sido cancelado. Faça a inscrição de novo no mapa.</p>', env, 404);
  return pagina('E-mail confirmado', `<p>Pronto! Você vai receber os editais novos que combinam com os seus filtros, no máximo uma vez por semana.</p>
    <p>Para parar, use o link "parar de receber" no fim de qualquer e-mail.</p>`, env, 200);
}

async function sair(req, url, env) {
  const t = url.searchParams.get('t') || '';
  if (!/^[a-f0-9]{48}$/.test(t)) return pagina('Link inválido', '<p>Este link não é válido.</p>', env, 400);
  if (req.method === 'POST') {
    await env.DB.prepare('DELETE FROM inscritos WHERE token=?').bind(t).run();
    if ((req.headers.get('content-type') || '').includes('application/x-www-form-urlencoded') && !(await req.clone().text()).includes('List-Unsubscribe')) {
      return pagina('Inscrição cancelada', '<p>Pronto. Seu e-mail foi apagado da lista e não vai receber mais nada.</p>', env, 200);
    }
    return new Response('ok', { status: 200 });
  }
  // GET mostra um botão (evita que antivírus de e-mail, ao abrir o link, descadastrem a pessoa sem querer).
  return pagina('Parar de receber', `<form method="post" action="/api/alertas/sair?t=${t}">
    <p>Quer mesmo parar de receber o alerta de editais? Seu e-mail será apagado da lista.</p>
    <button type="submit" style="background:#0f3b36;color:#fff;border:0;padding:10px 16px;border-radius:6px;font-size:16px;cursor:pointer">Sim, parar de receber</button></form>`, env, 200);
}

/* ---------------- envio diário ---------------- */
async function rodarEnvios(env) {
  const r = await fetch(env.EDITAIS_URL, { cf: { cacheTtl: 300 } });
  if (!r.ok) { console.error('editais.json', r.status); return; }
  const dados = await r.json();
  const hoje = new Date();
  const hojeIso = hoje.toISOString();
  const dia = hojeIso.slice(0, 10);
  const editais = (dados.editais || []).filter(e => e.mapa !== false && !(e.status === 'aberto' && e.prazo && e.prazo < dia));

  // 1) registra editais que apareceram pela primeira vez
  const vistos = new Map((await env.DB.prepare('SELECT id, primeiro_visto FROM editais_vistos').all()).results.map(x => [x.id, x.primeiro_visto]));
  const primeiraVez = vistos.size === 0;
  const novos = editais.filter(e => !vistos.has(e.id));
  if (novos.length) {
    const stmt = env.DB.prepare('INSERT OR IGNORE INTO editais_vistos (id, primeiro_visto) VALUES (?, ?)');
    // Na primeira rodada, marca tudo como antigo para não mandar 60 editais de uma vez.
    const quando = primeiraVez ? '2000-01-01T00:00:00.000Z' : hojeIso;
    await env.DB.batch(novos.map(e => stmt.bind(e.id, quando)));
    novos.forEach(e => vistos.set(e.id, quando));
  }

  // 2) limpa pedidos não confirmados há mais de 30 dias e o contador de abuso
  await env.DB.prepare("DELETE FROM inscritos WHERE confirmado=0 AND criado_em < ?").bind(new Date(hoje - 30 * 864e5).toISOString()).run();
  await env.DB.prepare("UPDATE inscritos SET novo_ufs=NULL, novo_tipos=NULL, novo_quem=NULL, novo_aceite=NULL, novo_token=NULL, novo_em=NULL WHERE novo_em < ?").bind(new Date(hoje - 30 * 864e5).toISOString()).run();
  await env.DB.prepare("DELETE FROM limites WHERE quando < ?").bind(new Date(hoje - 864e5).toISOString()).run();

  // 3) quem está na vez
  const limite = Math.max(1, parseInt(env.LIMITE_DIA || '280', 10));
  const gente = (await env.DB.prepare(
    `SELECT id, email, ufs, tipos, quem, plano, token, confirmado_em, ultimo_envio FROM inscritos
     WHERE confirmado=1 ORDER BY COALESCE(ultimo_envio, '') ASC LIMIT ?`).bind(limite * 3).all()).results;

  let enviados = 0;
  for (const g of gente) {
    if (enviados >= limite) break;
    const h = INTERVALO_H[g.plano] || INTERVALO_H.gratis;
    if (g.ultimo_envio && (hoje - new Date(g.ultimo_envio)) / 36e5 < h) continue;
    const desde = g.ultimo_envio || g.confirmado_em || hojeIso;
    const meus = editais.filter(e => combina(e, g));
    const novosP = meus.filter(e => (vistos.get(e.id) || '') > desde);
    const fechando = meus.filter(e => e.status === 'aberto' && e.prazo && dias(e.prazo, dia) >= 0 && dias(e.prazo, dia) <= (g.plano === 'gratis' ? 10 : 7) && !novosP.includes(e));
    if (!novosP.length && !fechando.length) {
      await env.DB.prepare('UPDATE inscritos SET ultimo_envio=? WHERE id=?').bind(hojeIso, g.id).run();
      continue;
    }
    const sairLink = `${env.SITE}/api/alertas/sair?t=${g.token}`;
    const assunto = novosP.length ? `${novosP.length} ${novosP.length === 1 ? 'edital novo' : 'editais novos'} para você` : 'Editais com prazo terminando';
    const ok = await enviar(env, g.email, assunto, resumoHtml(novosP, fechando, g, env, sairLink, dia), resumoTxt(novosP, fechando, env, sairLink, dia), sairLink);
    if (ok) {
      enviados++;
      await env.DB.prepare('UPDATE inscritos SET ultimo_envio=? WHERE id=?').bind(hojeIso, g.id).run();
    }
  }
  console.log('alertas enviados', enviados, 'novos editais', primeiraVez ? 0 : novos.length);
}

function combina(e, g) {
  const ufs = g.ufs ? g.ufs.split(',') : [];
  const tipos = g.tipos ? g.tipos.split(',') : [];
  const et = (e.tipos && e.tipos.length) ? e.tipos : ['restauracao'];
  if (tipos.length && !et.some(t => tipos.includes(t))) return false;
  const pub = e.publico || [];
  if (g.quem && pub.length && !pub.includes(g.quem)) return false;
  if (!g.quem || !['pref', 'pub'].includes(g.quem)) { if (pub.length && pub.every(x => x === 'pref' || x === 'pub')) return false; }
  if (!ufs.length) return true;
  const o = e.onde || {};
  if (o.ufs && o.ufs.length) return o.ufs.some(u => ufs.includes(u));
  return true; // Brasil todo, biomas, lista de municípios: mostra (o e-mail diz onde vale)
}

function resumoHtml(novos, fechando, g, env, sairLink, dia) {
  const card = e => `<tr><td style="padding:12px 0;border-bottom:1px solid #e5e5e5">
    <div style="font-weight:600;font-size:15px">${esc(e.curto || e.nome)}</div>
    <div style="font-size:13px;color:#444;margin:4px 0">${esc(e.financiador || '')}</div>
    <div style="font-size:13px"><b>Prazo:</b> ${esc(e.prazo_txt || (e.status === 'continuo' ? 'fluxo contínuo' : 'ver fonte'))}${e.prazo && e.status === 'aberto' ? ` <b style="color:#a33">(faltam ${dias(e.prazo, dia)} dias)</b>` : ''}</div>
    <div style="font-size:13px"><b>Onde:</b> ${esc(e.onde_txt || '')}</div>
    <div style="font-size:13px"><b>Quem pode:</b> ${esc(e.quem || '')}</div>
    <div style="font-size:13px;margin-top:6px"><a href="${env.SITE}/mapa-editais/?edital=${encodeURIComponent(e.id)}">Ver no mapa</a> · <a href="${esc(e.link)}">Fonte oficial</a></div></td></tr>`;
  const bloco = (t, l) => l.length ? `<h2 style="font-size:17px;margin:20px 0 4px">${t}</h2><table width="100%" cellspacing="0" cellpadding="0">${l.map(card).join('')}</table>` : '';
  return `<div style="font-family:Arial,sans-serif;max-width:620px;color:#1a1a1a">
    <p style="font-size:13px;color:#666">Alerta de editais · GEO HORUS · filtros: ${esc(descreverFiltros(g.ufs ? g.ufs.split(',') : [], g.tipos ? g.tipos.split(',') : [], g.quem))}</p>
    ${bloco('Editais novos', novos)}${bloco('Prazo terminando', fechando)}
    <p style="font-size:13px;margin-top:20px">Confira sempre o edital na fonte oficial antes de se inscrever. Precisa de ajuda com uma proposta? Fale com a GEO HORUS: <a href="https://wa.me/5582988537763">WhatsApp (82) 98853-7763</a>.</p>
    <p style="font-size:12px;color:#888">Você recebe este e-mail porque se inscreveu no mapa <a href="${env.SITE}/mapa-editais/">geohorus.com/mapa-editais</a>. <a href="${sairLink}">Parar de receber</a>.</p></div>`;
}
function resumoTxt(novos, fechando, env, sairLink, dia) {
  const l = e => `- ${e.curto || e.nome}\n  Prazo: ${e.prazo_txt || ''}\n  ${env.SITE}/mapa-editais/?edital=${e.id}\n  Fonte: ${e.link}`;
  return [novos.length ? 'EDITAIS NOVOS\n' + novos.map(l).join('\n') : '', fechando.length ? 'PRAZO TERMINANDO\n' + fechando.map(l).join('\n') : '',
    'Confira sempre o edital na fonte oficial.', 'Parar de receber: ' + sairLink].filter(Boolean).join('\n\n');
}

/* ---------------- utilidades ---------------- */
async function enviar(env, para, assunto, html, texto, sairLink) {
  if (!env.BREVO_KEY) { console.error('BREVO_KEY ausente'); return false; }
  const headers = sairLink ? { 'List-Unsubscribe': `<${sairLink}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined;
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: { name: env.REMETENTE_NOME, email: env.REMETENTE }, to: [{ email: para }], subject: assunto, htmlContent: html, textContent: texto, headers }),
  });
  if (!r.ok) console.error('brevo', r.status);
  return r.ok;
}

async function turnstileOk(env, token, ip) {
  if (!env.TURNSTILE_SECRET || !token || String(token).length > 2048) return false;
  const f = new FormData();
  f.append('secret', env.TURNSTILE_SECRET); f.append('response', String(token)); if (ip) f.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: f });
  const j = await r.json().catch(() => ({}));
  return j.success === true;
}

async function limitado(env, chave, max) {
  const umaHora = new Date(Date.now() - 36e5).toISOString();
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM limites WHERE chave=? AND quando > ?').bind(chave, umaHora).first();
  if ((n && n.n) >= max) return true;
  await env.DB.prepare('INSERT INTO limites (chave, quando) VALUES (?, ?)').bind(chave, new Date().toISOString()).run();
  return false;
}

function lista(v, ok) { return Array.isArray(v) ? [...new Set(v.filter(x => ok.includes(x)))].slice(0, ok.length) : []; }
function novoToken() { const b = new Uint8Array(24); crypto.getRandomValues(b); return [...b].map(x => x.toString(16).padStart(2, '0')).join(''); }
async function sha(s) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(d)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''); }
function dias(prazo, hoje) { return Math.round((Date.parse(prazo) - Date.parse(hoje)) / 864e5); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function descreverFiltros(ufs, tipos, quem) {
  const q = { org: 'organização ou associação', com: 'comunidade', pref: 'prefeitura', pub: 'poder público', prod: 'produtor rural', pesq: 'universidade ou pesquisa', emp: 'empresa' }[quem];
  return `${ufs.length ? ufs.join(', ') : 'Brasil todo'} · ${tipos.length ? tipos.map(t => TIPO_NOME[t]).join(', ') : 'todos os tipos'}${q ? ' · quem propõe: ' + q : ''}`;
}
function json(o, s = 200) {
  return new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
}
function pagina(titulo, corpo, env, s) {
  return new Response(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(titulo)} · GEO HORUS</title></head>
  <body style="font-family:Arial,sans-serif;max-width:560px;margin:40px auto;padding:0 16px;color:#1a1a1a"><h1 style="font-size:22px">${esc(titulo)}</h1>${corpo}
  <p style="margin-top:24px"><a href="${env.SITE}/mapa-editais/">Voltar ao mapa de editais</a></p></body></html>`,
    { status: s, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'", 'referrer-policy': 'no-referrer' } });
}
