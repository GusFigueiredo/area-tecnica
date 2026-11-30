/* Aplicação: estado atual, navegação por hash, ações da interface e autosave. */
(function (AT) {
  'use strict';
  const UI = AT.ui, C = AT.career, ST = AT.storage, U = AT.util;
  const VIEWS = ['inicio', 'elenco', 'escalacao', 'calendario', 'clube', 'tecnico', 'classificacao'];

  const app = AT.app = { state: null, view: 'inicio', ui: {} };

  // Salvar compacta o save (LZ, ~0,2 s): fica fora do clique. Agenda para um momento ocioso e salva na hora
  // ao sair da página/aba ou ao voltar para a lista de carreiras.
  let saveTimer = null;
  function saveNow() { if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; } if (app.state) ST.save(app.state); }
  function save() {
    if (!app.state) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      const run = function () { if (app.state) ST.save(app.state); UI.savedAt && UI.savedAt(); };
      if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 3000 }); else run();
    }, 1200);
  }
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') saveNow(); });

  function render() {
    const root = document.getElementById('app');
    if (!app.state) {
      UI.eventos.hide();
      document.body.classList.add('is-start');
      root.innerHTML = UI.screens.inicial.render(app);
      bindImport();
      return;
    }
    document.body.classList.remove('is-start');
    const y = window.scrollY;
    root.innerHTML = UI.header(app) + '<main class="page">' + UI.screens[app.view].render(app) + '</main>' + UI.footer(app);
    window.scrollTo(0, y);
    UI.limitRows(root);
    if (UI.conquistas) { UI.conquistas.attach(app); UI.conquistas.pump(); }
    if (UI.tutorial) UI.tutorial.maybeStart(app);
    // números sobem animados só quando a tela é aberta (não a cada clique ou dia avançado)
    const key = app.state.id + ':' + app.view;
    if (app.countKey !== key && !app.advancing && UI.festa) UI.festa.countUp(root.querySelector('main'));
    app.countKey = key;
    if (!app.advancing) UI.eventos.show(app); else UI.eventos.hide();
  }

  app.render = function () { render(); };

  function route() {
    const h = (location.hash || '#inicio').slice(1);
    const v = VIEWS.indexOf(h) >= 0 ? h : 'inicio';
    if (v !== app.view) { app.view = v; window.scrollTo(0, 0); }
    if (v === 'calendario' && !app.ui.calSelected && app.state) app.ui.calSelected = app.state.date;
    render();
  }

  function startCareer(state) {
    AT.events.ensure(state);
    app.state = state;
    app.ui = { calSelected: state.date };
    window.scrollTo(0, 0);
    save();
    if (location.hash !== '#inicio') location.hash = '#inicio'; else route();
  }

  function openMatch() {
    const out = C.playUserMatch(app.state);
    if (!out) { UI.toast('Não há jogo hoje.'); return; }
    save();
    UI.screens.partida.open(app, out.fixture, out.result, function () {
      app.ui.calSelected = app.state.date;
      app.ui.newsPage = 0;
      if (location.hash !== '#inicio') location.hash = '#inicio'; else render();
    });
  }

  // ---------- Avanço de tempo dia a dia (0,65 s por dia) ----------
  // Início: 0,65 s por dia. Calendário: 0,3 s por dia.
  const DAY_MS = { next: 650, date: 300 };

  // mode 'next': para no dia do próximo jogo. mode 'date': vai até a data; jogos no caminho são simulados direto (só resultado).
  function startAdvance(mode, target) {
    if (app.advancing || !app.state) return;
    app.advancing = { mode: mode, target: target, timer: null, played: 0 };
    if (mode === 'date') { app.ui.autoResults = []; app.ui.calSelected = target; }
    app.ui.newsPage = 0;
    step();
  }

  function step() {
    const a = app.advancing;
    if (!a) return;
    const s = app.state;
    if (s.events && s.events.pending.length) return finishAdvance(null); // evento interrompe o avanço
    const match = C.todayUserFixture(s);
    if (match) {
      if (a.mode === 'date' && s.date < a.target) {
        const out = C.playUserMatch(s);
        a.played++;
        app.ui.autoResults.push(match.id);
        save();
        render();
        // foi para os pênaltis: pausa o avanço e mostra a disputa cobrança a cobrança
        if (out && out.result && out.result.pens && UI.screens.penaltis) {
          a.paused = true;
          UI.screens.penaltis.open(app, out.fixture, out.result, function () {
            a.paused = false;
            if (app.advancing === a) a.timer = setTimeout(step, 400);
          });
          return;
        }
        a.timer = setTimeout(step, 900); // pausa maior para ver o resultado
        return;
      }
      return finishAdvance(match);
    }
    if (a.mode === 'date' && s.date >= a.target) return finishAdvance(null);
    if (!C.advanceOneDay(s)) return finishAdvance(null);
    app.ui.calMonth = s.date.slice(0, 7);
    if (a.mode === 'next') app.ui.calSelected = s.date;
    render();
    a.timer = setTimeout(step, DAY_MS[a.mode]);
  }

  function finishAdvance(match) {
    const a = app.advancing;
    if (a && a.timer) clearTimeout(a.timer);
    app.advancing = null;
    save();
    render();
    if (match) {
      const s = app.state;
      const opp = s.clubs[match.home === s.clubId ? match.away : match.home];
      const d = C.describeFixture(s, match);
      UI.toast('Dia de jogo (' + d.short + '): ' + s.clubs[s.clubId].name + ' × ' + opp.name + '. Ajuste a escalação ou simule.', 'ok');
    } else if (a && a.played) {
      UI.toast(a.played + ' jogo' + (a.played > 1 ? 's simulados' : ' simulado') + ' no caminho. Veja os resultados ao lado.', 'ok');
    }
  }

  const actions = {
    // navegação e saves
    'go-saves': function () { if (app.advancing) finishAdvance(null); saveNow(); app.state = null; UI.closeModal(); render(); },
    'load': function (el) {
      const st = ST.load(el.dataset.id);
      if (!st) return UI.toast('Não foi possível abrir esta carreira.', 'bad');
      startCareer(st);
    },
    'delete-save': function (el) { if (confirm('Excluir esta carreira? Esta ação não pode ser desfeita.')) { ST.remove(el.dataset.id); render(); } },
    'new-club': function (el) {
      app.ui.newClub = el.dataset.id;
      const co = document.getElementById('new-coach');
      if (co) app.ui.newCoach = co.value;
      render();
    },
    'new-goal': function (el) { app.ui.newGoal = el.dataset.id; const n = document.getElementById('new-coach'); if (n) app.ui.newCoach = n.value; render(); },
    'create': function () {
      const el = document.getElementById('new-coach');
      const coach = (el.value || '').replace(/\s+/g, ' ').trim();
      if (!coach) { UI.toast('Digite o nome do técnico para começar.', 'bad'); el.focus(); return; }
      app.ui.newCoach = '';
      app.tutorialPending = UI.tutorial && !UI.tutorial.done(); // tour só na primeira carreira deste navegador
      startCareer(C.createCareer({ coach: coach, clubId: app.ui.newClub || 'botafogo' }));
    },
    'cls-state': function (el) { app.ui.cls = app.ui.cls || {}; app.ui.cls.state = el.dataset.st; render(); },
    'coach-edit': function (el) { app.ui.coachEdit = el.dataset.on === '1'; render(); },
    'help-menu': function (el) { UI.tutorial.helpMenu(app, el); },
    'tour-section': function (el) { const p = document.getElementById('help-pop'); if (p) p.remove(); UI.tutorial.start(app, el.dataset.sec || null); },
    'ach-tab': function (el) { app.ui.achTab = el.dataset.tab; render(); },
    'ach-sound': function (el) { UI.conquistas.setSound(el.checked); if (el.checked) UI.conquistas.chime('ouro'); },
    'player-card': function (el) { UI.screens.jogador.open(app, el.dataset.id); },
    'offer-ask': function (el) { app.ui.offerConfirm = el.dataset.club || null; render(); },
    'offer-accept': function (el) {
      if (app.advancing) return UI.toast('Pare o avanço antes de trocar de clube.', 'bad');
      const from = app.state.clubs[app.state.clubId].name;
      if (!AT.coach.accept(app.state, el.dataset.club)) return UI.toast('Essa proposta não está mais de pé.', 'bad');
      app.ui.offerConfirm = null;
      saveNow(); app.view = 'inicio'; location.hash = '#inicio'; render();
      UI.toast('Você deixou o ' + from + '. Bem-vindo ao ' + app.state.clubs[app.state.clubId].name + '!', 'ok');
    },
    'coach-save': function () {
      const v = (document.getElementById('coach-name').value || '').replace(/\s+/g, ' ').trim();
      if (!v) return UI.toast('Digite um nome.', 'bad');
      app.state.coach = v; app.state.name = v; app.ui.coachEdit = false;
      save(); render(); UI.toast('Nome do técnico salvo.', 'ok');
    },
    'export': function () {
      const blob = new Blob([ST.exportJson(app.state)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'carreira-' + app.state.clubId + '-' + app.state.date + '.json';
      document.body.appendChild(a); a.click(); a.remove();
    },

    // tempo e partidas
    'advance-next': function () { startAdvance('next'); },
    'advance-to': function (el) { startAdvance('date', el.dataset.date); },
    'stop-advance': function () { finishAdvance(null); },
    'play-match': openMatch,
    'event-ack': function (el) {
      AT.events.ack(app.state, +el.dataset.uid); UI.eventos.hide(); save();
      if (el.dataset.cls) UI.screens.classificacao.open(app, el.dataset.cls); else render();
    },
    'event-choice': function (el) {
      const before = app.state.clubId;
      AT.events.choose(app.state, +el.dataset.uid, el.dataset.value);
      UI.eventos.hide(); save();
      if (app.state.clubId !== before) { app.ui.market = null; location.hash = '#inicio'; }
      render();
    },

    // início
    'news-page': function (el) { app.ui.newsPage = Math.max(0, (app.ui.newsPage || 0) + (+el.dataset.dir)); render(); },
    'full-table': function () { UI.screens.classificacao.open(app, 'brasileirao'); },
    'open-cls': function (el) { UI.screens.classificacao.open(app, el.dataset.comp, el.dataset.tab); },
    'cls-comp': function (el) { UI.screens.classificacao.cycle(app, +el.dataset.dir); render(); },
    'cls-tab': function (el) { UI.screens.classificacao.tab(app, el.dataset.tab); render(); },
    'mini-comp': function (el) { app.ui.miniComp = el.dataset.comp; render(); },
    'close-modal': function () { UI.closeModal(); },

    // elenco e mercado
    'set-loan': function (el) { const r = C.setLoanPlan(app.state, el.dataset.id, el.dataset.plan); if (!r.ok) UI.toast(r.msg, 'bad'); save(); render(); },
    'cycle-status': function (el) { const r = C.cycleStatus(app.state, el.dataset.id); if (!r.ok) UI.toast(r.msg, 'bad'); else if (r.msg) UI.toast(r.msg, 'ok'); save(); render(); },
    'set-status': function (el) { const r = C.setPlayerStatus(app.state, el.dataset.id, el.dataset.st); if (!r.ok) UI.toast(r.msg, 'bad'); save(); render(); },
    'cancel-buy': function (el) { const r = C.cancelPurchase(app.state, el.dataset.id); if (!r.ok) UI.toast(r.msg, 'bad'); save(); render(); },
    'open-market': function (el) {
      app.ui.market = app.ui.market || { name: '', group: '', maxAge: '', maxValue: '', club: '', region: '', nat: '' };
      if (el.dataset.group) app.ui.market.group = el.dataset.group;
      UI.screens.elenco.marketModal(app);
    },
    'buy': function (el) {
      const p = app.state.players[el.dataset.id];
      const r = C.buyPlayer(app.state, el.dataset.id);
      if (!r.ok) return UI.toast(r.msg, 'bad');
      save();
      UI.toast(p.short + ' contratado por ' + U.fmtMoney(p.boughtFor) + '.', 'ok');
      UI.screens.elenco.renderResults(app);
      render();
    },

    'mk-sort': function (el) { UI.screens.elenco.toggleSort(app, el.dataset.key); },

    // escalação
    'set-formation': function (el) { C.setFormation(app.state, el.dataset.f); save(); render(); },
    'auto-pick': function () { C.autoPick(app.state); save(); render(); },
    'pick-slot': function (el) { UI.screens.escalacao.pickModal(app, +el.dataset.slot, el.dataset.mode || 'titular'); },
    'pick-mode': function (el) { UI.screens.escalacao.pickModal(app, +el.dataset.slot, el.dataset.mode); },
    'assign': function (el) { C.assignSlot(app.state, +el.dataset.slot, el.dataset.id); save(); render(); UI.screens.escalacao.pickModal(app, +el.dataset.slot, 'titular'); },
    'assign-res': function (el) {
      const r = C.assignReserve(app.state, +el.dataset.slot, el.dataset.id);
      if (!r.ok) return UI.toast(r.msg, 'bad');
      save(); render(); UI.screens.escalacao.pickModal(app, +el.dataset.slot, 'reserva');
    },
    'swap-reserve': function (el) { C.swapWithReserve(app.state, +el.dataset.slot); save(); render(); },
    'all-presets': function () { UI.screens.escalacao.presetsModal(app); },
    'choose-tactic': function (el) { C.setTactic(app.state, el.dataset.t); UI.closeModal(); save(); render(); },

    // calendário
    'cal-select': function (el) { app.ui.calSelected = el.dataset.date; render(); },
    'cal-filter': function (el) { app.ui.calFilter = el.dataset.f; render(); },
    'cal-month': function (el) {
      const cur = app.ui.calMonth || app.state.date.slice(0, 7);
      let y = +cur.slice(0, 4), m = +cur.slice(5, 7) + (+el.dataset.dir);
      if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
      app.ui.calMonth = y + '-' + String(m).padStart(2, '0');
      render();
    },

    // clube
    'sort': function (el) { app.ui.sortKey = el.dataset.key; render(); },
    'stat-comp': function (el) { app.ui.statComp = el.dataset.c; render(); }
  };

  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    if (el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type !== 'button')) return;
    const fn = actions[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el); }
  });
  document.addEventListener('change', function (e) {
    const el = e.target;
    if (el.dataset.action === 'set-tactic') { C.setTactic(app.state, el.value); save(); render(); }
    if (el.dataset.action === 'toggle-reserves') { app.state.lineup.showReserves = el.checked; save(); render(); }
    if (el.dataset.action === 'ach-sound') actions['ach-sound'](el);
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'new-coach') app.ui.newCoach = e.target.value;
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') UI.closeModal(); });

  function bindImport() {
    const inp = document.getElementById('import-file');
    if (!inp) return;
    inp.addEventListener('change', function () {
      const file = inp.files[0];
      if (!file) return;
      file.text().then(function (txt) {
        try { startCareer(ST.importJson(txt)); } catch (err) { UI.toast('Arquivo inválido: ' + err.message, 'bad'); }
      });
    });
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('DOMContentLoaded', route);
})(window.AT);
