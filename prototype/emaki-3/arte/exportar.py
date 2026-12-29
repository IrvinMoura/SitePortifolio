# Converte os PNG do ateliê em WebP para o site. Uso: python arte/exportar.py <pasta dos PNG>
import os, sys
import numpy as np
from PIL import Image
src, dst = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
#        nome: (largura, qualidade, qualidade do alfa)
art = {'longe': (1800, 52, 60), 'meio': (1800, 52, 60), 'perto': (1700, 52, 60), 'margem': (900, 48, 55), 'coqueiros': (860, 46, 55),
       'saveiro': (320, 70, 85), 'tracos': (900, 1, 45), 'faixa': (900, 1, 45), 'enso': (900, 1, 50), 'pintura': (2880, 60, 0)}
art |= {n + '-p': (1100 if art[n][0] > 1000 else 700, *art[n][1:]) for n in ('longe', 'meio', 'perto', 'margem', 'coqueiros')}  # telas pequenas
total = 0
for n, (w, q, aq) in art.items():
    p = os.path.join(src, n.split('-')[0] + '.png')
    if not os.path.exists(p): continue
    i = Image.open(p)
    i = i.convert('L').convert('RGB') if n == 'pintura' else i.convert('RGBA')
    if q == 1: i = Image.merge('RGBA', [Image.new('L', i.size, 0)] * 3 + [i.getchannel('A')])  # só máscara
    i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)
    o = os.path.join(dst, n + '.webp'); i.save(o, quality=q, alpha_quality=aq, method=6)
    k = os.path.getsize(o); total += k; print(f'{n:10} {i.size[0]}x{i.size[1]} {k/1024:.0f} KB')
# a borda de tinta entre as cenas: mesma receita do antigo shader, numa faixa de 32% da altura da tela
def tinta(w=900, h=200, alto=.32):
    g = np.random.default_rng(11).random((256, 256))
    def n1(x, y):
        i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, k = x - i, y - j; f = f * f * (3 - 2 * f); k = k * k * (3 - 2 * k); at = lambda a, b: g[b % 256, a % 256]
        return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - k) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * k
    fb = lambda x, y: n1(x, y) * .52 + n1(x * 2.03 + 17, y * 2.03 + 17) * .27 + n1(x * 4.1 + 5, y * 4.1 + 5) * .14 + n1(x * 8.3 + 9, y * 8.3 + 9) * .07
    st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    x, d = np.meshgrid(np.linspace(0, 1.78, w), np.linspace(alto, 0, h)); n, m = fb(x * 4.4 + 21, d * 1.6), fb(x * 9, d * 5); b = n1(x * 62 + m * 3, d * 3)
    v = d - (.02 + .17 * st(.34, .8, n) + .07 * (m - .3)) * (.8 + .2 * b); k = (1 - st(-.012, .012, v)) * (.8 + .2 * (1 - st(-.09, 0, v))); k = np.maximum(k, (1 - st(0, .075, v + .01)) * .34); k = np.maximum(k, 1 - st(0, .03, d)); k *= 1 - st(alto - .04, alto, d)
    a = Image.fromarray((k * 255).round().astype(np.uint8)); i = Image.merge('RGBA', [Image.new('L', (w, h), c) for c in (18, 19, 25)] + [a]); o = os.path.join(dst, 'tinta.webp'); i.save(o, quality=1, alpha_quality=80, method=6, exact=True); print('tinta', i.size, round(os.path.getsize(o) / 1024), 'KB')
tinta()
print(f'total {total/1024:.0f} KB')
