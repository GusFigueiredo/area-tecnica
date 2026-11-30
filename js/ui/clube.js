/* Tela Clube: identidade, sala de troféus, estatísticas dos jogadores, objetivos e histórico. */
(function (AT) {
  'use strict';
  const UI = AT.ui, C = AT.career, esc = UI.esc;

  function clubStats(s) {
    const me = s.clubId;
    const played = C.userFixtures(s).filter(function (f) { return f.played; });
    let best = null;
    played.forEach(function (f) {
      const gf = f.home === me ? f.hg : f.ag, ga = f.home === me ? f.ag : f.hg;
      if (gf > ga && (!best || gf - ga > best.diff || (gf - ga === best.diff && gf > best.gf))) {
        best = { diff: gf - ga, gf: gf, ga: ga, opp: s.clubs[f.home === me ? f.away : f.home].name };
      }
    });
    return best;
  }

  // Técnico: nome usado no save e nas manchetes (editável; saves antigos começam sem nome).
  function coachLine(app) {
    const s = app.state;
    if (app.ui.coachEdit || !s.coach) {
      return '<div class="coach-edit"><span class="eyebrow-sm">TÉCNICO</span><input id="coach-name" maxlength="24" placeholder="Seu nome de técnico" value="' + esc(s.coach || '') + '">' +
        '<button class="btn small primary" data-action="coach-save">Salvar</button>' +
        (s.coach ? '<button class="btn small" data-action="coach-edit" data-on="0">Cancelar</button>' : '<span class="muted tiny">A imprensa vai usar esse nome nas manchetes.</span>') + '</div>';
    }
    return '<div class="coach-edit"><span class="eyebrow-sm">TÉCNICO</span><strong>' + esc(s.coach) + '</strong>' +
      '<button class="linkbtn" data-action="coach-edit" data-on="1">Editar</button></div>';
  }

  function identity(app) {
    const s = app.state, c = s.clubs[s.clubId];
    const row = C.positionOf(s) || { j: 0 };
    const nameRest = c.fullName.replace(c.name, '').trim();
    const best = clubStats(s);
    const last = C.recentResults(s, 5).join(' ');
    return '<section class="card identity"><div class="identity-top">' + UI.crest(c, 84) + '<div><div class="eyebrow">DESDE ' + c.founded + '</div><h2 class="big">' + esc(c.name) +
      '</h2><div class="muted">' + esc(nameRest || c.fullName) + '</div></div></div>' +
      '<div class="muted small">' + esc(c.city) + ' · Brasileirão Série A · 🇧🇷 Brasil</div>' + coachLine(app) + '<div class="divider"></div>' +
      '<div class="kpis"><div><strong class="kpi">' + C.clubStrength(s, s.clubId) + '</strong><span class="eyebrow-sm">FORÇA</span></div>' +
      '<div><strong class="kpi accent">' + (row.j ? row.pos + 'º' : '—') + '</strong><span class="eyebrow-sm">POSIÇÃO</span></div>' +
      '<div><strong class="kpi">' + (row.pts || 0) + '</strong><span class="eyebrow-sm">PONTOS</span></div></div>' +
      (row.j ? '<div class="club-line small muted">' + row.j + ' J · ' + row.v + 'V ' + row.e + 'E ' + row.d + 'D · ' + row.gp + ' GP / ' + row.gc + ' GC (' + (row.sg > 0 ? '+' : '') + row.sg +
        ') · ' + row.aprov + '% aprov. · Sequência: ' + (last || '—') + (best ? ' · Maior vitória: ' + best.gf + '–' + best.ga + ' ' + esc(best.opp) : '') + '</div>' : '') + '</section>';
  }

  function trophies(app) {
    const s = app.state, c = s.clubs[s.clubId];
    const cats = [
      ['NACIONAIS', c.trophies.liga, 'Brasileirão', 'liga', 'Brasileirão'],
      ['COPAS', c.trophies.copa, 'Copa do Brasil', 'copa', 'Copa do Brasil'],
      ['CONTINENTAIS', c.trophies.continental, 'Libertadores', 'continental', 'Libertadores'],
      ['CONTINENTAIS', c.trophies.sula || 0, 'Sul-Americana', 'sula', 'Sul-Americana'],
      ['MUNDIAIS', c.trophies.mundial, 'Mundial de Clubes', 'mundial', 'Mundial de Clubes'],
      ['MUNDIAIS', c.trophies.intercontinental || 0, 'Intercontinental', 'intercontinental', 'Intercontinental'],
      ['NACIONAIS', c.trophies.supercopa || 0, 'Supercopa do Brasil', 'supercopa', 'Supercopa'],
      ['ESTADUAIS', c.trophies.estadual, UI.STATE_NAMES[c.state] || 'Estadual', 'estadual',
        AT.domestic && AT.domestic.STATES[c.state] ? AT.domestic.STATES[c.state].short : '-']
    ];
    const wonBy = function (comp) { return s.titles.filter(function (t) { return t.comp === comp && (t.clubId || s.clubId) === s.clubId; }).map(function (t) { return t.year; }); };
    return '<section class="card"><div class="row-between"><h2>Sala de troféus</h2><span class="eyebrow-sm">CONQUISTAS ATÉ ' + (s.year - 1) + '</span></div><div class="trophies">' +
      cats.map(function (x) {
        return '<div class="trophy"><span class="eyebrow-sm">' + x[0] + '</span><strong class="kpi' + (x[1] > 0 ? ' accent' : '') + '">' + String(x[1]).padStart(2, '0') + '</strong><span>' + x[2] + '</span>' +
          (wonBy(x[4]).length ? '<span class="small accent">★ ' + wonBy(x[4]).join(', ') + '</span>' : '') + '</div>';
      }).join('') + '</div>' + myTitles(s) + '</section>';
  }

  // Conquistas do treinador na carreira (Brasileirão, Libertadores e Sul-Americana).
  function myTitles(s) {
    // só o que o técnico ganhou NESTE clube; a carreira completa fica na aba Técnico
    const club = s.clubs[s.clubId];
    const t = (s.titles || []).filter(function (x) { return (x.clubId || s.clubId) === s.clubId; });
    const other = (s.titles || []).length - t.length;
    return '<div class="divider"></div><div class="row-between"><span class="eyebrow-sm">' + (s.coach ? 'CONQUISTAS DE ' + esc(s.coach.toUpperCase()) : 'SUAS CONQUISTAS') + ' NO ' + esc(club.name.toUpperCase()) + '</span>' +
      '<span class="small accent">' + t.length + ' título' + (t.length === 1 ? '' : 's') + '</span></div>' +
      (other ? '<div class="muted tiny" style="margin:4px 0 8px">+' + other + ' título' + (other === 1 ? '' : 's') + ' por outros clubes — veja na <a href="#tecnico" class="accent">aba Técnico</a>.</div>' : '') +
      (t.length ? '<div class="my-titles scroll-rows" data-rows="3">' + t.map(function (x) {
        const c = s.clubs[x.clubId || s.clubId];
        return '<div class="my-title"><span class="cup">🏆</span><div><strong>' + esc(x.comp) + ' ' + x.year + '</strong><div class="muted tiny">' + (c ? esc(c.name) : '') + '</div></div></div>';
      }).join('') + '</div>' : '<div class="muted small">Nenhum título por aqui ainda. Cada taça conquistada no ' + esc(club.name) + ' aparece aqui.</div>');
  }

  const COLS = [['j', 'J', 'Jogos'], ['g', 'GOLS', 'Gols'], ['a', 'ASSIST.', 'Assistências'], ['ovr', 'OVR', 'Overall atual e quanto subiu ou caiu nesta temporada'], ['nota', 'NOTA', 'Nota média'], ['cond', 'FÍSICO', 'Condição física atual']];
  function playerTable(app) {
    const s = app.state;
    const key = app.ui.sortKey || 'g';
    const sc = app.ui.statComp || 'all';
    const pick = function (p, k) {
      const cup = p.cupSeason ? p.cupSeason[k] || 0 : 0;
      return sc === 'cups' ? cup : sc === 'bra' ? p.season[k] - cup : p.season[k];
    };
    const list = C.squad(s, s.clubId).map(function (p) {
      return { p: p, j: pick(p, 'j'), g: pick(p, 'g'), a: pick(p, 'a'), ovr: p.ovr * 100 + (p.ovr - (p.ovrStart == null ? p.ovr : p.ovrStart)), nota: p.season.j ? p.season.ratingSum / p.season.j : 0,
        cond: p.cond == null ? 100 : p.cond };
    }).sort(function (x, y) { return y[key] - x[key] || y.g - x.g || y.j - x.j; });
    const hasCup = AT.cups && (AT.cups.userComp(s) || (s.cups && s.cups.cdb && s.cups.cdb.progress[s.clubId]));
    const toggle = hasCup ? '<div class="mini-toggle">' + [['all', 'Todas'], ['bra', 'Brasileirão'], ['cups', 'Copas']].map(function (x) {
      return '<button class="' + (sc === x[0] ? 'active' : '') + '" data-action="stat-comp" data-c="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>' : '';
    return '<section class="card"><div class="row-between"><div><h2>Quem faz a diferença</h2><div class="muted small">' +
      (sc === 'cups' ? 'Copas continentais' : sc === 'bra' ? 'Brasileirão Série A' : hasCup ? 'Todas as competições' : 'Brasileirão Série A') + ' · ' + s.year + '</div></div>' +
      '<span class="accent small">Ordenar: clique no título da coluna</span></div>' + toggle +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th title="Nome do atleta">ATLETA</th><th title="Posição">POS</th>' + COLS.map(function (c) {
        return '<th title="' + c[2] + '"><button class="th-sort' + (key === c[0] ? ' active' : '') + '" data-action="sort" data-key="' + c[0] + '" title="' + c[2] + '">' + c[1] + (key === c[0] ? ' ↓' : '') + '</button></th>';
      }).join('') + '<th>FASE</th></tr></thead><tbody>' +
      list.map(function (r, i) {
        const p = r.p;
        return '<tr class="' + (i === 0 && r[key] > 0 ? 'me' : '') + '"><td class="mt-club"><button class="linkrow" data-action="player-card" data-id="' + p.id + '">' + UI.avatar(p, 30) + '<span>' + esc(p.short) + '</span></button></td><td>' + p.pos + '</td><td>' + r.j + '</td><td class="accent">' + r.g +
          '</td><td>' + r.a + '</td><td>' + UI.ovrBadge(p) + '</td><td>' + (r.j ? r.nota.toFixed(1) : '—') + '</td><td>' + UI.condBar(p, 'mini') + '</td><td>' + UI.formDot(p) + '</td></tr>';
      }).join('') + '</tbody></table></div></section>';
  }

  function history(app) {
    const s = app.state;
    if (!s.history.length) return '';
    return '<section class="card"><div class="row-between"><h2>Histórico de temporadas</h2><span class="eyebrow-sm">' + s.history.length + (s.history.length > 1 ? ' TEMPORADAS' : ' TEMPORADA') + '</span></div>' +
      '<div class="scroll-rows" data-rows="3"><table class="data-table"><thead><tr><th>Ano</th><th>Pos.</th><th>Pts</th><th>V-E-D</th><th>Gols</th><th>Copas</th><th>Campeão</th><th>Artilheiro</th><th>Objetivos</th></tr></thead><tbody>' +
      s.history.slice().reverse().map(function (h) {
        const cups = h.cups ? [h.cups.cdb ? 'Copa do Brasil: ' + h.cups.cdb : '', h.cups.lib ? 'Libertadores: ' + h.cups.lib : '', h.cups.sul ? 'Sul-Americana: ' + h.cups.sul : ''].filter(Boolean).join('<br>') : '';
        return '<tr><td>' + h.year + '</td><td><strong>' + h.pos + 'º</strong></td><td>' + h.pts + '</td><td>' + h.v + '-' + h.e + '-' + h.d + '</td><td>' + h.gp + ':' + h.gc + '</td><td class="small">' + (cups || '—') + '</td><td>' +
          esc(s.clubs[h.champion].name) + '</td><td>' + (h.topScorer ? esc(h.topScorer.name) + ' (' + h.topScorer.g + ')' : '—') + '</td><td class="small">' +
          h.objectives.map(function (o) { return esc(o.title) + ': ' + esc(o.status); }).join('<br>') + '</td></tr>';
      }).join('') + '</tbody></table></div></section>';
  }

  UI.screens.clube = {
    render: function (app) {
      return UI.pageHead(app, UI.seasonEyebrow(app), 'Clube', 'Tradição que inspira. Ambição que move.') +
        '<div class="grid-club">' + identity(app) + trophies(app) + playerTable(app) + UI.objectivesPanel(app) + '</div>' + history(app);
    }
  };
})(window.AT);
