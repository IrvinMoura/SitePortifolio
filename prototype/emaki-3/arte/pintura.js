/* A pintura das cinco etapas (kakejiku), em camadas separadas para o site pintar ao vivo.
   Folha de 4 × 2 quadros de 800 × 1000, em cinza (0 papel, 255 tinta):
   0 esboço · 1 aguada longe · 2 aguada meio · 3 tinta perto · 4 vermelho · 5 o que chega depois · 6 hora em que cada traço do esboço é feito */
pieces.pintura = () => {
  const W = 800, H = 1000, sheet = canvas(W * 4, H * 2), S = sheet.getContext('2d'); S.fillStyle = '#000'; S.fillRect(0, 0, W * 4, H * 2);
  const place = (c, y) => { const o = canvas(W, H), g = o.getContext('2d'); g.drawImage(c, 0, y); return o; };
  const far = place(relief(W, 620, { seed: 7.1, freq: 6, gully: 0.52, pitch: 0.1, fade: 0.7, strokes: 0.6, wash: 0.14, peaks: [[0.12, 0.5, 0.42, 1.5, 0.6], [0.44, 0.34, 0.3, 1.5, 0.5], [1.16, 0.6, 0.4, 1.45, 0.6], [0.8, 0.26, 0.26, 1.5, 0.5]] }), 80);
  const mid = place(relief(W, 520, { seed: 19.4, freq: 7, gully: 0.6, pitch: 0.13, fade: 0.55, strokes: 1, wash: 0.2, peaks: [[0.1, 0.86, 0.34, 1.4, 0.5], [0.36, 0.5, 0.26, 1.5, 0.4], [1.5, 0.66, 0.4, 1.4, 0.5], [1.22, 0.3, 0.26, 1.4, 0.4]] }), 260);
  const nr = relief(W, 380, { seed: 31.7, freq: 5.6, gully: 0.45, rough: 0.12, pitch: 0.22, fade: 0.02, strokes: 1, wash: 0.5, peaks: [[1.98, 0.62, 0.66, 0.9, 0.4], [1.62, 0.3, 0.4, 0.8, 0.3], [0.02, 0.34, 0.5, 0.8, 0.3]] });
  const near = canvas(W, H), N = near.getContext('2d'), sk = skyline(nr), gy = 630;
  const trunk = pine(N, 700, gy + sk[700] + 16, 380, { seed: 26, lean: -0.34, pads: 8, tone: 16 }); pine(N, 768, gy + sk[768] + 16, 240, { seed: 40, lean: 0.05, pads: 6, tone: 20 });
  N.drawImage(nr, 0, gy);
  // torii
  const T = (g, tone, only) => {
    const x = 300, y = 560, k = 0.86, P = (a, b) => [x + a * k, y + b * k], st = (pts, w, s, wob = 0.05) => brush(g, spline(pts.map((p) => P(...p)), 30), { width: () => w * k, tone, dry: 0.12, seed: s, wob, bristle: 1.2 });
    if (only !== 'cap') { st([[-88, 300], [-82, 160], [-76, 22]], 23, 1); st([[88, 300], [82, 160], [76, 22]], 23, 2); st([[-136, 24], [0, 34], [136, 24]], 15, 3); st([[-116, 74], [0, 76], [116, 74]], 14, 4); st([[0, 34], [0, 70]], 16, 5); }
    if (only !== 'red') { st([[-152, -2], [-80, 10], [0, 14], [80, 10], [152, -2]], 13, 6); if (only === 'cap') { st([[-89, 300], [-87, 262]], 26, 7); st([[89, 300], [87, 262]], 26, 8); } }
  };
  const red = canvas(W, H), R = red.getContext('2d'); R.fillStyle = '#000';
  const disc = noise1(3); R.beginPath(); for (let i = 0; i <= 200; i++) { const a = (i / 200) * Math.PI * 2, r = 112 + 3 * disc(i / 6) * Math.sin(a / 2); R.lineTo(560 + Math.cos(a) * r, 236 + Math.sin(a) * r); } R.fill();
  R.globalCompositeOperation = 'destination-out'; R.drawImage(far, 0, 0); R.globalCompositeOperation = 'source-over';
  T(R, 0, 'red'); T(N, 0, 'cap');
  // água: traços finos deitados
  const water = canvas(W, H), A = water.getContext('2d'), rr = rng(6);
  for (let i = 0; i < 60; i++) { const y = 790 + rr() ** 1.3 * 190, L = 30 + rr() * 150 * ((y - 740) / 200), x = rr() * 720; brush(A, spline([[x, y], [x + L / 2, y + 2 * rr()], [x + L, y - 1]]), { width: taper(2.6, 0.2, 0.4), tone: 40, alpha: 0.5, dry: 0.4, seed: i + 5, bristle: 1 }); }
  N.globalCompositeOperation = 'destination-over'; N.drawImage(water, 0, 0); N.globalCompositeOperation = 'source-over';
  // o que chega depois: aves, barco com reflexo, caniços
  const life = canvas(W, H), L = life.getContext('2d');
  [[250, 250, 30], [306, 222, 24], [204, 214, 20], [352, 262, 17], [168, 262, 15]].forEach(([x, y, s], i) => { for (const d of [-1, 1]) brush(L, spline([[x, y], [x + d * s * 0.55, y - s * 0.42], [x + d * s * 1.25, y - s * 0.12 - (i % 2) * 5]]), { width: taper(s * 0.2, 0.2, 0.3), tone: 0, dry: 0, seed: i + 3, bristle: 1 }); });
  L.drawImage(pieces.saveiro(), 452, 726, 96, 96); L.save(); L.globalAlpha = 0.28; L.translate(452, 906); L.scale(1, -1); L.drawImage(pieces.saveiro(), 0, 0, 96, 96); L.restore();
  for (let i = 0; i < 13; i++) { const x = 40 + i * 9 + rr() * 8, h = 70 + rr() * 90; brush(L, spline([[x, 990], [x + 5, 990 - h * 0.6], [x + 18 + rr() * 26, 990 - h]]), { width: taper(3.4, 0.05, 0.2), tone: 0, dry: 0, seed: i, bristle: 1 }); }
  // esboço: as próprias cristas das camadas, traço por traço, com a hora de cada um
  const sketch = canvas(W, H), K = sketch.getContext('2d'), when = canvas(W, H), Q = when.getContext('2d'), wob = noise1(44), paths = [];
  const nearA = near.getContext('2d').getImageData(0, 0, W, H).data, hid = (x, y, a) => a[((clamp(y | 0, 0, H - 1) * W + clamp(x | 0, 0, W - 1)) * 4) + 3] > 120;
  const crest = (c) => { const s = skyline(c), o = []; for (let x = 6; x < W - 6; x += 4) { const a = s.slice(Math.max(0, x - 3), x + 4).reduce((p, q) => p + q, 0) / s.slice(Math.max(0, x - 3), x + 4).length; o.push([x, a + (wob(x / 13) - 0.5) * 3]); } return o; };
  const midA = mid.getContext('2d').getImageData(0, 0, W, H).data, ring = Array.from({ length: 90 }, (_, i) => { const a = -2 + (i / 89) * 6.5; return [560 + Math.cos(a) * (113 + i * 0.03), 236 + Math.sin(a) * 113]; });
  const cut = (pts, ...m) => pts.filter((p) => p[1] < H - 4 && !m.some((a) => hid(p[0], p[1] + 4, a)));
  const split = (pts) => { const o = [[]]; pts.forEach((p, i) => { if (i && Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 60) o.push([]); o.at(-1).push(p); }); return o.filter((q) => q.length > 5); };
  const g2 = crest(place(nr, gy)), tor = [[[-88, 300], [-76, 22]], [[88, 300], [76, 22]], [[-152, -2], [0, 14], [152, -2]], [[-136, 24], [0, 34], [136, 24]], [[-116, 74], [116, 74]]].map((q) => spline(q.map(([a, b]) => [300 + a * 0.86, 560 + b * 0.86]), 14));
  const farA = far.getContext('2d').getImageData(0, 0, W, H).data;
  const all = [...split(cut(ring, farA)), ...split(cut(crest(far), midA)), ...split(cut(crest(mid), nearA)), ...split(g2.filter((p) => p[1] < H - 40)), ...tor, trunk.filter((_, i) => i % 3 === 0)];
  const len = (p) => p.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0) ** 0.72 + 6, tot = all.reduce((s, p) => s + len(p), 0); let t0 = 0; Q.lineCap = 'round';
  all.forEach((p, i) => {
    brush(K, p, { width: (t) => 4.6 * (0.55 + 0.75 * wob(t * 7 + i * 9)) * (t > 0.9 ? 1 - (t - 0.9) * 7 : 1), tone: 0, alpha: 0.95, dry: 0.12, seed: i + 60, wob: 0.3, bristle: 1.1 });
    const t1 = t0 + len(p) / tot;
    p.forEach((q, k) => { if (!k) return; const v = Math.round(20 + 225 * mix(t0, t1, k / p.length)); Q.strokeStyle = `rgb(${v},${v},${v})`; Q.lineWidth = 16; Q.beginPath(); Q.moveTo(...p[k - 1]); Q.lineTo(...q); Q.stroke(); });
    paths.push([+t0.toFixed(4), +t1.toFixed(4), ...p.filter((_, k) => k % 4 === 0 || k === p.length - 1).map((q) => q.map((v) => Math.round(v)))]); t0 = t1;
  });
  // tinta = presença × (1 − luz); o que está à frente deixa o papel reservado
  const ink = (c, i, { min = 0, gain = 1, over = [] } = {}) => {
    const d = c.getContext('2d').getImageData(0, 0, W, H), o = over.map((x) => x.getContext('2d').getImageData(0, 0, W, H).data);
    for (let k = 0; k < d.data.length; k += 4) { let v = (d.data[k + 3] / 255) * (min + (1 - min) * (1 - d.data[k] / 255)) * gain; for (const m of o) v *= 1 - m[k + 3] / 255; d.data[k] = d.data[k + 1] = d.data[k + 2] = clamp(v) * 255; d.data[k + 3] = 255; }
    S.putImageData(d, (i % 4) * W, Math.floor(i / 4) * H);
  };
  ink(sketch, 0); ink(far, 1, { min: 0.16, over: [mid, near] }); ink(mid, 2, { min: 0.2, gain: 1.05, over: [near, red] }); ink(near, 3, { min: 0.12, gain: 1.05 }); ink(red, 4, { over: [near] }); ink(life, 5);
  S.drawImage(when, 2 * W, H);
  sheet.extra = paths; return sheet;
};
