# Protótipos

Abra com `npm run prototype` (http://localhost:4322/emaki-3/). Os protótipos anteriores (Memorial e o primeiro Emaki) foram removidos; estão no histórico do git, até o commit `e75263c`.

## Emaki em movimento (`emaki-2/`) e mundo pintado (`emaki-3/`)
`emaki-2/` testa a travessia do portão e a pintura em cinco etapas em SVG. `emaki-3/` refaz as mesmas cenas como um mundo pintado em WebGL2 puro, sem biblioteca: você atravessa o torii e termina no mar da Bahia. Sem JS, sem WebGL ou com movimento reduzido, ficam imagens paradas das mesmas cenas.

- Página: edite `pagina.html`, `estilo.css` e `figuras.mjs`, depois `node prototype/emaki-3/gerar.mjs`.
- Versão para vaga CLT: `pagina-clt.html` e `clt.css` geram `clt.html` (mesmo mundo, texto para recrutador). Abra http://localhost:4322/emaki-3/clt.html.
- Mundo: `mundo.js` (cenas), `torii.js` (portão 3D), `pintura.js` (as cinco etapas), `rolo.js` (rolagem).
- Arte: `node prototype/emaki-3/arte/assar.mjs <pasta>` pinta os PNG e `python prototype/emaki-3/arte/exportar.py <pasta>` gera os WebP (copie também `pintura.json` para `img/`). As imagens de reserva saem de `arte/quadro.html`.
