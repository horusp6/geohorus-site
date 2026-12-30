"use strict";
/* ---------- créditos ----------
   Para preencher o registro no INPI, troque o texto vazio abaixo pelo número (ex.: 'BR 51 2026 000000-0'). */
const INPI_REGISTRO='';

function telaCreditos(voltar){
 const corpo=`<div class="creditos">
 <h1 class="title" style="font-size:clamp(28px,7vw,40px)">Rebrota</h1><p class="sm dim">antes chamado "Da Semente à Muda"</p>
 <p class="sm dim">Versão ${VERSAO_JOGO}</p>
 <p><b>Criado por Paulo Santos Neto, 2026</b></p>

 <h3>Fontes dos dados das espécies</h3>
 <ul class="sm">
  <li>LORENZI, H. <i>Árvores Brasileiras: manual de identificação e cultivo de plantas arbóreas nativas do Brasil</i>. Nova Odessa: Instituto Plantarum (vários volumes).</li>
  <li>Embrapa (Empresa Brasileira de Pesquisa Agropecuária): publicações técnicas sobre sementes e produção de mudas de espécies florestais nativas.</li>
 </ul>
 <p class="sm dim">Os dados foram aproximados e simplificados para o jogo. Para produzir mudas de verdade, consulte as fontes originais e um profissional da área.</p>

 <h3>Privacidade</h3>
 <p class="sm">O jogo não pede cadastro, não mostra anúncios e não envia seus dados a ninguém. O progresso fica salvo só neste aparelho. <a href="https://geohorus.com/privacidade/" target="_blank" rel="noopener">Política de privacidade</a></p>

 <h3>Uso de inteligência artificial</h3>
 <p class="sm">As ideias, as escolhas e a direção do jogo são de Paulo Santos Neto. O código e parte dos textos foram escritos com ajuda do Claude, da Anthropic. Boa parte dos desenhos (árvores, bichos, construções, móveis e chão) foi gerada com modelos de imagem do Google e depois recortada, limpa e ajustada para o jogo. As letras e o personagem são desenhados por código.</p>

 <h3>Registro</h3>
 <p class="sm">Registro de programa de computador no INPI (Instituto Nacional da Propriedade Industrial)<br>Nº do registro: <b class="px">${INPI_REGISTRO?esc(INPI_REGISTRO):'—'}</b></p>

 <h3>Estante de livros</h3>
 <p class="sm">Os livros da estante são de domínio público ou de acesso livre. O jogo apenas aponta para as páginas oficiais (Biodiversity Heritage Library, Biblioteca Brasiliana Guita e José Mindlin, Internet Archive, Embrapa e outras); nenhum arquivo é copiado para dentro do jogo.</p>

 <h3>Recursos de terceiros</h3>
 <p class="sm">Letras <i>Rebrota Texto</i> e <i>Rebrota Placa</i>, desenhadas para este jogo (SIL Open Font License 1.1). Letra clássica: <i>Pixelify Sans</i> e <i>Silkscreen</i>, também sob a SIL Open Font License 1.1 (arquivos em <code>fontes/</code>).</p>

 <h3>Músicas e sons</h3>
 <p class="sm">As 29 músicas são originais e instrumentais. Vinte e seis foram escritas nota por nota, em código, com ajuda de inteligência artificial (Claude) e o banco de instrumentos FluidR3 GM, de Frank Wen (licença MIT, texto em <code>sons/LICENCAS.txt</code>). As outras três foram geradas com o Lyria 3 Pro, do Google. Os efeitos misturam kalimba e marimba calculadas por código com gravações de domínio público (CC0) publicadas no OpenGameArt por Kenney, rubberduck, artisticdude e TinyWorlds. O som antigo, montado por código, continua em <i>Música e sons</i>.</p>

 <p class="sm dim">© 2026 Paulo Santos Neto. Todos os direitos reservados.</p>
 </div>`;
 painel('Créditos',corpo,null,voltar);
}
