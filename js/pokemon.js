
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const root = document.querySelector('[data-detalhes]');
  if (!root) return;

  const { api, ui, url } = window.PokeWorld;
  const { esc, icon, langAttr } = ui;

  const params = new URLSearchParams(window.location.search);
  const id = parseInt(params.get('id'), 10);

  if (!Number.isInteger(id) || id < 1 || id > api.MAX_ID) {
    naoEncontrado();
    return;
  }
  carregar();

  async function carregar() {
    root.setAttribute('aria-busy', 'true');
    root.innerHTML = `<div class="container">${ui.loaderHTML('Carregando informações do Pokémon…')}</div>`;
    try {
      const pokemon = await api.getPokemon(id);
      render(pokemon);
      carregarExtras(pokemon);
    } catch (error) {
      document.title = 'Erro ao carregar — PokéWorld';
      root.innerHTML = `
        <div class="container section">
          ${ui.stateHTML({
            kind: 'error',
            level: 1,
            title: error.status === 404 ? 'Pokémon não encontrado' : 'Não foi possível carregar este Pokémon',
            text: esc(error.message),
            actionsHTML: `<button type="button" class="btn btn--primary" data-acao="tentar">${icon('refresh')} Tentar novamente</button>
                          <a class="btn btn--ghost" href="${url.page('pokedex')}">Voltar à Pokédex</a>`,
          })}
        </div>`;
      root.querySelector('[data-acao="tentar"]').addEventListener('click', carregar);
      root.querySelector('.state').focus();
    } finally {
      root.removeAttribute('aria-busy');
    }
  }

  function naoEncontrado() {
    document.title = 'Pokémon não encontrado — PokéWorld';
    root.innerHTML = `
      <div class="container section">
        ${ui.stateHTML({
          kind: 'empty',
          level: 1,
          title: 'Pokémon não encontrado',
          text: `O endereço não indica um Pokémon válido. Os números da Pokédex vão de 1 a ${api.MAX_ID}.`,
          actionsHTML: `<a class="btn btn--primary" href="${url.page('pokedex')}">Ir para a Pokédex</a>
                        <a class="btn btn--ghost" href="${url.pokemon(25)}">Ver Pikachu</a>`,
        })}
      </div>`;
  }

  const fact = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  const nivelStat = (v) => (v < 50 ? 'baixo' : v < 80 ? 'medio' : v < 110 ? 'alto' : 'muito-alto');
  const nivelTexto = { baixo: 'baixo', medio: 'médio', alto: 'alto', 'muito-alto': 'muito alto' };

  function render(p) {
    const nome = esc(p.name);
    const geracao = api.generationOf(p.id);
    const regiao = api.regionOf(p.id);
    const total = p.stats.reduce((soma, s) => soma + s.value, 0);
    const flags = [p.legendary && 'Lendário', p.mythical && 'Mítico', p.baby && 'Bebê'].filter(Boolean);
    const temMega = Array.isArray(p.megas) && p.megas.length > 0;
    const descLang = p.descriptions[0] && p.descriptions[0].lang;

    document.title = `${p.name} (${api.formatNumber(p.id)}) — PokéWorld`;

    root.innerHTML = `
      <article class="detail" data-type="${p.types[0]}" aria-labelledby="detalhe-nome">
        <div class="detail-hero">
          <div class="container">
            <nav class="breadcrumb" aria-label="Trilha de navegação">
              <ol>
                <li><a href="${url.home()}">Início</a></li>
                <li><a href="${url.page('pokedex')}">Pokédex</a></li>
                <li aria-current="page">${nome}</li>
              </ol>
            </nav>

            <div class="detail-hero__grid">
              <div class="detail-hero__media">
                <div class="detail-hero__circle">
                  <img id="detalhe-img" class="detail-img poke-img" src="${api.art(p.id)}" alt="Arte oficial de ${nome}" width="475" height="475">
                </div>
                <div class="segmented" role="group" aria-label="Versão da arte">
                  <button type="button" class="segmented__btn" data-arte="normal" aria-pressed="true">Normal</button>
                  <button type="button" class="segmented__btn" data-arte="shiny" aria-pressed="false">${icon('sparkle')} Shiny</button>
                </div>
              </div>

              <div class="detail-hero__info">
                <p class="detail-num">${api.formatNumber(p.id)}</p>
                <h1 class="detail-name" id="detalhe-nome">${nome}${p.japanese ? ` <span class="detail-jp"><span class="sr-only">Nome japonês: </span><span lang="ja">${esc(p.japanese)}</span></span>` : ''}</h1>
                <p class="detail-genus"${langAttr(p.genusLang)}>${esc(p.genus)}</p>
                ${ui.typeList(p.types, 'type-list--lg')}
                ${flags.length || temMega ? `<ul class="detail-flags">
                  ${flags.map((f) => `<li class="flag">${icon('star')} ${f}</li>`).join('')}
                  ${temMega ? `<li><a class="flag flag--mega" href="#mega">${icon('mega')} Possui Mega Evolução</a></li>` : ''}
                </ul>` : ''}
                <dl class="quick-facts">
                  ${fact('Altura', api.formatHeight(p.height))}
                  ${fact('Peso', api.formatWeight(p.weight))}
                  ${fact('Geração', geracao ? `${geracao.romano} (${geracao.ano})` : '—')}
                  ${fact('Região', regiao ? regiao.nome : '—')}
                  ${fact('Habitat', p.habitat ? api.HABITATS[p.habitat] || api.formatSlug(p.habitat) : 'Desconhecido')}
                  ${fact('Taxa de captura', p.captureRate != null ? `${p.captureRate} de 255` : '—')}
                </dl>
                <div class="detail-actions">
                  ${ui.favButton(p, { variant: 'text' })}
                  <a class="btn btn--ghost" href="${url.page('pokedex')}">${icon('chevron-left')} Voltar à Pokédex</a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <nav class="container detail-toc" aria-label="Seções desta página">
          <ul>
            <li><a href="#sobre">Descrição</a></li>
            <li><a href="#habilidades">Habilidades</a></li>
            <li><a href="#estatisticas">Estatísticas</a></li>
            <li><a href="#eficacia">Fraquezas</a></li>
            <li><a href="#evolucoes">Evoluções</a></li>
            ${temMega ? '<li><a href="#mega">Mega Evolução</a></li>' : ''}
            <li><a href="#relacionados">Relacionados</a></li>
          </ul>
        </nav>

        <div class="container detail-body">
          <section class="panel" id="sobre" aria-labelledby="sobre-titulo">
            <h2 class="panel__title" id="sobre-titulo">${icon('book')} Descrição</h2>
            ${p.descriptions.length
              ? `<ul class="desc-list">${p.descriptions.map((d) => `
                  <li class="desc-item">
                    <p${langAttr(d.lang)}>${esc(d.text)}</p>
                    ${d.version ? `<span class="desc-version">Pokémon ${esc(d.version)}</span>` : ''}
                  </li>`).join('')}</ul>`
              : '<p class="muted">Ainda não há descrição disponível para este Pokémon.</p>'}
            ${descLang && descLang !== 'pt-BR'
              ? `<p class="lang-note">${icon('info')} <span>As descrições oficiais da Pokédex são exibidas em inglês porque a PokéAPI ainda não oferece tradução para o português.</span></p>`
              : ''}
          </section>

          <section class="panel" id="habilidades" aria-labelledby="habilidades-titulo">
            <h2 class="panel__title" id="habilidades-titulo">${icon('zap')} Habilidades</h2>
            <ul class="ability-list">
              ${p.abilities.map((a) => `
                <li class="ability" data-habilidade="${esc(a.slug)}">
                  <div class="ability__head">
                    <h3 class="ability__name">${esc(a.name)}</h3>
                    ${a.hidden ? '<span class="ability__tag">Oculta</span>' : ''}
                  </div>
                  <p class="ability__text"><span class="skeleton skeleton--text"></span><span class="sr-only">Carregando descrição…</span></p>
                </li>`).join('')}
            </ul>
          </section>

          <section class="panel" id="estatisticas" aria-labelledby="estatisticas-titulo">
            <h2 class="panel__title" id="estatisticas-titulo">${icon('chart')} Estatísticas base</h2>
            <table class="stats-table">
              <caption class="sr-only">Estatísticas base de ${nome} (máximo possível: 255)</caption>
              <thead class="sr-only">
                <tr><th scope="col">Atributo</th><th scope="col">Valor</th><th scope="col">Nível</th></tr>
              </thead>
              <tbody>
                ${p.stats.map((s) => {
                  const nivel = nivelStat(s.value);
                  return `
                  <tr>
                    <th scope="row">${api.STATS[s.key] || api.formatSlug(s.key)}</th>
                    <td class="stats-table__value">${s.value}</td>
                    <td>
                      <div class="stat-bar"><span style="--w:${Math.min(100, (s.value / 255) * 100).toFixed(1)}%" data-nivel="${nivel}"></span></div>
                      <span class="sr-only">${nivelTexto[nivel]}</span>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
              <tfoot>
                <tr><th scope="row">Total</th><td class="stats-table__value">${total}</td><td></td></tr>
              </tfoot>
            </table>
            <p class="stats-legend">Cores das barras: laranja = baixo, amarelo = médio, verde = alto, azul = muito alto.</p>
          </section>

          <section class="panel" id="eficacia" aria-labelledby="eficacia-titulo">
            <h2 class="panel__title" id="eficacia-titulo">${icon('shield')} Fraquezas e resistências</h2>
            <p class="panel__lead">Multiplicador de dano recebido de cada tipo de ataque.</p>
            <div data-slot="eficacia">${ui.loaderHTML('Calculando…', true)}</div>
          </section>

          <section class="panel panel--wide" id="evolucoes" aria-labelledby="evolucoes-titulo">
            <h2 class="panel__title" id="evolucoes-titulo">${icon('branch')} Linha evolutiva</h2>
            <div data-slot="evolucoes">${ui.loaderHTML('Carregando evoluções…', true)}</div>
          </section>

          ${temMega ? `
          <section class="panel panel--wide" id="mega" aria-labelledby="mega-titulo">
            <h2 class="panel__title" id="mega-titulo">${icon('mega')} Mega Evolução</h2>
            <p class="panel__lead">${nome} pode Mega Evoluir durante as batalhas. Veja a comparação completa de tipos, habilidade e atributos.</p>
            <ul class="mega-links">
              ${p.megas.map((m) => {
                const variante = (m.slug.match(/-mega-([a-z])$/) || [])[1];
                return `
                <li>
                  <a class="mega-link" href="${url.page('megas')}#mega-${esc(m.slug)}">
                    <img class="poke-img" src="${api.art(m.id)}" alt="" width="72" height="72" loading="lazy">
                    <span><span data-mega-nome="${m.id}">Mega ${nome}${variante ? ` ${variante.toUpperCase()}` : ''}</span><small>Ver o antes e depois ${icon('arrow-right')}</small></span>
                  </a>
                </li>`;
              }).join('')}
            </ul>
          </section>` : ''}

          <section class="panel panel--wide" id="relacionados" aria-labelledby="relacionados-titulo">
            <h2 class="panel__title" id="relacionados-titulo">${icon('grid')} Pokémon relacionados</h2>
            <p class="panel__lead">Outros Pokémon do tipo ${p.types.map((t) => api.TYPES[t]).join(' e ')}.</p>
            <div data-slot="relacionados-estado"></div>
            <ul class="poke-grid poke-grid--compact" data-slot="relacionados" aria-label="Pokémon relacionados">${ui.skeletonCards(6)}</ul>
          </section>

          <nav class="detail-pager panel--wide" aria-label="Pokémon anterior e próximo">
            ${pagerLink(p.id - 1, 'prev')}
            ${pagerLink(p.id + 1, 'next')}
          </nav>
        </div>
      </article>`;

    bindArte(p);
  }

  function pagerLink(targetId, dir) {
    const valid = targetId >= 1 && targetId <= api.MAX_ID;
    const cls = `pager-link pager-link--${dir}`;
    if (!valid) return `<span class="${cls} pager-link--disabled" aria-hidden="true"></span>`;
    const label = dir === 'prev' ? 'Anterior' : 'Próximo';
    const content = `<span><small>${label}</small><strong data-pager-nome="${targetId}">${api.formatNumber(targetId)}</strong></span>`;
    return `<a class="${cls}" href="${url.pokemon(targetId)}" rel="${dir}">${dir === 'prev' ? icon('chevron-left') + content : content + icon('chevron-right')}</a>`;
  }

  function bindArte(p) {
    const img = root.querySelector('#detalhe-img');
    root.querySelectorAll('[data-arte]').forEach((button) => {
      button.addEventListener('click', () => {
        const shiny = button.dataset.arte === 'shiny';
        root.querySelectorAll('[data-arte]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
        delete img.dataset.fallback;
        img.src = shiny ? api.artShiny(p.id) : api.art(p.id);
        img.alt = `Arte oficial de ${p.name}${shiny ? ' na versão shiny (cores raras)' : ''}`;
        ui.announce(shiny ? 'Mostrando a versão shiny.' : 'Mostrando a versão normal.');
      });
    });
  }

  function carregarExtras(p) {
    if (window.PokeWorld.favoritos) window.PokeWorld.favoritos.updateSnapshot(p);
    carregarHabilidades(p);
    carregarEficacia(p);
    carregarEvolucoes(p);
    carregarRelacionados(p);
    carregarNomesVizinhos(p);
    carregarNomesMega(p);
  }

  function carregarNomesMega(p) {
    if (!p.megas || !p.megas.length) return;
    api.getMegaList()
      .then((lista) => {
        root.querySelectorAll('[data-mega-nome]').forEach((el) => {
          const mega = lista.find((m) => m.id === Number(el.dataset.megaNome));
          if (mega) el.textContent = mega.name;
        });
      })
      .catch(() => {  });
  }

  function slot(name) {
    return root.querySelector(`[data-slot="${name}"]`);
  }

  function erroBloco(target, mensagem, tentarNovamente) {
    target.innerHTML = `<p class="card-error">${icon('alert')} ${esc(mensagem)} <button type="button" class="link-btn">Tentar novamente</button></p>`;
    target.querySelector('button').addEventListener('click', tentarNovamente);
  }

  function carregarHabilidades(p) {
    root.querySelectorAll('[data-habilidade]').forEach((item) => {
      const texto = item.querySelector('.ability__text');
      api.getAbility(item.dataset.habilidade)
        .then((info) => {
          texto.textContent = info.text || 'Descrição indisponível.';
          if (info.lang && info.lang !== 'pt-BR') texto.lang = info.lang;
        })
        .catch(() => { texto.textContent = 'Não foi possível carregar a descrição desta habilidade.'; });
    });
  }

  function carregarEficacia(p) {
    const alvo = slot('eficacia');
    alvo.innerHTML = ui.loaderHTML('Calculando…', true);
    api.getEffectiveness(p.types)
      .then((mapa) => {
        const formatar = (m) => ({ 4: '4', 2: '2', 0.5: '½', 0.25: '¼', 0: '0' }[m] || String(m));
        const grupo = (titulo, filtro) => {
          const tipos = Object.entries(mapa).filter(([, m]) => filtro(m)).sort((a, b) => b[1] - a[1]);
          return `
            <div class="eff-group">
              <h3>${titulo}</h3>
              ${tipos.length
                ? `<ul class="type-list">${tipos.map(([t, m]) => `<li class="type-badge" data-type="${t}">${api.TYPES[t]} <span class="type-badge__mult">×${formatar(m)}</span></li>`).join('')}</ul>`
                : '<p>Nenhum tipo.</p>'}
            </div>`;
        };
        alvo.innerHTML = `<div class="eff-groups">
            ${grupo('Fraco contra', (m) => m > 1)}
            ${grupo('Resistente a', (m) => m > 0 && m < 1)}
            ${grupo('Imune a', (m) => m === 0)}
          </div>`;
      })
      .catch(() => erroBloco(alvo, 'Não foi possível calcular as fraquezas.', () => carregarEficacia(p)));
  }

  function carregarEvolucoes(p) {
    const alvo = slot('evolucoes');
    if (!p.evolutionChain) {
      alvo.innerHTML = '<p class="muted">Este Pokémon não possui linha evolutiva registrada.</p>';
      return;
    }
    alvo.innerHTML = ui.loaderHTML('Carregando evoluções…', true);
    api.getEvolution(p.evolutionChain)
      .then((estagios) => {
        const totalMembros = estagios.reduce((n, e) => n + e.length, 0);
        if (totalMembros <= 1) {
          alvo.innerHTML = `<p class="muted">${esc(p.name)} não evolui e não é a evolução de nenhum outro Pokémon.</p>`;
          return;
        }
        alvo.innerHTML = `
          <ol class="evo-chain">
            ${estagios.map((estagio, i) => `
              ${i ? `<li class="evo-arrow" aria-hidden="true">${icon('arrow-right')}</li>` : ''}
              <li class="evo-stage">
                <span class="sr-only">Estágio ${i + 1}:</span>
                <ul class="evo-stage__list">
                  ${estagio.map((e) => `
                    <li>
                      <a class="evo-card" href="${url.pokemon(e.id)}"${e.id === p.id ? ' aria-current="page"' : ''}>
                        <img class="evo-card__img poke-img" src="${api.art(e.id)}" alt="" width="96" height="96" loading="lazy">
                        <span class="evo-card__num">${api.formatNumber(e.id)}</span>
                        <span class="evo-card__name">${esc(e.name)}</span>
                        ${e.trigger ? `<span class="evo-card__trigger"><span class="sr-only">Evolui com: </span>${esc(e.trigger)}</span>` : ''}
                      </a>
                    </li>`).join('')}
                </ul>
              </li>`).join('')}
          </ol>`;
      })
      .catch(() => erroBloco(alvo, 'Não foi possível carregar a linha evolutiva.', () => carregarEvolucoes(p)));
  }

  function carregarRelacionados(p) {
    const lista = slot('relacionados');
    const estado = slot('relacionados-estado');
    estado.innerHTML = '';
    lista.innerHTML = ui.skeletonCards(6);
    api.getRelated(p, 6)
      .then((relacionados) => {
        if (!relacionados.length) {
          lista.innerHTML = '';
          estado.innerHTML = '<p class="muted">Nenhum Pokémon relacionado encontrado.</p>';
          return;
        }
        lista.innerHTML = relacionados.map((r) => `<li>${ui.card(api.peek(r.id) || r)}</li>`).join('');
        ui.hydrateCards(lista);
      })
      .catch(() => {
        lista.innerHTML = '';
        erroBloco(estado, 'Não foi possível carregar Pokémon relacionados.', () => carregarRelacionados(p));
      });
  }

  function carregarNomesVizinhos(p) {
    api.getList()
      .then((lista) => {
        root.querySelectorAll('[data-pager-nome]').forEach((el) => {
          const vizinho = lista.find((x) => x.id === Number(el.dataset.pagerNome));
          if (vizinho) el.textContent = `${api.formatNumber(vizinho.id)} · ${vizinho.name}`;
        });
      })
      .catch(() => {  });
  }
});
