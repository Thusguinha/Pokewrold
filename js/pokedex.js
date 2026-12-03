
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const root = document.querySelector('[data-pokedex]');
  if (!root) return;

  const { api, ui, url } = window.PokeWorld;
  const PAGE_SIZE = 24;
  const $ = (selector) => root.querySelector(selector);

  const els = {
    form: $('#pokedex-filtros'),
    busca: $('#busca'),
    limparBusca: $('#limpar-busca'),
    tipo: $('#filtro-tipo'),
    geracao: $('#filtro-geracao'),
    regiao: $('#filtro-regiao'),
    ordem: $('#filtro-ordem'),
    toggle: $('#filtros-toggle'),
    toggleCount: $('#filtros-toggle .count'),
    avancados: $('#filtros-avancados'),
    chips: $('#filtros-ativos'),
    limpar: $('#limpar-filtros'),
    contagem: $('#pokedex-contagem'),
    estado: $('#pokedex-estado'),
    grid: $('#pokedex-grid'),
    maisWrap: $('#carregar-mais-wrap'),
    mais: $('#carregar-mais'),
    progresso: $('#pokedex-progresso'),
    barra: $('#pokedex-barra'),
    aleatorio: $('#pokemon-aleatorio'),
  };

  let lista = [];
  let resultado = [];
  let exibidos = 0;
  let token = 0;

  const tipos = Object.entries(api.TYPES).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));
  els.tipo.insertAdjacentHTML('beforeend', tipos.map(([valor, nome]) => `<option value="${valor}">${nome}</option>`).join(''));
  els.geracao.insertAdjacentHTML('beforeend', api.GENERATIONS.map((g) => `<option value="${g.id}">Geração ${g.romano} (${g.ano})</option>`).join(''));
  els.regiao.insertAdjacentHTML('beforeend', api.REGIONS.map((r) => `<option value="${r.slug}">${r.nome}</option>`).join(''));

  const params = new URLSearchParams(window.location.search);
  const setSelect = (select, value) => {
    if (value && [...select.options].some((o) => o.value === value)) select.value = value;
  };
  els.busca.value = params.get('busca') || '';
  setSelect(els.tipo, params.get('tipo'));
  setSelect(els.geracao, params.get('geracao'));
  setSelect(els.regiao, params.get('regiao'));
  setSelect(els.ordem, params.get('ordem'));
  if (els.tipo.value || els.geracao.value || els.regiao.value || params.get('ordem')) abrirAvancados(true);

  function lerFiltros() {
    return {
      busca: els.busca.value.trim(),
      tipo: els.tipo.value,
      geracao: els.geracao.value,
      regiao: els.regiao.value,
      ordem: els.ordem.value || 'numero-asc',
    };
  }

  function sincronizarURL(f) {
    const p = new URLSearchParams();
    if (f.busca) p.set('busca', f.busca);
    if (f.tipo) p.set('tipo', f.tipo);
    if (f.geracao) p.set('geracao', f.geracao);
    if (f.regiao) p.set('regiao', f.regiao);
    if (f.ordem !== 'numero-asc') p.set('ordem', f.ordem);
    const qs = p.toString();
    history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }

  function renderChips(f) {
    const chips = [];
    if (f.busca) chips.push({ key: 'busca', label: `Busca: “${f.busca}”` });
    if (f.tipo) chips.push({ key: 'tipo', label: `Tipo: ${api.TYPES[f.tipo]}` });
    if (f.geracao) chips.push({ key: 'geracao', label: `Geração ${api.generation(f.geracao).romano}` });
    if (f.regiao) chips.push({ key: 'regiao', label: `Região: ${api.region(f.regiao).nome}` });

    els.chips.innerHTML = chips
      .map((c) => `<span class="chip">${ui.esc(c.label)}<button type="button" class="chip__remove" data-remove="${c.key}" aria-label="Remover filtro ${ui.esc(c.label)}">${ui.icon('x')}</button></span>`)
      .join('');
    els.limpar.hidden = chips.length === 0;

    const avancados = [f.tipo, f.geracao, f.regiao].filter(Boolean).length;
    els.toggleCount.textContent = avancados ? `(${avancados} ativo${avancados > 1 ? 's' : ''})` : '';
  }

  function criarFiltroBusca(texto) {
    if (!texto) return () => true;
    const semPrefixo = texto.replace(/^(#|n[º°o]\.?\s*)/i, '').trim();
    if (/^\d+$/.test(semPrefixo)) {
      const numero = String(parseInt(semPrefixo, 10));
      return (p) => String(p.id).startsWith(numero);
    }
    const q = api.normalize(texto);
    return (p) => p.search.includes(q);
  }

  const ORDENACOES = {
    'numero-asc': (a, b) => a.id - b.id,
    'numero-desc': (a, b) => b.id - a.id,
    'nome-asc': (a, b) => a.name.localeCompare(b.name, 'pt-BR'),
    'nome-desc': (a, b) => b.name.localeCompare(a.name, 'pt-BR'),
  };

  async function aplicar() {
    const meu = ++token;
    const f = lerFiltros();
    sincronizarURL(f);
    renderChips(f);
    els.limparBusca.hidden = !f.busca;

    let idsDoTipo = null;
    if (f.tipo) {
      ocupado(true);
      try {
        idsDoTipo = new Set((await api.getTypeInfo(f.tipo)).ids);
      } catch (error) {
        if (meu !== token) return;
        ocupado(false);
        ui.toast({ type: 'error', message: `Não foi possível aplicar o filtro de tipo. ${error.message}` });
        els.tipo.value = '';
        aplicar();
        return;
      }
      if (meu !== token) return;
    }

    const busca = criarFiltroBusca(f.busca);
    const ger = f.geracao ? api.generation(f.geracao) : null;
    const reg = f.regiao ? api.region(f.regiao) : null;

    resultado = lista.filter((p) =>
      (!idsDoTipo || idsDoTipo.has(p.id)) &&
      (!ger || (p.id >= ger.inicio && p.id <= ger.fim)) &&
      (!reg || (p.id >= reg.inicio && p.id <= reg.fim)) &&
      busca(p));
    resultado.sort(ORDENACOES[f.ordem] || ORDENACOES['numero-asc']);

    ocupado(false);
    els.grid.innerHTML = '';
    els.estado.innerHTML = '';
    exibidos = 0;

    if (!resultado.length) mostrarVazio(f);
    else renderMais();
    atualizarContagem();
  }

  function ocupado(sim) {
    root.setAttribute('aria-busy', String(sim));
    if (sim) els.contagem.textContent = 'Aplicando filtros…';
  }

  function atualizarContagem() {
    const total = resultado.length;
    els.contagem.innerHTML = total
      ? `<strong>${total.toLocaleString('pt-BR')}</strong> Pokémon ${total === 1 ? 'encontrado' : 'encontrados'}`
      : 'Nenhum Pokémon encontrado';
  }

  function renderMais() {
    const fatia = resultado.slice(exibidos, exibidos + PAGE_SIZE);
    els.grid.insertAdjacentHTML('beforeend', fatia.map((p) => `<li>${ui.card(api.peek(p.id) || p)}</li>`).join(''));
    const novos = [...els.grid.children].slice(exibidos);
    exibidos += fatia.length;
    ui.hydrateCards(novos);
    atualizarProgresso();
    return novos;
  }

  function atualizarProgresso() {
    const total = resultado.length;
    els.maisWrap.hidden = total === 0;
    const pct = total ? Math.round((exibidos / total) * 100) : 0;
    els.barra.style.setProperty('--value', `${pct}%`);
    els.progresso.textContent = exibidos >= total
      ? `Você viu todos os ${total.toLocaleString('pt-BR')} Pokémon desta busca.`
      : `Mostrando ${exibidos.toLocaleString('pt-BR')} de ${total.toLocaleString('pt-BR')} Pokémon`;
    els.mais.hidden = exibidos >= total;
  }

  function mostrarVazio(f) {
    els.maisWrap.hidden = true;
    const termo = f.busca ? ` para “${ui.esc(f.busca)}”` : '';
    els.estado.innerHTML = ui.stateHTML({
      kind: 'empty',
      title: 'Nenhum Pokémon encontrado',
      text: `Não encontramos resultados${termo} com os filtros selecionados. Confira a ortografia, tente o número da Pokédex ou remova alguns filtros.`,
      actionsHTML: '<button type="button" class="btn btn--primary" data-acao="limpar">Limpar busca e filtros</button>',
    });
  }

  function mostrarErro(error) {
    els.grid.innerHTML = '';
    els.maisWrap.hidden = true;
    els.contagem.textContent = 'Não foi possível carregar a Pokédex';
    els.estado.innerHTML = ui.stateHTML({
      kind: 'error',
      title: 'A Pokédex não pôde ser carregada',
      text: `${ui.esc(error.message)} Os dados vêm da PokéAPI, um serviço externo que pode estar temporariamente indisponível.`,
      actionsHTML: `<button type="button" class="btn btn--primary" data-acao="tentar">${ui.icon('refresh')} Tentar novamente</button>
                    <a class="btn btn--ghost" href="${url.home()}">Voltar ao início</a>`,
    });
  }

  async function iniciar() {
    root.setAttribute('aria-busy', 'true');
    els.estado.innerHTML = '';
    els.contagem.textContent = 'Carregando a Pokédex…';
    els.grid.innerHTML = ui.skeletonCards(8);
    try {
      lista = await api.getList();
      await aplicar();
    } catch (error) {
      mostrarErro(error);
    } finally {
      root.removeAttribute('aria-busy');
    }
  }

  function abrirAvancados(abrir) {
    els.toggle.setAttribute('aria-expanded', String(abrir));
    els.avancados.classList.toggle('is-open', abrir);
  }

  const aplicarComAtraso = ui.debounce(aplicar, 300);

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    aplicar();
  });
  els.busca.addEventListener('input', () => {
    els.limparBusca.hidden = !els.busca.value;
    aplicarComAtraso();
  });
  els.limparBusca.addEventListener('click', () => {
    els.busca.value = '';
    els.busca.focus();
    aplicar();
  });
  [els.tipo, els.geracao, els.regiao, els.ordem].forEach((select) => select.addEventListener('change', aplicar));

  els.toggle.addEventListener('click', () => abrirAvancados(els.toggle.getAttribute('aria-expanded') !== 'true'));

  function limparTudo() {
    els.busca.value = '';
    els.tipo.value = '';
    els.geracao.value = '';
    els.regiao.value = '';
    els.ordem.value = 'numero-asc';
    aplicar();
    els.busca.focus();
    ui.announce('Busca e filtros removidos. Mostrando todos os Pokémon.');
  }
  els.limpar.addEventListener('click', limparTudo);

  els.chips.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;
    const campo = { busca: els.busca, tipo: els.tipo, geracao: els.geracao, regiao: els.regiao }[button.dataset.remove];
    campo.value = '';
    aplicar();
    campo.focus();
  });

  els.estado.addEventListener('click', (event) => {
    const acao = event.target.closest('[data-acao]');
    if (!acao) return;
    if (acao.dataset.acao === 'limpar') limparTudo();
    if (acao.dataset.acao === 'tentar') iniciar();
  });

  els.mais.addEventListener('click', (event) => {
    const novos = renderMais();
    ui.announce(`${novos.length} Pokémon carregados. ${els.progresso.textContent}.`);

    if (event.detail === 0 && novos[0]) {
      const link = novos[0].querySelector('.poke-card__link');
      if (link) link.focus();
    }
  });

  els.aleatorio.addEventListener('click', () => {
    const fonte = resultado.length ? resultado : lista;
    const id = fonte.length ? fonte[Math.floor(Math.random() * fonte.length)].id : Math.ceil(Math.random() * api.MAX_ID);
    window.location.href = url.pokemon(id);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
    event.preventDefault();
    els.busca.focus();
    els.busca.select();
  });

  iniciar();
});
