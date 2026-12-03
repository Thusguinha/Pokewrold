
(function () {
  'use strict';

  const PW = (window.PokeWorld = window.PokeWorld || {});
  const KEY = 'pokeworld:acessibilidade';
  const STEPS = [0.875, 1, 1.125, 1.25, 1.375, 1.5];
  const DEFAULTS = {
    tema: 'sistema',
    escala: 1,
    contraste: false,
    movimento: false,
    links: false,
    fonteLegivel: false,
  };

  const root = document.documentElement;
  const systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const listeners = new Set();

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      const merged = Object.assign({}, DEFAULTS, saved);
      if (!STEPS.includes(Number(merged.escala))) merged.escala = 1;
      return merged;
    } catch (e) {
      return Object.assign({}, DEFAULTS);
    }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {  }
  }

  let state = load();

  function effectiveTheme() {
    if (state.tema === 'claro') return 'light';
    if (state.tema === 'escuro') return 'dark';
    return systemDark && systemDark.matches ? 'dark' : 'light';
  }

  function apply() {
    root.dataset.theme = effectiveTheme();
    root.style.setProperty('--font-scale', String(state.escala));
    root.dataset.contrast = state.contraste ? 'high' : 'normal';
    root.dataset.motion = state.movimento ? 'reduce' : 'normal';
    root.classList.toggle('a11y-links', !!state.links);
    root.classList.toggle('a11y-legible', !!state.fonteLegivel);

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', root.dataset.theme === 'dark' ? '#8e1b1b' : '#d42a2a');
  }

  apply();

  function emit() {
    const snapshot = api.get();
    listeners.forEach((fn) => fn(snapshot));
    syncUI();
  }

  function set(patch) {
    state = Object.assign({}, state, patch);
    save();
    apply();
    emit();
  }

  function announce(message) {
    if (PW.ui && PW.ui.announce) PW.ui.announce(message);
  }

  function stepFont(direction) {
    const current = STEPS.indexOf(Number(state.escala));
    const nextIndex = Math.min(STEPS.length - 1, Math.max(0, current + direction));
    if (nextIndex === current) {
      announce(direction > 0 ? 'O texto já está no tamanho máximo.' : 'O texto já está no tamanho mínimo.');
      return;
    }
    set({ escala: STEPS[nextIndex] });
    announce(`Tamanho do texto: ${Math.round(STEPS[nextIndex] * 100)}%`);
  }

  const api = {
    STEPS,
    get() { return Object.assign({}, state, { temaEfetivo: effectiveTheme() }); },
    set,
    increaseFont() { stepFont(1); },
    decreaseFont() { stepFont(-1); },
    resetFont() { set({ escala: 1 }); announce('Tamanho do texto padrão: 100%'); },
    toggleTheme() {
      const isDark = effectiveTheme() === 'dark';
      set({ tema: isDark ? 'claro' : 'escuro' });
      announce(isDark ? 'Modo claro ativado' : 'Modo escuro ativado');
    },
    reset() {
      state = Object.assign({}, DEFAULTS);
      save();
      apply();
      emit();
      announce('Configurações de acessibilidade restauradas para o padrão.');
      if (PW.ui && PW.ui.toast) PW.ui.toast({ type: 'info', message: 'Preferências de acessibilidade restauradas.' });
    },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
  PW.a11y = api;

  if (systemDark) {
    const onSystemChange = () => { if (state.tema === 'sistema') { apply(); emit(); } };
    if (systemDark.addEventListener) systemDark.addEventListener('change', onSystemChange);
    else if (systemDark.addListener) systemDark.addListener(onSystemChange);
  }

  window.addEventListener('storage', (event) => {
    if (event.key === KEY) { state = load(); apply(); emit(); }
  });

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-a11y]');
    if (!button) return;
    if (button.getAttribute('aria-disabled') === 'true') {
      stepFont(button.dataset.a11y === 'font-inc' ? 1 : -1);
      return;
    }
    const actions = {
      'font-inc': api.increaseFont,
      'font-dec': api.decreaseFont,
      'font-reset': api.resetFont,
      'theme-toggle': api.toggleTheme,
      'reset-all': api.reset,
    };
    const action = actions[button.dataset.a11y];
    if (action) action();
  });

  function syncUI() {
    const isDark = effectiveTheme() === 'dark';
    const index = STEPS.indexOf(Number(state.escala));
    const percent = `${Math.round(state.escala * 100)}%`;

    document.querySelectorAll('[data-a11y="theme-toggle"]').forEach((b) => b.setAttribute('aria-pressed', String(isDark)));
    document.querySelectorAll('[data-a11y="font-dec"]').forEach((b) => b.setAttribute('aria-disabled', String(index <= 0)));
    document.querySelectorAll('[data-a11y="font-inc"]').forEach((b) => b.setAttribute('aria-disabled', String(index >= STEPS.length - 1)));
    document.querySelectorAll('[data-a11y-output="escala"]').forEach((o) => { o.textContent = percent; });

    const form = document.querySelector('[data-a11y-form]');
    if (!form) return;
    form.querySelectorAll('input[name="tema"]').forEach((r) => { r.checked = r.value === state.tema; });
    const range = form.querySelector('input[name="escala"]');
    if (range) {
      range.value = String(index);
      range.setAttribute('aria-valuetext', percent);
    }
    ['contraste', 'movimento', 'links', 'fonteLegivel'].forEach((name) => {
      const input = form.querySelector(`input[name="${name}"]`);
      if (input) input.checked = !!state[name];
    });
  }

  function bindSettingsForm() {
    const form = document.querySelector('[data-a11y-form]');
    if (!form) return;
    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('change', (event) => {
      const input = event.target;
      if (input.name === 'tema') {
        set({ tema: input.value });
        const labels = { claro: 'Tema claro', escuro: 'Tema escuro', sistema: 'Tema automático, conforme o sistema' };
        announce(`${labels[input.value]} selecionado.`);
      } else if (input.name === 'escala') {
        set({ escala: STEPS[Number(input.value)] || 1 });
      } else if (input.type === 'checkbox' && input.name in DEFAULTS) {
        set({ [input.name]: input.checked });
        const label = form.querySelector(`label[for="${input.id}"]`);
        announce(`${label ? label.textContent.trim() : input.name}: ${input.checked ? 'ativado' : 'desativado'}.`);
      }
    });

    form.addEventListener('input', (event) => {
      if (event.target.name === 'escala') set({ escala: STEPS[Number(event.target.value)] || 1 });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindSettingsForm();
    syncUI();
  });
})();
