
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const root = document.querySelector('[data-auth]');
  if (!root) return;

  const PW = window.PokeWorld;
  const { ui, auth, forms, url } = PW;
  const USERS_KEY = 'pokeworld:usuarios';
  const $ = (selector) => root.querySelector(selector);

  const formEntrar = $('#form-entrar');
  const formCadastro = $('#form-cadastro');
  const areaForms = $('#auth-forms');
  const areaPerfil = $('#auth-perfil');

  function lerUsuarios() {
    try {
      const lista = JSON.parse(localStorage.getItem(USERS_KEY));
      return Array.isArray(lista) ? lista : [];
    } catch (e) {
      return [];
    }
  }

  function salvarUsuarios(lista) {
    localStorage.setItem(USERS_KEY, JSON.stringify(lista));
  }

  function gerarSalt() {
    const bytes = new Uint8Array(16);
    (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(bytes) : bytes.forEach((_, i) => { bytes[i] = Math.floor(Math.random() * 256); });
    return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function gerarHash(senha, salt) {
    const dados = new TextEncoder().encode(`${salt}:${senha}`);
    if (window.crypto && window.crypto.subtle) {
      const buffer = await window.crypto.subtle.digest('SHA-256', dados);
      return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381;
    dados.forEach((c) => { h = ((h << 5) + h + c) >>> 0; });
    return `djb2-${h.toString(16)}`;
  }

  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function requisitosSenha(senha) {
    return {
      tamanho: senha.length >= 8,
      letra: /[a-zA-ZÀ-ÿ]/.test(senha),
      numero: /\d/.test(senha),
    };
  }

  const validadores = {
    email: (v) => {
      if (!v.trim()) return 'Informe seu e-mail.';
      if (!EMAIL_RE.test(v.trim())) return 'Digite um e-mail válido, como treinador@exemplo.com.';
      return '';
    },
    senhaLogin: (v) => (v ? '' : 'Informe sua senha.'),
    nome: (v) => {
      const nome = v.trim();
      if (nome && nome.length < 2) return 'O nome deve ter pelo menos 2 caracteres.';
      if (nome.length > 30) return 'Use no máximo 30 caracteres.';
      return '';
    },
    senha: (v) => {
      if (!v) return 'Crie uma senha.';
      const r = requisitosSenha(v);
      if (!r.tamanho || !r.letra || !r.numero) return 'A senha precisa ter pelo menos 8 caracteres, com letras e números.';
      return '';
    },
    confirmar: (v, form) => {
      if (!v) return 'Confirme sua senha.';
      if (v !== form.querySelector('[name="senha"]').value) return 'As senhas não coincidem. Digite a mesma senha nos dois campos.';
      return '';
    },
  };

  function validarCampo(input) {
    const regra = validadores[input.dataset.validar];
    if (!regra) return '';
    const erro = regra(input.value, input.form);
    forms.setError(input, erro);
    if (!erro && input.value) input.classList.add('is-valid');
    return erro;
  }

  function validarFormulario(form) {
    const erros = [];
    form.querySelectorAll('[data-validar]').forEach((input) => {
      const mensagem = validarCampo(input);
      if (mensagem) erros.push({ input, message: mensagem });
    });
    return erros;
  }

  [formEntrar, formCadastro].forEach((form) => {
    form.addEventListener('blur', (event) => {
      const input = event.target;
      if (input.matches('[data-validar]') && (input.value || input.dataset.tocado)) {
        input.dataset.tocado = '1';
        validarCampo(input);
      }
    }, true);
    form.addEventListener('input', (event) => {
      const input = event.target;
      if (input.matches('[data-validar]') && input.getAttribute('aria-invalid') === 'true') validarCampo(input);
      if (input.name === 'senha' && form === formCadastro) {
        const confirmar = form.querySelector('[name="confirmar"]');
        if (confirmar.value) validarCampo(confirmar);
      }
    });
  });

  root.querySelectorAll('.pw-toggle').forEach((button) => {
    const input = document.getElementById(button.getAttribute('aria-controls'));
    button.innerHTML = ui.icon('eye');
    button.addEventListener('click', () => {
      const mostrar = input.type === 'password';
      input.type = mostrar ? 'text' : 'password';
      button.setAttribute('aria-pressed', String(mostrar));
      button.innerHTML = ui.icon(mostrar ? 'eye-off' : 'eye');
      input.focus();
    });
  });

  const senhaCadastro = $('#cad-senha');
  const forca = $('#forca-senha');
  const NIVEIS = ['—', 'Fraca', 'Razoável', 'Boa', 'Forte'];

  senhaCadastro.addEventListener('input', () => {
    const senha = senhaCadastro.value;
    const req = requisitosSenha(senha);
    Object.entries(req).forEach(([chave, ok]) => {
      const item = root.querySelector(`[data-req="${chave}"]`);
      item.classList.toggle('is-met', ok);
      item.querySelector('.req__estado').textContent = ok ? ' — atendido' : ' — pendente';
    });
    let pontos = 0;
    if (senha) {
      pontos = Object.values(req).filter(Boolean).length;
      if (senha.length >= 12 && /[^a-zA-Z0-9]/.test(senha) && pontos === 3) pontos = 4;
      else if (pontos === 3 && senha.length >= 10) pontos = 3;
      else pontos = Math.max(1, pontos - (senha.length < 8 ? 1 : 0));
    }
    const nivelAnterior = forca.dataset.nivel;
    forca.dataset.nivel = String(pontos);
    if (nivelAnterior !== String(pontos)) {
      forca.querySelector('.strength__label').textContent = `Força da senha: ${NIVEIS[pontos]}`;
    }
  });

  const abas = [...root.querySelectorAll('[role="tab"]')];

  function ativarAba(nome, { focar = false } = {}) {
    abas.forEach((aba) => {
      const ativa = aba.id === `tab-${nome}`;
      aba.setAttribute('aria-selected', String(ativa));
      aba.tabIndex = ativa ? 0 : -1;
      document.getElementById(aba.getAttribute('aria-controls')).hidden = !ativa;
      if (ativa && focar) aba.focus();
    });
    history.replaceState(null, '', nome === 'cadastro' ? '#cadastro' : window.location.pathname + window.location.search);
  }

  abas.forEach((aba, i) => {
    aba.addEventListener('click', () => ativarAba(aba.id.replace('tab-', '')));
    aba.addEventListener('keydown', (event) => {
      let alvo = null;
      if (event.key === 'ArrowRight') alvo = abas[(i + 1) % abas.length];
      if (event.key === 'ArrowLeft') alvo = abas[(i - 1 + abas.length) % abas.length];
      if (event.key === 'Home') alvo = abas[0];
      if (event.key === 'End') alvo = abas[abas.length - 1];
      if (alvo) {
        event.preventDefault();
        ativarAba(alvo.id.replace('tab-', ''), { focar: true });
      }
    });
  });

  root.addEventListener('click', (event) => {
    const link = event.target.closest('[data-ir-para]');
    if (!link) return;
    const destino = link.dataset.irPara;
    ativarAba(destino, { focar: true });

    const origem = destino === 'cadastro' ? '#login-email' : '#cad-email';
    const alvo = destino === 'cadastro' ? '#cad-email' : '#login-email';
    if ($(origem).value && !$(alvo).value) $(alvo).value = $(origem).value;
  });

  if (window.location.hash === '#cadastro') ativarAba('cadastro');

  $('#esqueci-senha').addEventListener('click', () => {
    ui.toast({
      type: 'info',
      message: 'Como este é um login simulado, não há recuperação de senha. Crie uma nova conta com outro e-mail.',
      duration: 8000,
    });
  });

  formEntrar.addEventListener('submit', async (event) => {
    event.preventDefault();
    const erros = validarFormulario(formEntrar);
    if (erros.length) {
      forms.showSummary(formEntrar, erros);
      return;
    }
    forms.showSummary(formEntrar, []);

    const botao = formEntrar.querySelector('[type="submit"]');
    forms.setLoading(botao, true);
    await esperar(700);

    const email = formEntrar.email.value.trim().toLowerCase();
    const usuario = lerUsuarios().find((u) => u.email === email);
    const senhaOk = usuario && (await gerarHash(formEntrar.senha.value, usuario.salt)) === usuario.hash;
    forms.setLoading(botao, false);

    if (!senhaOk) {

      forms.showSummary(formEntrar, [{ input: formEntrar.email, message: 'E-mail ou senha incorretos. Confira os dados ou crie uma conta.' }]);
      formEntrar.senha.value = '';
      return;
    }

    auth.setSession(usuario, formEntrar.lembrar.checked);
    concluir(`Bem-vindo(a) de volta, ${auth.displayName(auth.getSession())}!`);
  });

  formCadastro.addEventListener('submit', async (event) => {
    event.preventDefault();
    const erros = validarFormulario(formCadastro);
    const email = formCadastro.email.value.trim().toLowerCase();

    if (!erros.length && lerUsuarios().some((u) => u.email === email)) {
      forms.setError(formCadastro.email, 'Já existe uma conta com este e-mail. Use a aba “Entrar”.');
      erros.push({ input: formCadastro.email, message: 'Já existe uma conta com este e-mail. Use a aba “Entrar”.' });
    }
    if (erros.length) {
      forms.showSummary(formCadastro, erros);
      return;
    }
    forms.showSummary(formCadastro, []);

    const botao = formCadastro.querySelector('[type="submit"]');
    forms.setLoading(botao, true);
    await esperar(800);

    const salt = gerarSalt();
    const usuario = {
      email,
      nome: formCadastro.nome.value.trim(),
      salt,
      hash: await gerarHash(formCadastro.senha.value, salt),
      criadoEm: Date.now(),
    };
    try {
      salvarUsuarios(lerUsuarios().concat(usuario));
    } catch (e) {
      forms.setLoading(botao, false);
      ui.toast({ type: 'error', message: 'Não foi possível salvar a conta neste navegador (armazenamento indisponível).' });
      return;
    }
    forms.setLoading(botao, false);
    formCadastro.reset();
    auth.setSession(usuario, true);
    concluir(`Conta criada com sucesso! Boas-vindas, ${auth.displayName(auth.getSession())}!`);
  });

  function concluir(mensagem) {
    const voltar = new URLSearchParams(window.location.search).get('voltar');

    if (voltar && /^[a-z0-9_\-./?=&]+$/i.test(voltar) && !voltar.includes('//')) {
      ui.flash({ type: 'success', message: mensagem });
      window.location.href = voltar;
      return;
    }
    ui.toast({ type: 'success', message: mensagem });
    mostrarPerfil(true);
  }

  function iniciais(nome) {
    return nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
  }

  function mostrarPerfil(focar = false) {
    const sessao = auth.getSession();
    if (!sessao) {
      areaPerfil.hidden = true;
      areaForms.hidden = false;
      return;
    }
    const nome = auth.displayName(sessao);
    const desde = new Date(sessao.desde).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
    const totalFav = PW.favoritos ? PW.favoritos.count() : 0;

    areaForms.hidden = true;
    areaPerfil.hidden = false;
    areaPerfil.innerHTML = `
      <div class="profile-card">
        <div class="profile-card__avatar" aria-hidden="true">${ui.esc(iniciais(nome))}</div>
        <div>
          <h2 id="perfil-titulo" tabindex="-1">Olá, ${ui.esc(nome)}!</h2>
          <p class="muted">${ui.esc(sessao.email)}</p>
        </div>
        <dl class="profile-stats">
          <div><dt>Treinador desde</dt><dd>${desde}</dd></div>
          <div><dt>Favoritos</dt><dd>${totalFav}</dd></div>
        </dl>
        <div class="profile-actions">
          <a class="btn btn--primary" href="${url.page('favoritos')}">${ui.icon('heart')} Meus favoritos</a>
          <a class="btn btn--secondary" href="${url.page('pokedex')}">${ui.icon('grid')} Explorar Pokédex</a>
          <button type="button" class="btn btn--ghost" id="sair">${ui.icon('logout')} Sair da conta</button>
        </div>
      </div>`;

    if (focar) areaPerfil.querySelector('#perfil-titulo').focus();

    areaPerfil.querySelector('#sair').addEventListener('click', async () => {
      const ok = await ui.confirm({
        title: 'Sair da conta?',
        message: 'Seus favoritos continuarão salvos neste navegador.',
        confirmLabel: 'Sair',
      });
      if (!ok) return;
      auth.logout();
      ui.toast({ type: 'info', message: 'Você saiu da sua conta. Até a próxima, treinador(a)!' });
      mostrarPerfil();
      ativarAba('entrar', { focar: true });
    });
  }

  mostrarPerfil();
});
