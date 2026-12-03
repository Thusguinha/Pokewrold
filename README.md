# PokéWorld — Enciclopédia Pokémon interativa

Projeto acadêmico da disciplina **Desenvolvimento de Interfaces**.
Website completo, responsivo e acessível para explorar o universo Pokémon, com dados reais da [PokéAPI](https://pokeapi.co/).

> Projeto educacional, sem fins lucrativos e sem vínculo oficial. Pokémon e nomes relacionados são marcas registradas da Nintendo, Game Freak e The Pokémon Company.

---

## 1. Como executar localmente

O site é feito apenas com **HTML5, CSS3 e JavaScript puro** — não precisa instalar nada nem compilar.

**Opção A — servidor local (recomendada)**

Com Python (já vem instalado no macOS e na maioria dos Linux):

```bash
cd PokeWorld
python3 -m http.server 8000
```

Depois abra <http://localhost:8000> no navegador.

Alternativas equivalentes: extensão **Live Server** do VS Code (botão "Go Live") ou `npx serve` (Node.js).

**Opção B — abrir o arquivo direto**

Dê dois cliques em `index.html`. Funciona nos navegadores modernos, mas um servidor local é mais fiel a um site publicado (alguns navegadores restringem o LocalStorage em arquivos `file://`).

> É necessário estar conectado à internet: os dados e imagens vêm da PokéAPI, e as fontes do Google Fonts. Sem conexão, o site mostra estados de erro com botão "Tentar novamente", e o que já foi visitado continua disponível pelo cache.

---

## 2. Estrutura de arquivos

```
PokeWorld/
├── index.html                 Página inicial
├── pages/
│   ├── pokedex.html           Pokédex com busca e filtros
│   ├── pokemon.html           Detalhes de um Pokémon (?id=25)
│   ├── megas.html             Mega Evoluções: forma normal × forma Mega
│   ├── favoritos.html         Meus Favoritos
│   ├── login.html             Login e cadastro (simulados)
│   ├── contato.html           Formulário de contato
│   └── acessibilidade.html    Configurações e recursos de acessibilidade
├── css/
│   ├── style.css              Tokens de design, temas e componentes (mobile-first)
│   └── responsive.css         Pontos de quebra, impressão e cores forçadas
├── js/
│   ├── acessibilidade.js      Tema, tamanho de fonte, contraste, animações (carregado no <head>)
│   ├── api.js                 Acesso à PokéAPI, cache, traduções e formatação
│   ├── favoritos.js           Armazenamento dos favoritos + página "Meus Favoritos"
│   ├── main.js                Cabeçalho/rodapé, cards, toasts, diálogo, sessão, utilitários
│   ├── carrossel.js           Componente de carrossel acessível
│   ├── home.js                Página inicial
│   ├── pokedex.js             Pokédex
│   ├── pokemon.js             Página de detalhes
│   ├── megas.js               Página de Mega Evoluções
│   ├── login.js               Login e cadastro
│   └── contato.js             Formulário de contato
├── assets/
│   ├── icons/                 logo.svg e favicon.svg (logotipo próprio)
│   └── images/                placeholder.svg (imagem reserva)
└── README.md
```

**Ordem dos scripts em cada página:** `acessibilidade.js` no `<head>` (sem `defer`, para aplicar o tema antes de desenhar a tela e evitar o "piscar" do tema claro) e, no fim do `<body>`, com `defer`: `api.js → favoritos.js → main.js → script da página`.

O cabeçalho e o rodapé são gerados por `main.js` a partir de uma única fonte, evitando repetir o mesmo HTML em sete páginas. Todos os scripts compartilham o objeto global `window.PokeWorld` (não foram usados módulos ES para que o site também funcione abrindo o arquivo direto).

---

## 3. Funcionalidades

| Requisito | Onde | Destaques |
|---|---|---|
| Página inicial | `index.html` | Banner com busca rápida, carrossel, populares, explorar por tipo, recomendados de Paldea (API), regiões, curiosidades, chamada para ação e rodapé completo |
| Pokédex interativa | `pages/pokedex.html` | 1.025 Pokémon; busca por nome **ou número** (`25`, `#25`, `Nº 25`, `char`); filtros de **tipo, geração, região e ordenação** combinados com a busca; filtros na URL (links compartilháveis); chips removíveis; "Carregar mais" com barra de progresso; botão "Pokémon aleatório" |
| Detalhes | `pages/pokemon.html?id=N` | Arte grande (normal e **shiny**), número, nome (e nome japonês), categoria, tipos, altura, peso, geração, região, habitat, taxa de captura, até 3 descrições oficiais, habilidades com descrição, estatísticas com barras e total, **fraquezas/resistências/imunidades**, linha evolutiva (inclusive ramificada, como Eevee) com a condição de evolução, relacionados e anterior/próximo |
| Mega Evoluções | `pages/megas.html` | Todas as Mega Evoluções da PokéAPI (as originais de X/Y e ORAS e as de Legends: Z-A). Cada card compara forma normal × Mega: arte antes/depois, tipos e habilidade (com selo "Mudou"), altura, peso e os 6 atributos com barras de ganho/perda e diferença em número. Busca, filtros por tipo, mudança de tipo e origem, ordem por total ou ganho de atributos, resumo no topo e links diretos para cada Mega (`megas.html#mega-charizard-mega-x`). A página de detalhes mostra um atalho "Possui Mega Evolução" |
| Favoritos | Coração em todos os cards + `pages/favoritos.html` | LocalStorage, contador no menu, sincroniza entre abas, busca e ordenação, resumo por tipo, remover com **Desfazer**, "Remover todos" com confirmação, estado vazio |
| Login e cadastro | `pages/login.html` | E-mail, senha, confirmação, mostrar/ocultar senha, medidor de força, checklist de requisitos, validação em tempo real, resumo de erros, abas acessíveis, perfil e "Sair" |
| Acessibilidade | Barra no topo de todas as páginas + `pages/acessibilidade.html` | Modo claro/escuro/automático, fonte de 87,5% a 150%, alto contraste, reduzir animações, destacar links, fonte de alta legibilidade |
| Contato | `pages/contato.html` | Nome, e-mail, assunto, mensagem, contador, validação, **rascunho automático**, pré-preenchimento para usuário logado, confirmação com protocolo |
| Carrossel | Página inicial | Botões, indicadores, transição suave, **pausa**, arrastar no celular, setas do teclado |

### Sobre o login (importante)

O login é uma **simulação** para fins acadêmicos, como pedido no enunciado — **não é um sistema seguro**. As contas ficam no LocalStorage do navegador; a senha é guardada como hash SHA-256 com *salt* apenas para não ficar em texto puro, mas qualquer pessoa com acesso ao navegador pode ler ou alterar esses dados. A página exibe esse aviso ao usuário. Em um sistema real, a autenticação deve ocorrer em um servidor.

### Dados salvos no navegador

| Chave (LocalStorage) | Conteúdo |
|---|---|
| `pokeworld:favoritos` | Lista de favoritos |
| `pokeworld:acessibilidade` | Preferências de acessibilidade |
| `pokeworld:usuarios` / `pokeworld:sessao` | Contas e sessão simuladas |
| `pokeworld:mensagens` | Mensagens de contato "enviadas" |
| `pokeworld:cache:v3` | Cache das respostas da PokéAPI (7 dias), incluindo as Mega Evoluções |

---

## 4. PokéAPI: integração e tratamento de erros

- **Lista completa** (`/pokemon-species?limit=1025`) em uma única requisição; a busca e os filtros de geração/região rodam localmente, instantaneamente.
- **Filtro de tipo** usa `/type/{tipo}`, que também fornece as relações de dano para calcular fraquezas.
- **Detalhes** combinam `/pokemon/{id}` (tipos, altura, peso, habilidades, estatísticas) e `/pokemon-species/{id}` (categoria, descrições, evolução, habitat).
- **Evoluções** via `evolution_chain`; **habilidades** via `/ability/{nome}`.
- **Mega Evoluções**: `/pokemon?limit=2000` lista todas as formas; as que terminam em `-mega`, `-mega-x`, `-mega-y` ou `-mega-z` são as Megas (a lista se atualiza sozinha se a PokéAPI ganhar novas). Para cada uma, `/pokemon/{forma-mega}` e `/pokemon/{forma-normal}` são comparados lado a lado.
- **Imagens**: artes oficiais do repositório de sprites da PokéAPI (`official-artwork`), com imagem reserva se falharem.
- **Robustez**: tempo limite de 15 s, até 2 novas tentativas com espera progressiva, no máximo 8 requisições simultâneas, mensagens de erro em português (sem internet, demora, servidor fora), botões "Tentar novamente" por bloco, cache em memória e no LocalStorage, aviso quando a conexão cai ou volta.
- **Idioma**: a PokéAPI ainda não tem descrições em português; o site prioriza `pt-BR` e usa inglês como alternativa, marcando o trecho com `lang="en"` (WCAG 3.1.2) e avisando o usuário. Os Pokémon populares e do carrossel têm textos próprios em português.

---

## 5. Identidade visual e psicologia das cores

| Cor | Valor | Uso | Significado |
|---|---|---|---|
| Vermelho | `#D42A2A` | Cabeçalho, botões principais, ações | Energia, paixão e a identidade clássica da franquia |
| Amarelo | `#FFCB05` | Destaques, selo "Entrar", contadores, foco no cabeçalho | Otimismo e atenção — chama o olhar para o que importa |
| Azul | `#2A64B0` | Ações secundárias, links, alternâncias | Confiança e calma; equilibra a intensidade do vermelho |
| Branco/cinzas | `#FFFFFF`, `#F5F6FA`, `#525B6B` | Fundos, cartões, textos secundários | Organização e respiro visual |
| Escuros | `#0E1014`, `#171A21` | Modo escuro | Conforto em baixa luminosidade |

- **Logotipo próprio**: uma "pokébola-globo" (Poké + World) com meridianos amarelos e azuis.
- **Tipografia**: *Fredoka* (títulos, arredondada e amigável), *Nunito* (textos, ótima leitura) e *Atkinson Hyperlegible* (opção de alta legibilidade).
- **Componentes**: cartões com cantos arredondados (24 px), sombras suaves, cor de fundo do card derivada do tipo do Pokémon, microanimações (cards que sobem, coração que "pulsa", Pokébola girando no carregamento).

---

## 6. Acessibilidade (WCAG 2.2 — nível AA)

| Critério | Como foi atendido |
|---|---|
| 1.1.1 Conteúdo não textual | `alt` descritivo nas artes; `alt=""` em imagens decorativas; ícones com `aria-hidden` |
| 1.3.1 Informações e relações | HTML semântico (`header`, `nav`, `main`, `footer`, `section`), títulos em ordem, listas, tabela de estatísticas com `caption` e `th`, `fieldset/legend`, `label` em todos os campos |
| 1.4.1 Uso de cor | Tipos sempre com o **nome escrito**; erros com ícone + texto; barras de estatística com número e nível em texto; opção "destacar links" |
| 1.4.3 Contraste mínimo | Textos ≥ 4,5:1 nos dois temas (ex.: branco sobre vermelho 5,0:1; texto secundário 6,5:1); tipo Elétrico usa texto escuro sobre amarelo |
| 1.4.4 Redimensionar texto | Todo o layout em `rem`; controle de 87,5% a 150% + zoom do navegador |
| 1.4.10 Reflow | Funciona a partir de 320 px, sem rolagem horizontal |
| 1.4.11 Contraste não textual | Bordas de campos ≥ 3:1; foco com contorno de 3 px |
| 1.4.12 Espaçamento de texto | Opção "fonte de alta legibilidade" aumenta espaçamento entre letras, palavras e linhas |
| 2.1.1 Teclado | Tudo operável por teclado: menu (Esc fecha), carrossel (setas), abas (setas/Home/End), filtros, favoritos, diálogos |
| 2.2.2 Pausar, parar, ocultar | Carrossel com botão de pausa; para sozinho com foco/mouse e com "reduzir animações" |
| 2.3.3 Animação por interação | Respeita `prefers-reduced-motion` e a opção do site |
| 2.4.1 Ignorar blocos | Link "Pular para o conteúdo principal" |
| 2.4.2 Título da página | Título único em cada página (inclui o nome do Pokémon nos detalhes) |
| 2.4.3 Ordem do foco | Foco gerenciado ao remover favoritos, ao abrir diálogos, ao carregar mais resultados e ao exibir erros |
| 2.4.7 Foco visível | Contorno azul (claro) / amarelo (escuro e áreas vermelhas) |
| 2.4.8 Localização | Trilha de navegação (breadcrumb) e item ativo no menu |
| 2.5.8 Tamanho do alvo | Botões principais ≥ 44 × 44 px |
| 3.1.1 / 3.1.2 Idioma | `lang="pt-BR"`; trechos em inglês com `lang="en"`; nome japonês com `lang="ja"` |
| 3.3.1 Identificação de erros | Mensagem junto ao campo (`aria-invalid`, `aria-describedby`) + resumo com links |
| 3.3.2 Rótulos ou instruções | Rótulos visíveis, campos obrigatórios marcados, dicas e requisitos de senha |
| 3.3.3 Sugestão de erro | Mensagens dizem como corrigir (ex.: "faltam 15 caracteres") |
| 4.1.2 Nome, função, valor | `aria-pressed` (favoritos, tema), `aria-expanded` (menu, filtros), `role="tab"`, `role="switch"`, carrossel conforme WAI-ARIA |
| 4.1.3 Mensagens de status | Contagem de resultados, toasts e confirmações em regiões `aria-live` |

---

## 7. As 10 heurísticas de Nielsen

| # | Heurística | Aplicação no PokéWorld |
|---|---|---|
| 1 | **Visibilidade do status do sistema** | Esqueletos e Pokébola girando durante o carregamento; "1.025 Pokémon encontrados"; barra "Mostrando 24 de 151"; botões com indicador de envio; contador de favoritos no menu; avisos de conexão perdida/restabelecida |
| 2 | **Correspondência com o mundo real** | Linguagem de treinador ("Pokédex", "Área do treinador"); tipos com nomes oficiais em português; medidas em metros e quilos com vírgula decimal; ícones familiares (coração, lupa, lua/sol) |
| 3 | **Controle e liberdade do usuário** | "Desfazer" ao remover favoritos; chips para remover cada filtro; "Limpar tudo"; diálogo cancelável (Esc ou clique fora); botão "Voltar à Pokédex"; trilha de navegação; pausar o carrossel |
| 4 | **Consistência e padrões** | Mesmo cabeçalho, rodapé, cards e botões em todas as páginas; cor de cada tipo sempre igual; padrões WAI-ARIA para abas, carrossel e diálogos |
| 5 | **Prevenção de erros** | Validação ao sair do campo; requisitos de senha visíveis antes de enviar; confirmação antes de "Remover todos"; rascunho automático no contato; busca tolera acentos, maiúsculas e prefixos como "#" e "Nº" |
| 6 | **Reconhecer em vez de lembrar** | Filtros ativos sempre visíveis como chips; filtros guardados na URL; e-mail levado de uma aba para a outra no login; formulário de contato pré-preenchido; anterior/próximo com nome do Pokémon |
| 7 | **Flexibilidade e eficiência de uso** | Atalho `/` para buscar; busca rápida na página inicial; links diretos para tipos e regiões; "Pokémon aleatório"; arrastar no carrossel; links compartilháveis da Pokédex |
| 8 | **Estética e design minimalista** | Hierarquia clara, muito espaço em branco, cards com só o essencial (detalhes ficam na página do Pokémon), filtros recolhidos no celular |
| 9 | **Ajudar a reconhecer, diagnosticar e corrigir erros** | Mensagens em português dizendo o problema e a solução; resumo de erros com links para o campo; "Tentar novamente" em cada bloco que falhar; estado vazio com sugestões e botão de limpar |
| 10 | **Ajuda e documentação** | Dicas sob os campos; FAQ na página de contato; página de acessibilidade com tabela de atalhos; aviso explicando o login simulado e o idioma das descrições |

---

## 8. Responsividade

Abordagem *mobile-first* com pontos de quebra em 480, 640, 768, 960 e 1200 px:

- **Smartphones**: cards em 2 colunas compactas, menu "hambúrguer", filtros recolhíveis, carrossel com arrastar.
- **Tablets**: carrossel em duas colunas, filtros sempre visíveis, detalhes em 2 colunas.
- **Notebooks**: grade de 4 colunas, painéis de detalhes em 2–3 colunas (menu pelo botão "Menu").
- **Desktops (1200 px ou mais)**: menu completo com os 6 itens no cabeçalho.
- Também há estilos para **impressão** e para o **modo de cores forçadas** (alto contraste do Windows).

---

## 9. Bibliotecas e recursos externos

Nenhuma biblioteca ou framework JavaScript/CSS foi usado. Recursos externos:

| Recurso | Finalidade |
|---|---|
| [PokéAPI](https://pokeapi.co/) | Dados dos Pokémon (API REST pública e gratuita) |
| [PokeAPI/sprites](https://github.com/PokeAPI/sprites) | Artes oficiais (normal e shiny) |
| [Google Fonts](https://fonts.google.com/) | Fontes Fredoka, Nunito e Atkinson Hyperlegible |

Recursos nativos do navegador utilizados: `fetch` + `AbortController`, LocalStorage/SessionStorage, Web Crypto (SHA-256), `<dialog>`, atributo `inert`, Pointer Events, `color-mix()` no CSS.

---

## 10. Testes realizados

- Navegação completa em desktop e em largura de celular (375 px), sem rolagem horizontal.
- Busca por nome, número e com filtros combinados (ex.: tipo Fogo + Geração I + "char"), estado vazio e limpeza dos filtros.
- Detalhes de Charizard (fraqueza ×4 a Pedra, imunidade a Terrestre) e Eevee (8 evoluções ramificadas).
- Favoritar, remover, desfazer e persistência após recarregar.
- Cadastro com erros, cadastro válido, login com senha errada e correta, sair.
- Contato com erros e envio com sucesso.
- Tema claro/escuro, tamanho de fonte, alto contraste, menu móvel com Esc.
- Mega Evoluções: 97 cards carregados sem erro; filtros (ex.: tipo Dragão + "mudam de tipo"), ordem por maior total (Mega Mewtwo X/Y e Mega Rayquaza, 780), busca, estado vazio, descrição da habilidade ao expandir, link direto `#mega-...` e atalho a partir da página do Charizard; layout conferido no celular.
