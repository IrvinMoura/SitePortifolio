// Figuras dos serviços e o pincel, desenhados com um traço de espessura variável (como tinta, mas em vetor).
const rng = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0), s / 4294967296);
const f1 = (n) => +n.toFixed(1);
const spline = (p, n = 10) => {
  const o = [],
    P = (i) => p[Math.min(p.length - 1, Math.max(0, i))];
  for (let i = 0; i < p.length - 1; i++)
    for (let k = 0; k < n; k++) {
      const t = k / n,
        [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
      o.push(
        [0, 1].map(
          (j) =>
            0.5 *
            (2 * b[j] +
              (c[j] - a[j]) * t +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
              (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3),
        ),
      );
    }
  o.push(p.at(-1));
  return o;
};
/** Contorno de um traço: entra firme, varia a pressão e termina em ponta. */
export function ink(pts, w = 5, { seed = 1, end = 0.25, start = 0.6, c = 'i' } = {}) {
  const r = rng(seed),
    p = spline(pts),
    L = [],
    R = [];
  let a = r();
  p.forEach((q, i) => {
    const t = i / (p.length - 1),
      b = p[Math.max(0, i - 1)],
      e = p[Math.min(p.length - 1, i + 1)],
      l = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1,
      nx = -(e[1] - b[1]) / l,
      ny = (e[0] - b[0]) / l;
    a = a * 0.7 + r() * 0.3;
    const h =
      (w / 2) *
      Math.min(1, start + t * 6) *
      (t > 0.72 ? 1 - ((t - 0.72) / 0.28) * (1 - end) : 1) *
      (0.72 + a * 0.56);
    L.push([q[0] + nx * h, q[1] + ny * h]);
    R.push([q[0] - nx * h * (0.86 + r() * 0.28), q[1] - ny * h * (0.86 + r() * 0.28)]);
  });
  return `<path class="${c}" d="M${[...L, ...R.reverse()].map((q) => q.map(f1).join(' ')).join('L')}Z"/>`;
}
const wrap = (id, body) =>
  `<svg class="fig fig-${id}" viewBox="0 0 300 220" aria-hidden="true" focusable="false">${body}</svg>`;

/** Noren: a cortina na porta da loja. É o que um site é para um negócio. */
export const noren = () =>
  wrap(
    'noren',
    `<defs>${[0, 1, 2, 3].map((i) => `<clipPath id="nc${i}"><path d="M${32 + i * 60} 46h57l${i % 2 ? 1 : -1} 122q-28 ${i % 2 ? 7 : -5}-56 1z"/></clipPath>`).join('')}</defs>
${[0, 1, 2, 3]
  .map(
    (i) =>
      `<g class="pano" style="--i:${i};transform-origin:${60 + i * 60}px 44px"><g clip-path="url(#nc${i})"><rect class="r" x="20" y="40" width="260" height="150"/><path class="so" d="M${76 + i * 60} 40v150h13v-150zM${32 + i * 60} 146h60v40h-60z"/><circle class="mon" cx="150" cy="106" r="37"/><circle class="mon2" cx="150" cy="106" r="21"/></g>${ink(
        [
          [36 + i * 60, 34],
          [35 + i * 60, 42],
          [36 + i * 60, 52],
        ],
        6,
        { seed: i + 4, end: 0.8 },
      )}${ink(
        [
          [84 + i * 60, 34],
          [85 + i * 60, 42],
          [84 + i * 60, 52],
        ],
        6,
        { seed: i + 14, end: 0.8 },
      )}</g>`,
  )
  .join('')}
${ink(
  [
    [8, 37],
    [90, 33],
    [200, 37],
    [292, 33],
  ],
  9,
  { seed: 3, end: 0.8 },
)}${ink(
      [
        [14, 26],
        [13, 37],
        [15, 47],
      ],
      7,
      { seed: 8, end: 0.6 },
    )}${ink(
      [
        [286, 23],
        [287, 34],
        [285, 44],
      ],
      7,
      { seed: 9, end: 0.6 },
    )}
${ink(
  [
    [24, 206],
    [120, 209],
    [276, 204],
  ],
  4,
  { seed: 12, end: 0.05 },
)}`,
  );

/** Shishi-odoshi: o bambu que enche, tomba e volta sozinho. A automação mais antiga do jardim. */
export const shishi = () =>
  wrap(
    'shishi',
    `
<path class="agua cai" pathLength="1" d="M83 47q9 3 12 22v14"/>
${ink(
  [
    [8, 26],
    [44, 34],
    [84, 44],
  ],
  17,
  { seed: 5, end: 0.95, start: 0.9 },
)}${ink(
      [
        [42, 24],
        [40, 34],
        [38, 44],
      ],
      3,
      { seed: 6, c: 's' },
    )}${ink(
      [
        [20, 206],
        [22, 120],
        [24, 32],
      ],
      8,
      { seed: 7, end: 0.8 },
    )}
<path class="agua jorra" pathLength="1" d="M77 116q-14 10-17 42v30"/>
<g class="bambu">${ink(
      [
        [76, 92],
        [160, 107],
        [256, 124],
      ],
      25,
      { seed: 11, end: 0.96, start: 0.95 },
    )}<path class="s" d="M70 79l15 3-4 25-13-2q-4-13 2-26z"/>${ink(
      [
        [134, 90],
        [131, 102],
        [129, 115],
      ],
      3.4,
      { seed: 15, c: 's' },
    )}${ink(
      [
        [202, 102],
        [199, 114],
        [197, 127],
      ],
      3.4,
      { seed: 16, c: 's' },
    )}${ink(
      [
        [92, 86],
        [120, 91],
        [128, 93],
      ],
      2.4,
      { seed: 17, c: 's' },
    )}${ink(
      [
        [142, 95],
        [170, 100],
        [194, 105],
      ],
      2.4,
      { seed: 18, c: 's' },
    )}</g>
${ink(
  [
    [152, 206],
    [160, 150],
    [166, 92],
  ],
  8,
  { seed: 21, end: 0.7 },
)}${ink(
      [
        [184, 206],
        [176, 150],
        [168, 92],
      ],
      8,
      { seed: 22, end: 0.7 },
    )}<circle class="r" cx="167" cy="108" r="5.5"/>
<path class="i" d="M208 208q-2-34 22-44 34-13 56 9 14 15 10 35z"/><path class="s" d="M224 176q20-15 44-6-22-1-44 6zM270 184q10 6 12 15-6-9-12-15z" opacity=".75"/>
<g class="toc">${ink(
      [
        [262, 146],
        [272, 136],
        [279, 132],
      ],
      4,
      { seed: 31, c: 'r' },
    )}${ink(
      [
        [270, 156],
        [283, 151],
        [291, 151],
      ],
      4,
      { seed: 32, c: 'r' },
    )}${ink(
      [
        [250, 140],
        [253, 128],
        [258, 120],
      ],
      4,
      { seed: 33, c: 'r' },
    )}</g>
<path class="i" d="M30 208q-2-14 18-18 30-5 52 1 18 5 17 17z"/><ellipse class="onda" cx="71" cy="192" rx="26" ry="4"/><ellipse class="onda o2" cx="71" cy="192" rx="26" ry="4"/>
${ink(
  [
    [4, 210],
    [150, 213],
    [298, 208],
  ],
  4,
  { seed: 41, end: 0.05 },
)}`,
  );

/** Soroban: o ábaco. Contas que são do negócio, organizadas numa peça sob medida. */
export const soroban = () => {
  const X = (i) => 48 + i * 34,
    bead = (x, y, c) =>
      `<path class="${c}" d="M${x - 14} ${y}q2-4 10-7h8q8 3 10 7-2 4-10 7h-8q-8-3-10-7z"/><path class="s" d="M${x - 12} ${y}h24" opacity=".5"/>`;
  const n = [2, 0, 3, 1, 4, 2, 1];
  return wrap(
    'soroban',
    `${n
      .map((_, i) =>
        ink(
          [
            [X(i), 24],
            [X(i) + 0.6, 100],
            [X(i), 192],
          ],
          2.6,
          { seed: 50 + i, end: 0.9 },
        ),
      )
      .join('')}
${n.map((k, i) => `<g class="conta alta" style="--i:${i}">${bead(X(i), 38, i === 4 ? 'r' : 'i')}</g>${[0, 1, 2, 3].map((j) => `<g class="conta ${j < k ? 'sobe' : ''}" style="--i:${i}">${bead(X(i), 132 + j * 16, i === 4 ? 'r' : 'i')}</g>`).join('')}`).join('')}
${ink(
  [
    [18, 22],
    [150, 18],
    [284, 21],
  ],
  11,
  { seed: 61, end: 0.85 },
)}${ink(
      [
        [18, 198],
        [150, 201],
        [284, 197],
      ],
      11,
      { seed: 62, end: 0.85 },
    )}${ink(
      [
        [20, 16],
        [17, 110],
        [20, 204],
      ],
      11,
      { seed: 63, end: 0.85 },
    )}${ink(
      [
        [281, 15],
        [284, 110],
        [281, 203],
      ],
      11,
      { seed: 64, end: 0.85 },
    )}${ink(
      [
        [20, 76],
        [150, 74],
        [282, 77],
      ],
      7,
      { seed: 65, end: 0.8 },
    )}${[1, 3, 5].map((i) => `<circle class="s" cx="${X(i)}" cy="75" r="1.8"/>`).join('')}`,
  );
};

/** Pincel (fude): a ponta fica exatamente em 0,0. */
export const fude =
  () => `<svg class="fude" viewBox="-60 -300 120 306" aria-hidden="true" focusable="false"><defs><linearGradient id="fb" x1="0" x2="1"><stop offset="0" stop-color="#4a3524"/><stop offset=".32" stop-color="#b98f5c"/><stop offset=".55" stop-color="#8a6539"/><stop offset="1" stop-color="#2f2117"/></linearGradient><linearGradient id="fh" x1="0" y1="1" x2="0" y2="0"><stop offset=".25" stop-color="#0c0b0e"/><stop offset=".62" stop-color="#3a342f"/><stop offset="1" stop-color="#cbbd9f"/></linearGradient><linearGradient id="ff" x1="0" x2="1"><stop offset="0" stop-color="#1a1a20"/><stop offset=".35" stop-color="#6d6b74"/><stop offset="1" stop-color="#17161b"/></linearGradient></defs>
<path fill="url(#fh)" d="M0 0C-5-9-13-24-13-42c0-10 3-16 4-20H9c1 4 4 10 4 20C13-24 5-9 0 0z"/><path d="M-5-14q-3-14-2-40M1-8q0-20 0-46M6-16q2-14 1-38" fill="none" stroke="#0c0b0e" stroke-opacity=".5"/><path fill="url(#ff)" d="M-10-61h20l-1-22H-9z"/><path fill="url(#fb)" d="M-8.5-82h17L7-282H-7z"/><path d="M-8.2-120q8 3 16.2 0M-7.8-190q8 3 15.4 0" fill="none" stroke="#2f2117" stroke-width="2" stroke-opacity=".7"/><path fill="#1a1a20" d="M-7.4-282H7.4l-1-9q-6.4-5-12.8 0z"/><path d="M0-290q-7-9 0-12 7 3 0 12z" fill="none" stroke="#c0362a" stroke-width="2.4"/></svg>`;

/** Máscara do título: bloco cheio com a borda direita em cerdas. */
export const maskTitulo = () => {
  const r = rng(17),
    pts = ['M0 0'];
  let y = 0;
  const x0 = 470;
  pts.push(`L${x0} 0`);
  while (y < 200) {
    const h = 2 + r() * 7,
      x = x0 + (r() - 0.35) * 70 * (r() > 0.6 ? 1.6 : 0.7);
    pts.push(`L${f1(x)} ${f1(y)}L${f1(x - r() * 26)} ${f1(Math.min(200, y + h))}`);
    y += h;
  }
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 200' preserveAspectRatio='none'><path d='${pts.join('')}L0 200Z'/></svg>`)}`;
};
