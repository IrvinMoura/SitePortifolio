# 010 — Home como mundo pintado em WebGL, voltada a recrutadores
**Status:** Aceito · 27/12/2026 · Substitui em parte o [ADR 008](008-direcao-emaki.md) (a home) e o [ADR 009](009-projetos-direto-ao-site.md) (a travessia do portão)

**Contexto:** a home Emaki estava correta, mas sem impacto, e falava só com clientes. O Irvin aprovou o protótipo `emaki-3` e pediu a publicação dele em 27/12/2026. No mesmo dia definiu que a prioridade é uma vaga CLT.

**Decisão:**
- A home vira um mundo pintado em **WebGL2 puro, sem dependência nova**: o visitante atravessa o torii na abertura e termina no mar da Bahia. Código em `src/scripts/emaki/`, arte em `public/emaki/`.
- A rolagem continua nativa. Todo o texto está no HTML; o canvas é só cenário.
- Sem JS, sem WebGL, com movimento reduzido ou em máquina lenta, ficam imagens paradas das mesmas cenas.
- A home tem folha de estilo própria (`src/styles/home.css`). As páginas legais e a 404 seguem com o layout anterior.
- O público principal passa a ser **recrutador e tech lead**; cliente vem depois. A home abre pela experiência, e o texto só afirma o que tem prova em repositório ou currículo.
- Projeto sem site no ar pode apontar para o código (`links.repo`).

**Alternativas:** Three.js ou GSAP (peso e dependência sem necessidade); vídeo pré-renderizado (pesado e sem resposta à rolagem); manter a home anterior.

**Consequências:**
- "3D/WebGL" sai da lista do que está fora do escopo no [PROJECT_BRIEF](../PROJECT_BRIEF.md).
- O desenho precisa ser testado também **sem aceleração por hardware**: nesse modo o navegador só repinta parte da tela, e a cena ficava em fatias (ver `repintar` em `gl.js`).
- Saem da home as interações I-11 a I-13, I-16, I-20, I-21 e I-22; entram I-23 a I-27.
- O motor é JS de navegador em estilo compacto, com duas regras de lint a menos nessa pasta.
