"""Junta na folha de desenhos (img/atlas.webp + js/arte.js) os bichos com poses.
   Uso: python3 juntar-bichos.py pasta-com-as-folhas
   Cada folha é um PNG com fundo magenta e as poses em ordem de leitura. Pode rodar de novo: troca só estes bichos."""
import json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
AVE, BIC = ['p', 'c', 'm1', 'm2'], ['m1', 'm2', 'c', 'x']
POSES = {k: AVE for k in ('bemtevi', 'sanhaco', 'sabia', 'saira', 'asabranca', 'aracari')}
POSES.update({k: BIC for k in ('sagui', 'cutia', 'quati', 'gamba', 'raposa', 'teiu')})
POSES.update(jacu=['m1', 'm2', 'c', 'v'], beijaflor=['m1', 'm2', None, 'p'], morcego=['m1', 'm2', None, 'c'], jabuti=['m1', 'm2', None, None, 'c', 'x'])
LADO = {'beijaflor': 44, 'teiu': 78, 'raposa': 66, 'quati': 66}
ORIGEM = 1248  # altura da folha antes destes bichos


def poses(arq):
    im = np.asarray(Image.open(arq).convert('RGB')).astype(int)
    fundo = (im[..., 0] > 150) & (im[..., 2] > 150) & (im[..., 1] < 95) & (abs(im[..., 0] - im[..., 2]) < 70)
    m = ~fundo
    m[m.mean(1) > .9] = False                       # linhas de grade que o gerador às vezes desenha
    m[:, m.mean(0) > .9] = False
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=9))
    cx = []
    for i, s in enumerate(ndimage.find_objects(lab), 1):
        q = (lab[s] == i) & m[s]
        if q.sum() < 4000:
            continue
        ys, xs = np.where(q)
        y0, x0 = s[0].start + ys.min(), s[1].start + xs.min()
        y1, x1 = s[0].start + ys.max() + 1, s[1].start + xs.max() + 1
        a = ((lab[y0:y1, x0:x1] == i) & m[y0:y1, x0:x1])
        cx.append((y0, x0, y1, x1, np.dstack([im[y0:y1, x0:x1], a * 255]).astype('uint8')))
    alt = np.median([c[2] - c[0] for c in cx])
    cx.sort(key=lambda c: c[2])
    linhas = [[cx[0]]]
    for c in cx[1:]:
        (linhas[-1].append(c) if c[2] - linhas[-1][0][2] < alt * .55 else linhas.append([c]))
    return [c[4] for l in linhas for c in sorted(l, key=lambda c: c[1])]


def reduz(a, f):
    h, w = a.shape[:2]
    p = a.astype('float32')
    p[..., :3] *= p[..., 3:] / 255
    t = (max(1, round(w * f)), max(1, round(h * f)))
    c = np.dstack([np.asarray(Image.fromarray(p[..., i]).resize(t, Image.BOX)) for i in range(4)])
    al = c[..., 3:]
    c[..., :3] = np.where(al > 0, c[..., :3] * 255 / np.maximum(al, 1), 0)
    c[..., 3] = np.clip((c[..., 3] - 60) * 1.7, 0, 255)
    return Image.fromarray(np.clip(c, 0, 255).astype('uint8'), 'RGBA')


pasta, js = sys.argv[1], os.path.join(RAIZ, 'js', 'arte.js')
s = open(js).read()
m = re.search(r'PRAD_ARTE=(\{.*?\});', s, re.S)
A = json.loads(m.group(1))
folha = Image.open(os.path.join(RAIZ, 'img', 'atlas.webp')).convert('RGBA').crop((0, 0, 2048, ORIGEM))
A = {k: v for k, v in A.items() if v[1] < ORIGEM}
novas = []
for k, nomes in POSES.items():
    f = os.path.join(pasta, k + '.png')
    if not os.path.exists(f):
        print('falta', k); continue
    ps = poses(f)
    if len(ps) != len(nomes):
        print('ATENÇÃO', k, len(ps), 'poses'); continue
    b = ps[nomes.index('m1')]
    e = LADO.get(k, 58) / max(b.shape[:2])
    novas += [(f'b-{k}-{n}', reduz(p, e)) for n, p in zip(nomes, ps) if n]
novas.sort(key=lambda q: -q[1].height)
x, y, lin, lugar = 0, ORIGEM, 0, []
for n, im in novas:
    if x + im.width > 2048:
        x, y, lin = 0, y + lin + 2, 0
    lugar.append((n, im, x, y)); x += im.width + 2; lin = max(lin, im.height)
o = Image.new('RGBA', (2048, y + lin + 2)); o.paste(folha, (0, 0))
for n, im, x, y in lugar:
    o.paste(im, (x, y)); A[n] = [x, y, im.width, im.height]
o.save(os.path.join(RAIZ, 'img', 'atlas.webp'), quality=92, method=6)
fim = re.sub(r'\nconst PRAD_FOLHA=.*', '', s[m.end(1):]).rstrip()
open(js, 'w').write(s[:m.start(1)] + json.dumps(A, separators=(',', ':')) + fim + f'\nconst PRAD_FOLHA=[{o.width},{o.height}];\n')
print(len(novas), 'desenhos', o.size)
