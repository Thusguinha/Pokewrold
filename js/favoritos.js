
(function () {
  'use strict';

  const PW = (window.PokeWorld = window.PokeWorld || {});
  const KEY = 'pokeworld:favoritos';
  const listeners = new Set();

  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(value) ? value.filter((f) => f && Number.isInteger(f.id)) : [];
    } catch (e) {
      return [];
    }
  }

  let items = read();

  function write({ silent = false } = {}) {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch (e) {
      if (PW.ui) PW.ui.toast({ type: 'error', message: 'Não foi possível salvar seus favoritos neste navegador (armazenamento indisponível).' });
    }
    if (!silent) emit();
  }

  function emit() {
    const snapshot = items.slice();
    listeners.forEach((fn) => fn(snapshot));
  }

  const favoritos = {
    all: () => items.slice(),
    count: () => items.length,
    has: (id) => items.some((f) => f.id === Number(id)),

    add(pokemon) {
      if (favoritos.has(pokemon.id)) return false;
      items.push({ id: Number(pokemon.id), name: pokemon.name, types: pokemon.types || [], addedAt: Date.now() });
      write();
      return true;
    },

    remove(id) {
      const index = items.findIndex((f) => f.id === Number(id));
      if (index < 0) return null;
      const [removed] = items.splice(index, 1);
      write();
      return removed;
    },

    restore(item) {
      if (!item || favoritos.has(item.id)) return;
      items.push(item);
      write();
    },

    clear() {
      const old = items;
      items = [];
      write();
      return old;
    },

    restoreAll(list) {
      items = Array.isArray(list) ? list.slice() : [];
      write();
    },

    updateSnapshot(pokemon) {
      const fav = items.find((f) => f.id === pokemon.id);
      if (!fav) return;
      const types = pokemon.types || [];
      if (fav.name === pokemon.name && fav.types.join() === types.join()) return;
      fav.name = pokemon.name;
      fav.types = types;
      write({ silent: true });
    },

    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };

  window.addEventListener('storage', (event) => {
    if (event.key === KEY) {
      items = read();
      emit();
    }
  });

  PW.favoritos = favoritos;

  document.addEventListener('DOMContentLoaded', () => {
    const root = document.querySelector('[data-favoritos]');
    if (!root) return;

    const { ui, api, url } = PW;
    const $ = (selector) => root.querySelector(selector);
    const els = {
      toolbar: $('#fav-toolbar'),
      contagem: $('#fav-contagem'),
      busca: $('#fav-busca'),
      ordem: $('#fav-ordem'),
      limpar: $('#fav-limpar'),
      resumo: $('#fav-resumo'),
      estado: $('#fav-estado'),
      grid: $('#fav-grid'),
    };

    function filtrar(list) {
      const termo = els.busca.value.trim();
      const q = api.normalize(termo);
      const numero = termo.replace(/\D/g, '');
      let result = list;
      if (q) {
        result = result.filter((f) => api.normalize(f.name).includes(q) || (numero && String(f.id).startsWith(String(parseInt(numero, 10)))));
      }
      const ordem = els.ordem.value;
      const sorters = {
        recentes: (a, b) => b.addedAt - a.addedAt,
        antigos: (a, b) => a.addedAt - b.addedAt,
        numero: (a, b) => a.id - b.id,
        nome: (a, b) => a.name.localeCompare(b.name, 'pt-BR'),
      };
      return result.slice().sort(sorters[ordem] || sorters.recentes);
    }

    function renderResumo(list) {
      const contagem = {};
      list.forEach((f) => (f.types || []).forEach((t) => { contagem[t] = (contagem[t] || 0) + 1; }));
      const tipos = Object.entries(contagem).sort((a, b) => b[1] - a[1]);
      if (!tipos.length) { els.resumo.hidden = true; return; }
      els.resumo.hidden = false;
      els.resumo.innerHTML = `
        <p>Tipos na sua coleção:</p>
        <ul class="type-list" aria-label="Quantidade de favoritos por tipo">
          ${tipos.map(([t, n]) => `<li class="type-badge" data-type="${t}">${api.TYPES[t] || t} <span class="type-badge__mult">${n}</span></li>`).join('')}
        </ul>`;
    }

    function render() {

      const focusedItem = document.activeElement && document.activeElement.closest ? document.activeElement.closest('#fav-grid > li') : null;
      const focusIndex = focusedItem ? [...els.grid.children].indexOf(focusedItem) : -1;

      const all = favoritos.all();

      if (!all.length) {
        els.toolbar.hidden = true;
        els.resumo.hidden = true;
        els.grid.innerHTML = '';
        els.estado.innerHTML = ui.stateHTML({
          kind: 'empty-fav',
          icon: 'heart',
          title: 'Sua lista de favoritos está vazia',
          text: 'Toque no ícone de coração em qualquer Pokémon para salvá-lo aqui. Seus favoritos ficam guardados neste navegador, mesmo depois de fechá-lo.',
          actionsHTML: `<a class="btn btn--primary" href="${url.page('pokedex')}">${ui.icon('grid')} Explorar a Pokédex</a>
                        <a class="btn btn--ghost" href="${url.home()}">Ver Pokémon em destaque</a>`,
        });
        if (focusIndex >= 0) els.estado.querySelector('.state').focus();
        return;
      }

      els.toolbar.hidden = false;
      els.contagem.innerHTML = `Você tem <strong>${all.length}</strong> Pokémon ${all.length === 1 ? 'favorito' : 'favoritos'}`;
      renderResumo(all);

      const list = filtrar(all);
      if (!list.length) {
        els.grid.innerHTML = '';
        els.estado.innerHTML = ui.stateHTML({
          kind: 'empty',
          title: 'Nenhum favorito corresponde à busca',
          text: `Não encontramos “${ui.esc(els.busca.value.trim())}” entre os seus favoritos.`,
          actionsHTML: '<button type="button" class="btn btn--primary" data-acao="limpar-busca">Limpar busca</button>',
        });
        return;
      }

      els.estado.innerHTML = '';
      els.grid.innerHTML = list.map((f) => `<li>${ui.card(api.peek(f.id) || { id: f.id, name: f.name })}</li>`).join('');
      ui.hydrateCards(els.grid);

      if (focusIndex >= 0) {
        const target = els.grid.children[Math.min(focusIndex, els.grid.children.length - 1)];
        const button = target && target.querySelector('[data-fav]');
        if (button) button.focus();
      }
    }

    els.busca.addEventListener('input', ui.debounce(render, 200));
    els.ordem.addEventListener('change', render);
    els.estado.addEventListener('click', (event) => {
      if (event.target.closest('[data-acao="limpar-busca"]')) {
        els.busca.value = '';
        render();
        els.busca.focus();
      }
    });

    els.limpar.addEventListener('click', async () => {
      const total = favoritos.count();
      const ok = await ui.confirm({
        title: 'Remover todos os favoritos?',
        message: `Os ${total} Pokémon da sua lista serão removidos. Você poderá desfazer logo em seguida.`,
        confirmLabel: 'Remover todos',
        danger: true,
      });
      if (!ok) return;
      const removidos = favoritos.clear();
      ui.toast({
        type: 'info',
        message: `${removidos.length} favoritos removidos.`,
        action: { label: 'Desfazer', onClick: () => favoritos.restoreAll(removidos) },
        duration: 8000,
      });
    });

    favoritos.onChange(render);
    render();
  });
})();
