// A pintura das cinco etapas: seis camadas de tinta reveladas ao vivo, com a frente molhada escurecendo no papel.
import {
  VERT,
  NOISE,
  programs,
  filaDaPlaca,
  noiseTexture,
  imageTexture,
  fullscreen,
  repintar,
  semPlaca,
} from './gl.js';
const FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; ${NOISE} uniform sampler2D T; uniform float s[7],time,alive;
float tile(int i,vec2 u){ u=clamp(u,vec2(.002),vec2(.998)); return texture(T,vec2((float(i%4)+u.x)/4.,1.-(float(i/4)+u.y)/2.)).r; }
// t0: hora em que a tinta chega a este ponto (0..1). Devolve cobertura e brilho da borda molhada.
vec2 wet(float t0,float p){ float t=p*1.32-.12-t0; return vec2(smoothstep(0.,.07,t),smoothstep(-.01,.03,t)*smoothstep(.26,.04,t)*(1.-smoothstep(.9,1.,p))); }
void main(){ vec2 u=vec2(uv.x,1.-uv.y); vec2 g=u*vec2(800,1000); float n=fb(u*vec2(4.,5.)),n2=fb(u*vec2(13.,16.)+3.);
  float fib=n1(vec2(g.x*.022+n1(g*.012)*7.,g.y*.62))*.5+n1(vec2(g.x*.7,g.y*.03+5.))*.5; vec3 pap=vec3(.918,.878,.796)*(1.-.05*fib-.05*n)-.045*smoothstep(.35,.78,length(u-.5)); pap-=.10*smoothstep(.985,1.,n1(g*vec2(.09,.13)+31.))*vec3(.5,.7,1.);
  vec3 c=pap; float j=(n1(g*.35)-.5)*.0022; vec2 q=u+vec2(j,-j);
  vec2 a=wet(u.x*.62+n*.42-.1+n2*.1,s[1]); float d=tile(1,q)*a.x*(1.+.55*a.y); c=mix(c,vec3(.30,.32,.37),clamp(d*1.1,0.,.9)); c*=1.-a.y*.05;
  a=wet((1.-u.x)*.60+n*.44-.08+n2*.1,s[2]); d=tile(2,q)*a.x*(1.+.5*a.y); c=mix(c,vec3(.16,.165,.195),clamp(d*1.2,0.,.95)); c*=1.-a.y*.05;
  float sun=length((u-vec2(.70,.236))*vec2(.8,1.))/.13; float ts=u.y<.42?sun*.42+n2*.4:.32+(u.y-.53)*1.5+n2*.25; a=wet(ts,s[4]); d=tile(4,q)*a.x; vec3 shu=mix(vec3(.80,.235,.15),vec3(.66,.15,.10),smoothstep(.3,.75,n*.6+n2*.5)); c=mix(c,shu*(1.-.25*a.y),clamp(d,0.,1.)*(.9+.1*fib));
  a=wet((1.-u.y)*.9+n*.4-.1+n2*.12-.1*u.x,s[3]); d=tile(3,q)*a.x*(1.+.4*a.y); c=mix(c,vec3(.085,.08,.095),clamp(d*1.15,0.,.97)); c*=1.-a.y*.05;
  float k=tile(0,q),w=tile(6,q); float done=smoothstep(w-.004,w+.012,s[0]*1.03); k*=mix(done,1.,step(.999,s[0])); k*=.62+.5*n1(g*.8); c=mix(c,vec3(.17,.16,.17),clamp(k,0.,1.)*mix(.92,.42,max(s[2],s[3])));
  vec2 b=u; b+=u.y<.4?vec2(sin(time*.35)*.012,sin(time*.8)*.004)*alive:u.x>.5?vec2(sin(time*.22)*.02,sin(time*1.1)*.0014)*alive:vec2(sin(time*.9+u.x*30.)*.012*(1.-u.y)*4.*alive,0.);
  a=wet((u.y<.4?.1:u.x>.5?.35:.5)+(u.x)*.2+n2*.25,s[5]); d=tile(5,b)*a.x; c=mix(c,vec3(.075,.07,.085),clamp(d,0.,.96));
  float m=smoothstep(.42,.8,fb(vec2(u.x*2.2-time*.03,u.y*5.)))*smoothstep(.36,.56,u.y)*smoothstep(.86,.62,u.y)*alive*s[5]; c=mix(c,pap,m*.42);
  c+=(n1(gl_FragCoord.xy*.9)-.5)*.03; o=vec4(c,1); }`;
export async function pintura(cv) {
  const gl = cv.getContext('webgl2', {
    antialias: false,
    alpha: false,
  });
  if (!gl) throw new Error('sem WebGL2');
  semPlaca(gl);
  const [[p], t, strokes] = await Promise.all([
    programs(gl, [[VERT, FRAG]]),
    imageTexture(gl, '/emaki/pintura.webp', { pre: false }),
    fetch('/emaki/pintura.json').then((r) => r.json()),
  ]);
  const n = noiseTexture(gl),
    full = fullscreen(gl),
    fila = filaDaPlaca(gl),
    tudo = repintar(cv);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, n);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return {
    /** Devolve false se a placa ainda está ocupada: o quadro fica para depois. */
    frame(s, time, alive) {
      if (!fila.livre()) return false;
      const d = Math.min(devicePixelRatio || 1, 2),
        w = Math.round(cv.clientWidth * d),
        h = Math.round(cv.clientHeight * d);
      if (!w) return true;
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
        gl.viewport(0, 0, w, h);
      }
      p.use({ N: 0, T: 1, s, time, alive });
      full();
      fila.marca();
      tudo();
      return true;
    },
    /** Onde está a ponta do pincel (0..1 da folha) durante o esboço. */
    tip(k) {
      const x = Math.min(0.9999, k),
        i = strokes.findIndex((q) => x < q[1]),
        q = strokes[i < 0 ? strokes.length - 1 : i],
        pts = q.slice(2),
        t = Math.min(1, Math.max(0, (x - q[0]) / (q[1] - q[0]))) * (pts.length - 1),
        a = pts[Math.floor(t)],
        b = pts[Math.ceil(t)],
        f = t % 1;
      return { x: (a[0] + (b[0] - a[0]) * f) / 800, y: (a[1] + (b[1] - a[1]) * f) / 1000 };
    },
  };
}
