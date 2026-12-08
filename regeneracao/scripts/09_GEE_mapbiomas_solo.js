// Monitor de Regeneração (prévia) · GEO HORUS
// Exporta o MapBiomas Solo (30 m) para o município-base (Murici/AL, mesmo recorte dos tiles z14)
// e para a janela do PRAD de exemplo. Seis bandas em uint8 (255 = sem dado):
//   b1 carbono  estoque de carbono orgânico do solo, 0–30 cm, t/ha, ano mais recente da série
//   b2 argila   % de argila, média de 0–30 cm
//   b3 areia    % de areia, média de 0–30 cm
//   b4 silte    % de silte, média de 0–30 cm
//   b5 textura  subgrupamento textural 0–30 cm (0 não observado, 1 rocha, 2 muito argilosa, 3 argilosa,
//               4 média-argilosa, 5 siltosa, 6 média-siltosa, 7 média-arenosa, 8 arenosa-média, 9 muito arenosa)
//   b6 pedra    profundidade até a camada com 50 % de pedras, cm (254 = 254 cm ou mais)
// Como usar: colar no Code Editor do Google Earth Engine (code.earthengine.google.com), clicar Run,
// conferir no Console qual coleção foi usada e depois Tasks > Run em cada exportação.
// Os GeoTIFFs vão para a pasta "regeneracao_mapbiomas" do Google Drive.
// Coleção: tenta a Coleção 4 (lançada em 12/2026) com o mesmo padrão de nomes da Coleção 3; se ainda não
// estiver pública com esse nome, usa a Coleção 3 (ativos conferidos no mapbiomas/user-toolkit, data/collections-soil.js).
// Licença dos dados: CC BY 4.0. Citar: MapBiomas Solo, Coleção [n], mapas de carbono orgânico, granulometria,
// textura e pedregosidade do solo do Brasil.

var BASE = 'projects/mapbiomas-public/assets/brazil/soil/';
function ids(n, vPedra) {
  var p = BASE + 'collection' + n + '/mapbiomas_brazil_collection' + n + '_soil_';
  return { n: n, carbono: p + 'carbon_v1', argila: p + 'clay_fraction_v1', areia: p + 'sand_fraction_v1',
           silte: p + 'silt_fraction_v1', textura: p + 'textural_subgroup_v1', pedra: p + 'stoniness_' + vPedra };
}
function existe(id) { try { ee.data.getAsset(id); return true; } catch (e) { return false; } }
var C = null;
[ids(4, 'v1'), ids(4, 'v2'), ids(3, 'v2')].forEach(function (c) {
  if (!C && existe(c.carbono) && existe(c.argila)) C = c;
});
if (!C) throw new Error('MapBiomas Solo não encontrado em ' + BASE + ': conferir os nomes em brasil.mapbiomas.org (Downloads).');
print('MapBiomas Solo, Coleção ' + C.n, C);

// carbono: uma imagem com uma banda por ano; pega a última (ano mais recente)
var carb = ee.Image(C.carbono);
print('bandas do carbono', carb.bandNames());
var bandaC = carb.bandNames().get(-1).getInfo();   // ex.: carbon_2024
var anoC = String(bandaC).replace(/\D/g, '').slice(-4);
print('carbono do ano', anoC);
carb = carb.select(bandaC);

// granulometria e textura: uma imagem por profundidade (ImageCollection); toBands e escolhe por nome
function porProf(id, re) {
  var b = ee.ImageCollection(id).toBands();
  print(id.split('/').pop(), b.bandNames());
  return b.select(re);
}
var faixa = '.*(000_010|010_020|020_030).*';
var argila = porProf(C.argila, faixa).reduce(ee.Reducer.mean());
var areia = porProf(C.areia, faixa).reduce(ee.Reducer.mean());
var silte = porProf(C.silte, faixa).reduce(ee.Reducer.mean());
var textura = porProf(C.textura, '.*000_030.*').select(0);
var pedra = existe(C.pedra) ? porProf(C.pedra, '.*50.*').select(0) : ee.Image(255);

var u8 = function (img) { return img.round().clamp(0, 254).unmask(255).toUint8(); };
var pilha = ee.Image.cat([u8(carb), u8(argila), u8(areia), u8(silte), u8(textura), u8(pedra)])
  .rename(['carbono', 'argila', 'areia', 'silte', 'textura', 'pedra']);

var janelas = {
  municipio_murici: ee.Geometry.Rectangle([-36.07910, -9.42739, -35.81543, -9.12379]),
  prad: ee.Geometry.Rectangle([-37.15576, -10.61742, -37.11182, -10.57422])
};
Object.keys(janelas).forEach(function (n) {
  var g = janelas[n];
  Map.addLayer(pilha.select('carbono').clip(g), { min: 0, max: 90, palette: ['ffffe5', 'fee391', 'fe9929', 'cc4c02', '662506'] }, 'Carbono 0–30 cm ' + n);
  Export.image.toDrive({
    image: pilha.clip(g),
    description: 'mapbiomas_solo_c' + C.n + '_carbono' + anoC + '_' + n,
    folder: 'regeneracao_mapbiomas',
    region: g,
    scale: 30,
    crs: 'EPSG:4326',
    maxPixels: 1e9,
    fileFormat: 'GeoTIFF'
  });
});
Map.centerObject(janelas.municipio_murici, 11);
