// O mundo pintado: um só canvas fixo atrás da página, com duas cenas (o portão e o mar da Bahia).
// Montanhas são planos distantes cortados por raio; a água reflete o mesmo mundo; o torii é geometria de verdade.
import {
  VERT,
  NOISE,
  programs,
  pausa,
  filaDaPlaca,
  noiseTexture,
  imageTexture,
  fullscreen,
  repintar,
  familia,
  semPlaca,
} from './gl.js';
import { torii } from './torii.js';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const PAPER = rgb('#121319');

const WORLD = `#version 300 es
precision highp float; precision highp int; in vec2 uv; out vec4 o; ${NOISE}
uniform sampler2D A,B,C,F; uniform vec3 cam; uniform vec2 shift; uniform float asp,f,time,drop,swell,fogAmt; uniform vec4 L[3],G[3]; uniform vec3 dark[3],light[3]; uniform vec3 skyT,skyH,fogC,sunA,sunB,sea; uniform vec3 sun; uniform vec4 rip[6];
vec3 layer(sampler2D T,int i,vec3 ro,vec3 rd,vec3 col,float warm){
  vec4 q=L[i]; if(q.w<=0.) return col; float t=(ro.z+q.x)/-rd.z; vec2 h=(ro+rd*t).xy; float H=q.y*G[i].y; vec2 u=vec2((h.x-q.z)/q.y+.5,h.y/H);
  if(u.y<.998){ vec4 c=texture(T,vec2(u.x*G[i].x,max(u.y,.004))); float a=c.a; float tone=a>.004?c.r/a:0.; tone=smoothstep(.02,.96,tone);
    vec2 e=vec2(sign(sun.x-(rd.x/-rd.z))*.0016,.004); float rim=clamp(a-texture(T,vec2((u.x+e.x)*G[i].x,u.y+e.y)).a,0.,1.);
    vec3 m=mix(dark[i],light[i],tone*(.62+.38*smoothstep(0.,.7,u.y))); m+=vec3(.92,.24,.13)*warm*(rim*.5+tone*.12); col=mix(col,m,a*q.w); }
  float y=max(h.y,0.)/(H*G[i].z), n=fb(vec2(h.x/(H*1.5)-time*.012*(3.-float(i)),y*.9+time*.008+float(i)*7.));
  return mix(col,fogC+sunA*warm*.1,clamp(exp(-y*2.1)*(.12+1.25*n)*fogAmt*G[i].w,0.,.94)); }
vec3 world(vec3 ro,vec3 rd){
  vec2 d=rd.xy/-rd.z; vec3 col=mix(skyH,skyT,smoothstep(-.02,.62,d.y)); col+=(fb(d*3.+vec2(time*.004,0))-.5)*.022;
  vec2 s=d-sun.xy; float r=length(s),an=atan(s.y,s.x); float warm=exp(-r*2.6);
  col+=sunA*(exp(-max(r-sun.z,0.)*7.)*.16+warm*.07)*drop;
  float R=sun.z*drop*(1.+(n1(vec2(an*5.+9.,2.))-.5)*.012+(1.-drop)*(fb(vec2(an*2.6+4.,3.))-.5)*1.3); float disc=smoothstep(R+.0022,R-.0022,r);
  vec3 sc=mix(sunB,sunA,smoothstep(-.9,.8,s.y/sun.z)); float wash=fb(s*9.+3.); sc*=.9+.2*wash; sc=mix(sc,sc*.78,smoothstep(.93,1.,r/R)*.55*smoothstep(.3,.7,n1(vec2(an*3.,1.))));
  col=mix(col,sc,disc); float bd=smoothstep(.56,.74,fb(vec2(d.x*1.7-time*.01,d.y*15.+1.)))*smoothstep(.62,.05,abs(d.y-sun.y+sun.z*.45)*3.2); col=mix(col,mix(fogC,skyH,.35)+sunA*warm*.12,bd*.42);
  col=layer(A,0,ro,rd,col,warm); col=layer(B,1,ro,rd,col,warm); col=layer(C,2,ro,rd,col,warm); return col; }
void main(){
  vec2 n=uv*2.-1.; vec3 rd=vec3((n.x-shift.x)*asp/f,(n.y-shift.y)/f,-1.); vec3 ro=cam,R=rd,P=cam; float D=0.,far=1.; vec2 q=vec2(0),w=vec2(0); bool mar=rd.y<-.0006;
  if(mar){ D=cam.y/-rd.y; P=cam+rd*D; q=P.xz; far=1./(1.+D*.035);
    w=vec2(n1(q*vec2(.55,1.7)+vec2(time*.22,time*.5)),n1(q*vec2(.8,2.3)+vec2(40.-time*.3,time*.62)))-.5; w+=(vec2(n1(q*vec2(1.7,4.9)+time*.7),n1(q*vec2(1.9,5.6)-time*.6+9.))-.5)*.5*far;
    vec2 big=vec2(n1(q*vec2(.05,.16)+time*.09),n1(q*vec2(.06,.2)+vec2(3.,time*.12)))-.5; w=w*(.35+.65*far)+big*swell;
    for(int i=0;i<6;i++){ if(rip[i].w<=0.) continue; vec2 e=q-rip[i].xy; float r=length(e)+1e-3,a=rip[i].z,x=r-a*2.1; w+=e/r*sin(x*7.)*exp(-x*x*2.6)*exp(-a*.95)*3.4*rip[i].w; }
    R=vec3(rd.x+w.x*.09,-rd.y+abs(w.y)*.17*(.4+swell),rd.z); ro=vec3(P.x,0.01,P.z); }
  vec3 col=world(ro,R); // céu e reflexo usam a mesma conta: metade do programa para compilar
  if(mar){ vec3 ref=col;
    vec4 act=texture(F,uv+vec2(w.x*.035,w.y*.05)*(.35+min(8./D,1.2))); ref=mix(ref,act.rgb/max(act.a,.01),act.a*.9);
    float fr=mix(.42,.93,pow(1.-clamp(-rd.y/length(rd),0.,1.),5.)); col=mix(sea,ref,fr);
    float st=smoothstep(.66,.86,n1(q*vec2(.16,1.25)+vec2(time*.05,time*.1)))*far; col+=fogC*st*.13; col-=.03*smoothstep(.6,.2,n1(q*vec2(.1,.7)+7.))*far;
    float mist=exp(-max(40.-D,0.)*.05)*smoothstep(.25,.75,fb(vec2(P.x*.03/(1.+D*.004)-time*.02,D*.02)))*.5*fogAmt; col=mix(col,fogC,clamp(mist,0.,.6)*smoothstep(10.,60.,D)); }
  o=vec4(col,1); }`;

const TORII_V = `#version 300 es
in vec3 p; in vec4 n; in vec2 t; uniform vec3 cam; uniform vec2 shift; uniform float asp,f,time,flip; out vec3 P,W; out vec4 nn; out vec2 tt;
void main(){ vec3 q=p; if(n.w>2.5&&n.w<3.5){ float d=t.y; q.x+=sin(time*1.1+p.x*1.7)*.11*d*(1.+.4*sin(time*.37)); q.z+=sin(time*1.6+p.x*3.)*.16*d; }
  P=q; nn=n; tt=t; q.y*=flip; vec3 e=q-cam; W=e; float d=-e.z; gl_Position=vec4(e.x*f/asp+shift.x*d,e.y*f+shift.y*d,(d*1.0002-.2)/1.,d); }`;
const TORII_F = `#version 300 es
precision highp float; in vec3 P,W; in vec4 nn; in vec2 tt; out vec4 o; ${NOISE} uniform sampler2D K; uniform float time,flip,fogAmt; uniform vec3 fogC,sunA;
void main(){ if(P.y<.0) discard; vec3 n=normalize(nn.xyz),v=normalize(-W); v.y*=flip; int m=int(nn.w+.5); bool tube=abs(n.x)+abs(n.z)>1.001||m==2;
  float key=dot(n,normalize(vec3(-.45,.5,.75)))*.5+.5, back=pow(clamp(dot(n,normalize(vec3(.55,.5,-.75))),0.,1.),1.5), top=clamp(n.y,0.,1.);
  vec2 g=abs(n.y)>.7?P.xz*vec2(1.2,6.):(m==0&&abs(P.x)>2.2&&abs(P.x)<3.6&&P.y<6.1?vec2(atan(n.x,n.z)*4.+P.x,P.y*.55):P.xy*vec2(.7,5.)); float grain=fb(g*2.3+3.),fine=n1(g*vec2(19.,3.)+n1(g*3.)*4.);
  vec3 c; if(m==0){ float k=key*.95+(grain-.5)*.42; c=mix(vec3(.36,.075,.06),vec3(.79,.205,.135),smoothstep(.22,.62,k)); c=mix(c,vec3(.93,.33,.21),smoothstep(.66,1.,k)*.34); c*=.92+.16*fine; }
  else if(m==1){ c=mix(vec3(.035,.036,.045),vec3(.15,.145,.16),key*key*.7+grain*.18); }
  else if(m==2){ float tw=sin(tt.y*150.+tt.x*6.283*2.); c=mix(vec3(.30,.24,.17),vec3(.86,.77,.60),smoothstep(-.8,.7,tw)*(.35+.65*key)); }
  else if(m==3){ c=mix(vec3(.72,.69,.64),vec3(.97,.94,.87),smoothstep(.1,.5,fract(tt.x))) ; }
  else { c=mix(vec3(.05,.05,.06),vec3(.12,.11,.12),grain); float k=n.z>.5?texture(K,tt).r:0.; c=mix(c,vec3(.90,.72,.42)*(.75+.4*grain),k); }
  float edge=tube?smoothstep(.42,.08,abs(dot(n,v))):0.; if(m!=3) c*=1.-edge*.62*(.55+.6*grain);
  if(!tube&&m<2){ float eb=smoothstep(.12,.0,tt.y)+smoothstep(.9,1.,tt.y)*.35; c*=1.-.5*clamp(eb,0.,1.)*(.5+.7*grain); }
  if(m==0) c*=mix(.62,1.,smoothstep(6.3,5.5,P.y)*step(P.y,6.3)+step(6.3,P.y)); c+=sunA*(back*.42+top*.10)*(m==3?.3:1.);
  float y=P.y,fg=exp(-y*.95)*(.18+.95*fb(vec2(P.x*.28-time*.05,y*.5+time*.03)))*fogAmt; c=mix(c,fogC,clamp(fg,0.,.8)); c*=1.-.45*smoothstep(.18,.0,y);
  o=vec4(c,1); }`;

const QUAD_V = `#version 300 es
in vec2 p; uniform vec3 cam,pos; uniform vec2 shift,size; uniform float asp,f,flip,rot; out vec2 u; out float Y;
void main(){ u=p*.5+.5; vec2 k=(u-vec2(.5,0.))*size; float c=cos(rot),s=sin(rot); k=mat2(c,s,-s,c)*k; vec3 q=pos+vec3(k,0.); Y=q.y; q.y*=flip; vec3 e=q-cam; float d=-e.z; gl_Position=vec4(e.x*f/asp+shift.x*d,e.y*f+shift.y*d,d-.2,d); }`;
const QUAD_F = `#version 300 es
precision highp float; in vec2 u; in float Y; out vec4 o; ${NOISE} uniform sampler2D T; uniform float time,sway,mirror,fogAmt,alpha,cut; uniform vec3 dk,lt,fogC;
void main(){ if(Y<cut) discard; vec2 q=u; float k=q.y*q.y; q.x+=(sin(time*.7+q.y*2.)*.6+sin(time*1.7+q.x*9.+q.y*5.)*.25)*sway*k; q.y+=sin(time*1.3+q.x*11.)*sway*.3*k; if(mirror>.5) q.x=1.-q.x;
  vec4 c=texture(T,q); if(q.x<0.||q.x>1.||q.y>1.) c=vec4(0); float t=c.a>.004?c.r/c.a:0.; vec3 m=mix(dk,lt,smoothstep(.03,.95,t)); m=mix(m,fogC,clamp(exp(-max(Y,0.)*1.3)*fb(vec2(u.x*5.-time*.04,Y))*fogAmt,0.,.8)); o=vec4(m,1.)*c.a*alpha; }`;

const BIRD_V = `#version 300 es
precision highp float; uniform vec3 cam; uniform vec2 shift; uniform float asp,f,time,scale; uniform vec4 flock; out float a;
void main(){ int i=gl_InstanceID,k=gl_VertexID; float s=k<9?-1.:1.; k=k%9; float h=fract(sin(float(i)*12.9898)*43758.5453),g=fract(h*57.31),fl=sin(time*(4.4+h*1.4)+h*20.); fl=mix(fl,.35,smoothstep(.1,.5,sin(time*.5+h*9.)));
  vec2 w0=vec2(0.),w1=vec2(.52,.2+fl*.26),w2=vec2(1.2,.06+fl*.46); float th=.085; vec2 P[9]=vec2[9](w0+vec2(0,th),w0-vec2(0,th),w1+vec2(0,th*.8),w0-vec2(0,th),w1-vec2(0,th*.5),w1+vec2(0,th*.8),w1+vec2(0,th*.8),w1-vec2(0,th*.5),w2);
  vec2 p=P[k]*vec2(s,1.)*scale*(.7+.5*g); float row=floor(float(i+1)/2.),sd=mod(float(i),2.)*2.-1.; vec3 c=flock.xyz+vec3(time*flock.w-row*1.5*scale,row*.62*sd*scale+sin(time*.6+h*6.)*.5+h*scale,h*8.); c.x=mod(c.x+90.,180.)-90.; a=smoothstep(90.,60.,abs(c.x));
  vec3 e=c+vec3(p,0.)-cam; float d=-e.z; gl_Position=vec4(e.x*f/asp+shift.x*d,e.y*f+shift.y*d,0.,d); }`;
const BIRD_F = `#version 300 es
precision mediump float; in float a; out vec4 o; uniform vec3 dk; void main(){ o=vec4(dk,1.)*a*.92; }`;

// Última demão: a tinta que revela a cena e o grão do papel. A borda entre as cenas é uma imagem presa à página (.rolo::before), para nunca se soltar da rolagem.
const TOP = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; ${NOISE} uniform float asp,reveal; uniform vec2 from; uniform vec3 paper;
void main(){ vec2 q=vec2(uv.x*asp,uv.y); float a=0.;
  if(reveal<1.){ float r=length(q-vec2(from.x*asp,from.y))/(1.1+asp*.55),n=fb(q*2.6)*.66+fb(q*13.)*.2+n1(q*70.)*.035,e=reveal*1.75-.32,x=r+n-.36-e; a=smoothstep(-.03,.03,x)*.72+smoothstep(.0,.2,x)*.28; }
  float g=n1(gl_FragCoord.xy*.93)-.5+(n1(gl_FragCoord.xy*.31+50.)-.5)*.6; vec3 c=paper*a; float ga=abs(g)*.055*(1.-a);
  o=vec4(c+(g>0.?vec3(.9,.86,.78)*ga:vec3(0)),a+ga*(1.-a)); }`;

const night = {
  skyT: rgb('#101117'),
  skyH: rgb('#2a2932'),
  fogC: rgb('#54525c'),
  sunA: rgb('#e5513a'),
  sunB: rgb('#a82a1b'),
  sea: rgb('#0c0d12'),
  swell: 0.25,
  fogAmt: 0.92,
  dark: ['#24252f', '#17181f', '#0c0d12'].flatMap(rgb),
  light: ['#6d6c77', '#5b5a65', '#45444e'].flatMap(rgb),
};
const dusk = {
  skyT: rgb('#13131a'),
  skyH: rgb('#4a2a2c'),
  fogC: rgb('#6b4644'),
  sunA: rgb('#ee5a3e'),
  sunB: rgb('#b32b1b'),
  sea: rgb('#0d0c12'),
  swell: 0.9,
  fogAmt: 0.6,
  dark: ['#24252f', '#2b1f26', '#1a151b'].flatMap(rgb),
  light: ['#6d6c77', '#5c4246', '#3d2d33'].flatMap(rgb),
};
const lerp = (a, b, t) => a + (b - a) * t,
  sm = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

const CONTEXTO = { antialias: true, alpha: false, powerPreference: 'high-performance' };
/** O primeiro contexto 3D da página espera a placa acordar e trava a linha principal (20 a 80 ms).
 * Um worker faz essa espera antes; o contexto de verdade nasce depois, em uns 3 ms. Se ele falhar, só se perde o adiantamento. */
export const acordarPlaca = () =>
  new Promise((ok) => {
    setTimeout(ok, 500);
    try {
      const url = URL.createObjectURL(
        new Blob([
          `try{new OffscreenCanvas(1,1).getContext('webgl2',${JSON.stringify(CONTEXTO)})}catch{}postMessage(0)`,
        ]),
      );
      const w = new Worker(url);
      w.onmessage = w.onerror = () => {
        w.terminate();
        URL.revokeObjectURL(url);
        ok();
      };
    } catch {
      ok();
    }
  });
export const contexto = (cv) => {
  const gl = cv.getContext('webgl2', CONTEXTO);
  if (!gl) throw new Error('sem WebGL2');
  semPlaca(gl);
  return gl;
};

export async function mundo(cv, gl = contexto(cv)) {
  const REP = gl.MIRRORED_REPEAT,
    small = Math.min(innerWidth, innerHeight) < 600 ? '-p' : ''; // telas pequenas baixam a arte menor
  const load = (list) =>
    Promise.all(
      list.map(([n, wrap = gl.CLAMP_TO_EDGE]) =>
        imageTexture(gl, `/emaki/${n}${n === 'saveiro' ? '' : small}.webp`, { wrap }),
      ),
    );
  const compila = programs(gl, [
    [VERT, WORLD],
    [TORII_V, TORII_F],
    [QUAD_V, QUAD_F],
    [BIRD_V, BIRD_F],
    [VERT, TOP],
  ]);
  compila.catch(() => {}); // compila enquanto as imagens baixam
  const [A, B, C, margem] = await load([['longe', REP], ['meio', REP], ['perto', REP], ['margem']]);
  let coqueiros,
    saveiro,
    shown = 0;
  /** O mar da Bahia é baixado depois da abertura, com a página parada, ou quando a pessoa se aproxima dele. */
  let indo;
  const bahia = () =>
    (indo ??= load([['coqueiros'], ['saveiro']])
      .then((t) => {
        [coqueiros, saveiro] = t;
      })
      .catch((e) => {
        indo = null;
        throw e;
      }));
  const [pW, pT, pQ, pB, pE] = await compila;
  await pausa();
  const N = noiseTexture(gl),
    full = fullscreen(gl);
  const g = torii(),
    va = gl.createVertexArray();
  gl.bindVertexArray(va);
  [
    [g.P, 3],
    [g.N, 4],
    [g.T, 2],
  ].forEach(([d, n], i) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0);
  });
  const pc = Object.assign(document.createElement('canvas'), { width: 256, height: 288 }),
    px = pc.getContext('2d');
  px.fillStyle = '#000';
  px.fillRect(0, 0, 256, 288);
  await document.fonts.load(`100px ${familia('jp')}`, '絵巻').catch(() => {});
  px.fillStyle = '#fff';
  px.font = `132px ${familia('jp')}`;
  px.textAlign = 'center';
  px.fillText('絵', 128, 132);
  px.fillText('巻', 128, 262);
  const plaque = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, plaque);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pc);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  const count = g.P.length / 3,
    qa = gl.createVertexArray();
  gl.bindVertexArray(qa);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const none = gl.createVertexArray(),
    fb = gl.createFramebuffer(),
    ft = gl.createTexture(),
    fd = gl.createRenderbuffer();
  let W = 0,
    H = 0,
    fw = 1,
    fh = 1;
  const size = (scale) => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5) * scale,
      nw = Math.round(innerWidth * dpr),
      nh = Math.round(cv.clientHeight * dpr);
    if (nw === W && nh === H) return;
    W = cv.width = nw;
    H = cv.height = nh;
    fw = Math.ceil(W / 2);
    fh = Math.ceil(H / 2);
    gl.bindTexture(gl.TEXTURE_2D, ft);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, fd);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, fw, fh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ft, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, fd);
  };
  const bind = (i, t) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
  };
  const quad = (o) => {
    pQ.use({ N: 0, T: 4, ...o });
    gl.bindVertexArray(qa);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let view = null;
  const fila = filaDaPlaca(gl),
    tudo = repintar(cv);
  /** s: { scene, p (progresso), time, mx, my, reveal, ripples, scale } */
  const frame = (s) => {
    size(s.scale);
    const asp = W / H,
      tall = asp < 0.95,
      hero = s.scene === 0,
      T = hero ? night : dusk,
      p = s.p;
    if (!hero && coqueiros) shown = Math.min(1, shown + 0.04);
    let cam, shift, f, sun, L, G;
    const f0 = 1 / Math.tan((33 * Math.PI) / 360);
    if (hero) {
      const go = sm(0, 1, p) * 0.35 + p * p * 0.65;
      f = 1 / Math.tan(((tall ? lerp(52, 54, go) : lerp(33, 46, go)) * Math.PI) / 360);
      const D = lerp(30, -9, go),
        near = sm(0.1, 0.8, p);
      cam = [
        lerp(tall ? 0 : -2.4, 0, near) + s.mx * 0.55,
        lerp(2.25, 2.05, near) + s.my * 0.22 + Math.sin(s.time * 0.5) * 0.03,
        D,
      ];
      const ax = tall ? 0 : 0.45 - (2.4 * f) / asp / 30;
      shift = [lerp(ax, 0, near), lerp(tall ? -0.64 : -0.45, -0.16, near)];
      const k = tall ? 0.62 : 1;
      sun = [
        ((tall ? 0.42 : 0.52) - shift[0]) * (asp / f) * 1 + s.mx * -0.002,
        ((tall ? 0.66 : 0.42) - shift[1]) / f + go * 0.02,
        (tall ? 0.185 : 0.25) / f,
      ];
      sun[0] = lerp(sun[0], 0.1, near);
      sun[1] = lerp(sun[1], 0.27, near);
      const wide = Math.max(1, asp / 1.62);
      L = [
        900,
        (tall ? 940 : 1480) * wide,
        tall ? -60 : 150,
        1,
        420,
        (tall ? 520 : 660) * wide,
        tall ? -60 : 48,
        1,
        150,
        262 * wide,
        6,
        1,
      ];
      G = [
        1,
        tall ? 0.312 : 0.225 / wide,
        0.5,
        0.75 * k,
        1,
        tall ? 0.312 : 0.26 / wide,
        0.4,
        0.8,
        1,
        0.17 / wide,
        0.5,
        0.95,
      ];
    } else {
      f = 1 / Math.tan(((tall ? 46 : 34) * Math.PI) / 360);
      cam = [s.mx * 0.6, 2.5 + s.my * 0.25 + Math.sin(s.time * 0.55) * 0.07, 30];
      shift = [0, tall ? -0.46 : -0.34];
      const set = sm(0, 1, p);
      sun = [
        ((tall ? 0.3 : 0.4) * asp) / f,
        lerp(0.62, tall ? 0.05 : 0.13, set) / f,
        (tall ? 0.27 : 0.42) / f,
      ];
      L = [900, 900, 0, 0, 3000, 5200, 1500, 0, 1100, tall ? 900 : 1500, tall ? 215 : 330, 0.96];
      G = [1, 0.3, 0.5, 0, 1, 0.1, 0.6, 0, 1, 0.042, 1.1, 0.42];
    }
    const V = { cam, shift, asp, f, time: s.time, fogC: T.fogC, sunA: T.sunA, fogAmt: T.fogAmt };
    view = { cam, shift, asp, f, sun };
    bind(0, N);
    bind(1, A);
    bind(2, B);
    bind(3, C);
    bind(6, plaque);
    const boat = {
      T: 4,
      pos: [
        tall ? -2.2 + Math.sin(s.time * 0.05) * 1.6 : 6.4 + Math.sin(s.time * 0.05) * 3.4,
        -1.12,
        -34,
      ],
      size: tall ? [7.6, 7.6] : [9, 9],
      rot: Math.sin(s.time * 0.8) * 0.022,
      sway: 0,
      mirror: 0,
      alpha: shown,
      cut: 0.02,
      dk: rgb('#0b0a0f'),
      lt: rgb('#e9a17c'),
      fogAmt: 0.3,
    };
    boat.pos[1] += Math.sin(s.time * 0.9) * 0.09;
    // 1. reflexos (o portão e o barco de cabeça para baixo)
    bind(5, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, fw, fh);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (hero) {
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      pT.use({ ...V, N: 0, K: 6, flip: -1 });
      gl.bindVertexArray(va);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      gl.disable(gl.DEPTH_TEST);
    } else if (shown) {
      gl.enable(gl.BLEND);
      bind(4, saveiro);
      quad({ ...V, ...boat, flip: -1 });
    }
    // 2. céu, sol, montanhas, névoa e água
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    bind(5, ft);
    const rip = new Float32Array(24);
    s.ripples.slice(-6).forEach((r, i) => rip.set([r.x, r.z, s.time - r.t, r.k], i * 4));
    pW.use({ ...V, ...T, N: 0, A: 1, B: 2, C: 3, F: 5, sun, L, G, drop: s.drop, rip });
    full();
    // 3. o que está perto
    gl.enable(gl.BLEND);
    pB.use({
      ...V,
      dk: rgb('#0c0c11'),
      scale: hero ? 1.05 : 1.3,
      flock: hero
        ? [tall ? -2 : 12, tall ? 27 : 15.5, -40, 1.3]
        : [tall ? -4 : -14, tall ? 11 : 13, -44, 1.1],
    });
    gl.bindVertexArray(none);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, hero ? 7 : 5);
    if (hero) {
      if (cam[2] > -1.2) {
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        pT.use({ ...V, N: 0, K: 6, flip: 1 });
        gl.bindVertexArray(va);
        gl.drawArrays(gl.TRIANGLES, 0, count);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
      }
      if (cam[2] > 15.5) {
        bind(4, margem);
        quad({
          ...V,
          flip: 1,
          rot: 0,
          cut: -9,
          pos: [
            tall ? 2.1 : -2.4 + (0.55 + (2.4 * f0) / asp / 30) * (asp / f0) * 16 - 1.95,
            tall ? -2.1 : -1.25,
            14,
          ],
          size: tall ? [5.6, 4] : [6.9, 4.93],
          sway: 0.006,
          mirror: 1,
          alpha: sm(15.5, 18, cam[2]),
          dk: rgb('#07080b'),
          lt: rgb('#3d3b43'),
          fogAmt: 0.55,
        });
      }
    } else if (shown) {
      bind(4, saveiro);
      quad({ ...V, ...boat, flip: 1 });
      bind(4, coqueiros);
      const ph = tall ? 5.6 : 9.6;
      quad({
        ...V,
        flip: 1,
        rot: 0,
        cut: -9,
        pos: [(asp / f) * 16 - ph * (tall ? 0.2 : 0.24), tall ? -1.3 : -1.9, 14],
        size: [ph * 0.917, ph],
        sway: 0.011,
        mirror: 0,
        alpha: shown,
        dk: rgb('#08070b'),
        lt: rgb('#3a2a2c'),
        fogAmt: 0.25,
      });
    }
    // 4. a tinta por cima de tudo
    pE.use({
      N: 0,
      asp,
      reveal: s.reveal,
      from: [((sun[0] * f) / asp + shift[0]) * 0.5 + 0.5, (sun[1] * f + shift[1]) * 0.5 + 0.5],
      paper: PAPER,
    });
    full();
    fila.marca();
    tudo();
  };
  /** Ponto da água sob o cursor (0..1 da tela), ou null se o cursor está no céu. */
  const water = (x, y) => {
    if (!view) return null;
    const { cam, shift, asp, f } = view,
      dy = ((1 - y) * 2 - 1 - shift[1]) / f;
    if (dy > -0.02) return null;
    const t = cam[1] / -dy;
    return { x: cam[0] + (((x * 2 - 1 - shift[0]) * asp) / f) * t, z: cam[2] - t };
  };
  /** Desenha as duas cenas às escondidas, em pouca resolução, e mede a placa. Devolve a escala em que ela deve dar conta de 60 quadros. */
  const aquecer = async () => {
    const s = { time: 8, mx: 0, my: 0, p: 0, reveal: 0.5, drop: 1, ripples: [], scale: 0.5 };
    const espera = async () => {
      const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0),
        t = performance.now();
      gl.flush();
      while (performance.now() - t < 400 && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED)
        await pausa(1);
      return performance.now() - t;
    };
    // desconta a espera de um quadro vazio: sobra o tempo da placa, e não o atraso do processador
    const melhor = async (f) => {
      let m = 1e3;
      for (let i = 0; i < 4; i++) {
        f(i);
        m = Math.min(m, await espera());
      }
      return m;
    };
    const medir = async () => {
      const vazio = await melhor(() => {
          gl.clearColor(0, 0, 0, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }),
        ms = Math.max(0, (await melhor((i) => frame({ ...s, scene: 0, time: 8 + i }))) - vazio);
      return ms;
    };
    // em aba escondida o navegador atrasa os relógios e a medida mente: espera a pessoa olhar e confirma antes de desistir
    const vista = async () => {
      if (!document.hidden) return;
      while (document.hidden)
        await new Promise((r) => document.addEventListener('visibilitychange', r, { once: true }));
      await pausa(500);
    };
    await vista();
    for (const scene of [1, 0]) {
      frame({ ...s, scene });
      await espera();
    }
    let ms = 1e3;
    for (let i = 0; i < 6 && ms > 45; i++) {
      await vista();
      if (i) await pausa(400);
      let saiu = false;
      const nota = () => (saiu = true);
      document.addEventListener('visibilitychange', nota);
      const m = await medir();
      document.removeEventListener('visibilitychange', nota);
      if (saiu || document.hidden) continue;
      ms = Math.min(ms, m);
      if (i > 1) break;
    }
    if (ms > 45) throw new Error('placa de vídeo lenta demais'); // nem em meia resolução passaria de ~20 quadros: melhor a imagem parada
    return ms * 4 > 20 ? Math.max(0.5, Math.sqrt(20 / (ms * 4))) : 1; // em resolução cheia são 4 vezes mais pontos
  };
  return {
    frame,
    water,
    bahia,
    aquecer,
    livre: fila.livre,
    get chegando() {
      return !!coqueiros && shown < 1;
    },
  };
}
