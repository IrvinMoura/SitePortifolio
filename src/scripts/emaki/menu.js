/** Menu do celular. Fica fora do motor para responder desde o começo, mesmo com a arte ainda baixando. */
const menu = document.querySelector('.menu');
const openMenu = (v) => menu.setAttribute('aria-expanded', v);
menu.addEventListener('click', () => openMenu(menu.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    openMenu(false);
    menu.focus();
  }
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.menu')) openMenu(false);
});
