"use strict";
/* nomes.js (1.15.0): dado que sorteia um nome ao lado dos campos de nome (personagem, viveiro e mata). */
const NM_GENTE='Ana,Alice,Antônia,Aparecida,Araci,Bárbara,Benedita,Bia,Bruna,Carolina,Cecília,Célia,Clara,Conceição,Damiana,Dandara,Débora,Dita,Edite,Elisa,Fátima,Fernanda,Flora,Francisca,Gabi,Geralda,Helena,Iara,Inês,Iracema,Isabel,Jaci,Janaína,Joana,Josefa,Jurema,Lara,Laura,Letícia,Lia,Luana,Luzia,Maiara,Manuela,Mariana,Marina,Marta,Moema,Nair,Nina,Olívia,Quitéria,Raimunda,Rita,Rosa,Sabrina,Sofia,Tainá,Teresa,Valéria,Vitória,Yasmin,Zefa,Zélia,Zilda|Abel,Adão,Akin,André,Antônio,Arlindo,Augusto,Bento,Bernardo,Caio,Cauã,Chico,Cícero,Damião,Daniel,Davi,Dimas,Edu,Elias,Emanuel,Expedito,Felipe,Firmino,Gabriel,Genival,Geraldo,Heitor,Inácio,Ivan,Jaime,João,Joaquim,Jonas,Jorge,José,Juca,Leandro,Léo,Lucas,Luiz,Manoel,Marcos,Mateus,Miguel,Moacir,Murilo,Nonato,Otávio,Pedro,Rafael,Raoni,Raul,Rudá,Samuel,Severino,Téo,Tomás,Ubiratã,Valdir,Vicente,Vitor,Zeca,Zito'.split('|').map(l=>l.split(','));
const NM_TRATO=[['Dona ','Vó ','Tia ','Mestra '],['Seu ','Vô ','Tio ','Mestre ']];
// quem ou o que dá nome ao lugar, já com o artigo
const NM_DE='do Ipê,do Jatobá,do Juazeiro,do Umbuzeiro,da Craibeira,da Sapucaia,do Ingá,da Aroeira,do Jequitibá,do Cajueiro,da Pitangueira,do Jenipapo,do Buriti,da Araucária,do Pequizeiro,da Mangabeira,do Angico,do Mulungu,da Peroba,do Licuri,do Sabiá,do Bem-te-vi,do Tucano,do Curió,do Jabuti,da Arara,da Capivara,do Beija-flor,da Cutia,do Quati,do João-de-barro,da Jandaia,do Tatu,da Vereda,da Lagoa,da Serra,do Riacho,da Nascente,do Orvalho,da Lua'.split(',');
const NM_VIV='Flor,Broto,Semente,Raiz,Sombra,Recanto,Canto,Quintal,Ninho,Sítio,Rancho,Casa,Folha,Pouso'.split(',');
const NM_VIV2='Boa Sombra,Mãos na Terra,Terra Molhada,Mata Nova,Raiz Forte,Broto Bom,Verde Novo,Chão Vivo,Folha Miúda,Semear,Bom Começo,Sol e Sombra,Água Fresca,Muda o Mundo,Primeira Folha,Terra Boa,Mata que Volta,Pé de Futuro,Sementes do Amanhã,Chuva de Caju'.split(',');
const NM_MATA='Mata,Mata,Bosque,Capão,Refúgio,Sombra,Floresta'.split(',');
const nmSorte={
 pessoa(){const g=Math.random()<.5?0:1,n=pick(NM_GENTE[g]);return Math.random()<.22?pick(NM_TRATO[g])+n:n},
 viveiro(){return Math.random()<.3?pick(NM_VIV2):pick(NM_VIV)+' '+pick(NM_DE)},
 mata(){return pick(NM_MATA)+' '+pick(NM_DE)}};
// sorteia até achar um que caiba no campo e seja diferente do que está escrito
function nmNovo(tipo,max,atual){let n='';for(let i=0;i<60;i++){n=nmSorte[tipo]();if(n.length<=max&&n!==atual)return n}return n.slice(0,max)}
const NM_DADO='<svg viewBox="0 0 11 11" width="22" height="22" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 0h9v1h1v9h-1v1H1v-1H0V1h1z" fill="#3A2412"/><path d="M1 1h9v9H1z" fill="#FFF8E4"/><path d="M2 2h2v2H2zM7 2h2v2H7zM4.5 4.5h2v2h-2zM2 7h2v2H2zM7 7h2v2H7z" fill="#C8342A"/></svg>';
function nmPoe(id,tipo,rot){const i=document.getElementById(id);if(!i||i.parentElement.classList.contains('nmcx'))return;const cx=document.createElement('span'),b=document.createElement('button');cx.className='nmcx';b.type='button';b.className='nmdado';b.innerHTML=NM_DADO;b.title=rot;b.setAttribute('aria-label',rot);
 i.replaceWith(cx);cx.append(i,b);b.onclick=e=>{e.preventDefault();e.stopPropagation();i.value=nmNovo(tipo,i.maxLength>0?i.maxLength:24,i.value);i.dispatchEvent(new Event('input',{bubbles:true}));b.classList.remove('gira');void b.offsetWidth;b.classList.add('gira');if(AU.on)audioIni();sfx('pop')}}
{const t0=telaCriacao;telaCriacao=function(modo){const r=t0(modo);nmPoe('crNome','pessoa','Sortear um nome');nmPoe('crViv','viveiro','Sortear um nome de viveiro');return r}}
{const p0=abrirPrancheta;abrirPrancheta=function(...a){const r=p0(...a);nmPoe('prViv','viveiro','Sortear um nome de viveiro');return r}}
{const b0=mtBatiza;mtBatiza=function(...a){const r=b0(...a);nmPoe('mtNm','mata','Sortear um nome de mata');return r}}
{const c0=mtConcluida;mtConcluida=function(...a){const r=c0(...a);nmPoe('mtNm','mata','Sortear um nome de mata');return r}}
{const st=document.createElement('style');st.textContent=`.nmcx{display:flex;gap:5px;align-items:stretch;min-width:0}.nmcx input{flex:1;min-width:0}.nmdado{flex:none;width:44px;min-height:40px;padding:0;display:grid;place-items:center}.nmdado svg{display:block}.nmdado.gira svg{animation:nmgira .35s steps(6)}@keyframes nmgira{from{transform:rotate(0) scale(1)}50%{transform:rotate(180deg) scale(1.25)}to{transform:rotate(360deg) scale(1)}}@media(prefers-reduced-motion:reduce){.nmdado.gira svg{animation:none}}`;document.head.appendChild(st)}
