/* Service worker do "Rebrota" (antes "Da Semente à Muda"): guarda os arquivos do jogo para ele abrir sem internet.
   A cada nova versão publicada, mude VERSAO (igual a VERSAO_JOGO em js/salvamento.js):
   o navegador baixa tudo de novo e apaga o cache antigo. O save do jogador (localStorage) não é afetado. */
const VERSAO = '1.17.2';
// BUILD muda a cada publicação dentro da mesma versão (o empacotar.py atualiza): assim o cache antigo é apagado
// mesmo quando VERSAO continua igual. Sem isso, o navegador continuava usando arquivos velhos depois de uma republicação.
const BUILD = '2026-12-30-0200';
const CACHE = 'da-semente-a-muda-' + VERSAO + '-' + BUILD;
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/fontes.css',
  './css/estilo.css',
  './js/especies.js',
  './js/jogo.js',
  './js/regioes.js',
  './js/viveiro2.js',
  './js/mochila.js',
  './js/vida.js',
  './js/juice.js',
  './js/ferramentas.js',
  './js/mapa.js',
  './js/personagens.js',
  './js/livros.js',
  './js/progresso.js',
  './js/prad.js',
  './js/frutas.js',
  './js/flores.js',
  './js/florzinha.js',
  './js/biomas.js',
  './js/recompensas.js',
  './js/mundo.js',
  './js/loja.js',
  './js/interiores.js','./js/agro2.js','./js/pradcampo.js','./js/prad2.js','./js/musica.js','./js/etapas.js','./js/natureza.js','./js/animacao.js','./js/base16.js','./js/especies2.js','./js/especies3.js','./js/especies4.js','./js/arvores2.js','./js/fichas.js','./js/galpao2.js','./js/vendas.js','./js/colecoes.js','./js/mundo2.js','./js/prad3.js','./js/planejador.js','./js/vida2.js','./js/educacao.js','./js/ferr2.js','./js/prad4.js','./js/mundo3.js','./js/casa2.js','./js/revisao.js','./js/galpao3.js','./js/agroproc.js','./js/abelhas.js','./js/terreno.js','./js/casa3.js','./js/custom.js','./js/mover.js','./js/folclore.js','./js/niveis.js','./js/arte.js','./imagens/manifesto.js','./js/sprites.js','./js/sprites2.js','./imagens/arvores-g/acai.png','./imagens/arvores-g/acoitacavalo.png','./imagens/arvores-g/acuri.png','./imagens/arvores-g/amescla.png','./imagens/arvores-g/andiroba.png','./imagens/arvores-g/angico.png','./imagens/arvores-g/araca.png','./imagens/arvores-g/araticum.png','./imagens/arvores-g/araucaria.png','./imagens/arvores-g/aroeira.png','./imagens/arvores-g/aroeirasalso.png','./imagens/arvores-g/aroeirasertao.png','./imagens/arvores-g/bacuri.png','./imagens/arvores-g/barbatimao.png','./imagens/arvores-g/baru.png','./imagens/arvores-g/bicuiba.png','./imagens/arvores-g/brauna.png','./imagens/arvores-g/buriti.png','./imagens/arvores-g/butia.png','./imagens/arvores-g/cabreuva.png','./imagens/arvores-g/cacau.png','./imagens/arvores-g/cagaita.png','./imagens/arvores-g/caixeta.png','./imagens/arvores-g/caju.png','./imagens/arvores-g/cambara.png','./imagens/arvores-g/cambuca.png','./imagens/arvores-g/cambuci.png','./imagens/arvores-g/canafistula.png','./imagens/arvores-g/canelapreta.png','./imagens/arvores-g/caraiba.png','./imagens/arvores-g/caranda.png','./imagens/arvores-g/carnauba.png','./imagens/arvores-g/castanha.png','./imagens/arvores-g/catingueira.png','./imagens/arvores-g/cedro.png','./imagens/arvores-g/cerejadorio.png','./imagens/arvores-g/copaiba.png','./imagens/arvores-g/coronilha.png','./imagens/arvores-g/corticeira.png','./imagens/arvores-g/cumaru.png','./imagens/arvores-g/cupuacu.png','./imagens/arvores-g/embauba.png','./imagens/arvores-g/ervamate.png','./imagens/arvores-g/espinilho.png','./imagens/arvores-g/figueira.png','./imagens/arvores-g/gabiroba.png','./imagens/arvores-g/goiabaserrana.png','./imagens/arvores-g/goncaloalves.png','./imagens/arvores-g/grumixama.png','./imagens/arvores-g/guabiju.png','./imagens/arvores-g/guanandi.png','./imagens/arvores-g/guapuruvu.png','./imagens/arvores-g/imbuia.png','./imagens/arvores-g/imburana.png','./imagens/arvores-g/inga.png','./imagens/arvores-g/ipe.png','./imagens/arvores-g/ipebranco.png','./imagens/arvores-g/jabuticaba.png','./imagens/arvores-g/jacaranda.png','./imagens/arvores-g/jatoba.png','./imagens/arvores-g/jatobadocerrado.png','./imagens/arvores-g/jenipapo.png','./imagens/arvores-g/jequitiba.png','./imagens/arvores-g/jequitibabranco.png','./imagens/arvores-g/jeriva.png','./imagens/arvores-g/juazeiro.png','./imagens/arvores-g/jucara.png','./imagens/arvores-g/juremapreta.png','./imagens/arvores-g/licuri.png','./imagens/arvores-g/lobeira.png','./imagens/arvores-g/macauba.png','./imagens/arvores-g/mamacadela.png','./imagens/arvores-g/manacadaserra.png','./imagens/arvores-g/mandacaru.png','./imagens/arvores-g/mangaba.png','./imagens/arvores-g/manguebranco.png','./imagens/arvores-g/manguepreto.png','./imagens/arvores-g/manguevermelho.png','./imagens/arvores-g/mogno.png','./imagens/arvores-g/mulungu.png','./imagens/arvores-g/munguba.png','./imagens/arvores-g/murici.png','./imagens/arvores-g/novateiro.png','./imagens/arvores-g/oiti.png','./imagens/arvores-g/oiticica.png','./imagens/arvores-g/paineira.png','./imagens/arvores-g/pateiro.png','./imagens/arvores-g/paubrasil.png','./imagens/arvores-g/paudalho.png','./imagens/arvores-g/pauferro.png','./imagens/arvores-g/paujacare.png','./imagens/arvores-g/paumulato.png','./imagens/arvores-g/paupombo.png','./imagens/arvores-g/paurosa.png','./imagens/arvores-g/pauterra.png','./imagens/arvores-g/pequi.png','./imagens/arvores-g/pereiro.png','./imagens/arvores-g/peroba.png','./imagens/arvores-g/pitanga.png','./imagens/arvores-g/piuva.png','./imagens/arvores-g/pupunha.png','./imagens/arvores-g/quaresmeira.png','./imagens/arvores-g/salsocrioulo.png','./imagens/arvores-g/sapucaia.png','./imagens/arvores-g/sassafras.png','./imagens/arvores-g/seringueira.png','./imagens/arvores-g/sucupira.png','./imagens/arvores-g/sucupirabranca.png','./imagens/arvores-g/sumauma.png','./imagens/arvores-g/taruma.png','./imagens/arvores-g/timbauva.png','./imagens/arvores-g/tucuma.png','./imagens/arvores-g/umbu.png','./imagens/arvores-g/urucum.png','./imagens/arvores-g/uvaia.png','./imagens/arvores-g/visgueiro.png','./imagens/atlas/arvores.png','./imagens/atlas/bichos.png','./imagens/atlas/bichos-g.png','./imagens/atlas/insetos.png','./imagens/atlas/insetos-g.png','./imagens/atlas/flores.png','./imagens/atlas/flores-g.png','./imagens/atlas/decos.png','./imagens/atlas/fungos.png','./imagens/atlas/fungos-g.png','./imagens/atlas/peixes.png','./imagens/atlas/peixes-g.png','./imagens/atlas/predios.png','./imagens/atlas/moveis.png','./imagens/atlas/culturas.png','./imagens/atlas/enfeites.png','./imagens/atlas/fases.png','./imagens/atlas/perigos.png','./imagens/atlas/bichinhosg.png','./imagens/atlas/detalhes-arvores.png','./imagens/atlas/detalhes-bichos.png','./imagens/atlas/detalhes-mare.png','./imagens/atlas/detalhes-insetos.png','./imagens/atlas/detalhes-peixes.png','./imagens/atlas/detalhes-flores.png','./imagens/atlas/detalhes-fungos.png','./js/v183.js','./js/v184.js','./js/sprites3.js','./js/v186.js','./imagens/pessoas.js','./js/pessoas.js','./js/detalhes.js','./js/sombras.js',
  './js/v190.js',
  './js/escritorio.js','./js/efeitos.js','./js/crescimento.js','./js/pragas.js','./js/meuviveiro.js','./js/economia.js','./js/quintal.js','./js/comunidades.js','./js/descobertas.js','./js/tela.js','./js/boneco.js','./imagens/tileset.js','./imagens/tileset2.js','./imagens/px2.js','./js/pixelfino.js','./js/suave.js','./js/letra.js','./js/maos.js','./js/retrato.js','./js/amizade.js','./js/festas.js','./js/festasbr.js','./js/manha.js','./js/leve.js','./js/pradsolo.js','./js/boneco2.js','./js/criador.js','./js/amanha.js','./js/matas.js','./js/chegada.js','./js/regiao.js','./js/rumo.js','./sons/dados.js','./js/sons.js','./js/nomes.js','./js/aguas.js','./js/coletas.js','./js/pesca.js','./js/museu.js','./js/insetos2.js','./js/clareiras.js','./js/cozinha2.js','./js/viveirogrande.js','./js/placas.js','./js/olho.js','./js/sinais.js','./js/arvores17.js','./js/casa17.js','./js/bichos17.js','./js/fichas17.js','./js/arte17.js','./js/casafora.js','./imagens/px2/arvores.png','./imagens/px2/bichos.png','./imagens/px2/insetos.png','./imagens/px2/fungos.png','./imagens/px2/peixes.png','./imagens/px2/predios.png','./imagens/px2/enfeites.png','./imagens/px2/culturas.png','./imagens/px2/fases.png',
  './js/salvamento.js',
  './js/tutorial.js',
  './js/creditos.js',
  './js/personagem.js',
  './js/teste.js',
  './js/inicio.js',
  './icones/icone-32.png',
  './icones/icone-192.png',
  './icones/icone-512.png',
  './icones/icone-maskable-192.png',
  './icones/icone-maskable-512.png',
  './icones/apple-touch-icon.png'
];

// Músicas: não são baixadas na instalação (23 MB). Cada uma fica guardada depois de tocar a primeira vez, num cache próprio
// que sobrevive às versões novas. O navegador pede o áudio em pedaços (Range), e o cache só aceita o arquivo inteiro:
// por isso o arquivo vem completo e o pedaço é cortado aqui. Trocou o arquivo de uma música? Mude o número do cache.
const CACHE_MUSICAS = 'rebrota-musicas-1';
async function musica(req) {
  const url = req.url.split('?')[0];
  const cache = await caches.open(CACHE_MUSICAS);
  let resp = await cache.match(url);
  if (!resp) {
    resp = await fetch(url);
    if (!resp.ok || resp.status !== 200) return resp;
    await cache.put(url, resp.clone()).catch(() => {});
  }
  const faixa = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!faixa) return resp;
  const dados = await resp.arrayBuffer(), n = dados.byteLength;
  const ini = +faixa[1], fim = faixa[2] ? Math.min(+faixa[2], n - 1) : n - 1;
  if (ini >= n) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  return new Response(dados.slice(ini, fim + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${ini}-${fim}/${n}`, 'Content-Length': String(fim - ini + 1) } });
}

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ARQUIVOS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('da-semente-a-muda-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Com internet, sempre busca o arquivo novo na rede (e guarda); sem internet, usa o cache.
// (Antes era "primeiro o cache", e uma republicação com a mesma versão não chegava a quem já tinha jogado.)
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (/\/musicas\/[^/]+\.mp3$/.test(new URL(req.url).pathname)) return e.respondWith(musica(req));
  e.respondWith(
    fetch(req).then(resp => {
      if (resp && resp.ok && resp.type === 'basic') {
        const copia = resp.clone();
        caches.open(CACHE).then(c => c.put(req, copia));
      }
      return resp;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
