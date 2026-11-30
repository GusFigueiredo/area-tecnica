/* Tela Calendário: grade mensal, detalhes do compromisso e status da janela. */
(function (AT) {
  'use strict';
  const UI = AT.ui, U = AT.util, C = AT.career, S = AT.season, esc = UI.esc;

  function monthGrid(app) {
    const s = app.state;
    const ym = app.ui.calMonth || s.date.slice(0, 7);
    const y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    const first = U.makeIso(y, m, 1);
    const offset = (U.weekday(first) + 6) % 7; // segunda = 0
    const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const byDate = {};
    const filter = app.ui.calFilter || 'all';
    C.userFixtures(s).forEach(function (f) {
      const cup = f.comp && f.comp !== 'brasileirao';
      if (filter === 'bra' && cup) return;
      if (filter === 'cups' && !cup) return;
      byDate[f.date] = f;
    });
    const windows = S.windowsFor(y);
    const sel = app.ui.calSelected || s.date;
    let cells = '';
    for (let i = 0; i < offset; i++) cells += '<div class="cal-cell blank"></div>';
    for (let d = 1; d <= daysIn; d++) {
      const iso = U.makeIso(y, m, d);
      const f = byDate[iso];
      const inWin = windows.some(function (w) { return iso >= w.start && iso <= w.end; });
      let inner = '<span class="cal-day">' + d + '</span>';
      if (f) {
        const home = f.home === s.clubId;
        const opp = s.clubs[home ? f.away : f.home];
        const res = f.played ? (home ? f.hg + '–' + f.ag : f.ag + '–' + f.hg) : f.time;
        let cls = '';
        if (f.played) { const gf = home ? f.hg : f.ag, ga = home ? f.ag : f.hg; cls = gf > ga ? 'res-V' : gf < ga ? 'res-D' : 'res-E'; }
        const tag = f.comp && f.comp !== 'brasileirao' && AT.continental.COMPS[f.comp] ? AT.continental.COMPS[f.comp].tag : '';
        inner += '<div class="cal-match">' + UI.crest(opp, 26) + '<span class="small ' + cls + '-text">' + res + '</span></div><span class="tiny muted">' +
          (tag ? '<span class="cal-tag comp-' + f.comp + '">' + tag + '</span> ' : '') + (f.neutral ? 'NEUTRO' : home ? 'CASA' : 'FORA') + '</span>';
      }
      cells += '<button class="cal-cell' + (f ? ' has-match' + (f.comp !== 'brasileirao' ? ' cal-' + f.comp : '') : '') + (iso === s.date ? ' today' : '') + (iso === sel ? ' selected' : '') +
        (iso < s.date ? ' past' : '') + (inWin ? ' in-window' : '') + '" data-action="cal-select" data-date="' + iso + '">' + inner + '</button>';
    }
    const total = offset + daysIn;
    for (let i = total; i % 7 !== 0; i++) cells += '<div class="cal-cell blank"></div>';
    const title = U.MONTHS[m - 1].charAt(0).toUpperCase() + U.MONTHS[m - 1].slice(1) + ' ' + y;
    const cupComp = AT.cups && AT.cups.userComp(s);
    const inCdb = AT.cups && s.cups && s.cups.cdb && s.cups.cdb.progress[s.clubId];
    const extra = ['est', 'sup', 'int', 'mun'].filter(function (k) { return s.cups && s.cups[k] && s.cups[k].progress[s.clubId]; });
    const filters = cupComp || inCdb || extra.length ? '<div class="cal-filters">' + [['all', 'Todas'], ['bra', 'Brasileirão'], ['cups', 'Copas']].map(function (x) {
      return '<button class="' + (filter === x[0] ? 'active' : '') + '" data-action="cal-filter" data-f="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>' : '';
    return '<section class="card cal-card"><div class="row-between"><h2>' + title + '</h2>' + filters + '<div class="row-gap">' +
      '<button class="iconbtn" data-action="cal-month" data-dir="-1">‹</button><button class="iconbtn" data-action="cal-month" data-dir="1">›</button></div></div>' +
      '<div class="cal-grid cal-head">' + ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'].map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>' +
      '<div class="cal-grid">' + cells + '</div>' +
      '<div class="row-between cal-foot"><span class="small"><span class="dot-acc"></span> Brasileirão Série A ' +
      (cupComp ? '<span class="dot-comp comp-' + cupComp + '"></span> ' + AT.continental.COMPS[cupComp].short + ' ' : '') +
      (inCdb ? '<span class="dot-comp comp-cdb"></span> Copa do Brasil ' : '') +
      extra.map(function (k) { return '<span class="dot-comp comp-' + k + '"></span> ' + (k === 'est' && AT.domestic.userState(s) ? AT.domestic.STATES[AT.domestic.userState(s)].short : AT.continental.COMPS[k].short) + ' '; }).join('') +
      '<span class="win-swatch"></span> Janela de transferências</span>' +
      '<span class="muted small">Hoje: ' + U.isoDay(s.date) + ' de ' + U.MONTHS[U.isoMonth(s.date) - 1] + '</span></div></section>';
  }

  function detailCard(app) {
    const s = app.state;
    const sel = app.ui.calSelected || s.date;
    const f = C.userFixtures(s).find(function (x) { return x.date === sel; });
    const future = sel > s.date;
    const advanceBtn = app.advancing ? '<button class="btn stop" data-action="stop-advance">■ Parar avanço</button>' :
      future ? '<button class="btn primary" data-action="advance-to" data-date="' + sel + '">Avançar até ' + U.fmtDateShort(sel) + ' →</button>' : '';
    if (!f) {
      return '<section class="card"><div class="eyebrow">' + (sel === s.date ? 'HOJE' : future ? 'DATA SELECIONADA' : 'DIA PASSADO') + '</div><h2>' + esc(U.fmtDateLong(sel)) + '</h2>' +
        '<p class="muted">Sem compromissos do clube nesta data.</p>' + advanceBtn + '</section>';
    }
    const home = s.clubs[f.home], away = s.clubs[f.away];
    const d = C.describeFixture(s, f);
    const isToday = sel === s.date;
    let eyebrow = f.played ? 'RESULTADO' : isToday ? 'JOGO DE HOJE' : (C.nextUserFixture(s) === f ? 'PRÓXIMO JOGO' : 'JOGO');
    let center = '×';
    if (f.played) center = '<span class="score">' + f.hg + ' – ' + f.ag + '</span>' + (f.pens ? '<span class="tiny muted">pên. ' + f.pens.home + ' x ' + f.pens.away + '</span>' : f.aet ? '<span class="tiny muted">prorrogação</span>' : '');
    let body = '';
    if (f.played && f.goals && f.goals.length) {
      body = '<div class="scorers">' + f.goals.map(function (g) {
        return '<div class="' + (g.side === 'home' ? '' : 'right') + ' small">⚽ ' + esc(g.name) + ' ' + g.min + (g.pen ? ' (pên.)' : '') + '</div>';
      }).join('') + '</div>';
    }
    let actions = advanceBtn;
    if (isToday && !f.played && !app.advancing) actions = '<div class="row-gap"><a class="btn" href="#escalacao">Preparar equipe →</a><button class="btn primary" data-action="play-match">Simular partida</button></div>';
    let tie = '';
    if (d.first && d.first.played) {
      const a = d.first;
      tie = '<div class="tie-note small">Ida: ' + esc(s.clubs[a.home].short) + ' ' + a.hg + ' – ' + a.ag + ' ' + esc(s.clubs[a.away].short) +
        (f.played ? ' · Agregado ' + (f.hg + a.ag) + ' a ' + (f.ag + a.hg) : '') + '</div>';
    }
    return '<section class="card comp-card comp-' + d.comp + '"><div class="row-gap">' + UI.compPill(d.comp) + '<div class="eyebrow">' + eyebrow + '</div></div><h2>' + esc(d.name) + '</h2><div class="muted small">' + esc(d.detail) + ' · ' + esc(d.stadium) +
      (C.isClassic(s, f) ? ' · <span class="accent">CLÁSSICO</span>' : '') + '</div>' +
      '<div class="versus small-vs"><div class="team">' + UI.crest(home, 64) + '<strong>' + esc(home.name) + '</strong></div><div class="vs">' + center + '</div>' +
      '<div class="team">' + UI.crest(away, 64) + '<strong>' + esc(away.name) + '</strong></div></div>' + tie + body +
      (d.comp !== 'brasileirao' ? '<button class="linkbtn" data-action="open-cls" data-comp="' + d.comp + '">Ver tabela e chaveamento ↗</button>' : '') +
      '<div class="divider"></div><div class="eyebrow-sm">DATA E HORÁRIO</div><div class="strong">' + esc(U.fmtDateLong(f.date)) + ' · ' + esc(f.time) + '</div>' + actions + '</section>';
  }

  function windowCard(app) {
    const ws = C.windowState(app.state);
    if (!ws.window) return '';
    const w = ws.window;
    const title = ws.open ? 'Fecha em ' + ws.days + ' dia' + (ws.days === 1 ? '' : 's') : 'Abre em ' + ws.days + ' dia' + (ws.days === 1 ? '' : 's');
    return '<section class="card"><div class="eyebrow-sm">MERCADO DE TRANSFERÊNCIAS · ' + (ws.open ? '<span class="accent">ABERTO</span>' : 'FECHADO') + '</div>' +
      '<h2 class="big">' + title + '</h2><div class="muted small">' + w.name + ' · ' + U.fmtDateShort(w.start) + ' a ' + U.fmtDateShort(w.end) + '</div>' +
      UI.progress(ws.total ? ws.elapsed / ws.total : 0) +
      '<div class="muted small">' + (ws.open ? 'Jogadores marcados como Sai deixam o clube quando a janela fechar.' : 'Planeje as chegadas antes da abertura.') + '</div></section>';
  }

  // Jogos do seu time simulados durante o avanço até a data escolhida (só o resultado).
  function periodResults(app) {
    const s = app.state, ids = app.ui.autoResults || [];
    if (!ids.length) return '';
    const fx = ids.map(function (id) { return C.fixtureById(s, id); }).filter(Boolean);
    const shown = fx.slice(-4); // até 4 jogos, os mais recentes primeiro
    return '<section class="card"><div class="eyebrow">RESULTADOS DO PERÍODO</div><h2>' + fx.length + ' jogo' + (fx.length > 1 ? 's' : '') + ' simulado' + (fx.length > 1 ? 's' : '') + '</h2>' +
      (fx.length > 4 ? '<div class="muted small">Mostrando os 4 mais recentes.</div>' : '') +
      shown.reverse().map(function (f) {
        const home = s.clubs[f.home], away = s.clubs[f.away];
        const mine = f.home === s.clubId;
        const gf = mine ? f.hg : f.ag, ga = mine ? f.ag : f.hg;
        const r = gf > ga ? 'V' : gf < ga ? 'D' : 'E';
        const goals = (f.goals || []).filter(function (g) { return (g.side === 'home') === mine; }).map(function (g) { return esc(g.name) + ' ' + g.min; });
        return '<div class="period-row"><span class="res res-' + r + ' tiny">' + r + '</span><span class="muted small">' + U.fmtDateShort(f.date) +
          (f.comp !== 'brasileirao' ? ' ' + UI.compPill(f.comp, { lib: 'LIB', sul: 'SUL', cdb: 'CDB' }[f.comp]) : '') + '</span>' +
          '<span class="pr-match">' + UI.crest(home, 22) + '<strong>' + f.hg + ' – ' + f.ag + '</strong>' + UI.crest(away, 22) + '</span>' +
          '<span class="muted small pr-goals">' + (goals.length ? '⚽ ' + goals.join(', ') : 'Sem gols do seu time') + '</span></div>';
      }).join('') + '</section>';
  }

  UI.screens.calendario = {
    render: function (app) {
      return UI.pageHead(app, UI.seasonEyebrow(app), 'Calendário', 'Cada data, uma nova oportunidade.') +
        '<div class="grid-cal">' + monthGrid(app) + '<div class="col-side">' + periodResults(app) + detailCard(app) + windowCard(app) + '</div></div>';
    }
  };
})(window.AT);
