/* Tela Início: próximo jogo, tabela, momento do clube, imprensa e objetivos. */
(function (AT) {
  'use strict';
  const UI = AT.ui, U = AT.util, C = AT.career, esc = UI.esc;

  // Linha de contexto sob cada clube no card do jogo.
  function teamLine(s, f, id, d) {
    if (d.comp === 'brasileirao') { const r = C.positionOf(s, id); return r && r.j ? r.pos + 'º colocado · ' + r.pts + ' pts' : 'Sem jogos'; }
    const c = s.clubs[id];
    if (f.stage === 'groups') {
      const cup = s.cups[f.comp];
      const row = AT.cups.groupTable(s, cup, f.group).findIndex(function (r) { return r.clubId === id; });
      const r = AT.cups.groupTable(s, cup, f.group)[row];
      return (r.j ? (row + 1) + 'º no Grupo ' + d.group + ' · ' + r.pts + ' pts' : 'Grupo ' + d.group);
    }
    if (c.foreign) return AT.continental.COUNTRIES[c.country].flag + ' ' + AT.continental.COUNTRIES[c.country].name;
    if (c.lower) return '🇧🇷 ' + c.division + ' · ' + c.city;
    const r = C.positionOf(s, id);
    return '🇧🇷 Brasil' + (r && r.j ? ' · ' + r.pos + 'º no Brasileirão' : '');
  }

  // Nota do confronto: ida/volta e agregado.
  function tieNote(s, f, d) {
    if (d.comp === 'brasileirao') return '';
    if (f.stage === 'final') return '<div class="tie-note">Final única · campo neutro' + (f.played && f.pens ? ' · pênaltis ' + f.pens.home + ' x ' + f.pens.away : f.played && f.aet ? ' · prorrogação' : '') + '</div>';
    if (f.leg !== 2 || !d.first || !d.first.played) return f.leg === 1 ? '<div class="tie-note">Jogo de ida · a volta decide</div>' : '';
    const a = d.first;
    const meH = f.home, meA = f.away; // na volta, o mandante da volta foi visitante na ida
    let txt = 'Ida: ' + esc(s.clubs[a.home].short) + ' ' + a.hg + ' – ' + a.ag + ' ' + esc(s.clubs[a.away].short);
    if (f.played) {
      const aggH = f.hg + a.ag, aggA = f.ag + a.hg;
      const win = aggH !== aggA ? (aggH > aggA ? meH : meA) : (f.pens && f.pens.home > f.pens.away ? meH : meA);
      txt += ' · Agregado ' + aggH + ' a ' + aggA + (f.pens ? ' (pênaltis ' + f.pens.home + ' x ' + f.pens.away + ')' : '') + ' · <strong>' +
        esc(s.clubs[win].name) + (win === s.clubId ? ' classificado' : ' avança') + '</strong>';
    } else {
      const diff = (a.ag - a.hg); // vantagem do mandante da volta
      txt += diff === 0 ? ' · agregado empatado' : ' · vantagem do ' + esc(s.clubs[diff > 0 ? meH : meA].name);
    }
    return '<div class="tie-note">' + txt + '</div>';
  }

  // Resultado do jogo do dia (jogado na tela de partida ou simulado durante o avanço pelo calendário).
  function resultCard(app, f) {
    const s = app.state;
    const home = s.clubs[f.home], away = s.clubs[f.away];
    const d = C.describeFixture(s, f);
    const mine = f.home === s.clubId;
    const gf = mine ? f.hg : f.ag, ga = mine ? f.ag : f.hg;
    let r = gf > ga ? 'VITÓRIA' : gf < ga ? 'DERROTA' : 'EMPATE';
    if (f.pens) r += ' · PÊNALTIS ' + (mine ? f.pens.home + ' x ' + f.pens.away : f.pens.away + ' x ' + f.pens.home);
    const goals = function (side) {
      return (f.goals || []).filter(function (g) { return g.side === side; }).map(function (g) { return esc(g.name) + ' ' + g.min + (g.pen ? ' (pên.)' : ''); }).join('<br>') || '<span class="muted">—</span>';
    };
    return '<section class="card next-match comp-card comp-' + d.comp + '"><div class="row-between"><div class="row-gap">' + UI.compPill(d.comp) + '<div class="eyebrow">RESULTADO · ' + r + '</div></div>' +
      (C.isClassic(s, f) ? '<span class="pill pill-neutral">CLÁSSICO</span>' : '') + '</div>' +
      '<h2 class="big">' + esc(d.name) + '</h2><div class="muted">' + esc(d.detail) + ' / ' + esc(U.fmtDateLong(f.date)) + ' · ' + esc(d.stadium) + '</div>' +
      '<div class="versus"><div class="team">' + UI.crest(home, 96) + '<strong>' + esc(home.name) + '</strong><span class="muted small">' + goals('home') + '</span></div>' +
      '<div class="vs"><span class="score big-score">' + f.hg + ' – ' + f.ag + '</span><span class="muted small">' + (f.aet ? 'PRORROGAÇÃO' : 'FINAL') + '</span></div>' +
      '<div class="team">' + UI.crest(away, 96) + '<strong>' + esc(away.name) + '</strong><span class="muted small">' + goals('away') + '</span></div></div>' +
      tieNote(s, f, d) +
      '<div class="next-foot"><div><div class="eyebrow-sm">' + (f.neutral ? 'CAMPO NEUTRO' : mine ? 'EM CASA' : 'FORA') + '</div><div>Jogo encerrado.' +
      (d.comp !== 'brasileirao' ? ' <button class="linkbtn" data-action="open-cls" data-comp="' + d.comp + '">Ver ' + esc(d.short) + ' ↗</button>' : '') + '</div></div>' +
      (app.advancing ? '<button class="btn stop" data-action="stop-advance">■ Parar avanço</button>' :
        '<button class="btn primary" data-action="advance-next">Avançar até o próximo jogo →</button>') + '</div></section>';
  }

  // Faixa com o último resultado, sempre visível no card do próximo jogo.
  function lastStrip(s, f) {
    if (!f) return '';
    const mine = f.home === s.clubId;
    const gf = mine ? f.hg : f.ag, ga = mine ? f.ag : f.hg;
    const r = gf > ga ? 'V' : gf < ga ? 'D' : 'E';
    const d = C.describeFixture(s, f);
    return '<div class="last-strip"><span class="eyebrow-sm">ÚLTIMO JOGO · ' + U.fmtDateShort(f.date) + ' · ' + esc(d.short.toUpperCase()) + '</span>' +
      '<span class="pr-match">' + UI.crest(s.clubs[f.home], 22) + '<strong>' + esc(s.clubs[f.home].short) + ' ' + f.hg + ' – ' + f.ag + ' ' + esc(s.clubs[f.away].short) + '</strong>' +
      UI.crest(s.clubs[f.away], 22) + '</span><span class="res res-' + r + ' tiny">' + r + '</span></div>';
  }

  function nextMatchCard(app) {
    const s = app.state;
    const last = C.lastUserResult(s);
    if (last && last.date === s.date) return resultCard(app, last);
    const f = C.nextUserFixture(s);
    if (!f) {
      return '<section class="card next-match"><div class="eyebrow">FIM DE TEMPORADA</div><h2>Temporada ' + s.year + ' encerrada</h2>' +
        '<p class="muted">Avance para começar a temporada ' + (s.year + 1) + '.</p>' +
        '<div class="next-foot"><span></span>' + (app.advancing ? '<button class="btn stop" data-action="stop-advance">■ Parar avanço</button>' :
        '<button class="btn primary" data-action="advance-next">Avançar para a próxima temporada →</button>') + '</div></section>';
    }
    const home = s.clubs[f.home], away = s.clubs[f.away];
    const d = C.describeFixture(s, f);
    const isHome = f.home === s.clubId;
    const today = f.date === s.date;
    const days = U.daysBetween(s.date, f.date);
    const classic = C.isClassic(s, f);
    const xi = s.lineup.slots.map(function (id) { return s.players[id]; }).filter(Boolean);
    const cond = xi.length ? Math.round(xi.reduce(function (a, p) { return a + (p.cond == null ? 100 : p.cond); }, 0) / xi.length) : 100;
    return '<section class="card next-match comp-card comp-' + d.comp + '">' +
      '<div class="row-between"><div class="row-gap">' + UI.compPill(d.comp) + '<div class="eyebrow">PRÓXIMO JOGO</div></div>' + (classic ? '<span class="pill pill-neutral">CLÁSSICO</span>' : '') + '</div>' +
      '<h2 class="big">' + esc(d.name) + '</h2>' +
      '<div class="muted">' + esc(d.detail) + ' / ' + esc(U.fmtDateLong(f.date)) + ' · ' + esc(f.time) + '</div>' +
      '<div class="versus">' +
      '<div class="team">' + UI.crest(home, 96) + '<strong>' + esc(home.name) + '</strong><span class="muted small">' + teamLine(s, f, f.home, d) + '</span></div>' +
      '<div class="vs">×<span class="muted small">' + esc(d.stadium.toUpperCase()) + '</span></div>' +
      '<div class="team">' + UI.crest(away, 96) + '<strong>' + esc(away.name) + '</strong><span class="muted small">' + teamLine(s, f, f.away, d) + '</span></div>' +
      '</div>' + tieNote(s, f, d) +
      lastStrip(s, last) +
      '<div class="next-foot"><div><div class="eyebrow-sm">' + (f.neutral ? 'CAMPO NEUTRO' : isHome ? 'EM CASA' : 'FORA') + ' · FÍSICO DO TIME <span class="cond-txt cond-' + UI.condLevel(cond) + '-text">' + cond + '%</span></div><div>' +
      (today ? 'É dia de jogo.' : 'Faltam ' + days + ' dia' + (days > 1 ? 's' : '') + '.') + '</div></div>' +
      (app.advancing
        ? '<button class="btn stop" data-action="stop-advance">■ Parar avanço</button>'
        : today
        ? '<button class="btn primary" data-action="play-match">Simular partida →</button>'
        : '<button class="btn primary" data-action="advance-next">Avançar até o próximo jogo →</button>') +
      '</div></section>';
  }

  function momentCard(app) {
    const r = C.recentResults(app.state, 5);
    let title = 'Temporada começando';
    if (r.length) {
      let unbeaten = 0; for (let i = r.length - 1; i >= 0 && r[i] !== 'D'; i--) unbeaten++;
      let wins = 0; for (let i = r.length - 1; i >= 0 && r[i] === 'V'; i--) wins++;
      let losses = 0; for (let i = r.length - 1; i >= 0 && r[i] === 'D'; i--) losses++;
      if (wins >= 2) title = wins + ' vitórias seguidas';
      else if (unbeaten >= 2) title = 'Invicto há ' + unbeaten + ' jogos';
      else if (losses >= 2) title = losses + ' derrotas seguidas';
      else title = r.length === 1 ? 'Primeiro jogo da temporada' : 'Últimos ' + r.length + ' jogos';
    }
    const pts = r.reduce(function (a, x) { return a + (x === 'V' ? 3 : x === 'E' ? 1 : 0); }, 0);
    return '<section class="card"><div class="eyebrow-sm">MOMENTO DO CLUBE</div><h3>' + esc(title) + '</h3>' +
      '<div class="form-row">' + (r.length ? r.map(function (x) { return '<span class="res res-' + x + '">' + x + '</span>'; }).join('') :
        '<span class="muted small">Nenhum jogo disputado.</span>') + '</div>' +
      '<div class="muted small">' + (r.length * 3) + ' pontos em disputa · ' + pts + ' conquistados</div></section>';
  }

  function pressCard(app) {
    const news = app.state.news;
    const page = app.ui.newsPage || 0, per = 4;
    const pages = Math.max(1, Math.ceil(news.length / per));
    const items = news.slice(page * per, page * per + per);
    return '<section class="card press"><h3>A Imprensa</h3><div class="eyebrow-sm">O QUE ACONTECE FORA DAS QUATRO LINHAS</div>' +
      '<div class="press-list">' + items.map(function (n) {
        const d = U.daysBetween(n.date, app.state.date);
        const o = AT.press && AT.press.outlet(n.src || AT.press.sourceFor(app.state, n.tag, n.title));
        return '<div class="news' + (n.tag === 'COLUNA' ? ' news-col' : '') + '"><div class="news-meta">' +
          (o ? '<span class="src src-' + o.id + '" title="' + esc(o.handle ? o.name + ' · ' + o.handle : o.name) + '">' + esc(o.name) + '</span>' : '') +
          '<span class="eyebrow-sm accent">' + esc(n.tag) + ' · ' + (d === 0 ? 'HOJE' : 'HÁ ' + d + ' DIA' + (d > 1 ? 'S' : '')) + '</span></div>' +
          '<div class="news-title">' + esc(n.title) + '</div><div class="muted small">' + esc(n.body) + '</div></div>';
      }).join('') + '</div>' +
      (pages > 1 ? '<div class="pager"><button class="iconbtn" data-action="news-page" data-dir="-1"' + (page === 0 ? ' disabled' : '') + '>‹</button>' +
        '<span class="muted small">' + (page + 1) + ' / ' + pages + '</span><button class="iconbtn" data-action="news-page" data-dir="1"' +
        (page >= pages - 1 ? ' disabled' : '') + '>›</button></div>' : '') + '</section>';
  }

  function tableCard(app) {
    const s = app.state;
    const comp = AT.cups && AT.cups.userComp(s);
    const cup = comp && s.cups[comp];
    const gi = cup && cup.groups ? cup.groups.findIndex(function (g) { return g.clubs.indexOf(s.clubId) >= 0; }) : -1;
    const showGroup = gi >= 0 && app.ui.miniComp === comp;
    const toggle = gi >= 0 ? '<div class="mini-toggle"><button class="' + (showGroup ? '' : 'active') + '" data-action="mini-comp" data-comp="bra">Brasileirão</button>' +
      '<button class="' + (showGroup ? 'active' : '') + '" data-action="mini-comp" data-comp="' + comp + '">' + AT.continental.COMPS[comp].short + ' · Grupo ' + cup.groups[gi].name + '</button></div>' : '';
    if (showGroup) {
      const rows = AT.cups.groupTable(s, cup, gi);
      return '<section class="card table-card"><h2>' + esc(AT.continental.COMPS[comp].short) + '</h2><div class="eyebrow-sm">FASE DE GRUPOS · GRUPO ' + cup.groups[gi].name + '</div>' + toggle +
        '<div class="mini-table"><div class="mt-row mt-head"><span></span><span>CLUBE</span><span>J</span><span>PTS</span></div>' +
        rows.map(function (r, i) {
          const c = s.clubs[r.clubId];
          return '<div class="mt-row' + (r.clubId === s.clubId ? ' me' : '') + '"><span>' + (i + 1) + '</span><span class="mt-club">' + UI.crest(c, 20) + esc(c.name) + '</span><span>' + r.j + '</span><strong>' + r.pts + '</strong></div>';
        }).join('') + '</div>' +
        '<button class="linkbtn" data-action="open-cls" data-comp="' + comp + '" data-tab="groups">Ver todos os grupos ↗</button></section>';
    }
    const t = C.table(s);
    const round = Math.max.apply(null, t.map(function (r) { return r.j; }));
    return '<section class="card table-card"><h2>Brasileirão</h2><div class="eyebrow-sm">SÉRIE A · ' + (round ? round + 'ª RODADA' : 'PRÉ-TEMPORADA') + '</div>' + toggle +
      '<div class="mini-table"><div class="mt-row mt-head"><span></span><span>CLUBE</span><span>J</span><span>PTS</span></div>' +
      t.map(function (r) {
        const c = s.clubs[r.clubId];
        return '<div class="mt-row' + (r.clubId === s.clubId ? ' me' : '') + (r.pos > 16 ? ' z4' : '') + '"><span>' + r.pos + '</span><span class="mt-club">' +
          UI.crest(c, 20) + esc(c.name) + '</span><span>' + r.j + '</span><strong>' + r.pts + '</strong></div>';
      }).join('') + '</div>' +
      '<button class="linkbtn" data-action="full-table">Ver classificação completa ↗</button></section>';
  }

  function fullTableModal(app) {
    const s = app.state;
    const t = C.table(s);
    UI.modal('<div class="row-between"><h2>Classificação — Brasileirão ' + s.year + '</h2><button class="iconbtn" data-action="close-modal">✕</button></div>' +
      '<table class="data-table"><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th><th>%</th><th>Últimos</th></tr></thead><tbody>' +
      t.map(function (r) {
        const c = s.clubs[r.clubId];
        return '<tr class="' + (r.clubId === s.clubId ? 'me' : '') + (r.pos > 16 ? ' z4' : '') + '"><td>' + r.pos + '</td><td class="mt-club">' + UI.crest(c, 20) + esc(c.name) + '</td><td><strong>' + r.pts +
          '</strong></td><td>' + r.j + '</td><td>' + r.v + '</td><td>' + r.e + '</td><td>' + r.d + '</td><td>' + r.gp + '</td><td>' + r.gc + '</td><td>' + r.sg + '</td><td>' + r.aprov +
          '</td><td class="form-row">' + r.last.map(function (x) { return '<span class="res res-' + x + ' tiny">' + x + '</span>'; }).join('') + '</td></tr>';
      }).join('') + '</tbody></table><p class="muted small">Critérios: pontos, vitórias, saldo de gols, gols pró. Z4 destacado.</p>', 'wide');
  }

  UI.screens.inicio = {
    render: function (app) {
      return UI.pageHead(app, UI.seasonEyebrow(app), 'O próximo capítulo.', 'Seu clube. Sua história. Seu próximo capítulo.') +
        '<div class="grid-home">' + nextMatchCard(app) + tableCard(app) +
        '<div class="grid-2 gh-bottom">' + momentCard(app) + pressCard(app) + '</div>' + UI.objectivesPanel(app) + '</div>';
    },
    fullTableModal: fullTableModal
  };
})(window.AT);
