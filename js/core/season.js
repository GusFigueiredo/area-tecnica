/* Temporada: tabela de jogos, datas, classificação e janelas. Sem DOM. */
(function (AT) {
  'use strict';
  const D = AT.data, U = AT.util;

  const KICKOFFS = ['16h', '16h', '18h30', '18h30', '19h', '21h'];

  // Datas das 38 rodadas: fins de semana a partir do fim de janeiro, com algumas pausas
  // (a cada 6 semanas e nos sábados das finais continentais).
  function roundDates(year, rounds) {
    let d = U.makeIso(year, 1, 20);
    while (U.weekday(d) !== 6) d = U.addDays(d, 1); // primeiro sábado
    const pauses = AT.continental ? AT.continental.leaguePauses(year) : [];
    const mundial = AT.continental && AT.continental.isMundialYear ? AT.continental.isMundialYear(year) : false;
    const dates = [];
    let week = 0;
    while (dates.length < rounds) {
      // pausas regulares até o fim de outubro; em novembro e dezembro, só nos sábados das finais
      // pausas regulares a cada 7 semanas até o fim de outubro (datas FIFA); em ano de Mundial, só a 1ª (o mês do Mundial vem em pauses)
      const regular = week % 7 === 6 && week <= 41 && (!mundial || week <= 6);
      if (!regular && pauses.indexOf(d) < 0) dates.push(d);
      d = U.addDays(d, 7);
      week++;
    }
    return dates;
  }

  // Turno e returno pelo método do círculo.
  function buildFixtures(clubIds, year, seed) {
    const rng = U.createRng('fixtures:' + seed + ':' + year);
    const teams = rng.shuffle(clubIds);
    const n = teams.length;
    const half = [];
    const arr = teams.slice();
    for (let r = 0; r < n - 1; r++) {
      const games = [];
      for (let i = 0; i < n / 2; i++) games.push([arr[i], arr[n - 1 - i]]);
      half.push(games);
      arr.splice(1, 0, arr.pop()); // rotaciona mantendo o primeiro fixo
    }
    // mando: quem vem de jogo fora (ou tem menos jogos em casa) joga em casa
    const lastHome = {}, homes = {};
    teams.forEach(function (t) { lastHome[t] = 0; homes[t] = 0; });
    half.forEach(function (games) {
      games.forEach(function (g, gi) {
        const a = g[0], b = g[1];
        let aHome;
        if (lastHome[a] !== lastHome[b]) aHome = lastHome[a] < lastHome[b];
        else if (homes[a] !== homes[b]) aHome = homes[a] < homes[b];
        else aHome = rng.chance(0.5);
        const h = aHome ? a : b, w = aHome ? b : a;
        games[gi] = [h, w];
        lastHome[h] = Math.max(1, lastHome[h] + 1); lastHome[w] = Math.min(-1, lastHome[w] - 1);
        homes[h]++;
      });
    });
    const rounds = half.concat(half.map(function (g) { return g.map(function (p) { return [p[1], p[0]]; }); }));
    const dates = roundDates(year, rounds.length);
    const fixtures = [];
    rounds.forEach(function (games, r) {
      games.forEach(function (g, i) {
        fixtures.push({
          id: year + '-r' + (r + 1) + '-' + i, comp: 'brasileirao', round: r + 1, date: dates[r],
          time: KICKOFFS[(r * 7 + i * 3) % KICKOFFS.length],
          home: g[0], away: g[1], played: false, hg: null, ag: null
        });
      });
    });
    return fixtures;
  }

  function standings(fixtures, clubIds, clubsById) {
    const rows = {};
    clubIds.forEach(function (id) { rows[id] = { clubId: id, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, sg: 0, pts: 0, last: [] }; });
    fixtures.forEach(function (f) {
      if (!f.played) return;
      const h = rows[f.home], a = rows[f.away];
      if (!h || !a) return;
      h.j++; a.j++; h.gp += f.hg; h.gc += f.ag; a.gp += f.ag; a.gc += f.hg;
      if (f.hg > f.ag) { h.v++; a.d++; h.pts += 3; h.last.push('V'); a.last.push('D'); }
      else if (f.hg < f.ag) { a.v++; h.d++; a.pts += 3; h.last.push('D'); a.last.push('V'); }
      else { h.e++; a.e++; h.pts++; a.pts++; h.last.push('E'); a.last.push('E'); }
    });
    const list = Object.keys(rows).map(function (k) {
      const r = rows[k]; r.sg = r.gp - r.gc; r.last = r.last.slice(-5); r.aprov = r.j ? Math.round(r.pts / (r.j * 3) * 100) : 0; return r;
    });
    list.sort(function (x, y) {
      return y.pts - x.pts || y.v - x.v || y.sg - x.sg || y.gp - x.gp ||
        (clubsById ? clubsById[x.clubId].name.localeCompare(clubsById[y.clubId].name) : 0);
    });
    list.forEach(function (r, i) { r.pos = i + 1; });
    return list;
  }

  function windowsFor(year) {
    return D.WINDOWS.map(function (w) {
      return { id: w.id, name: w.name, start: U.makeIso(year, w.start[0], w.start[1]), end: U.makeIso(year, w.end[0], w.end[1]) };
    });
  }

  // Estado da janela na data: aberta (com dias até fechar) ou fechada (com dias até abrir).
  function windowStatus(date) {
    const y = U.isoYear(date);
    const ws = windowsFor(y).concat(windowsFor(y + 1));
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i];
      if (date >= w.start && date <= w.end) {
        return { open: true, window: w, days: U.daysBetween(date, w.end), total: U.daysBetween(w.start, w.end),
          elapsed: U.daysBetween(w.start, date) };
      }
      if (date < w.start) {
        const prevEnd = i > 0 ? ws[i - 1].end : U.makeIso(y - 1, 9, 10);
        return { open: false, window: w, days: U.daysBetween(date, w.start), total: U.daysBetween(prevEnd, w.start),
          elapsed: U.daysBetween(prevEnd, date) };
      }
    }
    return { open: false, window: null, days: 0, total: 1, elapsed: 0 };
  }

  AT.season = { buildFixtures, standings, windowsFor, windowStatus, roundDates };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
