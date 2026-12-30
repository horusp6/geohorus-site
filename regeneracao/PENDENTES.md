# Regenera: ideias na retaguarda

Itens combinados que ainda não entraram, com o motivo e o que falta para entrar. Atualizado em 08/12/2026.

| Item | Por que ainda não entrou | O que falta para entrar |
|---|---|---|
| Perda de solo (USLE) por área | Os fatores C (cobertura) e P (práticas) ainda não têm fonte oficial conferida | Fonte primária de C e P para cana, pasto e mata no Nordeste; K pode vir do MapBiomas Solo e LS do relevo (Copernicus DEM) |
| Carbono acumulado | Sem taxa oficial conferida para a região. Hoje entra só como opção, com aviso ⚠️ | Artigo de origem da taxa ou taxa por bioma de fonte conferida |
| Espécie × viveiro | O RENASEM não diz quais espécies cada viveiro produz | Lista de viveiros com espécies (parceiros acadêmicos e redes de sementes) ou pesquisa por telefone |
| APP e Reserva Legal do CAR sem baixar arquivo | O WFS público do SICAR só traz o contorno do imóvel. A API "SICAR Tema" do Conecta gov.br traz os temas, mas só para órgãos públicos | Parceria com um órgão (IMA, Embrapa, SFB) que dê acesso à API; até lá, o usuário abre o arquivo do imóvel ou as bases do município baixadas na consulta pública do SICAR |
| Camadas do IMAGIS (IMA/AL) | O portal imagis.com.br não abriu em 08/12/2026 | Tentar de novo e ver se há WMS/WFS público de CAR, UCs estaduais e áreas embargadas |
| Valores do sistema nacional de indicadores (Ibama, ICMBio, Embrapa, SFB, 2026) | Os 4 indicadores (cobertura, regenerantes, riqueza, invasoras; mínimo de 4 anos) saíram em notícia, mas os valores por formação não foram achados publicados | Documento final; base preliminar: Ibama, Anexo 1 "estado da arte" |
| Modo órgão: fila de vistoria | Ideia nova (08/12) | Subir vários polígonos de PRADA e ordenar por risco (verde caindo, perda, fogo, estrada) |
| Dossiê de quitação aos 4 anos | Ideia nova (08/12) | Juntar campo, satélite, fotos e Código Florestal num PDF para encerrar o Termo de Compromisso |
| Foto de satélite no celular sem internet | A imagem da Esri não pode ser guardada pela página (termos de uso a conferir ⚠️). O mapa de campo usa as nossas classes | Imagem aberta (Sentinel-2) recortada por área, com 10 m de detalhe |
| Laudo do laboratório de solo | As amostras saem do campo com etiqueta, mas o resultado ainda não entra na plataforma | Tela para digitar o laudo por etiqueta e fonte oficial para interpretar pH, P, K e V% |
| Caminhar o contorno com o GPS | O trajeto já é gravado, mas não vira polígono | Botão de início e fim, com aviso da precisão do celular |
| Protocolos de outros estados | Só AL e SP estão cadastrados | Conferir as normas estaduais uma a uma (MG, PR, RJ, ES, BA, PE…) |


Já resolvido: estradas no entorno pelo OpenStreetMap (osm.js, consulta ao vivo no navegador; o mapa pode estar incompleto no campo).

## Do teste geral de 30/12/2026
- Cruzar a "transição de uso" do critério do MapBiomas com os mapas anuais da Coleção 11 (o recorte de Alagoas já existe) e mostrar a cobertura do MapBiomas como camada.
- Distância até a mata por classe dentro da área, e não só a mediana da área inteira, na escolha do método de cada parte.
- Preços do orçamento são os dos PRADs de 2026: conferir com cotação (a isca formicida a R$ 3,50/kg parece baixa).
- O GPS e a câmera ainda precisam de teste em Android e iPhone de verdade.
