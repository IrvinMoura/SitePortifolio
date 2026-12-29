/* Ateliê: pinta as figuras do Emaki. Roda só na produção da arte (ver assar.mjs), nunca no site.
   Montanhas e pedras: relevo 3D com erosão, percorrido por raios na GPU e depois "entintado".
   Árvores, barco e pinceladas: um pincel de cerdas em canvas 2D. Sementes fixas: o desenho é sempre o mesmo. */

// ---------- sorte com semente ----------
const rng = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0), s / 4294967296);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const noise1 = (seed) => {
  const r = rng(seed), v = Array.from({ length: 512 }, r);
  return (x) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return mix(v[i & 511], v[(i + 1) & 511], t); };
};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- relevo ----------
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0,1); }`;
const NOISE = `
vec2 hash2(vec2 p){ p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 noised(vec2 x){ vec2 i=floor(x),f=fract(x); vec2 u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);
  float a=hash(i),b=hash(i+vec2(1,0)),c=hash(i+vec2(0,1)),d=hash(i+vec2(1,1));
  return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y, du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx)); }
float vn(vec2 x){ return noised(x).x; }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }`;
const RELIEF = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform vec4 pk[10]; uniform vec2 pz[10]; uniform int n; uniform float asp,freq,seed,rough,pitch,gully; ${NOISE}
float H(vec2 p){
  vec2 w=p+.035*(vec2(fbm(p*5.+seed),fbm(p*5.+seed+31.))-.5)*2.;
  float e=0.; for(int i=0;i<n;i++){ vec2 q=(w-vec2(pk[i].x,pz[i].x))*vec2(1.,pz[i].y);
    float d=clamp(1.-length(q)/pk[i].z,0.,1.); float h=pk[i].y*pow(d,pk[i].w); float k=.02; e=log(exp(e/k)+exp(h/k))*k; }
  e=max(e-.02*log(2.),0.)*smoothstep(0.,.16,p.y);
  float a=0.,b=.5; vec2 d=vec2(0),q=w*freq+seed; float rid=0.;
  for(int i=0;i<10;i++){ vec3 v=noised(q); d+=(v.yz)*.55; float r=1.-abs(2.*v.x-1.); a+=b*v.x/(1.+dot(d,d)); rid+=b*r*r/(1.+.6*dot(d,d)); b*=.5; q=mat2(1.6,1.2,-1.2,1.6)*q; }
  return e*(1.-gully+gully*2.1*rid)+rough*a*(.25+e*2.); }
void main(){
  vec2 P=vec2(uv.x*asp,uv.y); float z=0.,pz0=0.,hit=-1.; const float N=520.;
  for(float i=0.;i<N;i++){ z=i/N; if(H(vec2(P.x,z))>P.y-z*pitch){ hit=z; break; } pz0=z; }
  if(hit<0.){ o=vec4(-1,0,0,0); return; }
  float a=pz0,b=hit; for(int i=0;i<9;i++){ float m=(a+b)*.5; if(H(vec2(P.x,m))>P.y-m*pitch) b=m; else a=m; }
  vec2 q=vec2(P.x,b); float e=.0016,h=H(q); vec2 g=vec2(H(q+vec2(e,0))-H(q-vec2(e,0)),H(q+vec2(0,e))-H(q-vec2(0,e)))/(2.*e);
  float E=.012; vec2 G=vec2(H(q+vec2(E,0))-H(q-vec2(E,0)),H(q+vec2(0,E))-H(q-vec2(0,E)))/(2.*E);
  o=vec4(b,h,g.x*.35+G.x*.65,g.y*.35+G.y*.65); }`;
/* R = luz (0 tinta cheia, 1 papel/névoa); A = presença. */
const INK = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D T; uniform vec2 res; uniform float asp,seed,fade,top,strokes,wash; ${NOISE}
vec4 S(vec2 u){ return texture(T,u); }
void main(){ vec2 px=1./res; vec2 j=(vec2(vn(uv*res/5.),vn(uv*res/5.+9.))-.5)*px*2.2; vec4 c=S(uv+j);
  float cov=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) cov+=step(0.,S(uv+j+vec2(x,y)*px*.7).x); cov/=9.;
  if(c.x<0.) c=S(uv+j-vec2(0,2.*px.y)); if(cov<=0.){ o=vec4(0); return; }
  vec3 N=normalize(vec3(-c.z,1.,-c.w)); float lit=clamp(dot(N,normalize(vec3(-.55,.62,-.55))),0.,1.);
  // linha de crista interna: onde a profundidade salta, o pincel carrega
  float edge=0.; for(float k=1.;k<=7.;k++){ float d=S(uv+j+vec2(0,k*px.y*1.3)).x; edge=max(edge,(d<0.?1.:smoothstep(.012,.05,d-c.x))*(1.-(k-1.)/7.)); }
  float broken=smoothstep(.28,.62,fbm(uv*res/vec2(46.,30.)+seed));
  // texturas "cun": pinceladas secas que descem pela encosta
  vec2 fl=vec2(uv.x*asp+N.x*c.y*.35,c.y); float steep=1.-N.y;
  float s1=vn(vec2(fl.x*150.+seed,fl.y*16.)),s2=vn(vec2(fl.x*330.,fl.y*34.+seed)),s3=fbm(vec2(fl.x*26.,fl.y*12.)+seed);
  float cun=smoothstep(.52,.86,s1*.6+s2*.35+s3*.35-.12)*smoothstep(.2,.62,steep)*smoothstep(.72,.2,lit);
  float shade=smoothstep(.75,.05,lit);
  float d=wash*(.35+.65*s3)+.52*shade*(.6+.6*s3)+strokes*.55*cun+edge*mix(.18,.62,broken);
  float hgt=c.y/top; float m=smoothstep(0.,fade,hgt+(fbm(uv*vec2(asp,1.)*4.+seed)-.5)*.34);
  d=mix(d*.35,d,m); d*=.9+.22*(vn(uv*res/1.7)-.5);
  float base=smoothstep(.0,.62,hgt+(fbm(uv*vec2(asp,1.)*3.+seed+5.)-.5)*.3);
  o=vec4(vec3(clamp(1.-d,0.,1.)),cov*mix(base,1.,smoothstep(.5,1.,fade>9.?1.:0.))); }`;
let gl, progs = {};
const program = (fs) => {
  if (progs[fs]) return progs[fs];
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
    const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
    gl.attachShader(p, h);
  }
  gl.linkProgram(p);
  return (progs[fs] = p);
};
/** peaks: [x, altura, raio, afiado, z, achatamento]. Devolve um canvas com tinta (cinza = luz, alfa = presença). */
function relief(w, h, o) {
  if (!gl) {
    const c = canvas(w, h); gl = c.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true });
    gl.getExtension('EXT_color_buffer_float');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  gl.canvas.width = w; gl.canvas.height = h; gl.viewport(0, 0, w, h);
  const asp = w / h, tex = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const run = (fs, u) => {
    const p = program(fs); gl.useProgram(p);
    for (const [k, v] of Object.entries(u)) {
      const l = gl.getUniformLocation(p, k); if (!l) continue;
      if (k === 'n') gl.uniform1i(l, v); else if (k === 'pk') gl.uniform4fv(l, v); else if (k === 'pz' || k === 'res') gl.uniform2fv(l, v); else gl.uniform1f(l, v);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  run(RELIEF, { pk: o.peaks.flatMap((p) => p.slice(0, 4)), pz: o.peaks.flatMap((p) => [p[4] ?? 0.5, p[5] ?? 1]), n: o.peaks.length, asp, freq: 5, rough: 0.08, pitch: 0.12, gully: 0.55, ...o });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  run(INK, { res: [w, h], asp, fade: 0.5, top: Math.max(...o.peaks.map((p) => p[1])), strokes: 1, wash: 0.16, ...o });
  const out = canvas(w, h); out.getContext('2d').drawImage(gl.canvas, 0, 0); gl.deleteTexture(tex); gl.deleteFramebuffer(fb);
  return out;
}
/** Altura da silhueta por coluna (para plantar árvores na crista). */
const skyline = (c) => {
  const { width: w, height: h } = c, d = c.getContext('2d').getImageData(0, 0, w, h).data;
  return Array.from({ length: w }, (_, x) => { for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3] > 110) return y; return h; });
};

// ---------- pincel de cerdas ----------
const spline = (pts, n = 24) => {
  const o = [], P = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    o.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  o.push(pts.at(-1)); return o;
};
/** dry: 0 encharcado, 1 quase sem tinta. width(t) em px. tone: 0..255. */
function brush(g, pts, { width, tone = 0, alpha = 1, dry = 0.4, seed = 1, wob = 0.12, bristle = 1.5 }) {
  const r = rng(seed), W = Math.max(...Array.from({ length: 20 }, (_, i) => width(i / 19))), nb = Math.max(1, Math.round(W / bristle));
  const nm = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const edge = noise1(seed + 5); g.lineCap = 'butt';
  for (let b = 0; b < nb; b++) {
    const u = nb === 1 ? 0 : (b / (nb - 1)) * 2 - 1, ink = noise1(seed * 31 + b), life = 0.55 + 0.45 * r() + (1 - dry) * 0.7, t0 = r() * 0.02 * dry, tn = tone + (r() - 0.5) * 26;
    let on = false;
    for (let i = 0; i < pts.length; i++) {
      const t = i / (pts.length - 1), w = width(t) * (1 + wob * (edge(t * 9 + (u > 0 ? 40 : 0)) - 0.5) * 2) * 0.5;
      const load = ink(t * (9 + 10 * dry)) + (1 - t) * 0.5 * (1 - dry * 0.4) - Math.abs(u) ** 3 * dry * 0.45;
      const ok = t >= t0 && t < life && load > dry * 0.82 * (0.55 + t * 0.75), x = pts[i][0] + nm[i][0] * u * w, y = pts[i][1] + nm[i][1] * u * w;
      if (ok) {
        if (on) { g.strokeStyle = `rgba(${tn},${tn},${tn},${alpha * clamp(0.62 + load * 0.6)})`; g.lineWidth = Math.max(0.5, ((width(t) / nb) * 1.75)); const l = Math.hypot(x - on[0], y - on[1]) || 1; g.beginPath(); g.moveTo(on[0], on[1]); g.lineTo(x + ((x - on[0]) / l) * 0.35, y + ((y - on[1]) / l) * 0.35); g.stroke(); }
        on = [x, y];
      } else on = false;
    }
  }
}
const taper = (w, a = 0.12, b = 0.5) => (t) => w * Math.min(1, 0.35 + t / a) * (t > b ? 1 - ((t - b) / (1 - b)) ** 1.6 * 0.92 : 1);

// ---------- árvores ----------
function needles(g, x, y, s, r, tone) {
  // almofada de agulhas: leques curtos, mais luz por cima
  for (let i = 0; i < s * 3.4; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()), cx = x + Math.cos(a) * d * s, lobe = 0.75 + 0.35 * Math.sin((cx - x) / s * 5 + s), up = Math.sin(a) * d, cy = y + (up > 0 ? up * s * 0.1 : up * s * 0.5 * lobe);
    const lightUp = clamp(0.5 - (cy - y) / (s * 0.7)), n = 5 + r() * 5, l = s * (0.13 + r() * 0.13);
    for (let k = 0; k < n; k++) {
      const th = -Math.PI / 2 + (k / n - 0.5) * 2.7 + (cx - x) / s * 0.5, v = tone + lightUp * 58 * r();
      g.strokeStyle = `rgba(${v},${v},${v},${0.75 + r() * 0.25})`; g.lineWidth = 0.7 + r() * 0.9;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(th) * l, cy + Math.sin(th) * l * 0.85); g.stroke();
    }
  }
}
/** Pinheiro japonês: tronco torto e almofadas em camadas. */
function pine(g, x, y, H, { seed = 1, lean = 0.2, tone = 14, dir = 1, pads = 7 } = {}) {
  const r = rng(seed), pts = []; let px = x, a = 0;
  for (let i = 0; i <= 6; i++) { pts.push([px, y - (H * i) / 6]); a = (r() - 0.5) * H * 0.13; px += a + (lean * H * dir) / 6; }
  const tr = spline(pts); brush(g, tr, { width: (t) => H * 0.075 * (1 - t * 0.8), tone: tone + 8, dry: 0.12, seed, wob: 0.3, bristle: 1.3 });
  for (let i = 0; i < pads; i++) {
    const t = 0.34 + (0.66 * i) / (pads - 1), p = tr[Math.floor(t * (tr.length - 1))], side = i === pads - 1 ? 0 : i % 2 ? 1 : -1, L = H * (0.44 * (1.12 - t) + 0.08) * (0.8 + r() * 0.5);
    const e = [p[0] + side * L, p[1] - H * 0.03 + r() * H * 0.05];
    if (side) brush(g, spline([p, [mix(p[0], e[0], 0.5), p[1] + H * 0.03], e]), { width: (k) => H * 0.022 * (1 - k * 0.7), tone: tone + 6, dry: 0.1, seed: seed + i, bristle: 1.1 });
    for (let k = 0; k < 3; k++) needles(g, mix(p[0], e[0], side ? 0.5 + k * 0.28 : 0) + (r() - 0.5) * H * 0.06, e[1] - H * 0.035 - r() * H * 0.03, H * (0.1 + 0.07 * (1 - t)) * (0.8 + r() * 0.4), r, tone);
  }
  return tr;
}
/** Coqueiro: tronco fino com anéis e folhas em arco, com o peso dos folíolos. */
function palm(g, x, y, H, { seed = 3, lean = 0.3, tone = 10, size = 0.42 } = {}) {
  const r = rng(seed), top = [x + lean * H, y - H], tr = spline([[x, y], [x + lean * H * 0.14, y - H * 0.34], [x + lean * H * 0.5, y - H * 0.7], top], 40);
  brush(g, tr, { width: (t) => H * mix(0.034, 0.017, t ** 0.5) + (t < 0.05 ? H * 0.02 * (1 - t * 20) : 0), tone: tone + 6, dry: 0.03, seed, wob: 0.06, bristle: 1.1 });
  for (let i = 4; i < tr.length - 4; i += 2) { const w = H * 0.016; g.strokeStyle = `rgba(74,74,74,.5)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(tr[i][0] - w * 0.7, tr[i][1] + 1); g.quadraticCurveTo(tr[i][0], tr[i][1] + 4, tr[i][0] + w * 0.6, tr[i][1] - 1); g.stroke(); }
  const N = 17;
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + ((i / (N - 1)) * 2 - 1) * 2.25 + (r() - 0.5) * 0.24, L = H * size * (0.8 + r() * 0.35), wind = -H * 0.03;
    const droop = L * (0.38 + 0.34 * Math.abs(Math.cos(a)) + r() * 0.12), rib = [];
    for (let k = 0; k <= 34; k++) { const t = k / 34; rib.push([top[0] + Math.cos(a) * L * t + wind * t * t, top[1] + Math.sin(a) * L * t * (1 - t * 0.25) + droop * t * t * t + droop * 0.25 * t * t]); }
    brush(g, rib, { width: (t) => H * 0.0065 * (1 - t * 0.75), tone: tone + 30, dry: 0, seed: seed + i, bristle: 1 });
    for (let k = 2; k < rib.length - 1; k++) for (const s of [-1, 1]) {
      const t = k / 34, p = rib[k], q = rib[k + 1], an = Math.atan2(q[1] - p[1], q[0] - p[0]), ll = L * 0.27 * Math.sin(Math.PI * clamp(t * 0.86 + 0.1)) ** 0.7 * (0.8 + r() * 0.3);
      const th = an + s * (0.72 - t * 0.3), ex = p[0] + Math.cos(th) * ll, ey = p[1] + Math.sin(th) * ll + ll * 0.42, v = tone + (s < 0 ? 26 : 0) * r();
      const wd = H * 0.0048; g.fillStyle = `rgba(${v},${v},${v},.96)`; g.beginPath(); g.moveTo(p[0] - wd * 0.5, p[1]);
      g.quadraticCurveTo(mix(p[0], ex, 0.5) + wd, mix(p[1], ey, 0.38) - wd, ex, ey); g.quadraticCurveTo(mix(p[0], ex, 0.5) - wd, mix(p[1], ey, 0.42) + wd, p[0] + wd * 0.5, p[1] + wd * 0.4); g.fill();
    }
  }
  for (let i = 0; i < 6; i++) { g.fillStyle = `rgb(${tone + 14 + i * 3},${tone + 14 + i * 3},${tone + 14 + i * 3})`; g.beginPath(); g.ellipse(top[0] + (r() - 0.5) * H * 0.05, top[1] + H * 0.018 + r() * H * 0.025, H * 0.013, H * 0.016, 0, 0, 7); g.fill(); }
}

// ---------- peças ----------
const pieces = {
  // cadeia distante, com o pico alto à direita, onde o sol se apoia
  longe: () => relief(2048, 640, { seed: 3.7, freq: 4.2, gully: 0.5, pitch: 0.1, fade: 0.75, strokes: 0.55, wash: 0.1,
    peaks: [[0.15, 0.34, 0.5, 1.5, 0.55], [0.62, 0.42, 0.5, 1.7, 0.6], [1.12, 0.36, 0.5, 1.5, 0.6], [1.72, 0.76, 0.52, 1.45, 0.62], [2.02, 0.55, 0.42, 1.5, 0.5], [2.45, 0.46, 0.5, 1.5, 0.6], [2.95, 0.82, 0.5, 1.5, 0.62], [3.2, 0.5, 0.4, 1.4, 0.5]] }),
  // meio: agulhas de pedra e encostas
  meio: () => {
    const c = relief(2048, 640, { seed: 11.3, freq: 5.6, gully: 0.6, pitch: 0.13, fade: 0.6, strokes: 0.95, wash: 0.16,
      peaks: [[-0.05, 0.62, 0.5, 1.4, 0.5], [0.42, 0.4, 0.42, 1.5, 0.4], [0.95, 0.26, 0.5, 1.4, 0.5], [1.42, 0.5, 0.36, 1.5, 0.5], [1.9, 0.36, 0.42, 1.4, 0.36], [2.32, 0.66, 0.38, 1.5, 0.55], [2.6, 0.5, 0.34, 1.4, 0.4], [3.1, 0.6, 0.5, 1.4, 0.5]] });
    return c;
  },
  // perto: colinas baixas com pinheiros na crista
  perto: () => {
    const c = relief(2048, 420, { seed: 23.1, freq: 6.5, gully: 0.5, pitch: 0.16, fade: 0.5, strokes: 1, wash: 0.3,
      peaks: [[0.1, 0.62, 0.75, 1.3, 0.4], [0.8, 0.34, 0.6, 1.3, 0.35], [1.5, 0.2, 0.6, 1.2, 0.4], [3.3, 0.22, 0.7, 1.2, 0.4], [4.0, 0.42, 0.6, 1.3, 0.4], [4.7, 0.5, 0.7, 1.3, 0.45]] });
    const g = c.getContext('2d'), sk = skyline(c), r = rng(91);
    for (let x = 10; x < 2040; x += 9 + r() * 34) { if (sk[x | 0] > 372) continue; const h = 20 + r() ** 2 * 44; pine(g, x, sk[x | 0] + 7, h, { seed: (x * 7) | 0, lean: (r() - 0.5) * 0.4, tone: 22, pads: 5 }); }
    return c;
  },
  // primeiro plano: margem de pedra com pinheiros velhos
  margem: () => {
    const c = relief(1400, 700, { seed: 41.9, freq: 5.2, gully: 0.42, rough: 0.12, pitch: 0.22, fade: 0.01, strokes: 1, wash: 0.5,
      peaks: [[0.12, 0.42, 0.62, 0.9, 0.35], [0.5, 0.26, 0.4, 0.8, 0.25], [0.86, 0.15, 0.3, 0.7, 0.2], [1.16, 0.075, 0.18, 0.7, 0.15]] });
    const o = canvas(1400, 1000), g = o.getContext('2d'); 
    const sk = skyline(c), at = (x) => 300 + sk[x] + 26;
    pine(g, 330, at(330), 590, { seed: 77, lean: 0.34, pads: 8, tone: 9 }); pine(g, 130, at(130), 400, { seed: 15, lean: -0.1, pads: 7, tone: 9 });
    g.drawImage(c, 0, 300);
    return o;
  },
  // galho que entra pelo alto e emoldura o sol
  galho: () => {
    const o = canvas(1300, 620), g = o.getContext('2d'), r = rng(8);
    const main = spline([[1320, 40], [1120, 96], [930, 92], [760, 168], [600, 178], [430, 262], [300, 268]]);
    brush(g, main, { width: (t) => 62 * (1 - t) ** 0.8 + 6, tone: 14, dry: 0.1, seed: 9, wob: 0.4, bristle: 1.3 });
    const at = (t) => main[Math.floor(t * (main.length - 1))];
    for (let i = 0; i < 11; i++) {
      const t = 0.16 + i * 0.082, p = at(t), up = i % 2 ? 1 : -1, e = [p[0] - 60 - r() * 90, p[1] + up * (46 + r() * 66)];
      brush(g, spline([p, [p[0] - 40, mix(p[1], e[1], 0.62)], e]), { width: (k) => 15 * (1 - k * 0.75) * (1.1 - t * 0.5), tone: 14, dry: 0.08, seed: 20 + i, wob: 0.3, bristle: 1.1 });
      for (let k = 0; k < 4; k++) needles(g, e[0] + (k - 1.4) * 44 + r() * 20, e[1] - 8 - r() * 22, 44 + r() * 30, r, 10);
    }
    for (let k = 0; k < 4; k++) needles(g, 300 - k * 34, 262 - r() * 26, 40 + r() * 20, r, 10);
    return o;
  },
  // Bahia: coqueiros na ponta de areia
  coqueiros: () => {
    const o = canvas(1100, 1200), g = o.getContext('2d');
    palm(g, 860, 1130, 640, { seed: 5, lean: -0.36, size: 0.42 }); palm(g, 960, 1140, 850, { seed: 21, lean: -0.24, size: 0.38 }); palm(g, 1010, 1130, 560, { seed: 34, lean: 0.03, size: 0.46 });
    const sand = relief(1100, 260, { seed: 63.2, freq: 3, gully: 0.25, rough: 0.05, pitch: 0.3, fade: 0.01, strokes: 0.5, wash: 0.62, peaks: [[4.2, 0.62, 2.1, 0.9, 0.3, 0.7], [3.3, 0.3, 1.4, 0.9, 0.2], [2.2, 0.12, 0.9, 0.8, 0.12]] });
    g.drawImage(sand, 0, 940);
    return o;
  },
  // saveiro da Bahia: casco comprido, mastro e a grande vela de pena
  saveiro: () => {
    const o = canvas(560, 560), g = o.getContext('2d');
    const sail = (p, a, b) => { const gr = g.createLinearGradient(p[0][0], 60, p[2][0], 440); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.beginPath(); g.moveTo(...p[0]); g.quadraticCurveTo(...p[1]); g.quadraticCurveTo(...p[2]); g.lineTo(...p[3]); g.quadraticCurveTo(...p[4]); g.closePath(); g.fill(); };
    sail([[262, 92], [346, 60, 430, 40], [474, 220, 450, 380], [262, 398], [284, 250, 262, 92]], '#e6e6e6', '#8e8e8e');
    sail([[236, 118], [180, 270, 96, 424], [160, 430, 236, 420], [236, 418], [214, 270, 236, 118]], '#cfcfcf', '#868686');
    for (let i = 1; i < 5; i++) brush(g, spline([[264 + i * 2, 92 + i * 68], [350, 84 + i * 72], [440 + i, 60 + i * 72]]), { width: () => 1.6, tone: 70, alpha: 0.6, dry: 0.3, seed: i, bristle: 1 });
    brush(g, spline([[250, 446], [252, 240], [254, 40]]), { width: (t) => 9 - t * 5, tone: 14, dry: 0, seed: 4, bristle: 1 });
    brush(g, spline([[250, 100], [340, 70], [440, 34]]), { width: () => 5, tone: 16, dry: 0, seed: 6, bristle: 1 });
    brush(g, spline([[250, 404], [350, 398], [462, 384]]), { width: () => 5, tone: 16, dry: 0, seed: 7, bristle: 1 });
    for (const [x, h] of [[322, 26], [420, 30]]) { g.fillStyle = '#121212'; g.beginPath(); g.moveTo(x - 11, 462); g.quadraticCurveTo(x - 10, 452 - h * 0.7, x, 450 - h * 0.8); g.quadraticCurveTo(x + 11, 452 - h * 0.7, x + 12, 462); g.fill(); g.beginPath(); g.ellipse(x + 1, 446 - h, 6, 7, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 1, 442 - h, 14, 3, -0.06, 0, 7); g.fill(); }
    g.fillStyle = '#0d0d0d'; g.beginPath(); g.moveTo(66, 418); g.quadraticCurveTo(170, 452, 300, 450); g.quadraticCurveTo(420, 448, 494, 420); g.quadraticCurveTo(486, 480, 448, 500); g.lineTo(150, 500); g.quadraticCurveTo(96, 480, 66, 418); g.fill();
    brush(g, spline([[70, 422], [180, 456], [300, 455], [420, 452], [490, 426]]), { width: () => 4, tone: 150, alpha: 0.85, dry: 0.25, seed: 8, bristle: 1 });
    return o;
  },
};
/** Pinceladas largas e secas (máscaras). */
const mask = {
  tracos: () => {
    const o = canvas(1400, 600), g = o.getContext('2d');
    [[1, 0.5], [2, 0.58], [3, 0.46]].forEach(([s, dry], i) => { const y = 100 + i * 200; brush(g, spline([[26, y + 14], [300, y - 8], [760, y + 8], [1370, y - 10]], 90), { width: (t) => 150 * Math.min(1, 0.6 + t * 9) * (1 - t * 0.12), dry, seed: 60 + s, wob: 0.1, bristle: 1.6 }); });
    return o;
  },
  faixa: () => { const o = canvas(1200, 240), g = o.getContext('2d'); brush(g, spline([[14, 124], [400, 116], [800, 124], [1188, 118]], 90), { width: (t) => 206 * Math.min(1, 0.8 + t * 7), dry: 0.16, seed: 71, wob: 0.07, bristle: 1.7 }); return o; },
  enso: () => {
    const o = canvas(1000, 1000), g = o.getContext('2d'), pts = [], n = noise1(33);
    for (let i = 0; i <= 420; i++) { const t = i / 420, a = 1.95 + t * Math.PI * 1.93, R = 392 + 16 * (n(t * 4) - 0.5) - t * 16; pts.push([500 + Math.cos(a) * R * 1.01, 500 + Math.sin(a) * R * 0.98]); }
    brush(g, pts, { width: (t) => 96 * Math.min(1, 0.5 + t * 8) * (1 - t * 0.42), dry: 0.52, seed: 88, wob: 0.13, bristle: 1.5 });
    const r = rng(4); for (let i = 0; i < 46; i++) { const a = 1.9 + r() * 1.1, R = 392 + (r() - 0.5) * 190; g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.6})`; g.beginPath(); g.arc(500 + Math.cos(a) * R, 500 + Math.sin(a) * R, r() ** 4 * 8 + 0.8, 0, 7); g.fill(); }
    return o;
  },
};
window.pieces = pieces; window.mask = mask;
