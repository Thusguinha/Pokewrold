
(function () {
  'use strict';

  const PW = (window.PokeWorld = window.PokeWorld || {});

  const BASE = 'https://pokeapi.co/api/v2';
  const ARTWORK = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';
  const MAX_ID = 1025;
  const CACHE_KEY = 'pokeworld:cache:v3';
  const CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
  const MAX_CONCURRENT = 8;

  const TYPES = {
    normal: 'Normal', fire: 'Fogo', water: 'Água', grass: 'Planta', electric: 'Elétrico',
    ice: 'Gelo', fighting: 'Lutador', poison: 'Venenoso', ground: 'Terrestre', flying: 'Voador',
    psychic: 'Psíquico', bug: 'Inseto', rock: 'Pedra', ghost: 'Fantasma', dragon: 'Dragão',
    dark: 'Sombrio', steel: 'Aço', fairy: 'Fada',
  };

  const GENERATIONS = [
    { id: 1, romano: 'I', inicio: 1, fim: 151, ano: 1996 },
    { id: 2, romano: 'II', inicio: 152, fim: 251, ano: 1999 },
    { id: 3, romano: 'III', inicio: 252, fim: 386, ano: 2002 },
    { id: 4, romano: 'IV', inicio: 387, fim: 493, ano: 2006 },
    { id: 5, romano: 'V', inicio: 494, fim: 649, ano: 2010 },
    { id: 6, romano: 'VI', inicio: 650, fim: 721, ano: 2013 },
    { id: 7, romano: 'VII', inicio: 722, fim: 809, ano: 2016 },
    { id: 8, romano: 'VIII', inicio: 810, fim: 905, ano: 2019 },
    { id: 9, romano: 'IX', inicio: 906, fim: 1025, ano: 2022 },
  ];

  const REGIONS = [
    { slug: 'kanto', nome: 'Kanto', geracao: 1, inicio: 1, fim: 151, iniciais: [1, 4, 7] },
    { slug: 'johto', nome: 'Johto', geracao: 2, inicio: 152, fim: 251, iniciais: [152, 155, 158] },
    { slug: 'hoenn', nome: 'Hoenn', geracao: 3, inicio: 252, fim: 386, iniciais: [252, 255, 258] },
    { slug: 'sinnoh', nome: 'Sinnoh', geracao: 4, inicio: 387, fim: 493, iniciais: [387, 390, 393] },
    { slug: 'unova', nome: 'Unova', geracao: 5, inicio: 494, fim: 649, iniciais: [495, 498, 501] },
    { slug: 'kalos', nome: 'Kalos', geracao: 6, inicio: 650, fim: 721, iniciais: [650, 653, 656] },
    { slug: 'alola', nome: 'Alola', geracao: 7, inicio: 722, fim: 809, iniciais: [722, 725, 728] },
    { slug: 'galar', nome: 'Galar', geracao: 8, inicio: 810, fim: 898, iniciais: [810, 813, 816] },
    { slug: 'hisui', nome: 'Hisui', geracao: 8, inicio: 899, fim: 905, iniciais: [899, 900, 901] },
    { slug: 'paldea', nome: 'Paldea', geracao: 9, inicio: 906, fim: 1025, iniciais: [906, 909, 912] },
  ];

  const STATS = {
    hp: 'PS', attack: 'Ataque', defense: 'Defesa',
    'special-attack': 'Ataque Esp.', 'special-defense': 'Defesa Esp.', speed: 'Velocidade',
  };

  const HABITATS = {
    cave: 'Caverna', forest: 'Floresta', grassland: 'Campos', mountain: 'Montanha', rare: 'Raro',
    'rough-terrain': 'Terreno acidentado', sea: 'Mar', urban: 'Urbano', 'waters-edge': 'Beira d’água',
  };

  const ITEMS = {
    'fire-stone': 'Pedra de Fogo', 'water-stone': 'Pedra d’Água', 'thunder-stone': 'Pedra do Trovão',
    'leaf-stone': 'Pedra Folha', 'moon-stone': 'Pedra da Lua', 'sun-stone': 'Pedra do Sol',
    'shiny-stone': 'Pedra Brilhante', 'dusk-stone': 'Pedra do Crepúsculo', 'dawn-stone': 'Pedra da Alvorada',
    'ice-stone': 'Pedra de Gelo', 'kings-rock': 'Pedra do Rei', 'metal-coat': 'Revestimento Metálico',
    'dragon-scale': 'Escama de Dragão', upgrade: 'Up-Grade', 'linking-cord': 'Cordão de Ligação',
  };

  const SPECIAL_NAMES = {
    'nidoran-f': 'Nidoran♀', 'nidoran-m': 'Nidoran♂', 'mr-mime': 'Mr. Mime', 'mime-jr': 'Mime Jr.',
    'mr-rime': 'Mr. Rime', farfetchd: 'Farfetch’d', sirfetchd: 'Sirfetch’d', 'ho-oh': 'Ho-Oh',
    'porygon-z': 'Porygon-Z', 'type-null': 'Type: Null', 'jangmo-o': 'Jangmo-o', 'hakamo-o': 'Hakamo-o',
    'kommo-o': 'Kommo-o', flabebe: 'Flabébé', 'wo-chien': 'Wo-Chien', 'chien-pao': 'Chien-Pao',
    'ting-lu': 'Ting-Lu', 'chi-yu': 'Chi-Yu',
  };

  const MEGA_RE = /-mega(?:-([a-z]))?$/;

  const FORM_NAMES = {
    male: 'Macho', female: 'Fêmea', original: 'Cor Original',
    curly: 'Forma Curly', droopy: 'Forma Droopy', stretchy: 'Forma Stretchy',
  };

  const LANG_PREFERENCE = ['pt-br', 'pt', 'en'];

  const capitalize = (word) => word.charAt(0).toUpperCase() + word.slice(1);
  const formatSlug = (slug = '') => slug.split('-').filter(Boolean).map(capitalize).join(' ');
  const formatName = (slug = '') => SPECIAL_NAMES[slug] || formatSlug(slug);
  const formatNumber = (id) => `Nº ${String(id).padStart(4, '0')}`;
  const formatDecimal = (value) => Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const formatHeight = (meters) => `${formatDecimal(meters)} m`;
  const formatWeight = (kg) => `${formatDecimal(kg)} kg`;
  const idFromUrl = (url) => Number(String(url).split('/').filter(Boolean).pop());
  const art = (id) => `${ARTWORK}/${id}.png`;
  const artShiny = (id) => `${ARTWORK}/shiny/${id}.png`;

  function normalize(text = '') {
    return String(text)
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/♀/g, ' f').replace(/♂/g, ' m')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function cleanText(text = '') {
    return String(text)
      .replace(/[\f\n\r­\u000c]/g, ' ')
      .replace(/POKéMON/g, 'Pokémon')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const generationOf = (id) => GENERATIONS.find((g) => id >= g.inicio && id <= g.fim) || null;
  const regionOf = (id) => REGIONS.find((r) => id >= r.inicio && id <= r.fim) || null;
  const generation = (num) => GENERATIONS.find((g) => g.id === Number(num)) || null;
  const region = (slug) => REGIONS.find((r) => r.slug === slug) || null;

  function seededRandom(seed) {
    let t = seed + 0x6d2b79f5;
    return function () {
      t += 0x6d2b79f5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, random = Math.random) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  const sample = (list, count, random) => shuffle(list, random).slice(0, count);

  class ApiError extends Error {
    constructor(message, status = 0) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
    }
  }

  function friendlyError(error) {
    if (error instanceof ApiError) return error;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return new ApiError('Você parece estar sem conexão com a internet. Verifique sua rede e tente novamente.');
    }
    if (error && error.name === 'AbortError') {
      return new ApiError('A PokéAPI demorou demais para responder. Tente novamente em instantes.');
    }
    return new ApiError('Não foi possível conectar à PokéAPI no momento. Tente novamente em instantes.');
  }

  let active = 0;
  const queue = [];

  function schedule(task) {
    return new Promise((resolve, reject) => {
      queue.push({ task, resolve, reject });
      runNext();
    });
  }

  function runNext() {
    if (active >= MAX_CONCURRENT || !queue.length) return;
    const { task, resolve, reject } = queue.shift();
    active++;
    task().then(resolve, reject).finally(() => {
      active--;
      runNext();
    });
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function fetchJSON(url, { timeout = 15000, retries = 2 } = {}) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await schedule(async () => {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), timeout);
          try {
            const response = await fetch(url, { signal: controller.signal });
            if (response.status === 404) throw new ApiError('As informações solicitadas não foram encontradas.', 404);
            if (!response.ok) throw new ApiError(`A PokéAPI respondeu com erro (${response.status}). Tente novamente em instantes.`, response.status);
            return await response.json();
          } finally {
            clearTimeout(timer);
          }
        });
      } catch (error) {
        const err = friendlyError(error);
        if (err.status === 404 || attempt >= retries) throw err;
        await wait(600 * 2 ** attempt);
      }
    }
  }

  const store = (() => {
    let data = {};
    let createdAt = Date.now();
    try {

      ['pokeworld:cache:v1', 'pokeworld:cache:v2'].forEach((k) => localStorage.removeItem(k));
      const raw = JSON.parse(localStorage.getItem(CACHE_KEY));
      if (raw && Date.now() - raw.t < CACHE_TTL) {
        data = raw.d || {};
        createdAt = raw.t;
      }
    } catch (e) {  }

    let timer = null;
    function persist() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ t: createdAt, d: data }));
        } catch (e) {

          try { localStorage.removeItem(CACHE_KEY); } catch (err) {  }
        }
      }, 500);
    }

    return {
      get: (key) => data[key],
      set(key, value) { data[key] = value; persist(); },
    };
  })();

  const inflight = new Map();

  function cached(key, loader) {
    if (!inflight.has(key)) {
      const promise = loader().catch((error) => {
        inflight.delete(key);
        throw error;
      });
      inflight.set(key, promise);
    }
    return inflight.get(key);
  }

  const langCode = (lang) => (lang === 'pt-br' ? 'pt-BR' : lang);

  function pickLang(entries = [], field) {
    for (const lang of LANG_PREFERENCE) {
      const entry = entries.find((e) => e.language && e.language.name.toLowerCase() === lang);
      if (entry) return { text: cleanText(entry[field]), lang: langCode(lang) };
    }
    return null;
  }

  function pickFlavors(entries = []) {
    const lang = LANG_PREFERENCE.find((l) => entries.some((e) => e.language.name.toLowerCase() === l));
    if (!lang) return [];
    const seen = new Set();
    const result = [];
    const list = entries.filter((e) => e.language.name.toLowerCase() === lang).reverse();
    for (const entry of list) {
      const text = cleanText(entry.flavor_text);
      const key = normalize(text);
      if (!text || seen.has(key)) continue;
      seen.add(key);
      result.push({ text, lang: langCode(lang), version: formatSlug(entry.version ? entry.version.name : '') });
      if (result.length === 3) break;
    }
    return result;
  }

  function getList() {
    return cached('list', async () => {
      let raw = store.get('list');
      if (!raw) {
        const json = await fetchJSON(`${BASE}/pokemon-species?limit=${MAX_ID}`);
        raw = json.results
          .map((r) => [idFromUrl(r.url), r.name])
          .filter(([id]) => id >= 1 && id <= MAX_ID)
          .sort((a, b) => a[0] - b[0]);
        store.set('list', raw);
      }
      return raw.map(([id, slug]) => {
        const name = formatName(slug);
        return { id, slug, name, search: normalize(`${name} ${slug}`) };
      });
    });
  }

  function getPokemon(id) {
    id = Number(id);
    return cached(`p:${id}`, async () => {
      const hit = store.get(`p:${id}`);
      if (hit) return hit;

      const [pokemon, species] = await Promise.all([
        fetchJSON(`${BASE}/pokemon/${id}`),
        fetchJSON(`${BASE}/pokemon-species/${id}`),
      ]);

      const genus = pickLang(species.genera, 'genus');
      const japanese = (species.names || []).find((n) => n.language.name.toLowerCase() === 'ja-hrkt') || (species.names || []).find((n) => n.language.name === 'ja');

      const data = {
        id: species.id,
        slug: species.name,
        name: formatName(species.name),
        japanese: japanese ? japanese.name : '',
        types: pokemon.types.slice().sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
        height: pokemon.height / 10,
        weight: pokemon.weight / 10,
        abilities: pokemon.abilities.map((a) => ({ slug: a.ability.name, name: formatSlug(a.ability.name), hidden: a.is_hidden })),
        stats: pokemon.stats.map((s) => ({ key: s.stat.name, value: s.base_stat })),
        genus: genus ? genus.text : '',
        genusLang: genus ? genus.lang : 'en',
        descriptions: pickFlavors(species.flavor_text_entries),
        evolutionChain: species.evolution_chain ? species.evolution_chain.url : null,
        legendary: species.is_legendary,
        mythical: species.is_mythical,
        baby: species.is_baby,
        habitat: species.habitat ? species.habitat.name : null,
        captureRate: species.capture_rate,

        megas: (species.varieties || [])
          .filter((v) => MEGA_RE.test(v.pokemon.name))
          .map((v) => ({ id: idFromUrl(v.pokemon.url), slug: v.pokemon.name })),
      };
      store.set(`p:${id}`, data);
      return data;
    });
  }

  const peek = (id) => store.get(`p:${Number(id)}`) || null;

  function getTypeInfo(type) {
    return cached(`type:${type}`, async () => {
      const hit = store.get(`type:${type}`);
      if (hit) return hit;
      const json = await fetchJSON(`${BASE}/type/${type}`);
      const rel = json.damage_relations;
      const info = {
        ids: [...new Set(json.pokemon.map((p) => idFromUrl(p.pokemon.url)).filter((id) => id <= MAX_ID))],
        from2: rel.double_damage_from.map((t) => t.name),
        fromHalf: rel.half_damage_from.map((t) => t.name),
        from0: rel.no_damage_from.map((t) => t.name),
      };
      store.set(`type:${type}`, info);
      return info;
    });
  }

  async function getEffectiveness(types) {
    const infos = await Promise.all(types.map(getTypeInfo));
    const result = {};
    Object.keys(TYPES).forEach((attack) => {
      let multiplier = 1;
      infos.forEach((info) => {
        if (info.from0.includes(attack)) multiplier *= 0;
        else if (info.from2.includes(attack)) multiplier *= 2;
        else if (info.fromHalf.includes(attack)) multiplier *= 0.5;
      });
      result[attack] = multiplier;
    });
    return result;
  }

  function getAbility(slug) {
    return cached(`ab:${slug}`, async () => {
      const hit = store.get(`ab:${slug}`);
      if (hit) return hit;
      const json = await fetchJSON(`${BASE}/ability/${slug}`);
      const flavor = pickFlavors(json.flavor_text_entries)[0];
      const effect = (json.effect_entries || []).find((e) => e.language.name === 'en');
      const data = {
        text: flavor ? flavor.text : effect ? cleanText(effect.short_effect) : '',
        lang: flavor ? flavor.lang : 'en',
      };
      store.set(`ab:${slug}`, data);
      return data;
    });
  }

  function describeEvolution(details = []) {
    const d = details[0];
    if (!d) return 'Condição especial';
    const trigger = d.trigger ? d.trigger.name : '';
    const extras = [];
    if (d.time_of_day === 'day') extras.push('de dia');
    if (d.time_of_day === 'night') extras.push('à noite');
    if (d.held_item) extras.push(`segurando ${ITEMS[d.held_item.name] || formatSlug(d.held_item.name)}`);
    const suffix = extras.length ? ` (${extras.join(', ')})` : '';

    if (trigger === 'level-up') {
      if (d.min_level) return `Nível ${d.min_level}${suffix}`;
      if (d.min_happiness) return `Amizade alta${suffix}`;
      if (d.min_affection) return `Afeto alto${suffix}`;
      if (d.known_move) return `Conhecer ${formatSlug(d.known_move.name)}`;
      if (d.known_move_type) return `Golpe do tipo ${TYPES[d.known_move_type.name] || d.known_move_type.name}`;
      if (d.location) return 'Subir de nível em local especial';
      return `Subir de nível${suffix}`;
    }
    if (trigger === 'use-item' && d.item) return `Usar ${ITEMS[d.item.name] || formatSlug(d.item.name)}`;
    if (trigger === 'trade') return d.held_item ? `Troca${suffix}` : 'Troca';
    return 'Condição especial';
  }

  function getEvolution(url) {
    const key = `evo:${idFromUrl(url)}`;
    return cached(key, async () => {
      const hit = store.get(key);
      if (hit) return hit;
      const json = await fetchJSON(url);
      const stages = [];
      (function walk(node, depth) {
        const id = idFromUrl(node.species.url);
        if (id <= MAX_ID) {
          (stages[depth] = stages[depth] || []).push({
            id,
            name: formatName(node.species.name),
            trigger: depth ? describeEvolution(node.evolution_details) : '',
          });
        }
        node.evolves_to.forEach((child) => walk(child, depth + 1));
      })(json.chain, 0);
      const clean = stages.filter((s) => s && s.length);
      store.set(key, clean);
      return clean;
    });
  }

  async function getRelated(pokemon, count = 6) {
    const [info, list] = await Promise.all([getTypeInfo(pokemon.types[0]), getList()]);
    const byId = new Map(list.map((p) => [p.id, p]));
    const secondType = pokemon.types[1];
    let pool = info.ids.filter((id) => id !== pokemon.id && byId.has(id));

    if (secondType) {
      try {
        const second = new Set((await getTypeInfo(secondType)).ids);
        const both = pool.filter((id) => second.has(id));
        pool = both.length >= count ? both : both.concat(pool.filter((id) => !second.has(id)));
      } catch (e) {  }
    }
    const random = seededRandom(pokemon.id);
    const head = pool.slice(0, Math.max(count * 2, 12));
    const rest = pool.slice(head.length);
    return sample(head, count, random).concat(rest).slice(0, count).map((id) => byId.get(id));
  }

  function compactForm(p) {
    return {
      id: p.id,
      types: p.types.slice().sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
      abilities: p.abilities.map((a) => ({ slug: a.ability.name, name: formatSlug(a.ability.name), hidden: a.is_hidden })),
      stats: p.stats.map((s) => ({ key: s.stat.name, value: s.base_stat })),
      height: p.height / 10,
      weight: p.weight / 10,
    };
  }

  function getMegaList() {
    return cached('megas', async () => {
      let raw = store.get('megas');
      if (!raw) {
        const json = await fetchJSON(`${BASE}/pokemon?limit=2000`);
        raw = json.results.filter((r) => MEGA_RE.test(r.name)).map((r) => [idFromUrl(r.url), r.name]);
        store.set('megas', raw);
      }
      const species = await getList();
      const bySlug = new Map(species.map((s) => [s.slug, s]));

      return raw
        .map(([id, slug]) => {
          const match = slug.match(/^(.*)-mega(?:-([a-z]))?$/);
          const baseSlug = match[1];
          const variant = (match[2] || '').toUpperCase();

          const parts = baseSlug.split('-');
          const formParts = [];
          let sp = null;
          while (parts.length) {
            sp = bySlug.get(parts.join('-'));
            if (sp) break;
            formParts.unshift(parts.pop());
          }
          if (!sp) return null;
          const formKey = formParts.join('-');
          const form = formKey ? FORM_NAMES[formKey] || formatSlug(formKey) : '';
          const name = `Mega ${sp.name}${variant ? ` ${variant}` : ''}${form ? ` (${form})` : ''}`;
          return {
            id, slug, baseSlug, variant, form, name,
            speciesId: sp.id,
            speciesName: sp.name,

            origem: id <= 10090 ? 'classica' : 'za',
            search: normalize(`${name} ${sp.name} ${slug}`),
          };
        })
        .filter(Boolean)
        .sort((a, b) => a.speciesId - b.speciesId || a.id - b.id);
    });
  }

  function getMega(entry) {
    const key = `mega:${entry.id}`;
    return cached(key, async () => {
      const hit = store.get(key);
      if (hit) return hit;
      const baseRequest = fetchJSON(`${BASE}/pokemon/${entry.baseSlug}`).catch((error) => {

        if (error.status === 404) return fetchJSON(`${BASE}/pokemon/${entry.speciesId}`);
        throw error;
      });
      const [megaJson, baseJson] = await Promise.all([fetchJSON(`${BASE}/pokemon/${entry.id}`), baseRequest]);
      const data = { id: entry.id, base: compactForm(baseJson), mega: compactForm(megaJson) };
      store.set(key, data);
      return data;
    });
  }

  PW.api = {
    MAX_ID, TYPES, GENERATIONS, REGIONS, STATS, HABITATS,
    ApiError,
    art, artShiny,
    formatName, formatSlug, formatNumber, formatHeight, formatWeight, formatDecimal,
    normalize, generationOf, regionOf, generation, region,
    shuffle, sample, seededRandom,
    getList, getPokemon, peek, getTypeInfo, getEffectiveness, getAbility, getEvolution, getRelated,
    getMegaList, getMega,
  };
})();
