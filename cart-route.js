(() => {
  const header = document.querySelector('.site-header');
  const menu = header.querySelector('.site-menu');
  header.classList.add('menu-ready');
  const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true')));
  header.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('click', event => { if (!header.contains(event.target)) closeMenu(); });
  document.addEventListener('focusin', event => { if (!header.contains(event.target)) closeMenu(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
  matchMedia('(max-width: 1090px)').addEventListener('change', closeMenu);
  const map = document.getElementById('cart-map');
  const links = Array.from(map.querySelectorAll('[data-cart-stop]'));
  const scenes = Array.from(map.querySelectorAll('.cart-scene'));
  const book = map.querySelector('.cart-scenebook');
  const atNarrowWidth = matchMedia('(max-width: 780px)');
  const activeFromUrl = () => scenes.find(scene => '#' + scene.id === location.hash);
  const activate = scene => {
    for (const article of scenes) article.hidden = article !== scene;
    for (const link of links) {
      if (link.hash === '#' + scene.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };
  const scrollToScene = () => book.scrollIntoView({block:'start',behavior:'instant'});
  const showRoute = () => {
    const selected = activeFromUrl();
    if (selected) {
      activate(selected);
      if (atNarrowWidth.matches) scrollToScene();
      else map.scrollIntoView({block:'start',behavior:'instant'});
    } else if (location.hash === '#cart-map') {
      activate(scenes[0]);
    }
  };
  activate(activeFromUrl() || scenes[0]);
  if (activeFromUrl()) requestAnimationFrame(showRoute);
  window.addEventListener('hashchange', showRoute);
  map.addEventListener('click', event => {
    const link = event.target.closest('a[data-cart-stop]');
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const scene = scenes.find(article => '#' + article.id === link.hash);
    if (!scene) return;
    event.preventDefault();
    activate(scene);
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    if (atNarrowWidth.matches && link.classList.contains('cart-pin')) scrollToScene();
    scene.querySelector('h3').focus({preventScroll: true});
  });
})();
