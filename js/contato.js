
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const root = document.querySelector('[data-contato]');
  if (!root) return;

  const { ui, forms, auth } = window.PokeWorld;
  const form = root.querySelector('#form-contato');
  const wrap = root.querySelector('#contato-form-wrap');
  const sucesso = root.querySelector('#contato-sucesso');
  const contador = root.querySelector('#mensagem-contador');
  const avisoRascunho = root.querySelector('#rascunho-aviso');
  const DRAFT_KEY = 'pokeworld:rascunho-contato';
  const MIN = 20;
  const MAX = 1000;

  const validadores = {
    nome: (v) => {
      const nome = v.trim();
      if (!nome) return 'Informe seu nome.';
      if (nome.length < 3) return 'O nome deve ter pelo menos 3 caracteres.';
      if (!/^[A-Za-zÀ-ÿ'´`^~\s.-]+$/.test(nome)) return 'Use apenas letras e espaços no nome.';
      return '';
    },
    email: (v) => {
      if (!v.trim()) return 'Informe seu e-mail para que possamos responder.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) return 'Digite um e-mail válido, como nome@exemplo.com.';
      return '';
    },
    assunto: (v) => (v ? '' : 'Escolha o assunto da mensagem.'),
    mensagem: (v) => {
      const tamanho = v.trim().length;
      if (!tamanho) return 'Escreva sua mensagem.';
      if (tamanho < MIN) return `A mensagem precisa ter pelo menos ${MIN} caracteres (faltam ${MIN - tamanho}).`;
      if (tamanho > MAX) return `A mensagem pode ter no máximo ${MAX} caracteres.`;
      return '';
    },
  };

  function validarCampo(input) {
    const erro = validadores[input.name](input.value);
    forms.setError(input, erro);
    input.classList.toggle('is-valid', !erro);
    return erro;
  }

  function atualizarContador() {
    const tamanho = form.mensagem.value.trim().length;
    contador.textContent = `${tamanho}/${MAX} caracteres${tamanho < MIN ? ` · mínimo ${MIN}` : ''}`;
    contador.classList.toggle('is-over', tamanho > MAX);
  }

  function salvarRascunho() {
    const dados = { nome: form.nome.value, email: form.email.value, assunto: form.assunto.value, mensagem: form.mensagem.value };
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(dados)); } catch (e) {  }
  }

  function restaurarRascunho() {
    try {
      const dados = JSON.parse(sessionStorage.getItem(DRAFT_KEY));
      if (dados && (dados.mensagem || dados.nome)) {
        Object.entries(dados).forEach(([campo, valor]) => { if (form[campo] && valor) form[campo].value = valor; });
        avisoRascunho.hidden = false;
        return true;
      }
    } catch (e) {  }
    return false;
  }

  if (!restaurarRascunho()) {
    const sessao = auth.getSession();
    if (sessao) {
      form.nome.value = sessao.nome || '';
      form.email.value = sessao.email;
    }
  }
  atualizarContador();

  form.addEventListener('blur', (event) => {
    const input = event.target;
    if (validadores[input.name] && input.value) validarCampo(input);
  }, true);

  form.addEventListener('input', (event) => {
    const input = event.target;
    if (input.name === 'mensagem') atualizarContador();
    if (validadores[input.name] && input.getAttribute('aria-invalid') === 'true') validarCampo(input);
    salvarRascunho();
  });
  form.addEventListener('change', salvarRascunho);

  root.querySelector('#descartar-rascunho').addEventListener('click', () => {
    form.reset();
    try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) {  }
    form.querySelectorAll('.input, .select, .textarea').forEach((el) => { forms.setError(el, ''); el.classList.remove('is-valid'); });
    avisoRascunho.hidden = true;
    atualizarContador();
    form.nome.focus();
    ui.announce('Rascunho descartado. O formulário está vazio.');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const erros = [];
    ['nome', 'email', 'assunto', 'mensagem'].forEach((campo) => {
      const mensagem = validarCampo(form[campo]);
      if (mensagem) erros.push({ input: form[campo], message: mensagem });
    });
    if (erros.length) {
      forms.showSummary(form, erros);
      return;
    }
    forms.showSummary(form, []);

    const botao = form.querySelector('[type="submit"]');
    forms.setLoading(botao, true);
    await new Promise((r) => setTimeout(r, 1000));

    const protocolo = `PW-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const assuntoTexto = form.assunto.options[form.assunto.selectedIndex].text;
    const registro = {
      protocolo,
      nome: form.nome.value.trim(),
      email: form.email.value.trim(),
      assunto: assuntoTexto,
      mensagem: form.mensagem.value.trim(),
      enviadoEm: new Date().toISOString(),
    };
    try {
      const historico = JSON.parse(localStorage.getItem('pokeworld:mensagens') || '[]');
      historico.push(registro);
      localStorage.setItem('pokeworld:mensagens', JSON.stringify(historico));
      sessionStorage.removeItem(DRAFT_KEY);
    } catch (e) {  }

    forms.setLoading(botao, false);
    mostrarSucesso(registro);
  });

  function mostrarSucesso(r) {
    wrap.hidden = true;
    sucesso.hidden = false;
    sucesso.innerHTML = `
      <div class="success-panel__icon" aria-hidden="true">${ui.icon('check')}</div>
      <h2 id="sucesso-titulo">Mensagem enviada com sucesso!</h2>
      <p>Obrigado, ${ui.esc(r.nome.split(' ')[0])}! Responderemos em até 2 dias úteis no e-mail informado.</p>
      <dl class="summary-list" aria-label="Resumo da mensagem">
        <div><dt>Protocolo</dt><dd>${ui.esc(r.protocolo)}</dd></div>
        <div><dt>E-mail</dt><dd>${ui.esc(r.email)}</dd></div>
        <div><dt>Assunto</dt><dd>${ui.esc(r.assunto)}</dd></div>
      </dl>
      <div class="state__actions">
        <button type="button" class="btn btn--primary" id="nova-mensagem">${ui.icon('send')} Enviar outra mensagem</button>
        <a class="btn btn--ghost" href="pokedex.html">Voltar para a Pokédex</a>
      </div>`;
    sucesso.focus();
    ui.toast({ type: 'success', message: `Mensagem enviada! Protocolo ${r.protocolo}.` });

    sucesso.querySelector('#nova-mensagem').addEventListener('click', () => {
      form.assunto.value = '';
      form.mensagem.value = '';
      form.querySelectorAll('.is-valid').forEach((el) => el.classList.remove('is-valid'));
      atualizarContador();
      avisoRascunho.hidden = true;
      sucesso.hidden = true;
      wrap.hidden = false;
      form.assunto.focus();
    });
  }
});
