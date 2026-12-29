// O rolo: traduz a rolagem (sempre nativa) em cena. O texto anda com a página; só o mundo pintado tem inércia.
const root = document.documentElement,
  anim = root.classList.contains('anim'),
  $ = (s, e = document) => e.querySelector(s),
  $$ = (s, e = document) => [...e.querySelectorAll(s)];
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n)),
  part = (x, a, b) => clamp((x - a) / (b - a)),
  ease = (t) => t * t * (3 - 2 * t),
  out = (t) => 1 - (1 - t) ** 3;
const set = (e, k, v) => {
  const s = typeof v === 'number' ? v.toFixed(4) : v;
  if ((e._ ??= {})[k] !== s) e.style.setProperty(k, (e._[k] = s));
};

// ---------- cabeçalho (o menu do celular fica em menu.js, que carrega antes) ----------
const top = $('.top'),
  links = $$('.top li a'),
  secs = links.map((a) => $(a.getAttribute('href')));

const hero = $('.hero'),
  rolo = $('.rolo'),
  end = $('.end'),
  paint = $('.paint'),
  kake = $('.kake'),
  folha = $('.folha'),
  items = $$('.steps li'),
  bars = $$('.bar i'),
  views = $$('[data-view]'),
  about = $('.about'),
  box = $('[data-words]'),
  enso = $('.enso'),
  giro = $('.giro');
let atual = -1;
const header = () => {
  const vh = innerHeight,
    solido = rolo.getBoundingClientRect().top < 60 && end.getBoundingClientRect().top > 40;
  let cur = -1;
  secs.forEach((s, i) => {
    if (s.getBoundingClientRect().top < vh * 0.45) cur = i;
  });
  top.classList.toggle('solid', solido);
  if (cur === atual) return;
  atual = cur;
  links.forEach((a, i) =>
    i === cur ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'),
  );
};
if (!anim) {
  addEventListener('scroll', header, { passive: true });
  header();
} else iniciar();

function iniciar() {
  box.innerHTML = box.textContent
    .trim()
    .split(/\s+/)
    .map((w) => `<span class="w">${w}</span>`)
    .join(' ');
  const words = $$('.w', box),
    t0 = performance.now();
  let world = null,
    art = null,
    artAsked = false,
    paused = false,
    last = t0,
    clock = 0,
    born = 0,
    slow = 0,
    frames = 0,
    drawn = 0,
    scale = 1,
    step = 0,
    stamped = false,
    cena = -1,
    rolou = 0;
  const st = { p: 0, q: 0, s: 0, k: 0, u: 0, mx: 0, my: 0 },
    mouse = { x: 0, y: 0 },
    ripples = [],
    vis = new Set();

  // papel sobre a captura: seis faixas que deslizam (só movimento, nada é repintado)
  const capas = Array.from({ length: 6 }, (_, i) => {
    const c = document.createElement('i');
    c.className = 'capa';
    c.style.setProperty('--i', i);
    $('.shot').append(c);
    return c;
  });

  // títulos pintados quando aparecem
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.add('on');
        e.target.addEventListener(
          'transitionend',
          (v) => v.propertyName.startsWith('mask') && e.target.classList.add('fim'),
        );
      }),
    { rootMargin: '0px 0px -12% 0px' },
  );
  // o contexto 3D nasce logo depois do primeiro quadro e antes de os títulos se pintarem, para não cortar essa animação
  const palco = import('./mundo.js').then(async (m) => {
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
    await m.acordarPlaca();
    return [m, m.contexto($('#tela'))];
  });
  Promise.allSettled([
    document.fonts.load(`80px ${getComputedStyle(root).getPropertyValue('--font-brush')}`),
    palco,
  ]).then(() => $$('.tinta').forEach((t) => io.observe(t)));
  // figuras só se mexem na tela
  const fo = new IntersectionObserver((es) =>
    es.forEach((e) => e.target.classList.toggle('viva', e.isIntersecting)),
  );
  $$('.row').forEach((r) => fo.observe(r));
  // máscaras de pincel: baixadas uma tela antes de serem usadas
  const po = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (e.isIntersecting) {
          po.unobserve(e.target);
          e.target.classList.add('perto');
        }
      }),
    { rootMargin: '120% 0px' },
  );
  [$('#experiencia'), about].forEach((e) => po.observe(e));
  // o que está visível decide o que é desenhado
  const vo = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)));
    wake();
  });
  [hero, end, paint].forEach((e) => vo.observe(e));
  const pintar = () => {
    if (artAsked) return;
    artAsked = true;
    near.disconnect();
    return import('./pintura.js')
      .then((m) => m.pintura($('#obra')))
      .then((a) => {
        art = a;
        art.frame([0, 0, 0, 0, 0, 0, 0], 0, 0);
        root.classList.add('obra-viva');
        wake();
      })
      .catch(() => root.classList.add('sem-obra'));
  };
  const near = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && pintar(), {
    rootMargin: '150% 0px',
  });
  near.observe(paint);

  const live = () =>
    !paused &&
    ((vis.has(hero) && rolo.getBoundingClientRect().top > 0) ||
      vis.has(end) ||
      (vis.has(paint) && st.q > 0.8));
  const measure = () => {
    set(kake, '--hs', $('.seda').offsetHeight + 'px');
  };
  const track = (r) => clamp(-r.top / Math.max(1, r.height - innerHeight));
  // e se nem no mínimo houver uns 14 quadros por segundo, ficam as imagens paradas
  let ritmo = 0;
  const desistir = (ms) => {
    if (ms > 1000 || scale > 0.5 || frames < 12) return false;
    ritmo = ritmo * 0.92 + (ms > 70 ? 0.08 : 0);
    return ritmo > 0.7;
  };
  let subiu = false; // medida inicial pessimista: com folga de sobra, volta uma vez à resolução cheia
  const medir = (lento) => {
    if (++frames > 20) {
      slow = slow * 0.94 + (lento ? 0.06 : 0);
      if (scale < 1 && !subiu && frames > 90 && slow < 0.03) {
        scale = 1;
        subiu = true;
        frames = 0;
        root.dataset.escala = '1.00';
      }
      if (slow > 0.6 && scale > 0.5) {
        scale = Math.max(0.5, scale - 0.17);
        slow = 0;
        frames = 0;
        root.dataset.escala = scale.toFixed(2);
      }
    }
  };
  const calm = matchMedia('(pointer: fine)').matches ? 14 : 30;
  let raf = 0;
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    if (!paused) clock += dt;
    // todas as medidas vêm antes de qualquer escrita: ler depois de escrever obriga o navegador a refazer os estilos no meio do quadro
    const vh = innerHeight,
      hr = hero.getBoundingClientRect(),
      rt = rolo.getBoundingClientRect(),
      er = end.getBoundingClientRect(),
      pr = paint.getBoundingClientRect(),
      br = box.getBoundingClientRect(),
      vr = views.map((v) => v.getBoundingClientRect()),
      w = folha.clientWidth,
      h = folha.clientHeight,
      R = enso.clientWidth * 0.392;
    header();
    let moving = false;
    if (world) born += dt;
    const to = (k, v, r = 7, pressa = 0) => {
      const d = v - st[k];
      r *= 1 + pressa * Math.abs(d);
      if (Math.abs(d) < 0.0004) st[k] = v;
      else {
        st[k] += d * (1 - Math.exp(-dt * r));
        moving = true;
      }
      return st[k];
    };
    to('mx', paused ? st.mx : mouse.x, 2.6);
    to('my', paused ? st.my : mouse.y, 2.6);

    // abertura e travessia
    const onHero = rt.top > 0,
      onEnd = er.top < vh;
    if (cena !== 0 || !onHero) st.p = clamp(st.p, track(hr) - 0.12, track(hr) + 0.12); // voltando de longe, não repete a viagem inteira
    const p = to('p', track(hr), 7, 5);
    set(hero, '--p', p);
    hero.classList.toggle('fora', p > 0.26);
    // capturas, serviços
    for (const [i, v] of views.entries()) {
      const r = vr[i];
      if (r.top > vh * 1.2 || r.bottom < -vh * 0.4) continue;
      v._v ??= 0;
      const goal = part(vh - r.top, vh * 0.1, vh * 0.78),
        d = goal - v._v;
      if (Math.abs(d) > 0.0005) {
        v._v += d * (1 - Math.exp(-dt * 6));
        moving = true;
      } else v._v = goal;
      const t = v._v;
      set(v, '--v', ease(t));
      if (v.classList.contains('shots')) {
        capas.forEach((c, i) => set(c, '--z', out(part(t, i * 0.115, i * 0.115 + 0.4))));
        set(v, '--t', out(part(t, 0.52, 1)));
      }
    }
    // a pintura
    const u = to('u', part(vh - pr.top, vh * 0.45, vh * 1.08), 5);
    set(kake, '--u', ease(u));
    const q = to('q', track(pr), 6);
    const S = [
        part(q, 0.02, 0.27),
        ease(part(q, 0.24, 0.42)),
        ease(part(q, 0.38, 0.56)),
        ease(part(q, 0.5, 0.66)),
        ease(part(q, 0.62, 0.77)),
        ease(part(q, 0.83, 0.97)),
        0,
      ],
      n = Math.min(items.length - 1, Math.floor(track(pr) * items.length));
    bars.forEach((b, i) => set(b, '--f', clamp(q * bars.length - i)));
    if (n !== step) {
      items.forEach((e, i) => {
        e.classList.toggle('on', i === n);
        e.classList.toggle('foi', i < n);
      });
      step = n;
    }
    if (vis.has(paint)) {
      if (art && !art.frame(S, clock, ease(part(q, 0.84, 0.95)))) moving = true;
      let x = 0.5,
        y = 0.5,
        on = 0,
        lean = 0;
      if (art && q > 0.012) {
        if (q < 0.27) {
          const t = art.tip(S[0]);
          x = t.x;
          y = t.y;
          on = part(q, 0.012, 0.03);
          lean = Math.sin(clock * 0) * 2;
        } else if (q < 0.42) {
          const k = S[1];
          x = 0.04 + k * 0.94;
          y = 0.34 + Math.sin(k * 21) * 0.07;
          on = 1;
          lean = -8;
        } else if (q < 0.56) {
          const k = S[2];
          x = 0.97 - k * 0.94;
          y = 0.46 + Math.sin(k * 19) * 0.08;
          on = 1;
          lean = 8;
        } else if (q < 0.66) {
          const k = S[3];
          x = 0.5 + Math.sin(k * 17) * 0.42;
          y = 0.95 - k * 0.6;
          on = 1;
        } else if (q < 0.78) {
          const k = part(q, 0.66, 0.77);
          if (k < 0.45) {
            const a = k * 26;
            x = 0.7 + Math.cos(a) * 0.1 * (k / 0.45);
            y = 0.236 + Math.sin(a) * 0.08 * (k / 0.45);
          } else {
            const j = (k - 0.45) / 0.55;
            x = 0.375 + Math.sin(j * 15) * 0.13;
            y = 0.57 + j * 0.24;
          }
          on = 1 - part(q, 0.755, 0.78);
        }
      }
      st.tx ??= x;
      st.ty ??= y;
      const f = 1 - Math.exp(-dt * (q < 0.27 ? 40 : 14));
      if (Math.abs(x - st.tx) + Math.abs(y - st.ty) > 0.0006) moving = true;
      st.tx += (x - st.tx) * f;
      st.ty += (y - st.ty) * f;
      st.lr = (st.lr ?? 0) + (lean - (st.lr ?? 0)) * 0.08;
      set(folha, '--mx', (st.tx * w).toFixed(1) + 'px');
      set(folha, '--my', (st.ty * h).toFixed(1) + 'px');
      set(folha, '--mo', on);
      set(folha, '--mr', st.lr);
      // o carimbo desce, marca e sobe
      const c = part(q, 0.775, 0.845),
        down = c < 0.5 ? ease(c / 0.5) : 1 - ease((c - 0.5) / 0.5);
      set(folha, '--cy', (1 - down) * 85);
      set(folha, '--co', c > 0 && c < 1 ? Math.min(1, down * 2.4) : 0);
      set(folha, '--selo', c >= 0.5 ? 0.94 : 0);
      if (c >= 0.5 && !stamped) {
        stamped = true;
        kake.classList.add('bate');
        kake.addEventListener('animationend', () => kake.classList.remove('bate'), { once: true });
      } else if (c < 0.4) stamped = false;
    }
    // sobre: as palavras e o ensō andam juntos
    const k = to('k', clamp((vh * 0.95 - br.top) / (vh * 0.3 + br.height * 0.6)), 6);
    if (br.top < vh * 1.3 && br.bottom > -vh * 0.5) {
      words.forEach((w, i) => w.classList.toggle('on', i / words.length < k));
      set(about, '--k', k);
      const a = ((197 + k * 352 - 90) * Math.PI) / 180;
      set(giro, '--gx', (Math.cos(a) * R).toFixed(1) + 'px');
      set(giro, '--gy', (Math.sin(a) * R).toFixed(1) + 'px');
      set(giro, '--gr', Math.sin(a) * 9);
      set(giro, '--go', Math.min(part(k, 0.005, 0.04), 1 - part(k, 0.965, 1)));
    }
    // o mundo
    const s = to('s', clamp((vh - er.top) / er.height), 4, 5);
    // longe das duas cenas, deixa pronta a mais próxima: ela já está certa quando aparecer
    const perto = onHero ? 0 : onEnd ? 1 : er.top - vh < -rt.top ? 1 : 0,
      preparar = !onHero && !onEnd && cena !== perto;
    // parado, o mundo respira a 60 quadros (30 no toque); rolando, acompanha a tela
    const quer =
      world &&
      (preparar || ((onHero || onEnd) && (moving || cena !== perto || now - drawn > calm)));
    if (quer && !world.livre()) {
      moving = true;
      medir(true);
    } // placa ocupada: espera em vez de empilhar cenas
    else if (quer) {
      if (desistir(now - drawn)) {
        semMundo(new Error('máquina lenta demais'));
        raf = requestAnimationFrame(tick);
        return;
      }
      drawn = now;
      cena = perto;
      const intro = clamp(born / 2.3);
      while (ripples.length && clock - ripples[0].t > 4) ripples.shift();
      world.frame({
        scene: perto,
        p: perto ? s : p,
        time: clock + 8,
        mx: st.mx,
        my: st.my,
        reveal: perto ? 1 : out(intro),
        drop: perto ? 1 : 0.25 + 0.75 * out(clamp(born / 1.3)),
        ripples: ripples.map((r) => ({ ...r, t: r.t + 8 })),
        scale,
      });
      if (!root.classList.contains('vivo')) root.classList.add('vivo');
      if ((onHero && intro < 1) || (onEnd && world.chegando)) moving = true;
      // se a máquina não acompanha, desenha em menos pixels antes de perder fluidez
      medir(dt > 0.024);
    }
    pausa.hidden = !(onHero || onEnd || $('.viva') || (vis.has(paint) && q > 0.8));
    if (moving || live()) raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!raf && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  const pausa = $('.pausa');
  pausa.setAttribute('aria-pressed', 'false');
  pausa.addEventListener('click', () => {
    paused = !paused;
    pausa.setAttribute('aria-pressed', paused);
    $('span', pausa).textContent = paused ? 'Retomar animações' : 'Pausar animações';
    root.classList.toggle('parado', paused);
    wake();
  });
  addEventListener(
    'scroll',
    () => {
      rolou = performance.now();
      wake();
    },
    { passive: true },
  );
  addEventListener('resize', () => {
    measure();
    wake();
  });
  document.addEventListener('visibilitychange', wake);
  let lx = 0,
    ly = 0;
  if (matchMedia('(pointer: fine)').matches)
    addEventListener(
      'pointermove',
      (e) => {
        mouse.x = (e.clientX / innerWidth) * 2 - 1;
        mouse.y = 1 - (e.clientY / innerHeight) * 2;
        wake();
        if (
          world &&
          !paused &&
          (vis.has(hero) || vis.has(end)) &&
          Math.hypot(e.clientX - lx, e.clientY - ly) > 70
        ) {
          lx = e.clientX;
          ly = e.clientY;
          const w = world.water(e.clientX / innerWidth, e.clientY / $('#tela').clientHeight);
          if (w && w.z > -60) {
            ripples.push({ ...w, t: clock, k: 0.8 });
            if (ripples.length > 6) ripples.shift();
          }
        }
      },
      { passive: true },
    );
  addEventListener('pointerdown', (e) => {
    if (!world || paused || e.target.closest('a,button')) return;
    const w = world.water(e.clientX / innerWidth, e.clientY / $('#tela').clientHeight);
    if (w) {
      ripples.push({ ...w, t: clock, k: 1.6 });
      wake();
    }
  });
  measure();
  wake();
  document.fonts.ready.then(measure);
  new ResizeObserver(measure).observe($('.seda'));
  const semMundo = (e) => {
    world = null;
    cena = -1;
    root.classList.remove('vivo');
    root.classList.add('sem-gl');
    console.info('Mundo pintado indisponível, ficam as imagens:', e.message);
  };
  const abrir = async ([m, gl]) => {
    const w = await m.mundo($('#tela'), gl);
    scale = await w.aquecer();
    world = w;
    root.dataset.escala = scale.toFixed(2);
    root.classList.remove('sem-gl');
    wake();
    const eo = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          eo.disconnect();
          w.bahia()
            .then(wake)
            .catch(() => {});
        }
      },
      { rootMargin: '200% 0px' },
    );
    eo.observe(end);
    // terminada a abertura, prepara o resto com a página parada: nada pesado sobra para o meio da rolagem
    const calmo = () =>
      new Promise((r) => {
        const v = () =>
          performance.now() - rolou > 700 && born > 2.6 && !document.hidden
            ? r()
            : setTimeout(v, 250);
        v();
      });
    const gesto = new Promise((r) =>
      ['pointermove', 'scroll', 'keydown', 'touchstart'].forEach((k) =>
        addEventListener(k, r, { once: true, passive: true }),
      ),
    ); // só para quem de fato explora a página
    if (!navigator.connection?.saveData) {
      await gesto;
      await calmo();
      await pintar();
      await calmo();
      await w.bahia().catch(() => {});
      await calmo();
      po.disconnect();
      [$('#experiencia'), about].forEach((e) => e.classList.add('perto'));
    }
  };
  palco.then(abrir).catch(semMundo);
  // se o sistema tomar a placa de volta (driver, suspensão), ficam as imagens até ela voltar
  $('#tela').addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    semMundo(new Error('contexto perdido'));
  });
  $('#tela').addEventListener('webglcontextrestored', () => palco.then(abrir).catch(semMundo));
}

export {};
