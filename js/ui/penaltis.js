/* Tela de disputa de pênaltis: aparece quando um jogo do usuário simulado pelo calendário vai para os pênaltis.
   Revela as cobranças uma a uma; "Pular" mostra o resultado direto. */
(function (AT) {
  'use strict';
  const UI = AT.ui, E = AT.engine, esc = UI.esc;
  const STEP_MS = 1100;

  function open(app, f, res, onDone) {
    const s = app.state;
    const kicks = res.events.filter(function (e) { return e.type === 'shootout'; });
    if (!kicks.length) { if (onDone) onDone(); return; }
    const clubs = { home: s.clubs[f.home], away: s.clubs[f.away] };
    const ctx = AT.career.describeFixture(s, f);
    const me = f.home === s.clubId ? 'home' : 'away';
    const st = { shown: 0, timer: null, closed: false };

    const old = document.getElementById('pk-modal'); if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'pk-modal';
    el.className = 'modal-backdrop';
    el.style.zIndex = 90; el.style.alignItems = 'center';
    document.body.appendChild(el);

    function row(side) {
      const list = kicks.filter(function (e) { return e.side === side; });
      const n = Math.max(5, list.length), dots = [];
      for (let i = 0; i < n; i++) {
        const e = list[i], seen = e && kicks.indexOf(e) < st.shown;
        dots.push('<span class="pk ' + (!seen ? 'pk-wait' : e.scored ? 'pk-in' : 'pk-out') + '" title="' + (seen ? esc(e.playerName) : '') + '"></span>');
      }
      return '<div class="pk-row"><span class="pk-team">' + UI.crest(clubs[side], 22) + esc(clubs[side].short) + '</span>' + dots.join('') + '</div>';
    }

    function draw() {
      const done = st.shown >= kicks.length;
      const last = st.shown ? kicks[st.shown - 1] : null;
      const ph = last ? last.pens[0] : 0, pa = last ? last.pens[1] : 0;
      let verdict = '';
      if (done) {
        const winHome = res.pens.home > res.pens.away, won = (me === 'home') === winHome;
        verdict = '<div class="pk-verdict ' + (won ? 'win' : 'loss') + '">' + (won ? 'CLASSIFICADO NOS PÊNALTIS' : 'ELIMINADO NOS PÊNALTIS') +
          '<span>' + esc(clubs[winHome ? 'home' : 'away'].name) + ' vence por ' + Math.max(res.pens.home, res.pens.away) + ' a ' + Math.min(res.pens.home, res.pens.away) + '</span></div>';
        if (ctx && /final/i.test(ctx.stage || '') && !/semi|quartas|oitavas/i.test(ctx.stage || ''))
          verdict = verdict.replace(won ? 'CLASSIFICADO NOS PÊNALTIS' : 'ELIMINADO NOS PÊNALTIS', won ? 'CAMPEÃO NOS PÊNALTIS' : 'VICE NOS PÊNALTIS');
      }
      const log = kicks.slice(0, st.shown).map(function (e) {
        return '<div class="pk-log-item ' + (e.scored ? 'pk-scored' : 'pk-missed') + '"><span>' + (e.scored ? '🎯' : '✋') + '</span>' +
          esc(E.eventText(e, clubs.home.name, clubs.away.name)) + '</div>';
      }).reverse().join('');
      el.innerHTML = '<div class="modal pk-modal">' +
        '<div class="eyebrow">' + esc((ctx && ctx.name) || '') + (ctx && ctx.stage ? ' · ' + esc(ctx.stage) : '') + '</div>' +
        '<div class="pk-score">' +
          '<div class="pk-side">' + UI.crest(clubs.home, 44) + '<strong>' + esc(clubs.home.short) + '</strong></div>' +
          '<div class="pk-mid"><div class="pk-ft">' + f.hg + ' x ' + f.ag + (res.aet ? ' <small>prorr.</small>' : '') + '</div>' +
            '<div class="pk-pens">(' + ph + ' x ' + pa + ')</div><div class="small muted">pênaltis</div></div>' +
          '<div class="pk-side">' + UI.crest(clubs.away, 44) + '<strong>' + esc(clubs.away.short) + '</strong></div>' +
        '</div>' +
        '<div class="shootout card">' + row('home') + row('away') + '</div>' +
        verdict +
        '<div class="pk-log">' + (log || '<div class="small muted">Os cobradores se preparam…</div>') + '</div>' +
        '<div class="row-between" style="margin-top:14px">' +
          '<span class="small muted">' + (done ? 'Disputa encerrada' : 'Cobrança ' + (st.shown + 1) + ' de ' + kicks.length) + '</span>' +
          (done ? '<button class="btn primary" data-pk="close">Continuar</button>' : '<button class="btn" data-pk="skip">Pular para o resultado ⏭</button>') +
        '</div></div>';
    }

    function tick() {
      if (st.closed) return;
      st.shown++;
      draw();
      if (st.shown < kicks.length) st.timer = setTimeout(tick, STEP_MS);
    }
    function skip() { clearTimeout(st.timer); st.shown = kicks.length; draw(); }
    function close() {
      if (st.closed) return;
      st.closed = true; clearTimeout(st.timer);
      document.removeEventListener('keydown', onKey, true);
      el.remove();
      if (onDone) onDone();
    }
    function onKey(e) {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); e.stopPropagation();
        if (st.shown < kicks.length) skip(); else close();
      }
    }
    el.addEventListener('click', function (e) {
      const b = e.target.closest('[data-pk]');
      if (!b) return;
      e.stopPropagation();
      if (b.dataset.pk === 'skip') skip(); else close();
    });
    document.addEventListener('keydown', onKey, true);
    draw();
    st.timer = setTimeout(tick, 700);
    return { skip: skip, close: close };
  }

  UI.screens.penaltis = { open: open };
})(window.AT);
