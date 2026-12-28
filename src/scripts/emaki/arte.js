/** Começa a baixar a arte da abertura enquanto o motor carrega: menor em tela pequena, nada com movimento reduzido. */
export function arteDaAbertura() {
  if (!document.documentElement.classList.contains('anim')) return;
  const p = Math.min(innerWidth, innerHeight) < 600 ? '-p' : '';
  for (const n of ['longe', 'meio', 'perto', 'margem']) {
    const link = Object.assign(document.createElement('link'), {
      rel: 'preload',
      as: 'fetch',
      crossOrigin: 'anonymous',
      fetchPriority: 'low',
      href: `/emaki/${n}${p}.webp`,
    });
    document.head.append(link);
  }
}
