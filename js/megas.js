
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const root = document.querySelector('[data-megas]');
  if (!root) return;

  const PW = window.PokeWorld;
  const { api, ui, url } = PW;
  const { esc, icon } = ui;
  const $ = (selector) => root.querySelector(selector);

  const els = {
    form: $('#mega-filtros'),
    busca: $('#mega-busca'),
    limparBusca: $('#mega-limpar-busca'),
    tipo: $('#mega-tipo'),
    mudanca: $('#mega-mudanca'),
    origem: $('#mega-origem'),
    ordem: $('#mega-ordem'),
    toggle: $('#mega-filtros-toggle'),
    avancados: $('#mega-avancados'),
    dica: $('#mega-filtros-dica'),
    limpar: $('#mega-limpar'),
    contagem: $('#mega-contagem'),
    progressoWrap: $('#mega-progresso'),
    progressoTexto: $('#mega-progresso-texto'),
    barra: $('#mega-barra'),
    estado: $('#mega-estado'),
    grid: $('#mega-grid'),
  };
  const resumo = (chave) => document.querySelector(`[data-resumo="${chave}"]`);

  const STAT_ORDER = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];
  const ORIGENS = { classica: 'X/Y · ORAS', za: 'Legends: Z-A' };

  let itens = [];
  const cards = new Map();
  let carregado = false;

  const tipos = Object.entries(api.TYPES).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));
  els.tipo.insertAdjacentHTML('beforeend', tipos.map(([v, n]) => `<option value="${v}">${n}</option>`).join(''));

  const params = new URLSearchParams(window.location.search);
  const setSelect = (select, value) => {
    if (value && [...select.options].some((o) => o.value === value)) select.value = value;
  };
  els.busca.value = params.get('busca') || '';
  setSelect(els.tipo, params.get('tipo'));
  setSelect(els.mudanca, params.get('mudanca'));
  setSelect(els.origem, params.get('origem'));
  setSelect(els.ordem, params.get('ordem'));
  if (els.tipo.value || els.mudanca.value || els.origem.value || params.get('ordem')) abrirAvancados(true);

  const statMap = (form) => Object.fromEntries(form.stats.map((s) => [s.key, s.value]));
  const total = (form) => form.stats.reduce((soma, s) => soma + s.value, 0);
  const tipoMudou = (d) => d.base.types.join() !== d.mega.types.join();
  const habilidadeMudou = (d) => d.mega.abilities.length > 0 && d.mega.abilities.some((a) => !d.base.abilities.some((b) => b.slug === a.slug));

  const skeleton = `
    <div class="mega-card__skeleton" aria-hidden="true">
      <span class="skeleton skeleton--text" style="width:70%"></span>
      <span class="skeleton skeleton--text" style="width:55%"></span>
      <span class="skeleton skeleton--text" style="width:85%"></span>
      <span class="skeleton skeleton--text"></span>
      <span class="skeleton skeleton--text"></span>
      <span class="skeleton skeleton--text" style="width:90%"></span>
    </div>
    <p class="sr-only">Carregando comparação…</p>`;

  function cardHTML(item) {
    const nome = esc(item.name);
    const especie = esc(item.speciesName);
    return `
      <li>
        <article class="mega-card is-loading" id="mega-${item.slug}" tabindex="-1" aria-labelledby="titulo-${item.slug}">
          <header class="mega-card__head">
            <div>
              <p class="mega-card__num">${api.formatNumber(item.speciesId)}</p>
              <h3 class="mega-card__title" id="titulo-${item.slug}">${nome}</h3>
            </div>
            <span class="mega-card__origin" title="Jogo em que esta Mega Evolução apareceu">${ORIGENS[item.origem]}</span>
          </header>

          <div class="mega-card__visual">
            <figure class="mega-card__fig mega-card__fig--base">
              <img class="poke-img" data-slot="base-img" src="${api.art(item.speciesId)}" alt="${especie} na forma normal" width="120" height="120" loading="lazy" decoding="async">
              <figcaption>Normal</figcaption>
            </figure>
            <span class="mega-card__arrow" aria-hidden="true">${icon('mega')}${icon('arrow-right')}</span>
            <figure class="mega-card__fig mega-card__fig--mega">
              <img class="poke-img" src="${api.art(item.id)}" alt="${nome}, forma Mega Evoluída" width="200" height="200" loading="lazy" decoding="async">
              <figcaption>Mega${item.variant ? ` ${item.variant}` : ''}</figcaption>
            </figure>
          </div>

          <div class="mega-card__body" data-slot="corpo">${skeleton}</div>

          <footer class="mega-card__foot">
            <a class="btn btn--ghost btn--sm" href="${url.pokemon(item.speciesId)}">Ver ${especie} na Pokédex ${icon('arrow-right')}</a>
          </footer>
        </article>
      </li>`;
  }

  function habilidadesHTML(lista) {
    if (!lista.length) return '<span class="muted">Ainda não registrada na PokéAPI</span>';
    return lista.map((a) => `${esc(a.name)}${a.hidden ? ' <small class="muted">(oculta)</small>' : ''}`).join(', ');
  }

  function corpoHTML(item) {
    const { base, mega } = item.data;
    const sb = statMap(base);
    const sm = statMap(mega);
    const totalBase = total(base);
    const totalMega = total(mega);
    const pct = (v) => Math.min(100, (v / 255) * 100).toFixed(1);

    const diffHTML = (d) => {
      if (d > 0) return `<td class="diff diff--up">+${d}</td>`;
      if (d < 0) return `<td class="diff diff--down">−${Math.abs(d)}</td>`;
      return '<td class="diff diff--same"><span aria-hidden="true">=</span><span class="sr-only">sem mudança</span></td>';
    };

    const linhas = STAT_ORDER.map((key) => {
      const antes = sb[key] || 0;
      const depois = sm[key] || 0;
      const d = depois - antes;
      const menor = Math.min(antes, depois);
      return `
        <tr>
          <th scope="row">${api.STATS[key]}</th>
          <td class="mega-stats__num">${antes}</td>
          <td class="mega-stats__bar">
            <div class="mega-bar" aria-hidden="true">
              <span class="mega-bar__base" style="width:${pct(menor)}%"></span>
              ${d ? `<span class="mega-bar__${d > 0 ? 'boost' : 'loss'}" style="left:${pct(menor)}%;width:${pct(Math.abs(d))}%"></span>` : ''}
            </div>
          </td>
          <td class="mega-stats__num mega-stats__num--mega">${depois}</td>
          ${diffHTML(d)}
        </tr>`;
    }).join('');

    const habilidadesMega = mega.abilities.length
      ? mega.abilities.map((a) => `
          <details class="mega-ability" data-habilidade="${esc(a.slug)}">
            <summary>${esc(a.name)}</summary>
            <p class="mega-ability__text">Carregando descrição…</p>
          </details>`).join('')
      : '<span class="muted">Ainda não registrada na PokéAPI</span>';

    return `
      <dl class="mega-changes">
        <div class="mega-change">
          <dt>Tipos ${tipoMudou(item.data) ? '<span class="change-tag">Mudou</span>' : ''}</dt>
          <dd>
            <span class="sr-only">Forma normal:</span>${ui.typeList(base.types)}
            <span class="mega-change__arrow" aria-hidden="true">${icon('arrow-right')}</span>
            <span class="sr-only">Forma Mega:</span>${ui.typeList(mega.types)}
          </dd>
        </div>
        <div class="mega-change">
          <dt>Habilidade ${habilidadeMudou(item.data) ? '<span class="change-tag">Mudou</span>' : ''}</dt>
          <dd>
            <span class="mega-change__before"><span class="sr-only">Forma normal: </span>${habilidadesHTML(base.abilities)}</span>
            <span class="mega-change__arrow" aria-hidden="true">${icon('arrow-right')}</span>
            <span class="mega-change__after"><span class="sr-only">Forma Mega: </span>${habilidadesMega}</span>
          </dd>
        </div>
        <div class="mega-change">
          <dt>Altura</dt>
          <dd>${api.formatHeight(base.height)} <span class="mega-change__arrow" aria-hidden="true">${icon('arrow-right')}</span><span class="sr-only"> para </span> <strong>${api.formatHeight(mega.height)}</strong></dd>
        </div>
        <div class="mega-change">
          <dt>Peso</dt>
          <dd>${api.formatWeight(base.weight)} <span class="mega-change__arrow" aria-hidden="true">${icon('arrow-right')}</span><span class="sr-only"> para </span> <strong>${api.formatWeight(mega.weight)}</strong></dd>
        </div>
      </dl>

      <table class="mega-stats">
        <caption class="sr-only">Atributos base de ${esc(item.speciesName)} na forma normal e na forma Mega</caption>
        <thead>
          <tr>
            <th scope="col">Atributo</th>
            <th scope="col" class="mega-stats__num">Normal</th>
            <th scope="col"><span class="sr-only">Comparação visual</span></th>
            <th scope="col" class="mega-stats__num">Mega</th>
            <th scope="col" class="diff">Dif.</th>
          </tr>
        </thead>
        <tbody>${linhas}</tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td class="mega-stats__num">${totalBase}</td>
            <td></td>
            <td class="mega-stats__num mega-stats__num--mega">${totalMega}</td>
            ${diffHTML(totalMega - totalBase)}
          </tr>
        </tfoot>
      </table>`;
  }

  function preencher(item) {
    const card = cards.get(item.id);
    if (!card) return;
    card.classList.remove('is-loading', 'has-error');
    card.dataset.type = item.data.mega.types[0];
    card.querySelector('[data-slot="corpo"]').innerHTML = corpoHTML(item);

    if (item.data.base.id !== item.speciesId) {
      card.querySelector('[data-slot="base-img"]').src = api.art(item.data.base.id);
    }
  }

  function erroCard(item) {
    const card = cards.get(item.id);
    if (!card) return;
    card.classList.remove('is-loading');
    card.classList.add('has-error');
    card.querySelector('[data-slot="corpo"]').innerHTML =
      `<p class="card-error">${icon('alert')} Não foi possível carregar a comparação. <button type="button" class="link-btn" data-tentar-mega="${item.id}">Tentar novamente</button></p>`;
  }

  function lerFiltros() {
    return {
      busca: els.busca.value.trim(),
      tipo: els.tipo.value,
      mudanca: els.mudanca.value,
      origem: els.origem.value,
      ordem: els.ordem.value || 'numero',
    };
  }

  function sincronizarURL(f) {
    const p = new URLSearchParams();
    if (f.busca) p.set('busca', f.busca);
    if (f.tipo) p.set('tipo', f.tipo);
    if (f.mudanca) p.set('mudanca', f.mudanca);
    if (f.origem) p.set('origem', f.origem);
    if (f.ordem !== 'numero') p.set('ordem', f.ordem);
    const qs = p.toString();
    history.replaceState(null, '', (qs ? `?${qs}` : window.location.pathname) + window.location.hash);
  }

  function criarBusca(texto) {
    if (!texto) return () => true;
    const semPrefixo = texto.replace(/^(#|n[º°o]\.?\s*)/i, '').trim();
    if (/^\d+$/.test(semPrefixo)) {
      const numero = String(parseInt(semPrefixo, 10));
      return (item) => String(item.speciesId).startsWith(numero);
    }
    const q = api.normalize(texto);
    return (item) => item.search.includes(q);
  }

  const ORDENACOES = {
    numero: (a, b) => a.speciesId - b.speciesId || a.id - b.id,
    nome: (a, b) => a.name.localeCompare(b.name, 'pt-BR'),
    total: (a, b) => (b.data ? total(b.data.mega) : -1) - (a.data ? total(a.data.mega) : -1) || a.speciesId - b.speciesId,
    ganho: (a, b) => (b.data ? total(b.data.mega) - total(b.data.base) : -999) - (a.data ? total(a.data.mega) - total(a.data.base) : -999) || a.speciesId - b.speciesId,
  };

  function aplicar() {
    const f = lerFiltros();
    sincronizarURL(f);
    els.limparBusca.hidden = !f.busca;
    const ativos = [f.busca, f.tipo, f.mudanca, f.origem].filter(Boolean).length;
    els.limpar.hidden = ativos === 0 && f.ordem === 'numero';
    const avancados = [f.tipo, f.mudanca, f.origem].filter(Boolean).length;
    els.toggle.querySelector('.count').textContent = avancados ? `(${avancados} ativo${avancados > 1 ? 's' : ''})` : '';

    const busca = criarBusca(f.busca);
    const visiveis = new Set(itens.filter((item) => {
      if (!busca(item)) return false;
      if (f.origem && item.origem !== f.origem) return false;
      if (!carregado) return true;
      if (f.tipo && !(item.data && item.data.mega.types.includes(f.tipo))) return false;
      if (f.mudanca && !(item.data && tipoMudou(item.data) === (f.mudanca === 'muda'))) return false;
      return true;
    }));

    const ordenados = itens.slice().sort(ORDENACOES[f.ordem] || ORDENACOES.numero);
    const desejado = ordenados.map((item) => {
      const li = cards.get(item.id).parentElement;
      li.hidden = !visiveis.has(item);
      return li;
    });
    const atual = els.grid.children;
    if (desejado.some((li, i) => li !== atual[i])) desejado.forEach((li) => els.grid.append(li));

    const n = visiveis.size;
    els.contagem.innerHTML = n
      ? `<strong>${n}</strong> ${n === 1 ? 'Mega Evolução' : 'Mega Evoluções'}${n < itens.length ? ` de ${itens.length}` : ''}`
      : 'Nenhuma Mega Evolução encontrada';

    els.estado.innerHTML = n ? '' : ui.stateHTML({
      kind: 'empty',
      title: 'Nenhuma Mega Evolução encontrada',
      text: `Não encontramos Mega Evoluções${f.busca ? ` para “${esc(f.busca)}”` : ''} com os filtros escolhidos. Tente outro nome ou remova alguns filtros.`,
      actionsHTML: '<button type="button" class="btn btn--primary" data-acao="limpar">Limpar busca e filtros</button>',
    });
  }

  function abrirAvancados(abrir) {
    els.toggle.setAttribute('aria-expanded', String(abrir));
    els.avancados.classList.toggle('is-open', abrir);
  }

  function habilitarFiltros(sim) {
    els.tipo.disabled = !sim;
    els.mudanca.disabled = !sim;
    els.ordem.querySelectorAll('[data-precisa-dados]').forEach((o) => { o.disabled = !sim; });
    els.dica.hidden = sim;
  }

  function atualizarResumo() {
    resumo('total').textContent = itens.length;
    resumo('especies').textContent = new Set(itens.map((i) => i.speciesId)).size;
    const comDados = itens.filter((i) => i.data);
    if (!carregado || !comDados.length) return;
    resumo('tipo').textContent = comDados.filter((i) => tipoMudou(i.data)).length;
    const maior = Math.max(...comDados.map((i) => total(i.data.mega)));
    const lideres = comDados.filter((i) => total(i.data.mega) === maior).map((i) => i.name);
    resumo('maior').innerHTML = `${maior} <small>${esc(lideres[0])}${lideres.length > 1 ? ` e mais ${lideres.length - 1}` : ''}</small>`;
  }

  function progresso(feitos) {
    const pct = itens.length ? Math.round((feitos / itens.length) * 100) : 0;
    els.barra.style.setProperty('--value', `${pct}%`);
    els.progressoTexto.textContent = `Carregando comparações: ${feitos} de ${itens.length}`;
  }

  async function carregarComparacoes() {
    let feitos = 0;
    let falhas = 0;
    els.progressoWrap.hidden = false;
    progresso(0);
    await Promise.all(itens.map((item) => api.getMega(item)
      .then((data) => { item.data = data; preencher(item); })
      .catch(() => { falhas++; erroCard(item); })
      .finally(() => { feitos++; progresso(feitos); })));

    carregado = true;
    els.progressoWrap.hidden = true;
    root.removeAttribute('aria-busy');
    habilitarFiltros(true);
    aplicar();
    atualizarResumo();
    reposicionarAncora();
    ui.announce(falhas
      ? `${itens.length - falhas} comparações carregadas; ${falhas} falharam e podem ser carregadas novamente.`
      : `Todas as ${itens.length} Mega Evoluções foram carregadas. Filtros de tipo e atributos liberados.`);
  }

  async function iniciar() {
    root.setAttribute('aria-busy', 'true');
    habilitarFiltros(false);
    els.estado.innerHTML = '';
    els.contagem.textContent = 'Carregando Mega Evoluções…';
    els.grid.innerHTML = '';
    els.estado.innerHTML = ui.loaderHTML('Buscando as Mega Evoluções na PokéAPI…');
    try {
      itens = await api.getMegaList();
    } catch (error) {
      root.removeAttribute('aria-busy');
      els.contagem.textContent = 'Não foi possível carregar as Mega Evoluções';
      els.estado.innerHTML = ui.stateHTML({
        kind: 'error',
        title: 'As Mega Evoluções não puderam ser carregadas',
        text: `${esc(error.message)} Os dados vêm da PokéAPI, um serviço externo que pode estar temporariamente indisponível.`,
        actionsHTML: `<button type="button" class="btn btn--primary" data-acao="tentar">${icon('refresh')} Tentar novamente</button>`,
      });
      return;
    }

    els.estado.innerHTML = '';
    els.grid.innerHTML = itens.map(cardHTML).join('');
    els.grid.querySelectorAll('.mega-card').forEach((card, i) => cards.set(itens[i].id, card));
    atualizarResumo();
    aplicar();
    irParaAncora();
    carregarComparacoes();
  }

  function irParaAncora() {
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (!hash.startsWith('mega-')) return;
    const card = document.getElementById(hash);
    if (!card) return;
    card.parentElement.hidden = false;
    card.classList.add('is-highlighted');
    card.focus({ preventScroll: true });

    card.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function reposicionarAncora() {
    const card = document.activeElement;
    if (card && card.classList && card.classList.contains('is-highlighted')) {
      card.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  const aplicarComAtraso = ui.debounce(aplicar, 250);

  els.form.addEventListener('submit', (event) => { event.preventDefault(); aplicar(); });
  els.busca.addEventListener('input', aplicarComAtraso);
  els.limparBusca.addEventListener('click', () => { els.busca.value = ''; els.busca.focus(); aplicar(); });
  [els.tipo, els.mudanca, els.origem, els.ordem].forEach((s) => s.addEventListener('change', aplicar));
  els.toggle.addEventListener('click', () => abrirAvancados(els.toggle.getAttribute('aria-expanded') !== 'true'));

  function limparTudo() {
    els.busca.value = '';
    els.tipo.value = '';
    els.mudanca.value = '';
    els.origem.value = '';
    els.ordem.value = 'numero';
    aplicar();
    els.busca.focus();
    ui.announce('Busca e filtros removidos. Mostrando todas as Mega Evoluções.');
  }
  els.limpar.addEventListener('click', limparTudo);

  els.estado.addEventListener('click', (event) => {
    const acao = event.target.closest('[data-acao]');
    if (!acao) return;
    if (acao.dataset.acao === 'limpar') limparTudo();
    if (acao.dataset.acao === 'tentar') iniciar();
  });

  els.grid.addEventListener('click', (event) => {
    const botao = event.target.closest('[data-tentar-mega]');
    if (!botao) return;
    const item = itens.find((i) => i.id === Number(botao.dataset.tentarMega));
    const card = cards.get(item.id);
    card.classList.remove('has-error');
    card.classList.add('is-loading');
    card.querySelector('[data-slot="corpo"]').innerHTML = skeleton;
    api.getMega(item)
      .then((data) => {
        item.data = data;
        preencher(item);
        atualizarResumo();
        card.focus();
      })
      .catch(() => erroCard(item));
  });

  els.grid.addEventListener('toggle', (event) => {
    const details = event.target;
    if (!details.matches || !details.matches('.mega-ability') || !details.open || details.dataset.carregado) return;
    details.dataset.carregado = '1';
    const texto = details.querySelector('.mega-ability__text');
    api.getAbility(details.dataset.habilidade)
      .then((info) => {
        texto.textContent = info.text || 'Descrição indisponível.';
        if (info.lang && info.lang !== 'pt-BR') texto.lang = info.lang;
      })
      .catch(() => {
        texto.textContent = 'Não foi possível carregar a descrição. Feche e abra novamente para tentar outra vez.';
        delete details.dataset.carregado;
      });
  }, true);

  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (['INPUT', 'TEXTAREA', 'SELECT', 'SUMMARY'].includes(tag)) return;
    event.preventDefault();
    els.busca.focus();
    els.busca.select();
  });

  iniciar();
});
