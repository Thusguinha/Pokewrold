
(function () {
  'use strict';

  const PW = (window.PokeWorld = window.PokeWorld || {});
  const api = PW.api;
  const ROOT = document.body.dataset.root || '';
  const PAGE = document.body.dataset.page || '';

  PW.root = ROOT;
  PW.page = PAGE;

  PW.url = {
    home: () => `${ROOT}index.html`,
    page: (name) => `${ROOT}pages/${name}.html`,
    pokemon: (id) => `${ROOT}pages/pokemon.html?id=${id}`,
    pokedex: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return `${ROOT}pages/pokedex.html${qs ? `?${qs}` : ''}`;
    },
    asset: (path) => `${ROOT}assets/${path}`,
  };
  const url = PW.url;

  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ESCAPES[c]);

  const debounce = (fn, ms = 250) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  };

  const prefersReducedMotion = () =>
    document.documentElement.dataset.motion === 'reduce' ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const langAttr = (lang) => (lang && lang !== 'pt-BR' ? ` lang="${esc(lang)}"` : '');

  const ICONS = {
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
    heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'arrow-right': '<path d="M5 12h14M12 5l7 7-7 7"/>',
    'arrow-up': '<path d="M12 19V5M5 12l7-7 7 7"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><path d="m22 6-10 7L2 6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    'check-circle': '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    play: '<path d="m6 3 14 9-14 9V3z"/>',
    filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
    trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22"/>',
    refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.74V17h8v-2.26A7 7 0 0 0 12 2z"/>',
    a11y: '<circle cx="12" cy="4.5" r="2"/><path d="M4.5 8.5 12 10l7.5-1.5M12 10v4.5M12 14.5 9 21M12 14.5l3 6.5"/>',
    shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    send: '<path d="m22 2-11 11M22 2l-7 20-4-9-9-4 20-7z"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>',
    chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    branch: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="12" r="3"/><path d="M6 9v6M8.6 7.5l6.8 3M8.6 16.5l6.8-3"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    contrast: '<circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 0 20z" fill="currentColor"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    wind: '<path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/>',
    type: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',

    mega: '<circle cx="12" cy="12" r="10"/><path d="M7.5 6.5c5 2.5 4 8.5 9 11M16.5 6.5c-5 2.5-4 8.5-9 11M8.6 9.5h6.8M8.6 14.5h6.8"/>',
  };

  function icon(name, extraClass = '') {
    return `<svg class="icon ${extraClass}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
  }

  const LOGO = `<svg class="brand__logo" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <circle cx="32" cy="32" r="29" fill="#fff" stroke="#1a1d24" stroke-width="4"/>
      <path d="M3 32a29 29 0 0 1 58 0z" fill="#d42a2a"/>
      <path d="M32 4.5c-8 7.5-9 18.5-9 27.5M32 4.5c8 7.5 9 18.5 9 27.5M8.5 18h47" fill="none" stroke="#ffcb05" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M29.5 36c-2 6 -2 13 2.5 22.5M34.5 36c2 6 2 13-2.5 22.5M9 45h46" fill="none" stroke="#2a64b0" stroke-width="2" stroke-linecap="round" opacity=".55"/>
      <circle cx="32" cy="32" r="29" fill="none" stroke="#1a1d24" stroke-width="4"/>
      <path d="M3 32h58" stroke="#1a1d24" stroke-width="4"/>
      <circle cx="32" cy="32" r="9" fill="#fff" stroke="#1a1d24" stroke-width="4"/>
      <circle cx="32" cy="32" r="3.5" fill="#2a64b0"/>
    </svg>`;

  const SESSION_KEY = 'pokeworld:sessao';
  const auth = {
    getSession() {
      try {
        for (const storage of [localStorage, sessionStorage]) {
          const session = JSON.parse(storage.getItem(SESSION_KEY));
          if (session && session.email) return session;
        }
      } catch (e) {  }
      return null;
    },
    setSession(user, remember) {
      const session = { email: user.email, nome: user.nome || '', desde: user.criadoEm || Date.now(), entrouEm: Date.now() };
      try {
        (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
        (remember ? sessionStorage : localStorage).removeItem(SESSION_KEY);
      } catch (e) {  }
      renderAccount();
      return session;
    },
    logout() {
      try {
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);
      } catch (e) {  }
      renderAccount();
    },
    displayName(session) {
      if (!session) return '';
      return session.nome || session.email.split('@')[0];
    },
  };
  PW.auth = auth;

  const NAV = [
    { id: 'inicio', label: 'Início', href: url.home(), icon: 'home' },
    { id: 'pokedex', label: 'Pokédex', href: url.page('pokedex'), icon: 'grid' },
    { id: 'megas', label: 'Mega Evoluções', href: url.page('megas'), icon: 'mega' },
    { id: 'favoritos', label: 'Favoritos', href: url.page('favoritos'), icon: 'heart' },
    { id: 'contato', label: 'Contato', href: url.page('contato'), icon: 'mail' },
    { id: 'acessibilidade', label: 'Acessibilidade', href: url.page('acessibilidade'), icon: 'a11y' },
  ];

  function renderHeader() {
    const slot = document.getElementById('layout-header');
    if (!slot) return;

    const links = NAV.map((item) => {
      const current = item.id === PAGE;
      const active = current || (PAGE === 'pokemon' && item.id === 'pokedex');
      const badge = item.id === 'favoritos' ? '<span class="nav-badge" data-fav-count hidden></span>' : '';
      return `<li><a class="main-nav__link${active ? ' is-active' : ''}" href="${item.href}"${current ? ' aria-current="page"' : ''}>${icon(item.icon)}<span>${item.label}</span>${badge}</a></li>`;
    }).join('');

    slot.outerHTML = `
      <a class="skip-link" href="#conteudo">Pular para o conteúdo principal</a>
      <div class="a11y-bar">
        <div class="container a11y-bar__inner">
          <p class="a11y-bar__label">${icon('a11y')}<span>Acessibilidade</span></p>
          <div class="a11y-bar__controls" role="group" aria-label="Controles rápidos de acessibilidade">
            <button type="button" class="a11y-bar__btn" data-a11y="font-dec" aria-label="Diminuir o tamanho do texto">A−</button>
            <button type="button" class="a11y-bar__btn" data-a11y="font-reset" aria-label="Tamanho do texto padrão">A</button>
            <button type="button" class="a11y-bar__btn" data-a11y="font-inc" aria-label="Aumentar o tamanho do texto">A+</button>
            <button type="button" class="a11y-bar__btn" data-a11y="theme-toggle" aria-pressed="false">${icon('moon', 'theme-icon theme-icon--moon')}${icon('sun', 'theme-icon theme-icon--sun')}<span class="a11y-bar__text">Modo escuro</span></button>
            <a class="a11y-bar__link" href="${url.page('acessibilidade')}">Mais opções</a>
          </div>
        </div>
      </div>
      <header class="site-header">
        <div class="container site-header__inner">
          <a class="brand" href="${url.home()}" aria-label="PokéWorld — página inicial">${LOGO}<span class="brand__text" aria-hidden="true">Poké<span>World</span></span></a>
          <nav class="main-nav" id="menu-principal" aria-label="Menu principal">
            <ul class="main-nav__list">${links}</ul>
          </nav>
          <div class="header-actions">
            <a class="account-link" href="${url.page('login')}" data-account>${icon('user')}<span class="account-link__text">Entrar</span></a>
            <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="menu-principal">
              ${icon('menu', 'nav-toggle__open')}${icon('x', 'nav-toggle__close')}<span class="sr-only">Menu</span>
            </button>
          </div>
        </div>
      </header>`;

    renderAccount();
    updateFavCount();
    bindNav();
  }

  function renderAccount() {
    const link = document.querySelector('[data-account]');
    if (!link) return;
    const session = auth.getSession();
    const text = link.querySelector('.account-link__text');
    if (session) {
      text.textContent = `Olá, ${auth.displayName(session)}`;
      link.setAttribute('aria-label', `Minha conta: ${auth.displayName(session)}`);
    } else {
      text.textContent = 'Entrar';
      link.setAttribute('aria-label', 'Entrar ou criar conta');
    }
    if (PAGE === 'login') link.setAttribute('aria-current', 'page');
  }

  function updateFavCount(bump = false) {
    if (!PW.favoritos) return;
    const total = PW.favoritos.count();
    document.querySelectorAll('[data-fav-count]').forEach((badge) => {
      badge.hidden = total === 0;
      badge.innerHTML = `<span class="sr-only">(</span>${total}<span class="sr-only"> salvos)</span>`;
      if (bump) {
        badge.classList.remove('is-bumping');
        void badge.offsetWidth;
        badge.classList.add('is-bumping');
      }
    });
  }

  function bindNav() {
    const toggle = document.querySelector('.nav-toggle');
    const nav = document.getElementById('menu-principal');
    if (!toggle || !nav) return;

    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    };

    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (nav.classList.contains('is-open') && !event.target.closest('.site-header')) setOpen(false);
    });

    if (window.matchMedia) {
      const desktop = window.matchMedia('(min-width: 1200px)');
      const onChange = (e) => { if (e.matches) setOpen(false); };
      if (desktop.addEventListener) desktop.addEventListener('change', onChange);
    }
  }

  function renderFooter() {
    const slot = document.getElementById('layout-footer');
    if (!slot) return;
    const ext = '<span class="sr-only"> (abre em nova aba)</span>';
    const year = new Date().getFullYear();

    slot.outerHTML = `
      <footer class="site-footer">
        <div class="container site-footer__grid">
          <div class="site-footer__brand">
            <a class="brand" href="${url.home()}" aria-label="PokéWorld — página inicial">${LOGO}<span class="brand__text" aria-hidden="true">Poké<span>World</span></span></a>
            <p>A enciclopédia digital para explorar o universo Pokémon: tipos, habilidades, estatísticas, evoluções e muito mais.</p>
            <p>Dados fornecidos pela <a href="https://pokeapi.co/" target="_blank" rel="noopener noreferrer">PokéAPI${ext}</a>.</p>
          </div>
          <nav aria-label="Navegação do rodapé">
            <h2 class="site-footer__title">Navegação</h2>
            <ul class="site-footer__list">
              ${NAV.map((item) => `<li><a href="${item.href}">${item.label}</a></li>`).join('')}
              <li><a href="${url.page('login')}">Entrar / Criar conta</a></li>
            </ul>
          </nav>
          <nav aria-label="Atalhos da Pokédex">
            <h2 class="site-footer__title">Explorar</h2>
            <ul class="site-footer__list">
              <li><a href="${url.pokedex({ tipo: 'fire' })}">Pokémon de Fogo</a></li>
              <li><a href="${url.pokedex({ tipo: 'water' })}">Pokémon de Água</a></li>
              <li><a href="${url.pokedex({ tipo: 'grass' })}">Pokémon de Planta</a></li>
              <li><a href="${url.pokedex({ tipo: 'dragon' })}">Pokémon Dragão</a></li>
              <li><a href="${url.pokedex({ regiao: 'kanto' })}">Região de Kanto</a></li>
              <li><a href="${url.pokedex({ geracao: 9 })}">Geração IX</a></li>
            </ul>
          </nav>
          <div>
            <h2 class="site-footer__title">Recursos</h2>
            <ul class="site-footer__list">
              <li><a href="https://pokeapi.co/docs/v2" target="_blank" rel="noopener noreferrer">Documentação da PokéAPI ${icon('external')}${ext}</a></li>
              <li><a href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noopener noreferrer">Diretrizes WCAG 2.2 ${icon('external')}${ext}</a></li>
              <li><a href="${url.page('acessibilidade')}">Recursos de acessibilidade</a></li>
              <li><a href="${url.page('contato')}">Reportar um problema</a></li>
            </ul>
          </div>
        </div>
        <div class="container site-footer__bottom">
          <p>© ${year} PokéWorld · Projeto acadêmico — Desenvolvimento de Interfaces.</p>
          <p class="site-footer__legal">Pokémon e nomes relacionados são marcas registradas da Nintendo, Game Freak e The Pokémon Company. Projeto educacional, sem fins lucrativos e sem vínculo oficial.</p>
        </div>
      </footer>
      <button type="button" class="back-to-top" aria-label="Voltar ao topo da página">${icon('arrow-up')}</button>`;

    const backToTop = document.querySelector('.back-to-top');
    const onScroll = () => backToTop.classList.toggle('is-visible', window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      const main = document.getElementById('conteudo');
      if (main) main.focus({ preventScroll: true });
    });
  }

  let announcer = null;
  let toastRegion = null;

  function createLiveRegions() {
    announcer = document.createElement('div');
    announcer.className = 'sr-only';
    announcer.setAttribute('aria-live', 'polite');
    announcer.setAttribute('aria-atomic', 'true');
    document.body.append(announcer);

    toastRegion = document.createElement('div');
    toastRegion.className = 'toast-region';
    toastRegion.setAttribute('role', 'status');
    toastRegion.setAttribute('aria-live', 'polite');
    document.body.append(toastRegion);
  }

  function announce(message) {
    if (!announcer) return;
    announcer.textContent = '';
    setTimeout(() => { announcer.textContent = message; }, 60);
  }

  function toast({ message, type = 'info', action = null, duration } = {}) {
    if (!toastRegion) return null;
    const time = duration || (action ? 7000 : 4500);
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    const iconName = type === 'error' ? 'alert' : type === 'success' ? 'check-circle' : 'info';
    el.innerHTML = `${icon(iconName, 'toast__icon')}<p class="toast__msg">${esc(message)}</p>`;

    if (action) {
      const actionEl = document.createElement(action.href ? 'a' : 'button');
      actionEl.className = 'toast__action';
      actionEl.textContent = action.label;
      if (action.href) actionEl.href = action.href;
      else {
        actionEl.type = 'button';
        actionEl.addEventListener('click', () => {
          if (action.onClick) action.onClick();
          close();
        });
      }
      el.append(actionEl);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast__close';
    closeBtn.setAttribute('aria-label', 'Fechar notificação');
    closeBtn.innerHTML = icon('x');
    closeBtn.addEventListener('click', () => close());
    el.append(closeBtn);

    toastRegion.append(el);
    while (toastRegion.children.length > 3) toastRegion.firstElementChild.remove();

    let timer = null;
    const start = () => { timer = setTimeout(close, time); };
    const stop = () => clearTimeout(timer);
    el.addEventListener('mouseenter', stop);
    el.addEventListener('mouseleave', start);
    el.addEventListener('focusin', stop);
    el.addEventListener('focusout', start);
    start();

    function close() {
      stop();
      if (!el.isConnected) return;
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), prefersReducedMotion() ? 0 : 250);
    }
    return { close };
  }

  function flash(options) {
    try { sessionStorage.setItem('pokeworld:flash', JSON.stringify(options)); } catch (e) {  }
  }

  function showFlash() {
    try {
      const options = JSON.parse(sessionStorage.getItem('pokeworld:flash'));
      if (options) {
        sessionStorage.removeItem('pokeworld:flash');
        setTimeout(() => toast(options), 400);
      }
    } catch (e) {  }
  }

  function confirmDialog({ title, message, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false }) {
    return new Promise((resolve) => {
      const dialog = document.createElement('dialog');
      if (typeof dialog.showModal !== 'function') {
        resolve(window.confirm(`${title}\n\n${message}`));
        return;
      }
      const previousFocus = document.activeElement;
      dialog.className = 'modal';
      dialog.setAttribute('aria-labelledby', 'modal-titulo');
      dialog.setAttribute('aria-describedby', 'modal-texto');
      dialog.innerHTML = `
        <form method="dialog" class="modal__body">
          <h2 class="modal__title" id="modal-titulo">${esc(title)}</h2>
          <p class="modal__text" id="modal-texto">${esc(message)}</p>
          <div class="modal__actions">
            <button class="btn btn--ghost" value="cancelar">${esc(cancelLabel)}</button>
            <button class="btn ${danger ? 'btn--danger' : 'btn--primary'}" value="ok">${esc(confirmLabel)}</button>
          </div>
        </form>`;
      document.body.append(dialog);
      dialog.addEventListener('close', () => {
        resolve(dialog.returnValue === 'ok');
        dialog.remove();
        if (previousFocus && previousFocus.focus) previousFocus.focus();
      });

      dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close('cancelar'); });
      dialog.showModal();
      dialog.querySelector('[value="cancelar"]').focus();
    });
  }

  function typeList(types = [], extraClass = '') {
    return `<ul class="type-list ${extraClass}" aria-label="Tipos">${types
      .map((t) => `<li class="type-badge" data-type="${esc(t)}">${esc(api.TYPES[t] || t)}</li>`)
      .join('')}</ul>`;
  }

  function favButton(pokemon, { variant = 'icon' } = {}) {
    const on = PW.favoritos ? PW.favoritos.has(pokemon.id) : false;
    const data = `data-fav="${pokemon.id}" data-name="${esc(pokemon.name)}" data-types="${esc((pokemon.types || []).join(','))}"`;
    if (variant === 'text') {
      return `<button type="button" class="btn btn--primary fav-btn--text${on ? ' is-on' : ''}" ${data}>${icon('heart')}<span class="fav-btn__text">${on ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}</span></button>`;
    }
    return `<button type="button" class="fav-btn" ${data} aria-pressed="${on}" aria-label="Favoritar ${esc(pokemon.name)}" title="Favoritar ${esc(pokemon.name)}">${icon('heart')}</button>`;
  }

  const skeletonSlots = {
    types: '<span class="skeleton skeleton--badge"></span><span class="skeleton skeleton--badge"></span>',
    genus: '<span class="skeleton skeleton--text" style="width:60%"></span>',
    meta: '<span class="skeleton skeleton--text" style="width:75%"></span>',
    desc: '<span class="skeleton skeleton--text"></span><span class="skeleton skeleton--text" style="width:85%"></span>',
  };

  function metaHTML(p) {
    return `<div><dt>Altura</dt><dd>${api.formatHeight(p.height)}</dd></div><div><dt>Peso</dt><dd>${api.formatWeight(p.weight)}</dd></div>`;
  }

  function card(p, { headingLevel = 3 } = {}) {
    const loaded = Array.isArray(p.types) && p.types.length > 0;
    const name = esc(p.name);
    const desc = loaded && p.descriptions && p.descriptions[0];
    const h = `h${headingLevel}`;
    return `
      <article class="poke-card${loaded ? '' : ' is-loading'}" data-id="${p.id}"${loaded ? ` data-type="${p.types[0]}"` : ''}>
        ${favButton(p)}
        <div class="poke-card__media">
          <img class="poke-card__img poke-img" src="${api.art(p.id)}" alt="Arte oficial de ${name}" width="200" height="200" loading="lazy" decoding="async">
        </div>
        <div class="poke-card__body">
          <span class="poke-card__num">${api.formatNumber(p.id)}</span>
          <${h} class="poke-card__name"><a class="poke-card__link" href="${url.pokemon(p.id)}">${name}</a></${h}>
          <div data-slot="types">${loaded ? typeList(p.types) : skeletonSlots.types}</div>
          <p class="poke-card__genus" data-slot="genus"${loaded ? langAttr(p.genusLang) : ''}>${loaded ? esc(p.genus) : skeletonSlots.genus}</p>
          <dl class="poke-card__meta" data-slot="meta">${loaded ? metaHTML(p) : skeletonSlots.meta}</dl>
          <p class="poke-card__desc" data-slot="desc"${desc ? langAttr(desc.lang) : ''}>${loaded ? esc(desc ? desc.text : '') : skeletonSlots.desc}</p>
        </div>
      </article>`;
  }

  function fillCard(cardEl, p) {
    if (!cardEl || !p || !cardEl.isConnected) return;
    cardEl.classList.remove('is-loading', 'has-error');
    cardEl.dataset.type = p.types[0];
    const slot = (name) => cardEl.querySelector(`[data-slot="${name}"]`);
    slot('types').innerHTML = typeList(p.types);
    const genus = slot('genus');
    genus.textContent = p.genus;
    if (p.genusLang && p.genusLang !== 'pt-BR') genus.lang = p.genusLang;
    slot('meta').innerHTML = metaHTML(p);
    const descEl = slot('desc');
    const desc = p.descriptions && p.descriptions[0];
    descEl.textContent = desc ? desc.text : '';
    if (desc && desc.lang !== 'pt-BR') descEl.lang = desc.lang;
    const fav = cardEl.querySelector('[data-fav]');
    if (fav) fav.dataset.types = p.types.join(',');
    if (PW.favoritos) PW.favoritos.updateSnapshot(p);
  }

  function cardError(cardEl) {
    if (!cardEl || !cardEl.isConnected) return;
    cardEl.classList.remove('is-loading');
    cardEl.classList.add('has-error');
    const slot = (name) => cardEl.querySelector(`[data-slot="${name}"]`);
    slot('types').innerHTML = `<p class="card-error">${icon('alert')} Detalhes indisponíveis. <button type="button" class="link-btn" data-retry-card>Tentar novamente</button></p>`;
    slot('genus').textContent = '';
    slot('meta').innerHTML = '';
    slot('desc').textContent = '';
  }

  function loadCard(cardEl) {
    return api.getPokemon(Number(cardEl.dataset.id))
      .then((p) => fillCard(cardEl, p))
      .catch(() => cardError(cardEl));
  }

  function hydrateCards(scope) {
    const scopes = Array.isArray(scope) ? scope : [scope];
    scopes.forEach((el) => {
      if (!el) return;
      const cards = el.matches && el.matches('.poke-card.is-loading') ? [el] : el.querySelectorAll('.poke-card.is-loading');
      cards.forEach(loadCard);
    });
  }

  function skeletonCards(count = 8) {
    const item = `<li aria-hidden="true"><div class="poke-card is-skeleton"><div class="poke-card__media"><span class="skeleton skeleton--circle"></span></div><div class="poke-card__body">
        <span class="skeleton skeleton--text" style="width:35%"></span>
        <span class="skeleton skeleton--text" style="width:70%;height:1.3em"></span>
        <div>${skeletonSlots.types}</div>
        ${skeletonSlots.meta}${skeletonSlots.desc}</div></div></li>`;
    return item.repeat(count);
  }

  function stateHTML({ kind = 'empty', title, text = '', actionsHTML = '', icon: iconName, level = 2 }) {
    const defaultIcon = kind === 'error' ? 'alert' : kind === 'empty' ? 'search' : 'info';
    const h = `h${level}`;
    return `
      <div class="state state--${kind}" tabindex="-1"${kind === 'error' ? ' role="alert"' : ''}>
        <div class="state__icon">${icon(iconName || defaultIcon)}</div>
        <${h} class="state__title">${esc(title)}</${h}>
        ${text ? `<p class="state__text">${text}</p>` : ''}
        ${actionsHTML ? `<div class="state__actions">${actionsHTML}</div>` : ''}
      </div>`;
  }

  function loaderHTML(text = 'Carregando…', inline = false) {
    return `<div class="loader${inline ? ' loader--inline' : ''}" role="status"><span class="pokeball-spinner" aria-hidden="true"></span><p>${esc(text)}</p></div>`;
  }

  const forms = {

    setError(input, message) {
      const field = input.closest('.field');
      const errorEl = field ? field.querySelector('.field__error') : null;
      if (message) {
        input.setAttribute('aria-invalid', 'true');
        input.classList.remove('is-valid');
        if (errorEl) {
          errorEl.innerHTML = `${icon('alert')}<span>${esc(message)}</span>`;
          errorEl.hidden = false;
        }
      } else {
        input.removeAttribute('aria-invalid');
        if (errorEl) {
          errorEl.textContent = '';
          errorEl.hidden = true;
        }
      }
    },

    showSummary(form, errors) {
      const box = form.querySelector('.error-summary');
      if (!box) return;
      if (!errors.length) {
        box.hidden = true;
        box.innerHTML = '';
        return;
      }
      const titleId = `${form.id}-erros-titulo`;
      box.setAttribute('aria-labelledby', titleId);
      box.innerHTML = `
        <h2 class="error-summary__title" id="${titleId}">${icon('alert')} ${errors.length === 1 ? 'Há 1 problema no formulário' : `Há ${errors.length} problemas no formulário`}</h2>
        <ul>${errors.map((e) => `<li><a href="#${e.input.id}" data-focus="${e.input.id}">${esc(e.message)}</a></li>`).join('')}</ul>`;
      box.hidden = false;
      box.focus();
    },

    setLoading(button, loading) {
      if (!button) return;
      button.classList.toggle('is-loading', loading);
      button.setAttribute('aria-disabled', String(loading));
      if (loading) button.setAttribute('aria-busy', 'true');
      else button.removeAttribute('aria-busy');
    },
  };

  function syncFavButtons() {
    document.querySelectorAll('[data-fav]').forEach((button) => {
      const on = PW.favoritos.has(Number(button.dataset.fav));
      if (button.classList.contains('fav-btn--text')) {
        button.classList.toggle('is-on', on);
        const label = button.querySelector('.fav-btn__text');
        if (label) label.textContent = on ? 'Remover dos favoritos' : 'Adicionar aos favoritos';
      } else {
        button.setAttribute('aria-pressed', String(on));
      }
    });
  }

  function bindGlobalEvents() {

    document.addEventListener('click', (event) => {
      const button = event.target.closest('[data-fav]');
      if (!button || !PW.favoritos) return;
      event.preventDefault();
      const pokemon = {
        id: Number(button.dataset.fav),
        name: button.dataset.name,
        types: (button.dataset.types || '').split(',').filter(Boolean),
      };
      if (PW.favoritos.has(pokemon.id)) {
        const removed = PW.favoritos.remove(pokemon.id);
        toast({
          type: 'info',
          message: `${pokemon.name} foi removido dos favoritos.`,
          action: { label: 'Desfazer', onClick: () => PW.favoritos.restore(removed) },
        });
      } else {
        PW.favoritos.add(pokemon);
        button.classList.remove('is-popping');
        void button.offsetWidth;
        button.classList.add('is-popping');
        toast({
          type: 'success',
          message: `${pokemon.name} foi adicionado aos favoritos!`,
          action: PAGE !== 'favoritos' ? { label: 'Ver favoritos', href: url.page('favoritos') } : null,
        });
      }
    });

    document.addEventListener('click', (event) => {
      const retry = event.target.closest('[data-retry-card]');
      if (!retry) return;
      const cardEl = retry.closest('.poke-card');
      cardEl.classList.remove('has-error');
      cardEl.classList.add('is-loading');
      cardEl.querySelector('[data-slot="types"]').innerHTML = skeletonSlots.types;
      loadCard(cardEl).then(() => {
        const link = cardEl.querySelector('.poke-card__link');
        if (link && !cardEl.classList.contains('has-error')) link.focus();
      });
    });

    document.addEventListener('click', (event) => {
      const link = event.target.closest('[data-focus]');
      if (!link) return;
      const input = document.getElementById(link.dataset.focus);
      if (input) {
        event.preventDefault();
        input.focus();
        input.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
    });

    document.addEventListener('error', (event) => {
      const img = event.target;
      if (img.tagName === 'IMG' && img.classList.contains('poke-img') && !img.dataset.fallback) {
        img.dataset.fallback = '1';
        img.src = url.asset('images/placeholder.svg');
        if (img.alt) img.alt += ' (imagem indisponível)';
      }
    }, true);

    if (PW.favoritos) {
      PW.favoritos.onChange(() => {
        syncFavButtons();
        updateFavCount(true);
      });
    }

    window.addEventListener('offline', () => toast({ type: 'error', message: 'Você está sem conexão. Alguns dados podem não carregar.' }));
    window.addEventListener('online', () => toast({ type: 'success', message: 'Conexão restabelecida!' }));
  }

  PW.ui = {
    icon, esc, debounce, langAttr, prefersReducedMotion,
    toast, announce, flash, confirm: confirmDialog,
    typeList, favButton, card, fillCard, hydrateCards, skeletonCards,
    stateHTML, loaderHTML, logo: LOGO,
    refreshAccount: renderAccount,
  };
  PW.forms = forms;

  renderHeader();
  renderFooter();
  createLiveRegions();
  bindGlobalEvents();
  showFlash();
})();
