// Monitor de Regeneração (prévia) · GEO HORUS
// Exporta a Coleção 10 do MapBiomas (uso e cobertura, 30 m, 1985–2024) para as
// duas janelas da prévia, para os critérios 1 (classe atual) e 2 (transição de uso)
// do Monitor da Recuperação do MapBiomas (factsheet out/2025).
// Como usar: colar no Code Editor do Google Earth Engine (code.earthengine.google.com),
// clicar Run e depois Tasks > Run em cada exportação. Os GeoTIFFs vão para a pasta
// "regeneracao_mapbiomas" do Google Drive. Uma banda por ano (b1985 ... b2024).
// Ativo: projects/mapbiomas-public/assets/brazil/lulc/v1 (catálogo do Earth Engine).
// Inclui o retângulo do município-base inteiro (Murici/AL, mesmo recorte dos tiles z14).
// Quando a Coleção 11 estiver nesse ativo, trocar collection_id para 11.0 e o fim da série.

var col = ee.ImageCollection('projects/mapbiomas-public/assets/brazil/lulc/v1')
  .filter(ee.Filter.eq('collection_id', 10.0))
  .filter(ee.Filter.eq('version', 'v1'));

var anos = ee.List.sequence(1985, 2024);
var pilha = ee.ImageCollection(anos.map(function (a) {
  return col.filter(ee.Filter.eq('year', a)).first().select('classification')
    .rename(ee.String('b').cat(ee.Number(a).format('%d')));
})).toBands();
// toBands() prefixa o índice; limpa os nomes
pilha = pilha.rename(anos.map(function (a) { return ee.String('b').cat(ee.Number(a).format('%d')); }));

var janelas = {
  murici: ee.Geometry.Rectangle([-35.90332, -9.27562, -35.85938, -9.23225]),
  municipio_murici: ee.Geometry.Rectangle([-36.07910, -9.42739, -35.81543, -9.12379]),
  prad:   ee.Geometry.Rectangle([-37.15576, -10.61742, -37.11182, -10.57422])
};

Object.keys(janelas).forEach(function (n) {
  var g = janelas[n];
  Map.addLayer(pilha.select('b2024').clip(g), { min: 0, max: 75 }, 'MapBiomas 2024 ' + n);
  Export.image.toDrive({
    image: pilha.toUint8().clip(g),
    description: 'mapbiomas_c10_' + n,
    folder: 'regeneracao_mapbiomas',
    region: g,
    scale: 30,
    crs: 'EPSG:4326',
    maxPixels: 1e9,
    fileFormat: 'GeoTIFF'
  });
});
Map.centerObject(janelas.murici, 13);
