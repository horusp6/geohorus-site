/* Gera js/exemplos-real.js: áreas de exemplo com a leitura dos satélites já feita, para jogar sem internet.
   Uso: node ferramentas/gerar-exemplos.js lista.json   (Node 22; o JPEG precisa de python3 com Pillow)
   lista.json = [{"nome": "...", "sobre": "...", "kml": "caminho.kml"}]
   Só áreas públicas: nada de cliente, usina ou imóvel identificável. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), {execFileSync} = require('child_process'), Q = require('../js/area-real.js');
const z = b => zlib.deflateRawSync(b, {level: 9}).toString('base64');
const jpeg = (rgb, w, h) => execFileSync('python3', ['-I', '-c', 'import sys,io;from PIL import Image;w,h=map(int,sys.argv[1:3]);b=io.BytesIO();Image.frombytes("RGB",(w,h),sys.stdin.buffer.read()).save(b,"JPEG",quality=82);sys.stdout.buffer.write(b.getvalue())', w, h], {input: Buffer.from(rgb), maxBuffer: 1e8}).toString('base64');
(async () => {
  const out = []; for (const it of JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))) {
    const l = Q.lerKML(fs.readFileSync(it.kml, 'utf8'))[0], D = await Q.ler({nome: it.nome, polis: l.polis}), n = D.g.W * D.g.H;
    const dem = new Int16Array(n), med = new Uint8Array(n); for (let i = 0, a = 0; i < n; i++) { const h = Math.round(D.dem[i] * 10); dem[i] = h - a; a = h; const v = D.s2.med[i]; med[i] = Math.max(0, Math.min(200, Math.round((v === v ? v : .5) * 200))); }
    out.push({nome: it.nome, sobre: it.sobre, polis: l.polis, k: z(D.k), dem: z(Buffer.from(dem.buffer)), med: z(med), foto: 'data:image/jpeg;base64,' + jpeg(D.s2.rgb, D.g.W, D.g.H), datas: D.s2.datas, dataFoto: D.s2.dataFoto, perdeu: D.perdeu, chuva: D.chuva, uf: D.uf, bioma: D.bioma, solo: D.solo, soloP: D.soloP && {grande_gru: D.soloP.grande_gru}, rios: D.rios.map(r => r.map(p => p.map(v => +v.toFixed(1)))), escRio: D.escRio});
    console.log(it.nome, D.g.W, D.g.H, D.s2.datas, D.faltou);
  }
  fs.writeFileSync(path.join(__dirname, '../js/exemplos-real.js'), '/* gerado por ferramentas/gerar-exemplos.js: não editar à mão */\nvar PRAD_EXEMPLOS = ' + JSON.stringify(out) + ';\n');
})();
