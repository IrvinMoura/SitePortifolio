import { expect, test } from '@playwright/test';
import { ROUTES } from './routes';

test('página inicial tem a abertura e as cenas um a quatro na ordem', async ({ page }) => {
  await page.goto('/');
  const ids = await page
    .locator('main > section[id]')
    .evaluateAll((sections) => sections.map((s) => s.id));
  expect(ids).toEqual(['projetos', 'o-que-faco', 'sobre', 'contato']);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Irvin Marques');
});

const PROJECTS = [
  { title: 'Amélie Saúde', url: 'https://amelie-saude.vercel.app' },
  { title: 'Este site', url: 'https://irvinmarques.vercel.app' },
];

test('os projetos aparecem do mais recente para o mais antigo', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#projetos h3')).toHaveText(PROJECTS.map((p) => p.title));
});

for (const [index, { title, url }] of PROJECTS.entries()) {
  test(`o portão de ${title} leva direto ao site no ar`, async ({ page }) => {
    // O destino é externo: a navegação é interceptada para o teste não depender da rede.
    await page.route(`${url}/**`, (route) =>
      route.fulfill({ contentType: 'text/html', body: '<title>destino</title>' }),
    );
    await page.goto('/');
    const work = page.locator('#projetos a[data-gate]').nth(index);
    await expect(work).toHaveAttribute('href', url);
    await work.click();
    await expect(page).toHaveURL(`${url}/`);
  });
}

test('miniatura do projeto carrega dentro do portão', async ({ page }) => {
  await page.goto('/');
  const img = page.locator('#projetos .torii-view img').first();
  await expect(img).not.toHaveAttribute('loading', 'lazy');
  await img.scrollIntoViewIfNeeded();
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0);
  const box = await img.boundingBox();
  expect(box?.width).toBeGreaterThan(50);
});

test('voltar ao topo aparece só no fim da página e sobe até o cabeçalho', async ({ page }) => {
  await page.goto('/');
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
  const toggle = page.locator('.menu-toggle');
  const nav = page.getByRole('navigation', { name: 'Principal' });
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
  await page.goto('/');
  for (let x = 200; x <= 700; x += 25) await page.mouse.move(x, 400);
  await expect.poll(() => smokePixels(page)).toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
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
  await page.goto('/');
  for (let x = 200; x <= 500; x += 25) await page.mouse.move(x, 400);
  await expect(cursor).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).toBe('none');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (let x = 200; x <= 500; x += 25) await page.mouse.move(x, 400);
  await expect(cursor).toBeHidden();
  expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).not.toBe('none');
});

test('títulos pintados mantêm o texto inteiro', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'O que eu faço', level: 2 })).toBeVisible();
  await expect(page.locator('#h-sobre')).toHaveText('O pintor da obra');
});

test('as etapas de um projeto são uma lista de cinco itens', async ({ page }) => {
  await page.goto('/');
  const strip = page.getByRole('list', { name: 'Como um projeto anda' });
  await expect(strip.getByRole('listitem')).toHaveCount(5);
});

test('as cinco etapas cabem na tela, sem rolagem lateral', async ({ page }) => {
  await page.goto('/');
  const strip = page.getByRole('list', { name: 'Como um projeto anda' });
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await strip.evaluate((el) => el.scrollWidth - el.clientWidth);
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
