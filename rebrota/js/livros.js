"use strict";
/* ---------- estante de livros (versão 1.2.0) ----------
   O jogo NÃO traz os PDFs dentro dele: cada livro abre a página oficial onde ele está disponível.
   Assim não há redistribuição de arquivos (o que exigiria licença para obras que não são de domínio público).
   - "Domínio público": autor morreu há mais de 70 anos (Lei 9.610/98, art. 41). Use sempre a edição original:
     traduções, prefácios e edições modernas podem ter direitos novos.
   - "Acesso livre": publicações oficiais gratuitas, mas com direitos reservados. Só link, nunca copiar o arquivo.
   ATENÇÃO: confira cada link antes de publicar uma versão (sites mudam de endereço). */
const LIVROS=[
 {t:'Flora Brasiliensis',a:'C. F. P. von Martius e colaboradores',ano:'1840–1906',tipo:'Domínio público',url:'https://florabrasiliensis.cria.org.br/',d:'A maior obra já feita sobre as plantas do Brasil: 40 volumes com desenhos de milhares de espécies. Em latim, mas as pranchas encantam qualquer pessoa.'},
 {t:'Reise in Brasilien (Viagem pelo Brasil)',a:'J. B. von Spix e C. F. P. von Martius',ano:'1823–1831',tipo:'Domínio público',url:'https://www.biodiversitylibrary.org/bibliography/16406',d:'O diário de dois naturalistas que atravessaram o Brasil descrevendo matas, cerrados e caatingas. Edição original, em alemão.'},
 {t:'O Fazendeiro do Brazil',a:'Frei José Mariano da Conceição Velloso (org.)',ano:'1798–1806',tipo:'Domínio público',url:'https://www.biodiversitylibrary.org/bibliography/51051',d:'Coleção antiga, em português, com conselhos sobre cultivo e uso das plantas.'},
 {t:'Tratado descriptivo do Brasil em 1587',a:'Gabriel Soares de Sousa',ano:'1587 (edição do séc. XIX)',tipo:'Domínio público',url:'https://digital.bbm.usp.br/bitstream/bbm/4795/1/017204_COMPLETO.pdf',d:'Um dos primeiros livros a descrever árvores, frutos e plantas úteis do Brasil colonial.'},
 {t:'Diccionario das plantas uteis do Brasil, vol. 1',a:'Manuel Pio Corrêa',ano:'1926',tipo:'Domínio público',url:'https://archive.org/details/dicionriodasplan01corr',d:'Dicionário clássico das plantas úteis: madeiras, frutos, remédios e nomes populares. Só os volumes 1 e 2 são do autor e estão em domínio público.'},
 {t:'Ensaio para uma synonimia dos nomes populares das plantas indigenas do Estado de S. Paulo',a:'Alberto Löfgren',ano:'1894',tipo:'Domínio público',url:'https://www.biodiversitylibrary.org/bibliography/114729',d:'Liga o nome popular de cada planta paulista ao nome científico. O autor fundou o que hoje é o Horto Florestal de São Paulo.'},
 {t:'Métodos para produção de sementes florestais nativas',a:'A. Bianchetti (Embrapa)',ano:'1999',tipo:'Acesso livre',url:'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/344604',d:'Como escolher árvores matrizes, colher, beneficiar e guardar sementes florestais.'},
 {t:'Viveiro e produção de mudas de algumas espécies arbóreas nativas do Cerrado',a:'Embrapa Cerrados',ano:'2005',tipo:'Acesso livre',url:'https://www.infoteca.cnptia.embrapa.br/handle/doc/859972',d:'Guia curto para montar um viveiro e produzir mudas de árvores do Cerrado.'},
 {t:'Manual de viveiro e produção de mudas: espécies arbóreas nativas do Cerrado',a:'M. C. Oliveira e outros (Rede de Sementes do Cerrado)',ano:'2016',tipo:'Acesso livre',url:'https://www.alice.cnptia.embrapa.br/alice/handle/doc/1042301',d:'Passo a passo para produzir mudas de dezenas de árvores do Cerrado.'},
 {t:'Sementes, plântulas e restauração no sudeste goiano',a:'H. N. Consolaro e outros (Embrapa)',ano:'2019',tipo:'Acesso livre (CC BY-NC-SA)',url:'https://www.alice.cnptia.embrapa.br/alice/handle/doc/1111445',d:'Mostra como sementes do Cerrado germinam e como semear direto no campo para restaurar.'}
];
function abrirEstante(){
 SHEETFN.guia=()=>{gTab='guia';fecharSheet();abrirGestao()};
 SHEETFN.livro=ds=>{const L=LIVROS[+ds.i];G.lidos=G.lidos||{};if(!G.lidos[ds.i]){G.lidos[ds.i]=1;ganhaXP(5)}try{window.open(L.url,'_blank','noopener')}catch(e){}toast('Abrindo a página do livro numa nova aba. Precisa de internet.',3500)};
 sheet('Estante de livros',`<p class="sm">Livros de verdade sobre plantas do Brasil, sementes e viveiros. Cada um abre a página oficial onde ele pode ser lido ou baixado de graça (precisa de internet).</p>
 <div class="row"><button class="y" data-fn="guia">Guia das espécies do jogo</button></div>
 <div class="grid">${LIVROS.map((L,i)=>`<div class="card livro"><h3>${esc(L.t)}</h3><span class="sm">${esc(L.a)} · ${L.ano}</span><span class="tag ${L.tipo.startsWith('Domínio')?'g':'b'}">${L.tipo}</span><p class="sm">${esc(L.d)}</p><button data-fn="livro" data-i="${i}">Abrir página${G.lidos&&G.lidos[i]?' ✓':''}</button></div>`).join('')}</div>
 <p class="sm dim"><b>Domínio público:</b> o autor morreu há mais de 70 anos, e a obra pode ser lida, copiada e compartilhada livremente. <b>Acesso livre:</b> publicação oficial gratuita, que pode ser lida e baixada no site, mas tem direitos reservados.</p>`);
}
