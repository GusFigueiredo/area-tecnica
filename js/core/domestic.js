/* Competições nacionais extras: Estaduais (jan–mar) e Supercopa do Brasil (janeiro).
   Registradas como plugins do motor de copas (AT.cups). Sem DOM, determinístico. */
(function (AT) {
  'use strict';
  const U = AT.util, K = AT.continental;
  function CU() { return AT.cups; }
  function C() { return AT.career; }
  function EV() { return AT.events; }

  // ---------- Estaduais ----------
  // 8 clubes por estado: os da Série A + os principais do interior/capital das outras divisões.
  const STATES = {
    RJ: { name: 'Campeonato Carioca', short: 'Carioca', adj: 'carioca',
      clubs: ['flamengo', 'fluminense', 'botafogo', 'vasco', 'volta-redonda', 'nova-iguacu', 'bangu', 'madureira'] },
    SP: { name: 'Campeonato Paulista', short: 'Paulistão', adj: 'paulista',
      clubs: ['palmeiras', 'corinthians', 'sao-paulo', 'santos', 'bragantino', 'mirassol', 'novorizontino', 'botafogo-sp'] },
    MG: { name: 'Campeonato Mineiro', short: 'Mineiro', adj: 'mineiro',
      clubs: ['atletico-mg', 'cruzeiro', 'america-mg', 'athletic', 'tombense', 'pouso-alegre', 'uberlandia', 'urt'] },
    RS: { name: 'Campeonato Gaúcho', short: 'Gauchão', adj: 'gaúcho',
      clubs: ['internacional', 'gremio', 'juventude', 'caxias', 'ypiranga-rs', 'sao-jose-rs', 'brasil-pelotas', 'novo-hamburgo'] },
    PR: { name: 'Campeonato Paranaense', short: 'Paranaense', adj: 'paranaense',
      clubs: ['athletico-pr', 'coritiba', 'operario', 'londrina', 'maringa', 'cianorte', 'cascavel', 'azuriz'] },
    BA: { name: 'Campeonato Baiano', short: 'Baiano', adj: 'baiano',
      clubs: ['bahia', 'vitoria', 'jacuipense', 'atletico-ba', 'juazeirense', 'barcelona-ba', 'bahia-de-feira', 'jequie'] },
    SC: { name: 'Campeonato Catarinense', short: 'Catarinense', adj: 'catarinense',
      clubs: ['chapecoense', 'criciuma', 'avai', 'figueirense', 'brusque', 'joinville', 'barra-sc', 'marcilio-dias'] },
    PA: { name: 'Campeonato Paraense', short: 'Parazão', adj: 'paraense',
      clubs: ['remo', 'paysandu', 'tuna-luso', 'aguia-maraba', 'cameta', 'castanhal', 'bragantino-pa', 'sao-raimundo-pa'] }
  };
  const STATE_ORDER = ['RJ', 'SP', 'MG', 'RS', 'PR', 'BA', 'SC', 'PA'];

  function estClubs(s) {
    return STATE_ORDER.reduce(function (a, st) { return a.concat(STATES[st].clubs.filter(function (id) { return s.clubs[id]; })); }, []);
  }
  function userState(s) {
    const st = s.clubs[s.clubId] && s.clubs[s.clubId].state;
    return STATES[st] ? st : null;
  }
  function groupIndex(cup, st) { return cup.groups.findIndex(function (g) { return g.state === st; }); }
  function stateOf(cup, clubId) { const g = cup.groups.find(function (x) { return x.clubs.indexOf(clubId) >= 0; }); return g ? g.state : null; }

  function estStart(s, year) {
    const d = K.dates(year).est;
    const cup = CU().newCup('est', year, {});
    cup.groups = STATE_ORDER.map(function (st) { return { state: st, clubs: STATES[st].clubs.filter(function (id) { return s.clubs[id]; }) }; });
    cup.extra.champions = {};
    cup.groups.forEach(function (g, gi) {
      const rng = U.createRng('est:' + s.seed + ':' + year + ':' + g.state);
      const arr = rng.shuffle(g.clubs);
      const n = arr.length;
      for (let r = 0; r < n - 1; r++) {
        for (let i = 0; i < n / 2; i++) {
          let h = arr[i], a = arr[n - 1 - i];
          if ((r + i) % 2) { const t = h; h = a; a = t; }
          CU().addFixture(cup, { id: 'est' + year + '-' + g.state + '-' + r + '-' + i, stage: 'league', group: gi, md: r + 1,
            date: d.league[r], time: i % 2 ? '21h30' : '19h', home: h, away: a });
        }
        arr.splice(1, 0, arr.pop());
      }
      g.clubs.forEach(function (id) { cup.progress[id] = 'league'; });
    });
    cup.stage = 'league';
    s.cups.est = cup;
  }

  function estTable(s, cup, gi) {
    const g = cup.groups[gi];
    const fx = cup.fixtures.filter(function (f) { return f.stage === 'league' && f.group === gi; });
    return AT.season.standings(fx, g.clubs, s.clubs);
  }
  function tieOf(cup, stage, gi, idx, a, b, fixtures) {
    const tie = { id: 'est' + cup.year + '-' + cup.groups[gi].state + '-' + stage + '-' + idx, stage: stage, idx: idx, group: gi, a: a, b: b,
      legs: fixtures.map(function (f) { return f.id; }), winner: null, aggA: 0, aggB: 0, pens: null };
    cup.ties[stage] = cup.ties[stage] || [];
    cup.ties[stage].push(tie);
    return tie;
  }

  function estStep(s, cup) {
    const d = K.dates(cup.year).est;
    if (cup.stage === 'league') {
      if (!CU().stageDone(cup, 'league')) return false;
      cup.groups.forEach(function (g, gi) {
        const t = estTable(s, cup, gi).map(function (r) { return r.clubId; });
        g.final = t;
        [[t[0], t[3]], [t[1], t[2]]].forEach(function (p, idx) {
          const id = 'est' + cup.year + '-' + g.state + '-sf-' + idx;
          const f = CU().addFixture(cup, { id: id + '-1', stage: 'sf', tie: id, leg: 0, single: true, pensOnly: true, group: gi,
            date: d.sf, time: idx ? '21h30' : '19h', home: p[0], away: p[1] });
          tieOf(cup, 'sf', gi, idx, p[0], p[1], [f]);
        });
        t.slice(0, 4).forEach(function (id) { cup.progress[id] = 'sf'; });
        t.slice(4).forEach(function (id) { cup.out[id] = 'league'; });
      });
      cup.stage = 'sf';
      userLeagueEnd(s, cup);
      return true;
    }
    if (cup.stage === 'sf') {
      if (!CU().stageDone(cup, 'sf')) return false;
      cup.groups.forEach(function (g, gi) {
        const ties = cup.ties.sf.filter(function (t) { return t.group === gi; }).map(function (t) { return CU().resolveTie(cup, t); });
        const w = ties.map(function (t) { return t.winner; });
        ties.forEach(function (t) { cup.out[t.loser] = 'sf'; });
        // decide em casa quem fez a melhor campanha na fase de classificação
        const hi = g.final.indexOf(w[0]) < g.final.indexOf(w[1]) ? w[0] : w[1], lo = hi === w[0] ? w[1] : w[0];
        const id = 'est' + cup.year + '-' + g.state + '-final-0';
        const f1 = CU().addFixture(cup, { id: id + '-1', stage: 'final', tie: id, leg: 1, group: gi, date: d.final[0], time: '16h', home: lo, away: hi });
        const f2 = CU().addFixture(cup, { id: id + '-2', stage: 'final', tie: id, leg: 2, group: gi, date: d.final[1], time: '16h', home: hi, away: lo });
        tieOf(cup, 'final', gi, 0, lo, hi, [f1, f2]);
        cup.progress[lo] = cup.progress[hi] = 'final';
      });
      cup.stage = 'final';
      userSfEnd(s, cup);
      return true;
    }
    if (cup.stage === 'final') {
      if (!CU().stageDone(cup, 'final')) return false;
      const list = [];
      cup.ties.final.forEach(function (t) {
        CU().resolveTie(cup, t);
        const st = cup.groups[t.group].state;
        cup.extra.champions[st] = t.winner;
        cup.progress[t.winner] = 'champion'; cup.out[t.loser] = 'final';
        const c = s.clubs[t.winner];
        c.trophies.estadual = (c.trophies.estadual || 0) + 1;
        list.push(c.name + ' (' + STATES[st].short + ')');
      });
      const mySt = userState(s);
      const myTie = mySt ? cup.ties.final.find(function (t) { return cup.groups[t.group].state === mySt; }) : null;
      if (myTie) { cup.champion = myTie.winner; cup.runnerUp = myTie.loser; }
      cup.stage = 'done';
      // elencos dos clubes do interior saem do save (a Copa do Brasil gera de novo quem precisar, com os mesmos nomes)
      const keep = {};
      if (s.cups.cdb && s.cups.cdb.extra && s.cups.cdb.extra.lower) s.cups.cdb.extra.lower.forEach(function (id) { keep[id] = true; });
      estClubs(s).filter(function (id) { return s.clubs[id].lower; }).forEach(function (id) { if (!keep[id]) keep[id] = false; });
      CU().pruneForeign(s, Object.keys(s.clubs).reduce(function (m, id) { if (!s.clubs[id].lower || keep[id]) m[id] = true; return m; }, {}));
      C().addNews(s, 'ESTADUAL', 'Campeões estaduais de ' + cup.year, CU().listText(list) + '.');
      if (myTie) userFinal(s, cup, myTie, mySt);
      return true;
    }
    return false;
  }

  // ---------- Eventos do usuário no estadual ----------
  function stateRank(s, st, id) {
    return STATES[st].clubs.filter(function (x) { return s.clubs[x]; }).sort(function (a, b) { return s.clubs[b].strength - s.clubs[a].strength; }).indexOf(id) + 1;
  }
  function userLeagueEnd(s, cup) {
    const st = userState(s); if (!st) return;
    const gi = groupIndex(cup, st), g = cup.groups[gi];
    const pos = g.final.indexOf(s.clubId) + 1;
    if (!pos) return;
    const me = s.clubs[s.clubId], meta = STATES[st];
    if (pos <= 4) {
      const tie = cup.ties.sf.find(function (t) { return t.a === s.clubId || t.b === s.clubId; });
      const opp = s.clubs[tie.a === s.clubId ? tie.b : tie.a];
      s.budget += K.COMPS.est.prize.sf;
      C().addNews(s, 'ESTADUAL', me.name + ' está na semifinal do ' + meta.short, pos + 'º lugar na fase de classificação. Adversário: ' + opp.name + '.');
      CU().pending(s, { type: 'copa_fase', tone: 'positivo', eyebrow: meta.name.toUpperCase() + ' · SEMIFINAL', comp: 'est', crests: [s.clubId, opp.id],
        title: 'Semifinal contra o ' + opp.name,
        body: 'Jogo único ' + (tie.a === s.clubId ? 'em casa' : 'fora') + ' (' + U.fmtDateShort(K.dates(cup.year).est.sf) + '). Empate vai direto para os pênaltis.',
        details: [pos + 'º lugar na fase de classificação', 'Premiação: +' + U.fmtMoney(K.COMPS.est.prize.sf) + ' no orçamento'] });
    } else {
      const big = stateRank(s, st, s.clubId) <= 2;
      if (big && EV()) EV().conf(s, -4);
      C().addNews(s, 'ESTADUAL', me.name + ' fica fora da semifinal do ' + meta.short, pos + 'º lugar na fase de classificação.');
      CU().pending(s, { type: 'copa_eliminado', tone: 'desafio', eyebrow: meta.name.toUpperCase() + ' · ELIMINADO', comp: 'est',
        title: 'Fora do mata-mata do ' + meta.short, body: me.name + ' terminou em ' + pos + 'º e não avançou à semifinal.',
        details: big ? ['A diretoria esperava mais de um dos favoritos do estado (confiança -4)'] : [] });
      if (AT.press) AT.press.groupExit(s, 'est', meta.short, me.name + ' termina em ' + pos + 'º e fica fora da semifinal do ' + meta.short + '.');
    }
  }
  function userSfEnd(s, cup) {
    const t = (cup.ties.sf || []).find(function (x) { return x.a === s.clubId || x.b === s.clubId; });
    if (!t) return;
    const st = userState(s), meta = STATES[st], me = s.clubs[s.clubId];
    if (t.winner === s.clubId) {
      const fin = cup.ties.final.find(function (x) { return x.a === s.clubId || x.b === s.clubId; });
      const opp = s.clubs[fin.a === s.clubId ? fin.b : fin.a];
      C().addNews(s, 'ESTADUAL', me.name + ' está na final do ' + meta.short, 'Decisão contra o ' + opp.name + ' em dois jogos.');
      CU().pending(s, { type: 'copa_fase', tone: 'positivo', eyebrow: meta.name.toUpperCase() + ' · FINAL', comp: 'est', crests: [s.clubId, opp.id],
        title: 'Estamos na final!', body: 'Ida ' + (fin.a === s.clubId ? 'em casa' : 'fora') + ' (' + U.fmtDateShort(K.dates(cup.year).est.final[0]) + ') e volta ' +
          (fin.b === s.clubId ? 'em casa' : 'fora') + ' (' + U.fmtDateShort(K.dates(cup.year).est.final[1]) + '). Empate no agregado vai para os pênaltis.',
        details: ['Adversário: ' + opp.name] });
    } else {
      const big = stateRank(s, st, s.clubId) <= 2;
      if (big && EV()) EV().conf(s, -2);
      CU().pending(s, { type: 'copa_eliminado', tone: 'desafio', eyebrow: meta.name.toUpperCase() + ' · SEMIFINAL', comp: 'est',
        title: 'Eliminado na semifinal', body: 'O ' + s.clubs[t.winner].name + ' venceu e vai à final do ' + meta.short + '.', details: [] });
    }
  }
  function scoreText(t) {
    const wA = t.winner === t.a;
    return (wA ? t.aggA : t.aggB) + ' a ' + (wA ? t.aggB : t.aggA) + (t.pens ? ' (' + Math.max(t.pens.a, t.pens.b) + ' a ' + Math.min(t.pens.a, t.pens.b) + ' nos pênaltis)' : '');
  }
  function userFinal(s, cup, t, st) {
    const meta = STATES[st], champ = s.clubs[t.winner], vice = s.clubs[t.loser];
    const mine = t.winner === s.clubId, lost = t.loser === s.clubId;
    const coach = AT.press ? AT.press.coachName(s) : '';
    C().addNews(s, 'TÍTULO', champ.name + (mine && coach ? ' de ' + coach : '') + ' é campeão ' + meta.adj + ' de ' + cup.year,
      'Final contra o ' + vice.name + ': ' + scoreText(t) + ' no agregado.' + (mine && AT.press ? ' “Título estadual é sempre especial. Que venha o resto da temporada”, comemorou ' + (coach || 'o técnico') + '.' : ''));
    const P = K.COMPS.est.prize;
    if (mine) {
      s.budget += P.champion;
      s.titles.push({ year: cup.year, comp: meta.short, clubId: s.clubId });
      if (EV()) EV().conf(s, 6);
      CU().pending(s, { type: 'copa_campeao', tone: 'trofeu', eyebrow: meta.name.toUpperCase() + ' ' + cup.year, comp: 'est', trophy: true,
        title: 'CAMPEÃO ' + meta.adj.toUpperCase() + '!', body: champ.name + ' vence o ' + vice.name + ' na final (' + scoreText(t) + ') e levanta o ' + meta.short + '.',
        details: ['Premiação: +' + U.fmtMoney(P.champion) + ' no orçamento', 'Confiança da diretoria +6', 'Troféu adicionado à sala de troféus'] });
    } else if (lost) {
      s.budget += P.runnerUp;
      CU().pending(s, { type: 'copa_vice', tone: 'info', eyebrow: meta.name.toUpperCase() + ' · FINAL', comp: 'est',
        title: 'Vice-campeão estadual', body: 'O ' + champ.name + ' venceu a final (' + scoreText(t) + ').', details: ['Premiação de vice: +' + U.fmtMoney(P.runnerUp)] });
    }
  }
  function estDaily(s) {
    const cup = s.cups.est;
    if (!cup || U.isoMonth(s.date) !== 1 || U.isoDay(s.date) !== 2) return;
    const st = userState(s);
    if (!st) return;
    const meta = STATES[st], gi = groupIndex(cup, st);
    const first = cup.fixtures.filter(function (f) { return f.group === gi && (f.home === s.clubId || f.away === s.clubId); })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0];
    if (!first) return;
    const opp = s.clubs[first.home === s.clubId ? first.away : first.home];
    CU().pending(s, { type: 'copa_temporada', tone: 'info', eyebrow: meta.name.toUpperCase() + ' ' + cup.year, comp: 'est',
      title: 'Começa o ' + meta.short + ' ' + cup.year,
      body: '8 clubes em turno único, às quartas-feiras. Os 4 melhores vão à semifinal (jogo único); a final é em ida e volta, em março.',
      details: ['Estreia: ' + U.fmtDateShort(first.date) + ' contra o ' + opp.name + (first.home === s.clubId ? ' (em casa)' : ' (fora)'),
        'Rivais no estado: ' + cup.groups[gi].clubs.filter(function (id) { return id !== s.clubId && !s.clubs[id].lower; }).map(function (id) { return s.clubs[id].name; }).join(', '),
        'Título: +' + U.fmtMoney(K.COMPS.est.prize.champion) + ' e confiança da diretoria'] });
  }
  function estDescribe(s, f, cup, meta) {
    const st = cup.groups[f.group].state, M = STATES[st];
    let detail, leg = '', first = null;
    if (f.stage === 'league') detail = 'Fase de classificação · ' + f.md + 'ª rodada';
    else if (f.stage === 'sf') { detail = 'Semifinal · jogo único'; leg = 'Jogo único'; }
    else {
      leg = f.leg === 1 ? 'Ida' : 'Volta'; detail = 'Final · ' + (f.leg === 1 ? 'jogo de ida' : 'jogo de volta');
      if (f.leg === 2) first = cup.fixtures.find(function (x) { return x.id === f.tie + '-1'; });
    }
    return { comp: 'est', name: M.name, short: M.short, tag: meta.tag, color: meta.color, stage: K.STAGE_NAMES[f.stage], detail: detail,
      leg: leg, group: null, first: first, stadium: s.clubs[f.home].stadium, state: st };
  }
  function estSummary(s, cup) { return { champions: Object.assign({}, cup.extra.champions), champion: cup.champion, runnerUp: cup.runnerUp }; }

  CU().register('est', {
    keep: function (s) { return estClubs(s).filter(function (id) { return s.clubs[id].lower; }); },
    start: function (s, year) { estStart(s, year); },
    step: estStep, daily: estDaily, describe: estDescribe, summary: estSummary
  });

  // ---------- Supercopa do Brasil ----------
  // Campeão brasileiro x campeão da Copa do Brasil do ano anterior (se for o mesmo, entra o vice do Brasileirão).
  // Jogo único no Mané Garrincha; empate vai direto aos pênaltis.
  const SUP_VENUE = ['Mané Garrincha', 'Brasília'];
  // Copa do Brasil 2026: a final (Grêmio x Palmeiras, 6/12/2026) é depois do recorte dos dados; o jogo sorteia o campeão.
  const CDB_2026_FINAL = ['gremio', 'palmeiras'];

  function supStart(s, year, table, champs) {
    if (!table || table.length < 2) return;
    const league = table[0];
    let cdb = champs && champs.cdb;
    if (!cdb) {
      const rng = U.createRng('cdb2026:' + s.seed);
      const a = s.clubs[CDB_2026_FINAL[0]], b = s.clubs[CDB_2026_FINAL[1]];
      cdb = a && b ? (rng.next() < 0.5 + (a.strength - b.strength) * 0.04 ? a.id : b.id) : null;
    }
    if (!cdb || !s.clubs[cdb] || s.clubs[cdb].foreign) return;
    const other = cdb === league ? table[1] : cdb;
    const cup = CU().newCup('sup', year, { league: league, cdb: cdb, vice: cdb === league });
    const id = 'sup' + year + '-final-0';
    const f = CU().addFixture(cup, { id: id + '-1', stage: 'final', tie: id, leg: 0, single: true, pensOnly: true, neutral: true,
      date: K.dates(year).sup, time: '16h', home: league, away: other, venue: SUP_VENUE[0] + ', ' + SUP_VENUE[1] });
    cup.ties.final = [{ id: id, stage: 'final', idx: 0, a: league, b: other, legs: [f.id], winner: null, aggA: 0, aggB: 0, pens: null }];
    cup.progress[league] = cup.progress[other] = 'final';
    cup.stage = 'final';
    s.cups.sup = cup;
  }
  function supStep(s, cup) {
    if (cup.stage !== 'final' || !CU().stageDone(cup, 'final')) return false;
    const t = CU().resolveTie(cup, cup.ties.final[0]);
    cup.champion = t.winner; cup.runnerUp = t.loser; cup.progress[t.winner] = 'champion'; cup.out[t.loser] = 'final'; cup.stage = 'done';
    const champ = s.clubs[t.winner], vice = s.clubs[t.loser];
    champ.trophies.supercopa = (champ.trophies.supercopa || 0) + 1;
    const mine = t.winner === s.clubId, coach = AT.press ? AT.press.coachName(s) : '';
    C().addNews(s, 'TÍTULO', champ.name + (mine && coach ? ' de ' + coach : '') + ' conquista a Supercopa do Brasil ' + cup.year,
      'Vitória sobre o ' + vice.name + ' em Brasília: ' + scoreText(t) + '.' + (mine ? ' “Começar o ano com taça dá moral para a temporada inteira”, disse ' + (coach || 'o técnico') + '.' : ''));
    const P = K.COMPS.sup.prize;
    if (mine) {
      s.budget += P.champion;
      s.titles.push({ year: cup.year, comp: 'Supercopa', clubId: s.clubId });
      if (EV()) EV().conf(s, 5);
      CU().pending(s, { type: 'copa_campeao', tone: 'trofeu', eyebrow: 'SUPERCOPA DO BRASIL ' + cup.year, comp: 'sup', trophy: true,
        title: 'CAMPEÃO DA SUPERCOPA!', body: champ.name + ' vence o ' + vice.name + ' (' + scoreText(t) + ') no Mané Garrincha.',
        details: ['Premiação: +' + U.fmtMoney(P.champion) + ' no orçamento', 'Confiança da diretoria +5', 'Troféu adicionado à sala de troféus'] });
    } else if (t.loser === s.clubId) {
      s.budget += P.runnerUp;
      CU().pending(s, { type: 'copa_vice', tone: 'info', eyebrow: 'SUPERCOPA DO BRASIL', comp: 'sup', title: 'Vice da Supercopa',
        body: 'O ' + champ.name + ' levou a taça (' + scoreText(t) + ').', details: ['Premiação de vice: +' + U.fmtMoney(P.runnerUp)] });
    }
    return true;
  }
  function supDaily(s) {
    const cup = s.cups.sup;
    if (!cup || U.isoMonth(s.date) !== 1 || U.isoDay(s.date) !== 3 || !cup.progress[s.clubId]) return;
    const f = cup.fixtures[0], opp = s.clubs[f.home === s.clubId ? f.away : f.home];
    const why = function (id) { return id === cup.entrants.league ? 'campeão brasileiro' : cup.entrants.vice ? 'vice brasileiro' : 'campeão da Copa do Brasil'; };
    CU().pending(s, { type: 'copa_fase', tone: 'positivo', eyebrow: 'SUPERCOPA DO BRASIL ' + cup.year, comp: 'sup', crests: [f.home, f.away],
      title: 'Supercopa contra o ' + opp.name, body: 'Jogo único no Mané Garrincha, ' + U.fmtDateLong(f.date).toLowerCase() + '. Empate vai direto para os pênaltis.',
      details: [s.clubs[s.clubId].name + ': ' + why(s.clubId) + ' ' + (cup.year - 1), opp.name + ': ' + why(opp.id) + ' ' + (cup.year - 1),
        'Título: +' + U.fmtMoney(K.COMPS.sup.prize.champion)] });
  }
  function supDescribe(s, f, cup, meta) {
    return { comp: 'sup', name: meta.name, short: meta.short, tag: meta.tag, color: meta.color, stage: 'Final', detail: 'Final · jogo único',
      leg: 'Jogo único', group: null, first: null, stadium: f.venue };
  }
  CU().register('sup', { start: supStart, step: supStep, daily: supDaily, describe: supDescribe });

  AT.domestic = { STATES, STATE_ORDER, userState, estTable, stateOf, groupIndex, scoreText };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
