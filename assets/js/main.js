(() => {
  const root = document.documentElement;
  const themeButton = document.querySelector('.theme-toggle');
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('#primary-nav');
  const themeColor = document.querySelector('meta[name="theme-color"]');

  const setTheme = (theme, save = true) => {
    root.dataset.theme = theme;
    if (themeButton) {
      const nextTheme = theme === 'dark' ? 'claro' : 'oscuro';
      themeButton.setAttribute('aria-label', `Cambiar a tema ${nextTheme}`);
      themeButton.setAttribute('aria-pressed', String(theme === 'light'));
    }
    if (themeColor) themeColor.setAttribute('content', theme === 'dark' ? '#10110f' : '#f4f4ef');
    if (save) {
      try { window.localStorage.setItem('arrigui-theme', theme); } catch { /* El tema sigue funcionando sin almacenamiento local. */ }
    }
  };

  try {
    const savedTheme = window.localStorage.getItem('arrigui-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') setTheme(savedTheme, false);
  } catch { /* El sitio conserva el tema oscuro predeterminado. */ }

  themeButton?.addEventListener('click', () => {
    setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  });

  const closeMenu = () => {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir menú');
    navigation.classList.remove('is-open');
  };

  menuButton?.addEventListener('click', () => {
    const opening = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(opening));
    menuButton.setAttribute('aria-label', opening ? 'Cerrar menú' : 'Abrir menú');
    navigation?.classList.toggle('is-open', opening);
  });

  navigation?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      const wasOpen = menuButton?.getAttribute('aria-expanded') === 'true';
      closeMenu();
      if (wasOpen) menuButton.focus();
    }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 700) closeMenu();
  }, { passive: true });
})();
