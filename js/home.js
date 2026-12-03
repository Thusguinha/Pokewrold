
(function () {
  'use strict';

  const PW = (window.PokeWorld = window.PokeWorld || {});

  const pt = (text) => [{ text, lang: 'pt-BR' }];
  const DESTAQUES = [
    { id: 25, name: 'Pikachu', types: ['electric'], genus: 'Pokémon Rato', genusLang: 'pt-BR', height: 0.4, weight: 6.0,
      descriptions: pt('Armazena eletricidade nas bochechas e a libera em descargas quando se sente ameaçado. É o parceiro mais famoso de todo o universo Pokémon.') },
    { id: 6, name: 'Charizard', types: ['fire', 'flying'], genus: 'Pokémon Chama', genusLang: 'pt-BR', height: 1.7, weight: 90.5,
      descriptions: pt('Voa pelos céus em busca de oponentes à altura. Sua chama fica ainda mais intensa depois de uma batalha difícil.') },
    { id: 150, name: 'Mewtwo', types: ['psychic'], genus: 'Pokémon Genético', genusLang: 'pt-BR', height: 2.0, weight: 122.0,
      descriptions: pt('Criado a partir de manipulação genética, possui um dos poderes psíquicos mais impressionantes já registrados.') },
    { id: 384, name: 'Rayquaza', types: ['dragon', 'flying'], genus: 'Pokémon Céu', genusLang: 'pt-BR', height: 7.0, weight: 206.5,
      descriptions: pt('Vive na camada de ozônio e raramente desce à superfície. Segundo as lendas, acalma os conflitos entre Groudon e Kyogre.') },
    { id: 658, name: 'Greninja', types: ['water', 'dark'], genus: 'Pokémon Ninja', genusLang: 'pt-BR', height: 1.5, weight: 40.0,
      descriptions: pt('Comprime água em estrelas afiadas que arremessa com precisão, movendo-se com a agilidade de um ninja.') },
    { id: 448, name: 'Lucario', types: ['fighting', 'steel'], genus: 'Pokémon Aura', genusLang: 'pt-BR', height: 1.2, weight: 54.0,
      descriptions: pt('Percebe e controla a aura, a energia emitida por todos os seres vivos, para entender sentimentos e prever movimentos.') },
    { id: 1, name: 'Bulbasaur', types: ['grass', 'poison'], genus: 'Pokémon Semente', genusLang: 'pt-BR', height: 0.7, weight: 6.9,
      descriptions: pt('Carrega uma semente nas costas desde o nascimento. A planta cresce absorvendo a luz do sol.') },
    { id: 4, name: 'Charmander', types: ['fire'], genus: 'Pokémon Lagarto', genusLang: 'pt-BR', height: 0.6, weight: 8.5,
      descriptions: pt('A chama na ponta da cauda indica sua saúde e seu humor: brilha forte quando está animado.') },
    { id: 7, name: 'Squirtle', types: ['water'], genus: 'Pokémon Tartaruguinha', genusLang: 'pt-BR', height: 0.5, weight: 9.0,
      descriptions: pt('Recolhe-se no casco para se proteger e contra-ataca disparando jatos de água com precisão.') },
    { id: 133, name: 'Eevee', types: ['normal'], genus: 'Pokémon Evolução', genusLang: 'pt-BR', height: 0.3, weight: 6.5,
      descriptions: pt('Seu DNA instável permite evoluir para várias formas diferentes, de acordo com o ambiente e o vínculo com o treinador.') },
    { id: 94, name: 'Gengar', types: ['ghost', 'poison'], genus: 'Pokémon Sombra', genusLang: 'pt-BR', height: 1.5, weight: 40.5,
      descriptions: pt('Esconde-se nas sombras e adora pregar sustos. Dizem que a temperatura cai quando ele está por perto.') },
    { id: 143, name: 'Snorlax', types: ['normal'], genus: 'Pokémon Dormir', genusLang: 'pt-BR', height: 2.1, weight: 460.0,
      descriptions: pt('Passa a maior parte do dia comendo e dormindo. Seu estômago é capaz de digerir quase qualquer coisa.') },
  ];

  PW.data = PW.data || {};
  PW.data.destaques = DESTAQUES;

  const CARROSSEL = [25, 6, 150, 384, 658, 448];
  const POPULARES = [25, 1, 4, 7, 133, 94, 143, 658];

  document.addEventListener('DOMContentLoaded', () => {
    if (PW.page !== 'inicio') return;
    const { ui, api, url } = PW;
    const byId = (id) => DESTAQUES.find((p) => p.id === id);

    PW.Carousel.create(document.getElementById('carrossel-destaques'), CARROSSEL.map(byId));

    document.getElementById('populares-grid').innerHTML = POPULARES.map((id) => `<li>${ui.card(byId(id))}</li>`).join('');

    document.getElementById('tipos-grid').innerHTML = Object.entries(api.TYPES)
      .map(([slug, nome]) => `
        <li>
          <a class="type-tile" data-type="${slug}" href="${url.pokedex({ tipo: slug })}">
            <span class="type-tile__name">${nome}</span>
            <span class="type-tile__cta"><span class="sr-only">Ver Pokémon do tipo ${nome}</span><span aria-hidden="true">Ver Pokémon</span>${ui.icon('arrow-right')}</span>
          </a>
        </li>`)
      .join('');

    document.getElementById('regioes-grid').innerHTML = api.REGIONS.map((r) => {
      const gen = api.generation(r.geracao);
      return `
        <li>
          <a class="region-card" href="${url.pokedex({ regiao: r.slug })}">
            <span class="region-card__starters">${r.iniciais.map((id) => `<img class="poke-img" src="${api.art(id)}" alt="" width="64" height="64" loading="lazy">`).join('')}</span>
            <h3 class="region-card__name">${r.nome}</h3>
            <p class="region-card__meta">Geração ${gen.romano} · ${r.fim - r.inicio + 1} Pokémon (Nº ${r.inicio}–${r.fim})</p>
            <span class="region-card__cta" aria-hidden="true">Explorar região ${ui.icon('arrow-right')}</span>
          </a>
        </li>`;
    }).join('');

    const botao = document.getElementById('sortear-recomendados');
    botao.addEventListener('click', () => carregarRecomendados(true));
    carregarRecomendados(false);
  });

  async function carregarRecomendados(porUsuario) {
    const { ui, api } = PW;
    const grid = document.getElementById('recomendados-grid');
    const estado = document.getElementById('recomendados-estado');
    const botao = document.getElementById('sortear-recomendados');

    grid.setAttribute('aria-busy', 'true');
    PW.forms.setLoading(botao, true);
    estado.innerHTML = '';
    grid.innerHTML = ui.skeletonCards(4);

    try {
      const lista = await api.getList();
      const paldea = lista.filter((p) => p.id >= 906);
      const escolhidos = api.sample(paldea, 4).sort((a, b) => a.id - b.id);
      grid.innerHTML = escolhidos.map((p) => `<li>${ui.card(api.peek(p.id) || p)}</li>`).join('');
      ui.hydrateCards(grid);
      if (porUsuario) ui.announce(`Novas recomendações: ${escolhidos.map((p) => p.name).join(', ')}.`);
    } catch (error) {
      grid.innerHTML = '';
      estado.innerHTML = ui.stateHTML({
        kind: 'error',
        level: 3,
        title: 'Não foi possível carregar as recomendações',
        text: `${ui.esc(error.message)} Enquanto isso, você pode explorar os Pokémon populares acima.`,
        actionsHTML: `<button type="button" class="btn btn--primary" data-acao="tentar">${ui.icon('refresh')} Tentar novamente</button>`,
      });
      estado.querySelector('[data-acao="tentar"]').addEventListener('click', () => carregarRecomendados(true));
    } finally {
      grid.removeAttribute('aria-busy');
      PW.forms.setLoading(botao, false);
    }
  }
})();
