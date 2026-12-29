// Monta index.html a partir de pagina.html, com as figuras e fontes embutidas. Uso: node prototype/emaki-3/gerar.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { noren, shishi, soroban, fude, maskTitulo } from './figuras.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url)), read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const faces = read('fonts/faces.txt').replaceAll('/_astro/fonts/', 'fonts/').replace(/font-family:"?([^";]+?)-[0-9a-f]{16}"?/g, 'font-family:"$1"');
// a arte da abertura começa a baixar junto com a página (menor em tela pequena; nada com movimento reduzido)
const telas = [['', '(min-width:600px) and (min-height:600px)'], ['-p', '(max-width:599.98px)'], ['-p', '(min-width:600px) and (max-height:599.98px)']];
const arte = () => ['longe', 'meio', 'perto', 'margem'].flatMap((n) => telas.map(([p, m]) => `<link rel="preload" as="fetch" crossorigin fetchpriority="low" href="img/${n}${p}.webp" media="(prefers-reduced-motion:no-preference) and ${m}">`)).join('\n');
const parts = { faces, css: read('estilo.css').replace('MASK_TITULO', maskTitulo()), arte: arte(), noren: noren(), shishi: shishi(), soroban: soroban(), fude: fude() };
// index.html fala com clientes; clt.html é a versão para vagas, com o mesmo mundo e outro texto
for (const [origem, saida, extra] of [['pagina.html', 'index.html', ''], ['pagina-clt.html', 'clt.html', 'clt.css']]) {
  const todas = { ...parts, css: parts.css + (extra && read(extra)) };
  const html = read(origem).replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in todas)) throw new Error('parte desconhecida: ' + k); return todas[k]; });
  fs.writeFileSync(path.join(dir, saida), html);
  console.log(saida, Math.round(html.length / 1024) + ' KB');
}
