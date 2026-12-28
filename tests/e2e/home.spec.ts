import { expect, test } from '@playwright/test';
import { ROUTES } from './routes';

test('página inicial tem a abertura e as cinco cenas na ordem', async ({ page }) => {
  await page.goto('/');
  const ids = await page
    .locator('main section[id]')
    .evaluateAll((sections) => sections.map((s) => s.id));
  expect(ids).toEqual(['inicio', 'experiencia', 'projetos', 'percurso', 'sobre', 'contato']);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Irvin Marques');
});

const PROJECTS = [
  { title: 'Amélie Saúde', url: 'https://amelie-saude.vercel.app' },
  { title: 'InMotion', url: 'https://github.com/IrvinMoura/InMotion' },
  { title: 'Classificador CIFAR-10', url: 'https://github.com/IrvinMoura/IA-CIFAR10' },
];

test('os projetos levam direto ao site ou ao código', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#projetos h3, #projetos strong')).toHaveText(
    PROJECTS.map((p) => p.title),
  );
  const urls = await page
    .locator('#projetos a')
    .evaluateAll((links) => links.map((a) => a.getAttribute('href')));
  expect(urls).toEqual(PROJECTS.map((p) => p.url));
});

test('a arte da cena existe em todos os tamanhos', async ({ page, request }) => {
  await page.goto('/');
  const images = await page
    .locator('main img, .fundo img')
    .evaluateAll((els) => els.map((e) => e.getAttribute('src') ?? ''));
  const art = ['longe', 'meio', 'perto', 'margem', 'coqueiros'].flatMap((name) => [
    `/emaki/${name}.webp`,
    `/emaki/${name}-p.webp`,
  ]);
  for (const src of new Set([...images, ...art, '/emaki/saveiro.webp', '/emaki/tinta.webp'])) {
    expect((await request.get(src)).status(), src).toBe(200);
  }
});

test('ou a cena pintada abre, ou ficam as imagens paradas', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/vivo|sem-gl/, { timeout: 20_000 });
  expect(errors).toEqual([]);
});

test('sem WebGL o conteúdo e a imagem da cena aparecem', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/sem-gl/);
  await expect(page.locator('.fundo img')).toBeVisible();
  await expect(page.locator('h1')).toBeVisible();
});

test('se o motor não carregar, o conteúdo continua visível e o menu funciona', async ({ page }) => {
  await page.route(/\/_astro\/rolo\./, (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/anim/);
  await expect(page.locator('#projetos h2')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.menu').click();
  await expect(page.locator('#menu')).toBeVisible();
});

test('com movimento reduzido não há animação nem botão de pausa', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/anim/);
  await expect(page.locator('.pausa')).toBeHidden();
  await expect(page.locator('.steps li').last()).toBeVisible();
});

test('voltar ao topo aparece só no fim da página e sobe até o cabeçalho', async ({ page }) => {
  await page.goto('/privacidade');
  const toTop = page.getByRole('link', { name: 'Voltar ao topo' });
  await expect(toTop).toBeHidden();
  await page.locator('.site-footer').scrollIntoViewIfNeeded();
  await expect(toTop).toBeVisible();
  await toTop.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(toTop).toBeHidden();
});

test('no celular o menu abre pelo botão e fecha ao escolher uma opção ou com Esc', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.goto('/');
  const toggle = page.locator('.menu');
  const nav = page.locator('#menu');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(nav).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await nav.getByRole('link', { name: 'Contato' }).click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(/#contato$/);
  await toggle.click();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
});

test('a home não mostra espaço reservado de foto', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.makimono')).toHaveCount(0);
  await expect(page.getByText('Sua foto aqui')).toHaveCount(0);
});

// Enquanto não há foto real, o pergaminho só existe na página interna de componentes.
test('pergaminho abre sozinho quando entra na tela', async ({ page }) => {
  await page.goto('/interno/componentes');
  const roll = page.locator('.makimono');
  const paper = page.locator('#maki-paper');
  await expect(roll).toHaveAttribute('data-open', 'false');
  await expect.poll(async () => (await paper.boundingBox())?.height ?? 0).toBeLessThan(20);
  await roll.scrollIntoViewIfNeeded();
  await expect(roll).toHaveAttribute('data-open', 'true');
  await expect.poll(async () => (await paper.boundingBox())?.height ?? 0).toBeGreaterThan(200);
});

test('sem JavaScript o pergaminho aparece aberto', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/interno/componentes');
  expect((await page.locator('#maki-paper').boundingBox())?.height ?? 0).toBeGreaterThan(200);
  await context.close();
});

const smokePixels = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-smoke]')!;
    const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    let painted = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i]! > 0) painted++;
    return painted;
  });

test('o mouse solta fumaça no fundo; com movimento reduzido, não', async ({ page, isMobile }) => {
  test.skip(isMobile, 'A fumaça só existe com mouse.');
  await page.goto('/privacidade');
  for (let x = 200; x <= 700; x += 25) await page.mouse.move(x, 400);
  await expect.poll(() => smokePixels(page)).toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/privacidade');
  for (let x = 200; x <= 700; x += 25) await page.mouse.move(x, 400);
  await page.waitForTimeout(200);
  expect(await smokePixels(page)).toBe(0);
});

test('com mouse o cursor vira gota de tinta; com movimento reduzido, fica o do sistema', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'O cursor de tinta só existe com mouse.');
  const cursor = page.locator('[data-ink-cursor] span');
  await page.goto('/privacidade');
  for (let x = 200; x <= 500; x += 25) await page.mouse.move(x, 400);
  await expect(cursor).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).toBe('none');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/privacidade');
  for (let x = 200; x <= 500; x += 25) await page.mouse.move(x, 400);
  await expect(cursor).toBeHidden();
  expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).not.toBe('none');
});

test('títulos pintados mantêm o texto inteiro', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Experiência', level: 2 })).toBeVisible();
  await expect(page.locator('#sobre h2')).toHaveText('O pintor da obra');
});

test('o percurso é uma lista de cinco momentos', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#percurso ol > li')).toHaveCount(5);
});

test('a home cabe na tela em todas as larguras', async ({ page }) => {
  await page.goto('/');
  for (const width of [320, 360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${width}px`).toBeLessThanOrEqual(0);
  }
});

test('a prévia do link tem imagem com endereço absoluto e que existe', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const src = await page.locator('meta[property="og:image"]').getAttribute('content');
  const response = await request.get(new URL(src ?? '').pathname);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('image/jpeg');
});

test('o texto tem fontes reserva para Linux e Android, para a página não pular', async ({
  page,
}) => {
  await page.goto('/');
  const stack = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(stack).toContain('Liberation Sans');
  expect(stack).toContain('fallback: Roboto');
});

test('dados estruturados da pessoa são JSON válido', async ({ page }) => {
  await page.goto('/');
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const data = JSON.parse(raw ?? '');
  expect(data['@type']).toBe('Person');
  expect(data.name).toBe('Irvin Marques');
});

for (const route of ROUTES) {
  test(`${route}: links internos e âncoras levam a algum lugar`, async ({ page, request }) => {
    await page.goto(route);
    const hrefs = await page
      .locator('a[href^="/"], a[href^="#"]')
      .evaluateAll((links) => [...new Set(links.map((a) => (a as HTMLAnchorElement).href))]);
    for (const href of hrefs) {
      const url = new URL(href);
      const response = await request.get(url.pathname);
      expect(response.status(), href).toBe(200);
      if (url.hash) {
        await page.goto(url.pathname);
        const id = decodeURIComponent(url.hash.slice(1));
        await expect(page.locator(`[id="${id}"]`), href).toHaveCount(1);
      }
    }
  });

  test(`${route}: sem espaço antes de pontuação no texto`, async ({ page }) => {
    await page.goto(route);
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/\S [,.;:](?=\s|$)/m);
    // Palavra colada em link ou destaque ("estruturando a<strong>"): espaço engolido no build.
    const html = await page.locator('main').innerHTML();
    expect(html).not.toMatch(/\p{L}<(a|strong|em|code)\b/u);
  });
}
