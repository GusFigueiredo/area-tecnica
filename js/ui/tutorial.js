/* Tutorial da primeira carreira: o auxiliar técnico apresenta cada tela, em um tour único.
   "Próximo" avança no clique; segurando ~1 s, pula o tutorial inteiro. O botão "?" no topo refaz o trecho de uma tela. */
(function (AT) {
  'use strict';
  const UI = AT.ui, esc = UI.esc;
  const KEY = 'at.tutorialDone', HOLD_MS = 1000, TAP_MS = 250;

  function closestCard(sel) { return function () { const el = document.querySelector(sel); return el ? el.closest('.card') : null; }; }

  // [seção, tela, alvo (seletor ou função), fala]
  const STEPS = [
    ['inicio', 'inicio', null, 'Seja bem-vindo, professor! Antes do primeiro jogo, deixa eu te mostrar como as coisas funcionam por aqui.'],
    ['inicio', 'inicio', '.board-meter', 'Essa é a confiança da diretoria. Resultado e boas decisões fazem ela subir. Se chegar perto do zero, o cargo balança.'],
    ['inicio', 'inicio', '.card.next-match', 'Aqui fica o nosso próximo compromisso. Em "Avançar até o próximo jogo" o calendário anda até a bola rolar.'],
    ['inicio', 'inicio', '[data-tour="objetivos"]', 'A diretoria definiu metas para a temporada. Cumprir as metas é o melhor jeito de ganhar moral.'],
    ['inicio', 'inicio', '.card.press', 'Tudo o que acontece sai na imprensa: resultados, mercado, o que você fala nas entrevistas.'],
    ['elenco', 'elenco', '.pcard-wrap', 'Esse é o nosso grupo. Clicando no jogador você vê a ficha completa e a evolução dele.'],
    ['elenco', 'elenco', '.st-btn', 'Com a janela aberta, você decide quem fica, quem sai e quem vai rodar emprestado. Tudo é efetivado quando a janela fecha.'],
    ['elenco', 'elenco', '[data-action="open-market"]', 'Precisando de reforço, o mercado é aqui. Só lembra: rival direto não negocia titular com a gente.'],
    ['escalacao', 'escalacao', '.pitch', 'Aqui você monta o time. Jogador fora da posição de origem rende menos, então fica de olho na compatibilidade.'],
    ['escalacao', 'escalacao', function () { const f = document.querySelector('.formations'); return f ? f.closest('.card') : null; },
      'Formação e estilo de jogo mudam como o time se comporta em campo. Teste até achar a cara do grupo.'],
    ['calendario', 'calendario', '.cal-card', 'Todas as competições estão aqui: estadual, Brasileirão, copas. Dá para avançar direto até uma data.'],
    ['clube', 'clube', closestCard('.trophies'), 'A história do clube e as suas conquistas ficam guardadas aqui.'],
    ['tecnico', 'tecnico', '.grid-coach', 'Essa é a sua carreira. Ganhando, sua reputação sobe, e clubes maiores começam a ligar.'],
    ['tecnico', 'tecnico', '.ach-section', 'E aqui ficam suas conquistas. Algumas são secretas…'],
    ['fim', 'inicio', '[data-action="advance-next"]', 'É isso, professor. O resto a gente aprende jogando. Bora pro primeiro jogo?']
  ].map(function (d) { return { sec: d[0], view: d[1], target: d[2], text: d[3] }; });

  const SECTIONS = [['inicio', 'Início'], ['elenco', 'Elenco'], ['escalacao', 'Escalação'], ['calendario', 'Calendário'], ['clube', 'Clube'], ['tecnico', 'Técnico']];

  let T = null; // tour em andamento

  function done() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function markDone() { try { localStorage.setItem(KEY, '1'); } catch (e) { /* sem storage */ } }

  function start(app, sec) {
    stop(false);
    const steps = sec ? STEPS.filter(function (s) { return s.sec === sec; }) : STEPS;
    if (!steps.length) return;
    T = { app: app, steps: steps, i: 0, full: !sec, back: app.view };
    const el = document.createElement('div');
    el.id = 'tour';
    el.innerHTML = '<div class="tour-block"></div><div class="tour-spot"></div><div class="tour-bubble" role="dialog" aria-live="polite"></div>';
    document.body.appendChild(el);
    T.el = el;
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', cancelHold);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); }); // celular: segurar não abre o menu
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    go(0);
  }

  function stop(finished) {
    if (!T) return;
    const t = T;
    T = null;
    cancelHold();
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('keyup', onKeyUp, true);
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place, true);
    if (t.el) { t.el.classList.add('out'); setTimeout(function () { t.el.remove(); }, 250); }
    if (t.full && finished !== false) markDone();
    if (!t.full && t.app.view !== t.back) location.hash = '#' + t.back; // seção: volta para onde estava
  }

  function findTarget(step) {
    if (!step.target) return null;
    const el = typeof step.target === 'function' ? step.target() : document.querySelector(step.target);
    return el && el.offsetParent !== null ? el : null;
  }

  function go(i) {
    if (!T) return;
    T.i = Math.max(0, Math.min(i, T.steps.length - 1));
    const step = T.steps[T.i];
    if (T.app.view !== step.view) location.hash = '#' + step.view; // o app re-renderiza a tela
    T.el.classList.add('moving');
    setTimeout(function () {
      if (!T) return;
      const tg = findTarget(step);
      T.target = tg;
      if (tg) tg.scrollIntoView({ block: 'center', behavior: 'smooth' });
      bubble(step);
      setTimeout(function () { if (T) { place(); T.el.classList.remove('moving'); } }, tg ? 380 : 30);
    }, T.app.view !== step.view ? 160 : 40);
  }

  function bubble(step) {
    const last = T.i === T.steps.length - 1;
    const b = T.el.querySelector('.tour-bubble');
    b.innerHTML = '<div class="row-between"><span class="eyebrow">AUXILIAR TÉCNICO</span><span class="tiny muted">' + (T.i + 1) + '/' + T.steps.length + '</span></div>' +
      '<p class="tour-text">' + esc(step.text) + '</p>' +
      '<div class="tour-foot"><button class="linkbtn small tour-back" data-tour-act="back"' + (T.i ? '' : ' disabled') + '>← Voltar</button>' +
      '<div class="tour-next-wrap"><button class="btn primary tour-next" data-tour-act="next"><span class="tour-hold"></span><span class="tour-label">' +
      (last ? (T.full ? 'Bora! →' : 'Entendi') : 'Próximo →') + '</span></button>' +
      '<span class="tiny muted tour-hint">' + (T.full ? 'segure para pular o tutorial' : 'segure para sair') + '</span></div></div>';
  }

  // posiciona o recorte (spotlight) no alvo e o balão ao lado dele
  function place() {
    if (!T) return;
    const spot = T.el.querySelector('.tour-spot'), b = T.el.querySelector('.tour-bubble');
    const vw = window.innerWidth, vh = window.innerHeight, pad = 8, gap = 14;
    const bw = Math.min(380, vw - 24);
    b.style.width = bw + 'px';
    if (!T.target || !document.body.contains(T.target)) {
      T.target = T.steps[T.i] ? findTarget(T.steps[T.i]) : null;
    }
    if (!T.target) {
      spot.style.display = 'none'; T.el.classList.add('no-spot');
      b.style.left = Math.round((vw - bw) / 2) + 'px'; b.style.top = Math.round(vh / 2 - b.offsetHeight / 2) + 'px';
      return;
    }
    T.el.classList.remove('no-spot');
    const r = T.target.getBoundingClientRect();
    const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
    const w = Math.min(vw - 8, r.right + pad) - x, h = Math.min(vh - 8, r.bottom + pad) - y;
    spot.style.display = 'block';
    spot.style.left = x + 'px'; spot.style.top = y + 'px'; spot.style.width = w + 'px'; spot.style.height = h + 'px';
    const bh = b.offsetHeight;
    let top, left;
    if (y + h + gap + bh < vh - 8) top = y + h + gap;            // embaixo
    else if (y - gap - bh > 8) top = y - gap - bh;               // em cima
    else top = Math.max(8, Math.min(vh - bh - 8, y + h / 2 - bh / 2));
    if (top === y + h + gap || top === y - gap - bh) left = Math.max(12, Math.min(vw - bw - 12, x + w / 2 - bw / 2));
    else left = x + w + gap + bw < vw - 8 ? x + w + gap : Math.max(12, x - gap - bw); // ao lado
    b.style.left = Math.round(left) + 'px'; b.style.top = Math.round(top) + 'px';
  }

  // ---------- clicar avança, segurar pula ----------
  function startHold() {
    if (!T || T.holdT) return;
    const btn = T.el.querySelector('.tour-next');
    T.holdAt = performance.now();
    btn.classList.add('holding');
    T.holdT = setTimeout(function () { T && (T.holdT = null); stop(true); }, HOLD_MS);
  }
  function cancelHold() {
    if (!T) return 0;
    const held = T.holdAt ? performance.now() - T.holdAt : 0;
    clearTimeout(T.holdT); T.holdT = null; T.holdAt = 0;
    const btn = T.el && T.el.querySelector('.tour-next');
    if (btn) btn.classList.remove('holding');
    return held;
  }
  function next() {
    if (!T) return;
    if (T.i >= T.steps.length - 1) stop(true); else go(T.i + 1);
  }
  function onDown(e) {
    const a = e.target.closest('[data-tour-act]');
    if (a && a.dataset.tourAct === 'next') {
      e.preventDefault();
      try { a.setPointerCapture(e.pointerId); } catch (err) { /* navegador antigo */ }
      startHold();
    }
  }
  function onUp(e) {
    const a = e.target.closest('[data-tour-act]');
    if (!a) return;
    if (a.dataset.tourAct === 'back') { if (T && T.i) go(T.i - 1); return; }
    if (a.dataset.tourAct === 'next' && T && T.holdAt) {
      const held = cancelHold();
      if (held < TAP_MS) next(); // clique rápido = próximo; segurou e soltou antes de 1 s = nada
    }
  }
  function onKey(e) {
    if (!T) return;
    e.stopPropagation();
    if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); if (!e.repeat) next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); if (T.i) go(T.i - 1); }
    else if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) startHold(); }
  }
  function onKeyUp(e) { if (T && e.key === 'Escape') cancelHold(); }

  // ---------- quando começar ----------
  // chamado depois de cada render: começa o tour na primeira carreira, quando não há tela de evento na frente
  function maybeStart(app) {
    if (!app.tutorialPending || T || !app.state || app.advancing) return;
    if (app.state.events && app.state.events.pending.length) return;
    if (document.getElementById('match') || document.getElementById('modal')) return;
    if (app.view !== 'inicio') return;
    app.tutorialPending = false;
    setTimeout(function () { start(app); }, 450);
  }

  // ---------- botão "?" ----------
  function helpButton() { return '<button class="help-btn" data-action="help-menu" title="Rever o tutorial de uma tela">?</button>'; }
  function helpMenu(app, el) {
    const old = document.getElementById('help-pop');
    if (old) { old.remove(); return; }
    const pop = document.createElement('div');
    pop.id = 'help-pop';
    pop.innerHTML = '<div class="eyebrow-sm">REVER O TUTORIAL</div>' + SECTIONS.map(function (s) {
      return '<button class="help-item" data-action="tour-section" data-sec="' + s[0] + '">' + s[1] + '</button>';
    }).join('') + '<button class="help-item all" data-action="tour-section" data-sec="">Tutorial completo</button>';
    document.body.appendChild(pop);
    const r = el.getBoundingClientRect();
    pop.style.top = Math.round(r.bottom + 8) + 'px';
    pop.style.right = Math.round(window.innerWidth - r.right) + 'px';
    setTimeout(function () {
      document.addEventListener('click', function close(e) { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('click', close, true); } }, true);
    }, 0);
  }

  UI.tutorial = { start: start, stop: stop, maybeStart: maybeStart, done: done, helpButton: helpButton, helpMenu: helpMenu,
    running: function () { return !!T; }, STEPS: STEPS, SECTIONS: SECTIONS };
})(window.AT);
