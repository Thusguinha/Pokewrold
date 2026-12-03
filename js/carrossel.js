
(function () {
  'use strict';

  const PW = (window.PokeWorld = window.PokeWorld || {});

  function create(root, items, { interval = 6500 } = {}) {
    if (!root || !items || !items.length) return null;
    const { ui, api, url } = PW;
    const total = items.length;
    const trackId = `${root.id || 'carrossel'}-trilho`;

    let index = 0;
    let timer = null;
    let userPaused = ui.prefersReducedMotion();
    let hovering = false;
    let focused = false;

    const slideHTML = (p, i) => {
      const name = ui.esc(p.name);
      return `
        <li class="carousel__slide" data-type="${p.types[0]}" role="group" aria-roledescription="slide" aria-label="${i + 1} de ${total}: ${name}">
          <div class="slide__content">
            <p class="slide__eyebrow">${api.formatNumber(p.id)} · ${ui.esc(p.genus)}</p>
            <h3 class="slide__title">${name}</h3>
            ${ui.typeList(p.types, 'type-list--lg')}
            <p class="slide__text">${ui.esc(p.descriptions[0].text)}</p>
            <dl class="slide__facts">
              <div><dt>Altura</dt><dd>${api.formatHeight(p.height)}</dd></div>
              <div><dt>Peso</dt><dd>${api.formatWeight(p.weight)}</dd></div>
              <div><dt>Região</dt><dd>${api.regionOf(p.id).nome}</dd></div>
            </dl>
            <div class="slide__actions">
              <a class="btn btn--primary" href="${url.pokemon(p.id)}">Ver detalhes<span class="sr-only"> de ${name}</span>${ui.icon('arrow-right')}</a>
              ${ui.favButton(p)}
            </div>
          </div>
          <div class="slide__media">
            <img class="slide__img poke-img" src="${api.art(p.id)}" alt="Arte oficial de ${name}" width="360" height="360" draggable="false"${i === 0 ? ' fetchpriority="high"' : ''}>
          </div>
        </li>`;
    };

    root.innerHTML = `
      <div class="carousel__viewport">
        <ul class="carousel__track" id="${trackId}" aria-live="off">
          ${items.map(slideHTML).join('')}
        </ul>
      </div>
      <div class="carousel__controls">
        <button type="button" class="carousel__btn carousel__toggle">${ui.icon('pause', 'icon-pause')}${ui.icon('play', 'icon-play')}</button>
        <div class="carousel__dots" role="group" aria-label="Escolher slide">
          ${items.map((p, i) => `<button type="button" class="carousel__dot" data-slide="${i}" aria-controls="${trackId}" aria-label="Slide ${i + 1}: ${ui.esc(p.name)}"></button>`).join('')}
        </div>
        <div class="carousel__arrows">
          <button type="button" class="carousel__btn" data-dir="prev" aria-controls="${trackId}" aria-label="Slide anterior">${ui.icon('chevron-left')}</button>
          <button type="button" class="carousel__btn" data-dir="next" aria-controls="${trackId}" aria-label="Próximo slide">${ui.icon('chevron-right')}</button>
        </div>
      </div>`;

    const viewport = root.querySelector('.carousel__viewport');
    const track = root.querySelector('.carousel__track');
    const slides = [...track.children];
    const dots = [...root.querySelectorAll('.carousel__dot')];
    const toggle = root.querySelector('.carousel__toggle');

    function render() {
      track.style.transform = `translateX(${-index * 100}%)`;
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', String(!active));
        slide.inert = !active;
      });
      dots.forEach((dot, i) => {
        if (i === index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    }

    function goTo(i, { byUser = false } = {}) {
      index = (i + total) % total;

      track.setAttribute('aria-live', byUser ? 'polite' : 'off');
      render();
    }
    const next = (opts) => goTo(index + 1, opts);
    const prev = (opts) => goTo(index - 1, opts);

    function stop() {
      clearInterval(timer);
      timer = null;
    }
    function start() {
      stop();
      if (userPaused || hovering || focused || document.hidden || ui.prefersReducedMotion()) return;
      timer = setInterval(() => next(), interval);
    }
    function syncToggle() {
      root.classList.toggle('is-paused', userPaused);
      toggle.setAttribute('aria-label', userPaused ? 'Iniciar rotação automática dos slides' : 'Pausar rotação automática dos slides');
    }

    toggle.addEventListener('click', () => {
      userPaused = !userPaused;
      syncToggle();
      if (userPaused) stop();
      else { focused = false; start(); }
      ui.announce(userPaused ? 'Rotação automática pausada.' : 'Rotação automática iniciada.');
    });

    root.querySelector('[data-dir="prev"]').addEventListener('click', () => prev({ byUser: true }));
    root.querySelector('[data-dir="next"]').addEventListener('click', () => next({ byUser: true }));
    dots.forEach((dot) => dot.addEventListener('click', () => goTo(Number(dot.dataset.slide), { byUser: true })));

    root.addEventListener('mouseenter', () => { hovering = true; stop(); });
    root.addEventListener('mouseleave', () => { hovering = false; start(); });
    root.addEventListener('focusin', () => { focused = true; stop(); });
    root.addEventListener('focusout', (event) => {
      if (!root.contains(event.relatedTarget)) { focused = false; start(); }
    });
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    if (PW.a11y) PW.a11y.onChange((s) => { if (s.movimento) { userPaused = true; syncToggle(); stop(); } });

    root.querySelector('.carousel__controls').addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      if (event.key === 'ArrowRight') next({ byUser: true });
      else prev({ byUser: true });
      if (event.target.classList.contains('carousel__dot')) dots[index].focus();
    });

    let startX = 0;
    let startY = 0;
    let deltaX = 0;
    let dragging = false;
    let moved = false;
    let pointerId = null;

    viewport.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      dragging = true;
      moved = false;
      startX = event.clientX;
      startY = event.clientY;
      deltaX = 0;
      pointerId = event.pointerId;
    });

    viewport.addEventListener('pointermove', (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      deltaX = event.clientX - startX;
      const deltaY = event.clientY - startY;
      if (!moved && Math.abs(deltaX) > 8 && Math.abs(deltaX) > Math.abs(deltaY)) {
        moved = true;
        stop();
        track.classList.add('is-dragging');
        try { viewport.setPointerCapture(pointerId); } catch (e) {  }
      }
      if (moved) track.style.transform = `translateX(calc(${-index * 100}% + ${deltaX}px))`;
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      track.classList.remove('is-dragging');
      if (moved && Math.abs(deltaX) > Math.min(80, viewport.clientWidth * 0.15)) {
        if (deltaX < 0) next({ byUser: true });
        else prev({ byUser: true });
      } else {
        render();
      }
      start();
    }
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);

    viewport.addEventListener('click', (event) => {
      if (moved) {
        event.preventDefault();
        event.stopPropagation();
        moved = false;
      }
    }, true);

    syncToggle();
    render();
    start();

    return { goTo, next, prev, start, stop };
  }

  PW.Carousel = { create };
})();
