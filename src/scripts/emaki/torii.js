// O portão, peça por peça, em medidas de verdade (unidade ≈ 1 m). Material no 4º valor da normal:
// 0 laca vermelha · 1 telhado preto · 2 corda (shimenawa) · 3 papel (shide) · 4 placa
export function torii() {
  const P = [],
    N = [],
    T = [];
  const v = (p, n, m, u) => {
    P.push(...p);
    N.push(...n, m);
    T.push(...u);
  };
  const quad = (a, b, c, d, n, m, ua, ub, uc, ud) => {
    for (const [p, u] of [
      [a, ua],
      [b, ub],
      [c, uc],
      [a, ua],
      [c, uc],
      [d, ud],
    ])
      v(p, n, m, u);
  };
  const tube = (at, r, m, seg, sides = 26) => {
    // at(t) → [x,y,z], r(t); seção circular no plano xz (pilar) ou yz (corda)
    const ring = (t) =>
      Array.from({ length: sides + 1 }, (_, i) => {
        const a = (i / sides) * Math.PI * 2,
          c = at(t),
          R = r(t),
          q = c[3] ? [0, Math.cos(a), Math.sin(a)] : [Math.cos(a), 0, Math.sin(a)];
        return [[c[0] + q[0] * R, c[1] + q[1] * R, c[2] + q[2] * R], q, [i / sides, t]];
      });
    for (let k = 0; k < seg; k++) {
      const A = ring(k / seg),
        B = ring((k + 1) / seg);
      for (let i = 0; i < sides; i++)
        for (const q of [A[i], A[i + 1], B[i + 1], A[i], B[i + 1], B[i]]) v(q[0], q[1], m, q[2]);
    }
  };
  /** Viga varrida em x: y(x) central, altura h(x), profundidade d, pontas inclinadas (cut). */
  const beam = (w, y, h, d, m, { seg = 28, cut = 0, z = 0, cx = 0 } = {}) => {
    const S = (i, top) => {
      const x = ((i / seg) * 2 - 1) * w,
        e = (x / w) * cut * (top ? 1 : 0);
      return [cx + x + e, y(x) + (top ? 0.5 : -0.5) * h, x];
    };
    for (let i = 0; i < seg; i++) {
      const a = S(i, 0),
        b = S(i + 1, 0),
        c = S(i + 1, 1),
        e = S(i, 1),
        u = i / seg,
        w2 = (i + 1) / seg,
        s = (y(b[2]) - y(a[2])) / (b[2] - a[2]),
        l = Math.hypot(1, s),
        f = (q, k) => [q[0], q[1], z + (k * d) / 2];
      quad(f(a, 1), f(b, 1), f(c, 1), f(e, 1), [0, 0, 1], m, [u, 0], [w2, 0], [w2, 1], [u, 1]);
      quad(f(b, -1), f(a, -1), f(e, -1), f(c, -1), [0, 0, -1], m, [w2, 0], [u, 0], [u, 1], [w2, 1]);
      quad(
        f(e, 1),
        f(c, 1),
        f(c, -1),
        f(e, -1),
        [-s / l, 1 / l, 0],
        m,
        [u, 0],
        [w2, 0],
        [w2, 1],
        [u, 1],
      );
      quad(
        f(a, -1),
        f(b, -1),
        f(b, 1),
        f(a, 1),
        [s / l, -1 / l, 0],
        m,
        [u, 0],
        [w2, 0],
        [w2, 1],
        [u, 1],
      );
    }
    for (const k of [0, seg]) {
      const a = S(k, 0),
        e = S(k, 1),
        n = k ? 1 : -1;
      quad(
        [a[0], a[1], z + (n * d) / 2],
        [a[0], a[1], z - (n * d) / 2],
        [e[0], e[1], z - (n * d) / 2],
        [e[0], e[1], z + (n * d) / 2],
        [n, 0, 0],
        m,
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      );
    }
  };
  const sweep = (x) => 0.62 * Math.abs(x / 5.3) ** 2.6;
  for (const s of [-1, 1]) {
    tube(
      (t) => [s * (3.12 - 0.34 * t), -0.8 + 7 * t, 0],
      (t) => 0.43 - 0.06 * t,
      0,
      10,
    );
    tube(
      (t) => [s * 2.79, 6.02 + 0.2 * t, 0],
      (t) => 0.5 + 0.03 * Math.sin(t * 3),
      0,
      2,
    );
    tube(
      (t) => [s * 3.08, -0.8 + 1.72 * t, 0],
      () => 0.475,
      1,
      2,
    );
    for (const q of [-1, 1])
      beam(0.1, () => 5.25, 0.15, 0.52, 0, { seg: 1, cut: 0.03, cx: s * 2.87 + q * 0.5 }); // cunhas (kusabi)
  }
  beam(4.35, () => 4.92, 0.46, 0.3, 0, { seg: 12 });
  beam(4.85, (x) => 6.42 + sweep(x) * 0.8, 0.42, 0.66, 0, { cut: 0.1 });
  beam(5.2, (x) => 6.83 + sweep(x), 0.42, 0.86, 0, { cut: 0.2 });
  beam(5.5, (x) => 7.12 + sweep(x), 0.17, 1.16, 1, { cut: 0.12 });
  beam(0.24, () => 5.68, 1.08, 0.26, 0, { seg: 1 });
  beam(0.4, () => 5.72, 0.86, 0.09, 1, { seg: 1, z: 0.2 });
  beam(0.31, () => 5.72, 0.7, 0.1, 4, { seg: 1, z: 0.22 });
  // shimenawa: corda que engrossa no meio, com papéis em zigue-zague
  const rope = (x) => 4.42 - 0.5 * (1 - (x / 2.62) ** 2);
  tube(
    (t) => {
      const x = (t * 2 - 1) * 2.62;
      return [x, rope(x), 0.1, 1];
    },
    (t) => 0.06 + 0.11 * Math.sin(Math.PI * t),
    2,
    46,
    14,
  );
  for (const x of [-1.75, -0.6, 0.6, 1.75]) {
    let y = rope(x) - 0.08,
      X = x - 0.12;
    const w = 0.23,
      h = 0.24;
    for (let k = 0; k < 4; k++) {
      const d = k % 2 ? -0.11 : 0.11,
        z = 0.13 + k * 0.012;
      quad(
        [X, y - h, z],
        [X + w, y - h - 0.05, z],
        [X + w, y - 0.05, z],
        [X, y, z],
        [0, 0, 1],
        3,
        [k, (k + 1) / 4],
        [k + 1, (k + 1) / 4],
        [k + 1, k / 4],
        [k, k / 4],
      );
      X += d;
      y -= h * 0.82;
    }
  }
  return { P: new Float32Array(P), N: new Float32Array(N), T: new Float32Array(T) };
}
