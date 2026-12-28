// Ferramentas mínimas de WebGL2, sem biblioteca.
export const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0,1); }`;
// Ruído barato: uma textura pequena de valores aleatórios, gerada na hora (0 KB de download).
export const NOISE = `
uniform sampler2D N;
float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture(N,(i+f+.5)/256.).x; }
float fb(vec2 p){ return n1(p)*.52+n1(p*2.03+17.)*.27+n1(p*4.1+5.)*.14+n1(p*8.3+9.)*.07; }`;
export const pausa = (ms = 0) => new Promise((r) => setTimeout(r, ms));
/** Compila todos os programas ao mesmo tempo, fora da linha principal, e só pergunta o resultado quando está pronto. Perguntar antes congela a página. */
export async function programs(gl, list) {
  const ext = gl.getExtension('KHR_parallel_shader_compile');
  const ps = list.map(([vs, fs]) => {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const h = gl.createShader(t);
      gl.shaderSource(h, s);
      gl.compileShader(h);
      gl.attachShader(p, h);
    }
    gl.bindAttribLocation(p, 0, 'p');
    gl.bindAttribLocation(p, 1, 'n');
    gl.bindAttribLocation(p, 2, 't');
    gl.linkProgram(p);
    return p;
  });
  gl.flush();
  const done = [];
  for (const p of ps) {
    await pausa();
    while (ext && !gl.isContextLost() && !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR))
      await pausa(12);
    done.push(ready(gl, p));
  }
  return done;
}
function ready(gl, p) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error(
      gl.getProgramInfoLog(p) +
        [...gl.getAttachedShaders(p)].map((h) => gl.getShaderInfoLog(h)).join('\n'),
    );
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const a = gl.getActiveUniform(p, i),
      k = a.name.replace('[0]', '');
    u[k] = [gl.getUniformLocation(p, a.name), a.type];
  }
  return {
    use(v) {
      gl.useProgram(p);
      this.set(v);
    },
    set(v) {
      for (const k in v) {
        if (!u[k]) continue;
        const [l, t] = u[k],
          x = v[k];
        if (t === gl.FLOAT) typeof x === 'number' ? gl.uniform1f(l, x) : gl.uniform1fv(l, x);
        else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, x);
        else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, x);
        else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, x);
        else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, x);
        else gl.uniform1i(l, x);
      }
    },
  };
}
export function noiseTexture(gl) {
  const d = new Uint8Array(65536);
  let s = 7;
  for (let i = 0; i < d.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    d[i] = s >>> 24;
  }
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, d);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return t;
}
/** Limita quantos quadros esperam na placa. Sem isso, uma placa ocupada acumula cenas velhas e as despeja de uma vez, em fatias. */
export function filaDaPlaca(gl, max = 3) {
  const q = [];
  return {
    livre() {
      while (
        q.length &&
        (gl.isContextLost() ||
          performance.now() - q[0].t > 500 ||
          gl.getSyncParameter(q[0].f, gl.SYNC_STATUS) === gl.SIGNALED)
      )
        gl.deleteSync(q.shift().f);
      return q.length < max;
    },
    marca() {
      q.push({ f: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t: performance.now() });
      gl.flush();
    },
  };
}
/** Sem aceleração por hardware, o navegador só repinta a faixa que julga ter mudado e deixa pedaços velhos da cena na tela, em fatias.
 * Uma troca invisível de opacidade a cada quadro o obriga a repintar o canvas inteiro. (transform não resolve: foi medido.) */
export const repintar = (cv) => {
  let v = false;
  return () => {
    cv.style.opacity = (v = !v) ? 0.9999 : 0.9998;
  };
};
let fila = Promise.resolve(); // uma textura por vez vai para a placa, cada uma na sua tarefa
export async function imageTexture(gl, src, { wrap = gl.CLAMP_TO_EDGE, pre = true } = {}) {
  const r = await fetch(src);
  if (!r.ok) throw new Error(`${src}: ${r.status}`);
  // a partir do arquivo, o navegador decodifica fora da linha principal
  const bmp = await createImageBitmap(await r.blob(), {
    imageOrientation: 'flipY',
    premultiplyAlpha: pre ? 'premultiply' : 'none',
  });
  await (fila = fila.then(() => pausa()));
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
  gl.generateMipmap(gl.TEXTURE_2D);
  bmp.close();
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
export const fullscreen = (gl) => {
  const v = gl.createVertexArray(),
    b = gl.createBuffer();
  gl.bindVertexArray(v);
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return () => {
    gl.bindVertexArray(v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
};

/** As fontes têm nome gerado no build do Astro: o canvas lê o nome real da variável CSS. */
export const familia = (k) =>
  getComputedStyle(document.documentElement).getPropertyValue(`--font-${k}`).trim();

/** Sem placa nenhuma (SwiftShader, llvmpipe) a cena passa mal de 20 quadros por segundo: melhor a imagem parada.
 * O emulador do Windows (Basic Render Driver) dá conta e continua animado. */
export const semPlaca = (gl) => {
  const x = gl.getExtension('WEBGL_debug_renderer_info');
  const nome = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '';
  if (/swiftshader|llvmpipe/i.test(nome)) throw new Error(`sem placa de vídeo (${nome})`);
};
