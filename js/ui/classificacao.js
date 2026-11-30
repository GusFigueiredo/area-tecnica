/* Tela Classificação (como no modo carreira do FIFA): troca de competição nas setas ‹ ›
   e abas por fase — Brasileirão (tabela), Libertadores e Sul-Americana (pré, grupos, mata-mata e final). */
(function (AT) {
  'use strict';
  const UI = AT.ui, U = AT.util, C = AT.career, K = AT.continental, esc = UI.esc;

  // Abas de cada competição: [id, rótulo, fases incluídas]
  const TABS = {
    brasileirao: [['table', 'Tabela', []]],
    lib: [['pre', 'Eliminatórias', ['p1', 'p2', 'p3']], ['groups', 'Fase de grupos', ['groups']], ['r16', 'Oitavas', ['r16']],
      ['qf', 'Quartas de final', ['qf']], ['sf', 'Semifinais', ['sf']], ['final', 'Final', ['final']]],
    sul: [['groups', 'Fase de grupos', ['groups']], ['po', 'Playoffs', ['po']], ['r16', 'Oitavas', ['r16']],
      ['qf', 'Quartas de final', ['qf']], ['sf', 'Semifinais', ['sf']], ['final', 'Final', ['final']]],
    cdb: [['early', 'Fases iniciais', []], ['f5', '5ª fase', ['f5']], ['r16', 'Oitavas', ['r16']],
      ['qf', 'Quartas de final', ['qf']], ['sf', 'Semifinais', ['sf']], ['final', 'Final', ['final']]],
    est: [['table', 'Classificação', ['league']], ['sf', 'Semifinais', ['sf']], ['final', 'Final', ['final']]],
    sup: [['final', 'Final', ['final']]],
    int: [['ko', 'Chaveamento', ['r1', 'aap', 'derby', 'chal']], ['final', 'Final', ['final']]],
    mun: [['groups', 'Fase de grupos', ['groups']], ['r16', 'Oitavas', ['r16']], ['qf', 'Quartas de final', ['qf']], ['sf', 'Semifinais', ['sf']], ['final', 'Final', ['final']]]
  };
  const LOGO = { lib: 'L', sul: 'S', cdb: 'CB', est: 'E', sup: 'SC', int: 'IC', mun: 'MC' };

  function comps(s) {
    if (!s.cups) return ['brasileirao'];
    const has = function (k) { return s.cups[k] ? [k] : []; };
    return ['brasileirao'].concat(has('est'), has('sup'), has('cdb'), ['lib', 'sul'], has('int'), has('mun'));
  }
  function state(app) {
    const s = app.state;
    app.ui.cls = app.ui.cls || {};
    const st = app.ui.cls;
    if (comps(s).indexOf(st.comp) < 0) st.comp = 'brasileirao';
    if (!st.tab || !TABS[st.comp].some(function (t) { return t[0] === st.tab; })) st.tab = defaultTab(s, st.comp);
    return st;
  }
  // Aba inicial: a fase atual da copa (ou a final, quando já acabou).
  function defaultTab(s, comp) {
    if (comp === 'brasileirao') return 'table';
    const cup = s.cups[comp];
    if (comp === 'est') return cup.stage === 'league' ? 'table' : cup.stage === 'sf' ? 'sf' : 'final';
    if (comp === 'sup') return 'final';
    if (comp === 'int') return cup.stage === 'final' || cup.stage === 'done' ? 'final' : 'ko';
    if (comp === 'mun' && cup.stage === 'wait') return 'groups';
    if (!cup.stage) return comp === 'lib' ? 'pre' : comp === 'cdb' ? 'early' : 'groups';
    if (cup.stage === 'done') return 'final';
    const t = TABS[comp].find(function (x) { return x[2].indexOf(cup.stage) >= 0; });
    return t ? t[0] : TABS[comp][0][0];
  }
  function tabAvailable(s, comp, tab) {
    if (comp === 'brasileirao') return true;
    const cup = s.cups[comp];
    const stages = TABS[comp].find(function (x) { return x[0] === tab; })[2];
    if (comp === 'est') return tab === 'table' || stages.some(function (st) { return cup.ties[st] && cup.ties[st].length; });
    if (tab === 'groups') return !!cup.groups;
    if (tab === 'early') return !!cup.extra.lower;
    return stages.some(function (st) { return cup.ties[st] && cup.ties[st].length; });
  }

  // ---------- Cabeçalho com troca de competição ----------
  function switcher(app, st) {
    const s = app.state;
    let meta = st.comp === 'brasileirao' ? { name: 'Brasileirão Série A', color: 'var(--accent)' } : K.COMPS[st.comp];
    if (st.comp === 'est') meta = { name: AT.domestic.STATES[estState(app)].name, color: meta.color };
    const tabs = TABS[st.comp].map(function (t) {
      const ok = tabAvailable(s, st.comp, t[0]);
      return '<button class="cls-tab' + (st.tab === t[0] ? ' active' : '') + (ok ? '' : ' off') + '" data-action="cls-tab" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('');
    return '<section class="card cls-head" style="--comp:' + meta.color + '"><div class="cls-bar">' +
      '<button class="iconbtn" data-action="cls-comp" data-dir="-1" title="Competição anterior">‹</button>' +
      '<div class="cls-title"><span class="cls-logo comp-' + st.comp + '" style="--comp:' + meta.color + '">' + (LOGO[st.comp] || 'BR') + '</span>' +
      '<strong>' + esc(meta.name.toUpperCase()) + '</strong></div>' +
      '<button class="iconbtn" data-action="cls-comp" data-dir="1" title="Próxima competição">›</button>' +
      '<span class="cls-year">' + (s.cups && st.comp !== 'brasileirao' ? s.cups.year : s.year) + '</span></div>' +
      (st.comp === 'est' ? '<div class="cls-states">' + AT.domestic.STATE_ORDER.map(function (x) {
        return '<button class="st-chip' + (estState(app) === x ? ' active' : '') + '" data-action="cls-state" data-st="' + x + '">' + esc(AT.domestic.STATES[x].short) + '</button>';
      }).join('') + '</div>' : '') +
      (TABS[st.comp].length > 1 ? '<div class="cls-tabs">' + tabs + '</div>' : '') + '</section>';
  }

  // ---------- Brasileirão ----------
  function leagueTable(app) {
    const s = app.state;
    const t = C.table(s);
    const lt = s.leagueTitle && s.leagueTitle.year === s.year ? s.leagueTitle : null;
    const champBanner = lt ? '<section class="card champion-card' + (lt.clubId === s.clubId ? ' mine' : '') + ' league-champ" style="--comp:var(--accent)">' +
      '<div class="eyebrow-sm">BRASILEIRÃO SÉRIE A ' + lt.year + '</div><h1 class="champion-title">CAMPEÃO</h1><div class="champion-crest">' + UI.crest(s.clubs[lt.clubId], 96) + '</div>' +
      '<h2>' + esc(s.clubs[lt.clubId].name) + '</h2><div class="muted small">Título garantido ' + (lt.left ? 'com ' + lt.left + ' rodada' + (lt.left > 1 ? 's' : '') + ' de antecedência' : 'na última rodada') +
      ' · ' + U.fmtDateShort(lt.date) + '</div></section>' : '';
    const zone = function (pos) { return pos <= 5 ? 'z-lib' : pos <= 7 ? 'z-pre' : pos <= 13 ? 'z-sul' : pos > 16 ? 'z-rel' : ''; };
    return champBanner + '<section class="card"><table class="data-table cls-table"><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th><th>%</th><th>Últimos</th></tr></thead><tbody>' +
      t.map(function (r) {
        const c = s.clubs[r.clubId];
        return '<tr class="' + (r.clubId === s.clubId ? 'me ' : '') + zone(r.pos) + '"><td><span class="zbar"></span>' + r.pos + '</td><td class="mt-club">' + UI.crest(c, 22) + esc(c.name) +
          (r.clubId === s.clubId ? ' <span class="star">★</span>' : '') + '</td><td><strong>' + r.pts + '</strong></td><td>' + r.j + '</td><td>' + r.v + '</td><td>' + r.e + '</td><td>' + r.d +
          '</td><td>' + r.gp + '</td><td>' + r.gc + '</td><td>' + r.sg + '</td><td>' + r.aprov + '</td><td><div class="form-row">' +
          r.last.map(function (x) { return '<span class="res res-' + x + ' tiny">' + x + '</span>'; }).join('') + '</div></td></tr>';
      }).join('') + '</tbody></table>' +
      '<div class="cls-legend small"><span><i class="z-lib"></i>Libertadores (fase de grupos)</span><span><i class="z-pre"></i>Pré-Libertadores</span>' +
      '<span><i class="z-sul"></i>Sul-Americana</span><span><i class="z-rel"></i>Z4</span></div>' +
      '<p class="muted small">Critérios: pontos, vitórias, saldo de gols, gols pró. Campeões continentais brasileiros abrem vaga extra (G8, G9).</p></section>';
  }

  // ---------- Fase de grupos ----------
  function groupsView(app, comp) {
    const s = app.state, cup = s.cups[comp];
    if (!cup.groups) return empty(comp === 'mun' ? 'O sorteio dos 8 grupos do Mundial de Clubes acontece em ' + U.fmtDateLong(K.dates(cup.year).mun.draw).toLowerCase() + '.' :
      'O sorteio dos grupos acontece depois da 3ª fase preliminar da Libertadores (março).');
    const zone = function (i) { return comp === 'lib' ? (i < 2 ? 'z-lib' : i === 2 ? 'z-sul' : '') : comp === 'mun' ? (i < 2 ? 'z-lib' : '') : (i === 0 ? 'z-lib' : i === 1 ? 'z-pre' : ''); };
    const groups = cup.groups.map(function (g, gi) {
      const rows = AT.cups.groupTable(s, cup, gi);
      return '<div class="grp"><div class="grp-name">GRUPO ' + g.name + '</div><table class="data-table cls-table grp-table"><thead><tr><th>Pos</th><th>Clube</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th><th>Pts</th><th>Próx.</th></tr></thead><tbody>' +
        rows.map(function (r, i) {
          const c = s.clubs[r.clubId];
          const out = cup.out[r.clubId] === 'groups';
          return '<tr class="' + (r.clubId === s.clubId ? 'me ' : '') + zone(i) + (out ? ' out' : '') + '"><td><span class="zbar"></span>' + (i + 1) + '</td><td class="mt-club">' + UI.crest(c, 22) +
            '<span>' + esc(c.name) + '</span>' + (r.clubId === s.clubId ? ' <span class="star">★</span>' : '') + flag(c) + '</td><td>' + r.j + '</td><td>' + r.v + '</td><td>' + r.e + '</td><td>' + r.d +
            '</td><td>' + r.gp + '</td><td>' + r.gc + '</td><td>' + r.sg + '</td><td><strong>' + r.pts + '</strong></td><td>' + (r.next ? UI.crest(s.clubs[r.next], 18) : '<span class="muted">–</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    });
    // grupo do usuário primeiro
    const mine = cup.groups.findIndex(function (g) { return g.clubs.indexOf(s.clubId) >= 0; });
    if (mine > 0) groups.unshift(groups.splice(mine, 1)[0]);
    return '<section class="cls-groups">' + groups.join('') + '</section>' +
      '<div class="cls-legend small">' + (comp === 'mun' ? '<span><i class="z-lib"></i>Oitavas de final (jogo único)</span>' : comp === 'lib' ? '<span><i class="z-lib"></i>Oitavas de final</span><span><i class="z-sul"></i>Playoffs da Sul-Americana</span>' :
        '<span><i class="z-lib"></i>Oitavas de final</span><span><i class="z-pre"></i>Playoffs (contra os 3º da Libertadores)</span>') + '</div>';
  }
  function flag(c) {
    if (c.lower) return ' <span class="div-tag">' + esc(c.division.replace('Série ', 'S')) + '</span>';
    return c.foreign ? ' <span class="tiny" title="' + esc(K.COUNTRIES[c.country].name) + '">' + K.COUNTRIES[c.country].flag + '</span>' : '';
  }

  // Copa do Brasil: os 12 que passaram pelas fases 1 a 4 (não simuladas jogo a jogo).
  function earlyView(app) {
    const s = app.state, cup = s.cups.cdb;
    if (!cup.extra.lower) return empty('As fases 1 a 4 reúnem os clubes das Séries B, C e D. Os 12 sobreviventes são conhecidos no sorteio da 5ª fase, em abril.');
    return '<section class="card"><div class="eyebrow-sm">CLASSIFICADOS DAS FASES 1 A 4</div><p class="muted small">Desde fevereiro, os clubes das Séries B, C e D jogam ' +
      'as fases iniciais em jogo único. Estes 12 avançaram e enfrentam os 20 da Série A na 5ª fase.</p><div class="early-grid">' +
      cup.extra.lower.map(function (id) {
        const c = s.clubs[id];
        const out = cup.out[id];
        return '<div class="early-club' + (out ? ' out' : '') + '">' + UI.crest(c, 34) + '<div><strong>' + esc(c.name) + '</strong><div class="tiny muted">' + esc(c.division) + ' · ' +
          esc(c.city) + ' · força ' + c.strength + '</div><div class="tiny ' + (out ? 'bad-text' : 'accent') + '">' +
          (cup.progress[id] === 'champion' ? 'Campeão' : out ? 'Eliminado: ' + K.STAGE_NAMES[out].toLowerCase() : 'Vivo: ' + K.STAGE_NAMES[cup.progress[id]].toLowerCase()) + '</div></div></div>';
      }).join('') + '</div></section>';
  }

  // ---------- Mata-mata ----------
  function fx(cup, id) { return cup.fixtures.find(function (f) { return f.id === id; }); }
  function tieRow(app, cup, t) {
    const s = app.state;
    const legs = t.legs.map(function (id) { return fx(cup, id); });
    const last = legs.filter(function (f) { return f.played; }).pop();
    const single = legs.length === 1;
    const A = s.clubs[t.a], B = s.clubs[t.b];
    const decided = !!t.winner || legs.every(function (f) { return f.played; });
    if (decided && !t.winner) AT.cups.resolveTie(cup, t);
    const side = function (club, id) {
      const me = id === s.clubId;
      const lost = t.winner && t.winner !== id;
      return '<span class="tie-club' + (lost ? ' lost' : '') + (t.winner === id ? ' won' : '') + '">' + (me ? '<span class="star">★</span>' : '') +
        '<strong>' + esc(club.name) + '</strong>' + flag(club) + '</span>';
    };
    let center, sub = '';
    if (last) {
      // placar do último jogo disputado, na orientação a × b
      const sa = last.home === t.a ? last.hg : last.ag, sb = last.home === t.a ? last.ag : last.hg;
      center = '<span class="tie-score">' + sa + ' – ' + sb + '</span>';
      if (!single && legs[1].played) {
        sub = 'Agr.: ' + t.aggA + ' a ' + t.aggB;
        if (t.pens) sub += ' | ' + esc(s.clubs[t.winner].name) + ' venceu por ' + Math.max(t.pens.a, t.pens.b) + ' a ' + Math.min(t.pens.a, t.pens.b) + ' nos pênaltis';
      } else if (!single) sub = 'Ida · volta em ' + U.fmtDateShort(legs[1].date);
      else if (t.pens) sub = esc(s.clubs[t.winner].name) + ' venceu por ' + Math.max(t.pens.a, t.pens.b) + ' a ' + Math.min(t.pens.a, t.pens.b) + ' nos pênaltis';
      else if (t.aet) sub = 'Na prorrogação';
    } else {
      center = '<span class="tie-vs">×</span>';
      sub = single ? U.fmtDateShort(legs[0].date) + ' · ' + esc(legs[0].venue) : 'Ida ' + U.fmtDateShort(legs[0].date) + ' · volta ' + U.fmtDateShort(legs[1].date);
    }
    const legLine = !single ? '<div class="tie-legs tiny muted">' + legs.map(function (f, i) {
      return (i ? 'Volta' : 'Ida') + ': ' + esc(s.clubs[f.home].short) + ' ' + (f.played ? f.hg + '–' + f.ag : '×') + ' ' + esc(s.clubs[f.away].short);
    }).join(' · ') + '</div>' : '';
    const mine = t.a === s.clubId || t.b === s.clubId;
    return '<div class="tie' + (mine ? ' mine' : '') + '"><div class="tie-a">' + side(A, t.a) + UI.crest(A, 34) +
      (t.winner && t.winner !== t.a ? '<span class="tie-x">✕</span>' : '') + '</div>' +
      '<div class="tie-mid">' + center + (sub ? '<span class="tie-sub">' + sub + '</span>' : '') + '</div>' +
      '<div class="tie-b">' + (t.winner && t.winner !== t.b ? '<span class="tie-x">✕</span>' : '') + UI.crest(B, 34) + side(B, t.b) + '</div>' + legLine + '</div>';
  }
  function koView(app, comp, stages) {
    const s = app.state, cup = s.cups[comp];
    const blocks = stages.filter(function (st) { return cup.ties[st] && cup.ties[st].length; }).map(function (st) {
      const ties = cup.ties[st].slice().sort(function (x, y) {
        const mx = x.a === s.clubId || x.b === s.clubId, my = y.a === s.clubId || y.b === s.clubId;
        return my - mx;
      });
      return (stages.length > 1 ? '<div class="eyebrow-sm ko-title">' + K.STAGE_NAMES[st].toUpperCase() + '</div>' : '') +
        '<div class="ties">' + ties.map(function (t) { return tieRow(app, cup, t); }).join('') + '</div>';
    });
    if (!blocks.length) {
      const when = { pre: 'Os confrontos saem no início de janeiro.', po: 'Os playoffs são definidos no fim da fase de grupos.', f5: 'O sorteio da 5ª fase é em abril.',
        r16: 'As oitavas são definidas no fim da fase de grupos.', qf: 'Definidas depois das oitavas.', sf: 'Definidas depois das quartas.' };
      return empty(when[app.ui.cls.tab] || 'Confrontos ainda não definidos.');
    }
    return '<section class="card ko-card">' + blocks.join('') + '</section>';
  }

  function finalView(app, comp) {
    const s = app.state, cup = s.cups[comp];
    const t = cup.ties.final && cup.ties.final[0];
    const D0 = K.dates(cup.year);
    const fd = comp === 'lib' ? D0.finalLib : comp === 'sul' ? D0.finalSul : comp === 'sup' ? D0.sup : comp === 'int' ? D0.int.final : comp === 'mun' ? D0.mun.final : D0.cdb.final;
    if (!t) return empty('A final única será disputada em ' + U.fmtDateLong(fd).toLowerCase() + ', em campo neutro.');
    const f = fx(cup, t.legs[0]);
    if (!f.played) {
      return '<section class="card final-card"><div class="eyebrow">FINAL ÚNICA · ' + esc(f.venue.toUpperCase()) + '</div>' + koView(app, comp, ['final']) +
        '<p class="muted small">' + esc(U.fmtDateLong(f.date)) + ' · ' + f.time + '. Empate leva à prorrogação e aos pênaltis.</p></section>';
    }
    if (!t.winner) AT.cups.resolveTie(cup, t);
    const W = s.clubs[t.winner];
    const score = '<div class="final-score">' + UI.crest(s.clubs[t.a], 46) + '<strong>' + esc(s.clubs[t.a].name) + '</strong><span class="tie-score">' + t.aggA + ' – ' + t.aggB +
      '</span><strong>' + esc(s.clubs[t.b].name) + '</strong>' + UI.crest(s.clubs[t.b], 46) + '</div>';
    return '<section class="card champion-card' + (t.winner === s.clubId ? ' mine' : '') + '" style="--comp:' + K.COMPS[comp].color + '">' +
      '<div class="eyebrow-sm">' + esc(K.COMPS[comp].name.toUpperCase()) + ' ' + cup.year + ' · ' + esc(f.venue) + '</div>' +
      '<h1 class="champion-title">CAMPEÃO</h1><div class="champion-crest">' + UI.crest(W, 120) + '</div><h2>' + esc(W.name) + '</h2>' + score +
      (t.pens ? '<div class="muted">Prorrogação e pênaltis: ' + Math.max(t.pens.a, t.pens.b) + ' a ' + Math.min(t.pens.a, t.pens.b) + '</div>' : t.aet ? '<div class="muted">Na prorrogação</div>' : '') +
      '<div class="muted small">' + (comp === 'lib' ? 'Títulos da Libertadores: ' + (W.trophies.continental || 0) : comp === 'sul' ? 'Títulos da Sul-Americana: ' + (W.trophies.sula || 0) :
        comp === 'sup' ? 'Títulos da Supercopa: ' + (W.trophies.supercopa || 0) : comp === 'int' ? 'Títulos da Intercontinental: ' + (W.trophies.intercontinental || 0) :
        comp === 'mun' ? 'Títulos do Mundial de Clubes: ' + (W.trophies.mundial || 0) : 'Títulos da Copa do Brasil: ' + (W.trophies.copa || 0)) + '</div></section>';
  }

  // ---------- Estaduais ----------
  function estState(app) {
    const st = app.ui.cls || {};
    if (!st.state || !AT.domestic.STATES[st.state]) st.state = AT.domestic.userState(app.state) || 'RJ';
    return st.state;
  }
  function estView(app, tab) {
    const s = app.state, cup = s.cups.est, stt = estState(app), gi = AT.domestic.groupIndex(cup, stt), M = AT.domestic.STATES[stt];
    if (tab === 'table') {
      const rows = AT.domestic.estTable(s, cup, gi);
      return '<section class="card"><table class="data-table cls-table"><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th><th>Últimos</th></tr></thead><tbody>' +
        rows.map(function (r, i) {
          const c = s.clubs[r.clubId];
          return '<tr class="' + (r.clubId === s.clubId ? 'me ' : '') + (i < 4 ? 'z-lib' : '') + (cup.out[r.clubId] === 'league' ? ' out' : '') + '"><td><span class="zbar"></span>' + (i + 1) +
            '</td><td class="mt-club">' + UI.crest(c, 22) + '<span>' + esc(c.name) + '</span>' + (r.clubId === s.clubId ? ' <span class="star">★</span>' : '') +
            (c.lower ? ' <span class="muted tiny">' + esc(c.division) + '</span>' : '') + '</td><td><strong>' + r.pts + '</strong></td><td>' + r.j + '</td><td>' + r.v + '</td><td>' + r.e + '</td><td>' + r.d +
            '</td><td>' + r.gp + '</td><td>' + r.gc + '</td><td>' + r.sg + '</td><td><div class="form-row">' +
            r.last.map(function (x) { return '<span class="res res-' + x + ' tiny">' + x + '</span>'; }).join('') + '</div></td></tr>';
        }).join('') + '</tbody></table><div class="cls-legend small"><span><i class="z-lib"></i>Semifinal (1º x 4º e 2º x 3º, jogo único na casa do melhor)</span></div>' +
        '<p class="muted small">' + esc(M.name) + ' · turno único às quartas-feiras; final em ida e volta. Empate no mata-mata vai direto para os pênaltis.</p></section>';
    }
    const ties = (cup.ties[tab] || []).filter(function (t) { return t.group === gi; });
    if (!ties.length) return empty(tab === 'sf' ? 'As semifinais começam depois da 7ª rodada.' : 'A final é em março, em ida e volta.');
    const champ = tab === 'final' && cup.extra.champions[stt];
    if (champ) {
      const t = ties[0], W = s.clubs[champ];
      return '<section class="card champion-card' + (champ === s.clubId ? ' mine' : '') + '" style="--comp:' + K.COMPS.est.color + '">' +
        '<div class="eyebrow-sm">' + esc(M.name.toUpperCase()) + ' ' + cup.year + '</div><h1 class="champion-title">CAMPEÃO</h1><div class="champion-crest">' + UI.crest(W, 110) +
        '</div><h2>' + esc(W.name) + '</h2>' + '<div class="ties">' + tieRow(app, cup, t) + '</div><div class="muted small">Títulos estaduais: ' + (W.trophies.estadual || 0) + '</div></section>';
    }
    return '<section class="card"><div class="ties">' + ties.map(function (t) { return tieRow(app, cup, t); }).join('') + '</div></section>';
  }

  function empty(msg) { return '<section class="card empty-stage"><div class="muted">' + esc(msg) + '</div></section>'; }

  function body(app, st) {
    if (st.comp === 'brasileirao') return leagueTable(app);
    if (!app.state.cups) return empty('Sem copas nesta temporada.');
    if (!app.state.cups[st.comp]) return empty('Esta copa começa na próxima temporada.');
    if (st.comp === 'est') return estView(app, st.tab);
    if (st.tab === 'groups') return groupsView(app, st.comp);
    if (st.tab === 'early') return earlyView(app);
    if (st.tab === 'final') return finalView(app, st.comp);
    const stages = TABS[st.comp].find(function (t) { return t[0] === st.tab; })[2];
    return koView(app, st.comp, stages);
  }

  UI.screens.classificacao = {
    render: function (app) {
      const st = state(app);
      return UI.pageHead(app, UI.seasonEyebrow(app), 'Classificação', 'Brasileirão e copas: use as setas para trocar de competição.') +
        '<div class="row-gap cls-back"><a class="linkbtn" href="#inicio">← Voltar ao Início</a></div>' +
        switcher(app, st) + body(app, st);
    },
    open: function (app, comp, tab) {
      app.ui.cls = { comp: comp || 'brasileirao', tab: tab || null };
      if (location.hash !== '#classificacao') location.hash = '#classificacao'; else AT.app.render();
    },
    cycle: function (app, dir) {
      const list = comps(app.state);
      const st = state(app);
      st.comp = list[(list.indexOf(st.comp) + dir + list.length) % list.length];
      st.tab = defaultTab(app.state, st.comp);
    },
    tab: function (app, tab) { state(app).tab = tab; }
  };
})(window.AT);
