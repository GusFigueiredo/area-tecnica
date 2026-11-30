/* Regras da carreira: estado, avanço de tempo, partidas, mercado, objetivos, notícias e virada de temporada.
   Opera sobre um objeto de estado serializável (o save). Sem DOM. */
(function (AT) {
  'use strict';
  const D = AT.data, U = AT.util, G = AT.gen, E = AT.engine, S = AT.season;

  const SCHEMA = 8;

  // ---------- Criação ----------
  function createCareer(opts) {
    const seed = opts.seed || String(Date.now()) + Math.floor(Math.random() * 1e6);
    const world = G.createWorld(seed);
    const year = D.FIRST_YEAR;
    const club = world.clubs[opts.clubId];
    const s = {
      schema: SCHEMA,
      id: 'c' + U.hashString(seed + opts.clubId).toString(36),
      name: (opts.coach || '').trim() || opts.name || club.name + ' ' + year,
      coach: (opts.coach || '').trim() || null,
      clubId: opts.clubId, goal: opts.goal || D.goalFromPosition(D.PREV_SEASON.positions[opts.clubId]),
      prevPositions: U.deepClone(D.PREV_SEASON.positions), prevYear: D.PREV_SEASON.year,
      createdAt: new Date().toISOString(), savedAt: null,
      seed: seed, year: year, seasonNumber: 1, date: U.makeIso(year, 1, 1),
      budget: Math.max(MIN_VERBA, club.budget),
      clubs: world.clubs, players: world.players, nextPlayerId: world.nextPlayerId,
      fixtures: S.buildFixtures(Object.keys(world.clubs), year, seed),
      lineup: { formation: club.formation, tactic: club.tactic, slots: [], showReserves: true },
      news: [], history: [], titles: [], lastMatch: null, leader: null, cups: null, cupHistory: []
    };
    // copas continentais: clubes estrangeiros e vagas pela classificação real de 2026
    if (AT.cups) {
      AT.cups.setupForeign(s);
      const prevTable = Object.keys(D.PREV_SEASON.positions).sort(function (a, b) { return D.PREV_SEASON.positions[a] - D.PREV_SEASON.positions[b]; });
      AT.cups.startSeason(s, year, prevTable, null);
    }
    ensureLineup(s, true);
    if (AT.events) AT.events.ensure(s);
    if (AT.coach) AT.coach.ensure(s);
    addNews(s, 'CARREIRA', (s.coach ? s.coach + ' é o novo técnico do ' : 'Novo comando no ') + club.name,
      (AT.press ? AT.press.presentation(s, club.name) : 'A diretoria apresenta o novo treinador.') + ' Depois do ' +
      s.prevPositions[club.id] + 'º lugar em ' + s.prevYear + ', o objetivo para ' + year + ' é: ' + D.SEASON_GOALS[s.goal].name.toLowerCase() + '.');
    if (AT.ach) AT.ach.ensure(s);
    squad(s, s.clubId).forEach(function (p) { trackOvr(s, p); });
    trackCash(s);
    return s;
  }

  // ---------- Consultas ----------
  function club(s, id) { return s.clubs[id || s.clubId]; }
  function player(s, id) { return s.players[id]; }

  // Todos os atletas ligados ao clube (inclui emprestados, marcados para sair e chegadas).
  function squad(s, clubId) {
    const c = club(s, clubId);
    return c.squad.map(function (id) { return s.players[id]; }).filter(Boolean);
  }
  // Disponíveis para jogar: ativos, chegadas e quem ainda vai sair/ser emprestado quando a janela fechar.
  function isAvailable(p) { return p.status === 'ativo' || p.status === 'chega' || p.status === 'sai' || p.status === 'empresta'; }
  function available(s, clubId) { return squad(s, clubId).filter(isAvailable); }

  function weekOfYear(iso) {
    const start = U.makeIso(U.isoYear(iso), 1, 1);
    return Math.floor(U.daysBetween(start, iso) / 7) + 1;
  }

  // Clubes da Série A (os estrangeiros só existem nas copas).
  function leagueIds(s) { return Object.keys(s.clubs).filter(function (id) { return !s.clubs[id].foreign && !s.clubs[id].lower; }); }
  function outsideLeague(s, clubId) { const c = s.clubs[clubId]; return !!(c && (c.foreign || c.lower)); }
  function table(s) { return S.standings(s.fixtures, leagueIds(s), s.clubs); }
  function positionOf(s, clubId) {
    const t = table(s);
    const r = t.find(function (x) { return x.clubId === (clubId || s.clubId); });
    return r || null;
  }

  // Todos os jogos do clube (Brasileirão + copas), em ordem de data.
  function userFixtures(s) {
    const league = s.fixtures.filter(function (f) { return f.home === s.clubId || f.away === s.clubId; });
    const cups = AT.cups ? AT.cups.userFixtures(s) : [];
    if (!cups.length) return league;
    return league.concat(cups).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }
  function fixtureById(s, id) {
    return s.fixtures.find(function (f) { return f.id === id; }) || (AT.cups ? AT.cups.fixtureById(s, id) : null);
  }
  function describeFixture(s, f) { return AT.cups ? AT.cups.describe(s, f) : { comp: 'brasileirao', name: 'Brasileirão Série A', short: 'Brasileirão', detail: f.round + 'ª rodada', stadium: s.clubs[f.home].stadium }; }
  function nextUserFixture(s) {
    return userFixtures(s).find(function (f) { return !f.played; }) || null;
  }
  function todayUserFixture(s) {
    return userFixtures(s).find(function (f) { return f.date === s.date && !f.played; }) || null;
  }
  function isClassic(s, f) {
    const h = s.clubs[f.home], a = s.clubs[f.away];
    return (h.rivals || []).indexOf(a.id) >= 0 || (a.rivals || []).indexOf(h.id) >= 0;
  }

  function clubStrength(s, clubId) {
    const c = club(s, clubId);
    const formation = clubId === s.clubId ? s.lineup.formation : c.formation;
    const av = available(s, clubId);
    const ids = E.autoLineup(formation, av);
    const vals = ids.filter(Boolean).map(function (id) { return s.players[id].ovr; });
    return vals.length ? Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) : 0;
  }

  // ---------- Escalação ----------
  // L.slots: titular de cada posição. L.reserves: reserva escolhido para cada posição (fora do XI, sem repetir).
  function ensureLineup(s, rebuild) {
    const L = s.lineup;
    const slots = D.FORMATIONS[L.formation];
    const av = available(s, s.clubId);
    const avIds = {};
    av.forEach(function (p) { avIds[p.id] = true; });
    if (rebuild || !L.slots || L.slots.length !== slots.length) {
      L.slots = E.autoLineup(L.formation, av);
    } else {
      // remove indisponíveis e repetidos; completa buracos com a melhor opção restante
      const seen = {};
      L.slots = L.slots.map(function (id) {
        if (!id || !avIds[id] || seen[id]) return null;
        seen[id] = true; return id;
      });
      L.slots.forEach(function (id, i) {
        if (id) return;
        const best = av.filter(function (p) { return !seen[p.id]; })
          .sort(function (a, b) { return E.effective(b, slots[i].role) - E.effective(a, slots[i].role); })[0];
        if (best) { L.slots[i] = best.id; seen[best.id] = true; }
      });
    }
    ensureReserves(s, rebuild, av, avIds);
  }

  function ensureReserves(s, rebuild, av, avIds) {
    const L = s.lineup;
    const slots = D.FORMATIONS[L.formation];
    const inXI = {};
    L.slots.forEach(function (id) { if (id) inXI[id] = true; });
    if (rebuild || !L.reserves || L.reserves.length !== slots.length) L.reserves = new Array(slots.length).fill(null);
    const used = {};
    L.reserves = L.reserves.map(function (id) {
      if (!id || !avIds[id] || inXI[id] || used[id]) return null;
      used[id] = true; return id;
    });
    const bench = av.filter(function (p) { return !inXI[p.id]; });
    // posições com melhores opções escolhem primeiro, para cada uma ter um reserva diferente
    const best = function (i) {
      return bench.reduce(function (m, p) { return used[p.id] ? m : Math.max(m, E.effective(p, slots[i].role)); }, 0);
    };
    slots.map(function (_, i) { return i; }).filter(function (i) { return !L.reserves[i]; })
      .sort(function (a, b) { return best(b) - best(a); })
      .forEach(function (i) {
        const r = bench.filter(function (p) { return !used[p.id]; })
          .sort(function (a, b) { return E.effective(b, slots[i].role) - E.effective(a, slots[i].role); })[0];
        if (r) { used[r.id] = true; L.reserves[i] = r.id; }
      });
  }

  function setFormation(s, formation) {
    // redistribui o elenco nas novas funções, com preferência pelos titulares atuais
    const prev = {};
    s.lineup.slots.forEach(function (id) { if (id) prev[id] = true; });
    s.lineup.formation = formation;
    s.lineup.slots = E.autoLineup(formation, available(s, s.clubId), prev);
    s.lineup.reserves = null;
    ensureLineup(s, false);
  }
  function setTactic(s, tactic) { s.lineup.tactic = tactic; }

  // Modo Titular: o escolhido vira titular da posição.
  // Se já era titular em outra posição, os dois trocam; se era reserva de alguma posição, o titular antigo assume essa reserva.
  function assignSlot(s, slotIndex, playerId) {
    const L = s.lineup;
    const old = L.slots[slotIndex];
    const cur = L.slots.indexOf(playerId);
    const resIdx = (L.reserves || []).indexOf(playerId);
    if (cur >= 0) L.slots[cur] = old;
    else if (resIdx >= 0) L.reserves[resIdx] = old;
    L.slots[slotIndex] = playerId;
    ensureLineup(s, false);
  }

  // Modo Reserva: o escolhido vira reserva da posição (não pode ser titular).
  function assignReserve(s, slotIndex, playerId) {
    const L = s.lineup;
    if (L.slots.indexOf(playerId) >= 0) return { ok: false, msg: 'Este jogador é titular. Escolha um atleta do banco.' };
    const k = L.reserves.indexOf(playerId);
    if (k >= 0) L.reserves[k] = L.reserves[slotIndex];
    L.reserves[slotIndex] = playerId;
    ensureLineup(s, false);
    return { ok: true };
  }

  // Troca titular e reserva da mesma posição.
  function swapWithReserve(s, slotIndex) {
    const L = s.lineup;
    const r = L.reserves[slotIndex];
    if (!r) return;
    L.reserves[slotIndex] = L.slots[slotIndex];
    L.slots[slotIndex] = r;
    ensureLineup(s, false);
  }
  // Escalar automaticamente: melhor XI poupando quem está muito cansado.
  function autoPick(s) {
    const L = s.lineup;
    L.slots = E.autoLineup(L.formation, available(s, s.clubId), null, { rest: true });
    L.reserves = null;
    ensureLineup(s, false);
  }

  // ---------- Mercado ----------
  function windowState(s) { return S.windowStatus(s.date); }

  // Jogadores no elenco (janela aberta): Fica / Sai / Empresta. Tudo é efetivado quando a janela fecha.
  function setPlayerStatus(s, pid, action) {
    const p = s.players[pid];
    if (!p || p.clubId !== s.clubId) return { ok: false, msg: 'Jogador não pertence ao clube.' };
    if (p.status === 'emprestado') return setLoanPlan(s, pid, action === 'fica' ? 'fica' : action);
    if (!windowState(s).open) return { ok: false, msg: 'A janela de transferências está fechada.' };
    const block = AT.events && AT.events.blocks(s, pid, action);
    if (block) return { ok: false, msg: block };
    const before = p.status;
    if (before === 'sai' && action !== 'sai') { s.budget -= p.saleValue || 0; delete p.saleValue; }
    if (action === 'fica') p.status = isNewSigning(s, p) ? 'chega' : 'ativo';
    else if (action === 'sai') { if (before !== 'sai') { p.saleValue = p.value; s.budget += p.value; } p.status = 'sai'; }
    else if (action === 'empresta') p.status = 'empresta';
    ensureLineup(s, false);
    return { ok: true };
  }

  // Jogador emprestado: o plano vale na próxima janela que fechar.
  // fica = continua emprestado · volta = retorna ao elenco · sai = é vendido.
  function setLoanPlan(s, pid, plan) {
    const p = s.players[pid];
    if (!p || p.status !== 'emprestado') return { ok: false, msg: 'O jogador não está emprestado.' };
    if (plan === 'empresta') plan = 'fica';
    if (['fica', 'volta', 'sai'].indexOf(plan) < 0) return { ok: false, msg: 'Opção inválida.' };
    const block = plan === 'sai' && AT.events && AT.events.blocks(s, pid, 'sai');
    if (block) return { ok: false, msg: block };
    if (plan === 'volta' && windowState(s).open) {
      returnFromLoan(s, p);
      return { ok: true, msg: p.short + ' voltou ao elenco.' };
    }
    p.loanPlan = plan;
    return { ok: true };
  }
  function returnFromLoan(s, p) {
    const from = s.clubs[p.loanClub];
    p.status = 'ativo'; delete p.loanClub; delete p.loanPlan;
    ensureLineup(s, false);
    addNews(s, 'ELENCO', p.short + ' volta de empréstimo', from ? 'O jogador deixa o ' + from.name + ' e se reapresenta.' : 'O jogador se reapresenta.');
  }

  // Clique no botão do card.
  // No elenco: Fica → Sai → Empresta → Fica. Emprestado: Emprestado → Voltar → Sai → Emprestado.
  function cycleStatus(s, pid) {
    const p = s.players[pid];
    if (p.status === 'emprestado') {
      const next = { fica: 'volta', volta: 'sai', sai: 'fica' }[p.loanPlan || 'fica'];
      return setLoanPlan(s, pid, next);
    }
    if (p.status === 'sai') return setPlayerStatus(s, pid, 'empresta');
    if (p.status === 'empresta') return setPlayerStatus(s, pid, 'fica');
    return setPlayerStatus(s, pid, 'sai');
  }

  // Venda imediata (usada por ofertas aceitas em eventos).
  function sellNow(s, pid, toClubId, price) {
    const p = s.players[pid];
    const me = s.clubs[s.clubId], dest = s.clubs[toClubId];
    if (p.status === 'sai') { s.budget -= p.saleValue || 0; }
    if (AT.ach) AT.ach.onSale(s, p, price);
    me.squad = me.squad.filter(function (id) { return id !== pid; });
    dest.squad.push(pid);
    p.clubId = dest.id; p.status = 'ativo';
    p.season = G.emptySeasonStats(); p.recent = []; p.form = 'regular';
    ['saleValue', 'boughtFor', 'fromClub', 'loanClub', 'loanPlan'].forEach(function (k) { delete p[k]; });
    s.budget += price;
    ensureLineup(s, false);
    addNews(s, 'MERCADO', p.short + ' é vendido ao ' + dest.name, 'Negócio fechado por ' + U.fmtMoney(price) + '.');
  }

  function usedNames(s) {
    const set = new Set();
    Object.keys(s.players).forEach(function (k) { set.add(s.players[k].short); });
    return set;
  }
  function withWorld(s, fn) {
    const w = { players: s.players, nextPlayerId: s.nextPlayerId, usedNames: usedNames(s) };
    const r = fn(w);
    s.nextPlayerId = w.nextPlayerId;
    return r;
  }

  // Mercado: Série A + clubes estrangeiros com elenco (os de Série B/C/D ficam de fora).
  // f.region: '' | 'bra' (Série A) | 'ext' (exterior) | código do país · f.nat: '' | 'BRA' | 'EXT' | código da nacionalidade
  function marketList(s, f) {
    f = f || {};
    // busca sem diferenciar acento: "brazao" acha "Brazão"
    const norm = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    const q = norm((f.name || '').trim());
    return Object.keys(s.players).map(function (k) { return s.players[k]; }).filter(function (p) {
      const c = s.clubs[p.clubId];
      if (p.clubId === s.clubId || p.retired || !c || c.lower) return false;
      if (q && norm(p.name).indexOf(q) < 0 && norm(p.short).indexOf(q) < 0) return false;
      if (f.group && D.POSITIONS[p.pos].group !== f.group) return false;
      if (f.maxAge && p.age > f.maxAge) return false;
      if (f.maxValue && p.value > f.maxValue) return false;
      if (f.club && p.clubId !== f.club) return false;
      if (f.region === 'bra' && c.foreign) return false;
      if (f.region === 'ext' && !c.foreign) return false;
      if (f.region && f.region !== 'bra' && f.region !== 'ext' && c.country !== f.region) return false;
      if (f.nat === 'EXT' && p.nat === 'BRA') return false;
      if (f.nat && f.nat !== 'EXT' && p.nat !== f.nat) return false;
      return true;
    }).sort(function (a, b) { return b.ovr - a.ovr || a.value - b.value; });
  }
  // Clubes que aparecem no mercado, agrupados: Série A e, por país, os estrangeiros com elenco formado.
  function marketClubs(s) {
    const groups = [{ id: 'bra', name: 'Brasileirão', clubs: leagueIds(s).filter(function (id) { return id !== s.clubId; }) }];
    if (AT.continental) {
      (AT.continental.MARKET_ORDER || AT.continental.COUNTRY_ORDER).forEach(function (cc) {
        const ids = Object.keys(s.clubs).filter(function (id) { const c = s.clubs[id]; return c.foreign && c.country === cc && c.squad.length && id !== s.clubId; });
        if (ids.length) groups.push({ id: cc, name: AT.continental.COUNTRIES[cc].name, clubs: ids });
      });
    }
    groups.forEach(function (g) { g.clubs.sort(function (a, b) { return s.clubs[a].name.localeCompare(s.clubs[b].name); }); });
    return groups;
  }

  function buyPlayer(s, pid) {
    const p = s.players[pid];
    if (!p || p.clubId === s.clubId) return { ok: false, msg: 'Jogador inválido.' };
    const from = s.clubs[p.clubId];
    if (!from || from.lower) return { ok: false, msg: 'Atletas das Séries B, C e D não estão no mercado.' };
    const lock = AT.market && AT.market.blockReason(s, s.clubId, p);
    if (lock) return { ok: false, msg: lock };
    if (!windowState(s).open) return { ok: false, msg: 'A janela de transferências está fechada.' };
    if (s.budget < p.value) return { ok: false, msg: 'Orçamento insuficiente.' };
    from.squad = from.squad.filter(function (id) { return id !== pid; });
    // o clube vendedor repõe a posição com um atleta gerado (do país dele, se for estrangeiro)
    const rng = U.createRng('rep:' + s.seed + ':' + pid);
    if (from.foreign && AT.cups) from.squad.push(AT.cups.generateForeignPlayer(s, rng, from, p.pos, p.ovr - 2).id);
    else withWorld(s, function (w) { from.squad.push(G.generatePlayer(w, rng, from.id, p.pos, p.ovr - 2).id); });
    s.budget -= p.value;
    p.fromClub = from.id; p.boughtFor = p.value; p.boughtIn = currentWindowKey(s);
    p.clubId = s.clubId; p.status = 'chega'; trackOvr(s, p);
    if (AT.ach) AT.ach.onBuy(s, p, p.value);
    p.season = G.emptySeasonStats(); p.recent = []; p.form = 'regular';
    s.clubs[s.clubId].squad.push(pid);
    const abroad = from.foreign && AT.continental ? ' (' + AT.continental.COUNTRIES[from.country].name + ')' : '';
    addNews(s, 'MERCADO', p.short + ' é o novo reforço do ' + club(s).name,
      (from.foreign ? 'Contratação internacional: vem do ' : 'Contratado junto ao ') + from.name + abroad + ' por ' + U.fmtMoney(p.value) + '.' +
      (AT.press ? AT.press.signingTake(s, p, from) : ''));
    return { ok: true };
  }

  // Desfaz uma contratação dentro da janela (devolve o valor e o atleta).
  function cancelPurchase(s, pid) {
    const p = s.players[pid];
    if (!p || p.status !== 'chega' || !p.fromClub || !s.clubs[p.fromClub] || !isNewSigning(s, p)) return { ok: false, msg: 'Só dá para desfazer contratações feitas nesta janela.' };
    if (!windowState(s).open) return { ok: false, msg: 'A janela de transferências está fechada.' };
    s.budget += p.boughtFor;
    if (AT.ach) AT.ach.onCancelBuy(s, p, p.boughtFor);
    s.clubs[s.clubId].squad = s.clubs[s.clubId].squad.filter(function (id) { return id !== pid; });
    p.clubId = p.fromClub; p.status = 'ativo';
    s.clubs[p.fromClub].squad.push(pid);
    delete p.fromClub; delete p.boughtFor; delete p.boughtIn;
    ensureLineup(s, false);
    addNews(s, 'MERCADO', 'Contratação de ' + p.short + ' desfeita', 'O valor de ' + U.fmtMoney(p.value) + ' voltou ao orçamento.');
    return { ok: true };
  }

  // Identifica a janela atual (ex.: 2027-janela1); contratações de janelas anteriores não são mais "Chega".
  function currentWindowKey(s) {
    const ws = windowState(s);
    return ws.open ? U.isoYear(s.date) + '-' + ws.window.id : null;
  }
  function isNewSigning(s, p) { return !!p.boughtFor && !!p.boughtIn && p.boughtIn === currentWindowKey(s); }

  // ---------- Notícias ----------
  // opts.src: veículo (caze | tnt | btb | oficial). Sem ele, o veículo sai de um sorteio fixo pela manchete.
  function addNews(s, tag, title, body, opts) {
    const src = (opts && opts.src) || (AT.press ? AT.press.sourceFor(s, tag, title) : null);
    s.news.unshift({ date: s.date, tag: tag, title: title, body: body || '', src: src });
    if (s.news.length > 80) s.news.length = 80;
  }

  // ---------- Partidas ----------
  function sheetFor(s, clubId) {
    const c = s.clubs[clubId];
    if (clubId === s.clubId) {
      ensureLineup(s, false);
      return E.buildSheet(c, s.players, s.lineup.formation, s.lineup.tactic, s.lineup.slots);
    }
    const ids = E.autoLineup(c.formation, available(s, clubId), null, { rest: true });
    return E.buildSheet(c, s.players, c.formation, c.tactic, ids);
  }

  function simulateFixture(s, f) {
    const o = AT.cups ? AT.cups.simOpts(s, f) : {};
    const home = sheetFor(s, f.home), away = sheetFor(s, f.away);
    // resposta da coletiva: moral do time do usuário naquele jogo
    const boost = AT.press ? AT.press.matchBoost(s, f) : 0;
    if (boost) [home, away].forEach(function (sh) { if (sh.clubId === s.clubId) sh.lineup.forEach(function (p) { p.eff += boost; }); });
    return E.simulate({ home: home, away: away, seed: s.seed + ':' + f.id, neutral: o.neutral, tie: o.tie, extraTime: o.extraTime });
  }

  // ---------- Condição física ----------
  // Cada jogo gasta fôlego (mais para quem tem 31+); todo dia o elenco recupera um pouco (mais rápido quando está muito cansado).
  function matchCost(p, minutes) {
    const base = p.pos === 'GOL' ? 8 : 24;
    const age = p.age >= 31 ? 1.12 : p.age <= 21 ? 0.92 : 1;
    return Math.round(base * age * Math.min(1.35, minutes / 90));
  }
  function recoverAll(s) {
    Object.keys(s.players).forEach(function (k) {
      const p = s.players[k];
      if (p.retired || !p.clubId) return;
      const c = p.cond == null ? 100 : p.cond;
      if (c >= 100) { p.cond = 100; return; }
      p.cond = Math.min(100, Math.round((c + 2 + 0.1 * (100 - c)) * 10) / 10);
    });
  }

  function updateForm(p) {
    if (p.recent.length < 3) { p.form = 'regular'; return; }
    const avg = p.recent.reduce(function (a, b) { return a + b; }, 0) / p.recent.length;
    p.form = avg >= 7.2 ? 'otima' : avg < 6.0 ? 'ma' : 'regular';
  }

  function applyResult(s, f, res) {
    f.played = true; f.hg = res.home.score; f.ag = res.away.score;
    const cupGame = f.comp === 'lib' || f.comp === 'sul';
    // autores dos gols só nos jogos do usuário (o resto do save fica leve)
    if (f.home === s.clubId || f.away === s.clubId) {
      f.goals = res.events.filter(function (e) { return e.type === 'goal'; })
        .map(function (e) { return { side: e.side, name: e.playerName, min: AT.engine.minuteLabel(e), pen: e.kind === 'penalty' }; });
      f.mvp = res.mvp;
    }
    ['home', 'away'].forEach(function (side) {
      const conceded = side === 'home' ? res.away.score : res.home.score;
      res.lineups[side].forEach(function (lp) {
        const p = s.players[lp.id];
        if (!p) return;
        const x = res.playerStats[lp.id] || { g: 0, a: 0, ca: 0, cv: 0, saves: 0 };
        [p.season, p.career].forEach(function (t) {
          t.j++; t.tit++; t.min += res.minutes[lp.id] || 90;
          t.g += x.g; t.a += x.a; t.ca += x.ca; t.cv += x.cv;
          if (conceded === 0) t.cs++;
          t.ratingSum += res.ratings[lp.id] || 6;
          if (lp.role === 'GOL') { t.sv = (t.sv || 0) + (x.saves || 0); t.gs = (t.gs || 0) + conceded; }
        });
        if (cupGame) {
          const cs = p.cupSeason || (p.cupSeason = { j: 0, g: 0, a: 0 });
          cs.j++; cs.g += x.g; cs.a += x.a;
        }
        p.cond = Math.max(20, (p.cond == null ? 100 : p.cond) - matchCost(p, res.minutes[lp.id] || 90));
        p.recent.push(res.ratings[lp.id] || 6);
        if (p.recent.length > 5) p.recent.shift();
        updateForm(p);
      });
    });
    // toda partida de copa (Copa do Brasil, estaduais, Supercopa, Mundial…) guarda pênaltis/prorrogação:
    // sem isso o confronto empatado no agregado era decidido sempre a favor de quem jogava a volta em casa
    if (f.comp && f.comp !== 'brasileirao' && AT.cups) AT.cups.afterResult(s, f, res);
  }

  function simulateDay(s, date) {
    const todays = s.fixtures.concat(AT.cups ? AT.cups.allFixtures(s) : []);
    todays.forEach(function (f) {
      if (f.date === date && !f.played && f.home !== s.clubId && f.away !== s.clubId) {
        applyResult(s, f, simulateFixture(s, f));
      }
    });
    checkLeader(s);
    checkTitle(s, date);
    trackPosition(s, date);
    if (AT.cups) AT.cups.afterDay(s);
    if (AT.ach) AT.ach.tick(s);
  }

  // Avisos rápidos (notificação no canto da tela, não interrompem nada)
  function notify(s, n) {
    const q = s.notices || (s.notices = []);
    n.date = s.date;
    q.push(n);
    if (q.length > 8) q.splice(0, q.length - 8);
  }

  // ---------- Séries para os gráficos ----------
  // posição do clube do usuário ao fim de cada rodada do Brasileirão em que ele jogou
  function trackPosition(s, date) {
    const f = s.fixtures.find(function (x) { return x.date === date && x.played && (x.home === s.clubId || x.away === s.clubId); });
    if (!f || !f.round) return;
    const tr = s.posTrack || (s.posTrack = []);
    if (tr.length && tr[tr.length - 1][0] === f.round) return;
    const me = positionOf(s);
    tr.push([f.round, me ? me.pos : 20]);
  }
  // caixa no 1º dia de cada mês (gráfico da carreira); guarda até 15 anos
  function trackCash(s) {
    const tr = s.cashTrack || (s.cashTrack = []);
    const key = s.date.slice(0, 7);
    if (tr.length && tr[tr.length - 1][0] === key) tr[tr.length - 1][1] = Math.round(s.budget / 1e4) * 1e4;
    else tr.push([key, Math.round(s.budget / 1e4) * 1e4, s.clubId]);
    if (tr.length > 180) tr.splice(0, tr.length - 180);
  }
  // overall mês a mês dos jogadores do elenco do usuário (inclui emprestados); até 48 pontos por jogador
  function trackOvr(s, p) {
    const h = p.oh || (p.oh = []);
    const key = s.date.slice(0, 7);
    if (h.length && h[h.length - 1][0] === key) h[h.length - 1][1] = p.ovr;
    else h.push([key, p.ovr]);
    if (h.length > 48) h.splice(0, h.length - 48);
  }

  // Título do Brasileirão: decidido assim que matematicamente garantido (ou na última rodada).
  function checkTitle(s, date) {
    if (s.leagueTitle && s.leagueTitle.year === s.year) return checkLeagueEnd(s);
    const t = table(s);
    if (!t[1] || t[0].j === 0) return;
    const total = (t.length - 1) * 2;
    const allDone = t.every(function (r) { return r.j === total; });
    const clinched = t.slice(1).every(function (r) { return t[0].pts > r.pts + 3 * (total - r.j); });
    if (!clinched && !allDone) return;
    const champ = t[0], c = s.clubs[champ.clubId];
    const roundsLeft = total - champ.j;
    s.leagueTitle = { year: s.year, clubId: champ.clubId, date: date, round: champ.j, pts: champ.pts, left: roundsLeft };
    c.trophies.liga++;
    const when = roundsLeft > 0 ? 'com ' + roundsLeft + ' rodada' + (roundsLeft > 1 ? 's' : '') + ' de antecedência' : 'na última rodada';
    const mine = champ.clubId === s.clubId;
    addNews(s, 'TÍTULO', mine && AT.press && AT.press.coachName(s) ? c.name + ' de ' + AT.press.coachName(s) + ' é campeão brasileiro de ' + s.year : c.name + ' é campeão brasileiro de ' + s.year,
      'Título garantido ' + when + ', com ' + champ.pts + ' pontos.' + (mine && AT.press ? AT.press.titleQuote(s, 'brasileirao') : ''));
    if (mine) {
      s.titles.push({ year: s.year, comp: 'Brasileirão', clubId: s.clubId });
      s.budget += 3e6;
      if (AT.events) {
        AT.events.conf(s, 15);
        const E = AT.events.ensure(s);
        E.pending.push({ uid: ++E.seq, type: 'liga_campeao', tone: 'trofeu', trophy: true, comp: 'brasileirao',
          eyebrow: 'BRASILEIRÃO SÉRIE A ' + s.year, title: 'É CAMPEÃO BRASILEIRO!',
          body: c.name + ' conquista o Brasileirão ' + when + ': ' + champ.pts + ' pontos em ' + champ.j + ' jogos (' + champ.v + 'V ' + champ.e + 'E ' + champ.d + 'D), ' +
            (t[1] ? (champ.pts - t[1].pts) + ' à frente do ' + s.clubs[t[1].clubId].name + '.' : ''),
          details: ['Premiação: +' + U.fmtMoney(3e6) + ' no orçamento', 'Confiança da diretoria +15', 'Vaga direta na fase de grupos da Libertadores ' + (s.year + 1),
            'Troféu adicionado à sala de troféus'] });
        if (AT.press && t[1]) AT.press.seasonPost(s, 'campeao', t[1].clubId, c.name + ' é campeão brasileiro ' + when + ', com ' + champ.pts +
          ' pontos. A resposta vira manchete e pesa no próximo jogo.');
      }
    }
    checkLeagueEnd(s);
  }

  // Fim do Brasileirão: balanço da campanha e destino continental do usuário na próxima temporada.
  function checkLeagueEnd(s) {
    if (s.leagueEnd === s.year) return;
    const t = table(s);
    const total = (t.length - 1) * 2;
    if (!t.every(function (r) { return r.j === total; })) return;
    s.leagueEnd = s.year;
    if (s.leagueTitle && s.leagueTitle.clubId === s.clubId) return; // já teve a tela de campeão
    const me = t.find(function (r) { return r.clubId === s.clubId; });
    if (!me || !AT.events) return;
    let dest = 'Sem vaga em copa continental para ' + (s.year + 1) + '.';
    if (AT.cups && s.cups) {
      const champs = { lib: s.cups.lib && s.cups.lib.champion, sul: s.cups.sul && s.cups.sul.champion,
        cdb: s.cups.cdb && s.cups.cdb.champion, cdbVice: s.cups.cdb && s.cups.cdb.runnerUp };
      const q = AT.cups.qualify(s, s.year + 1, t.map(function (r) { return r.clubId; }), champs);
      if (q.lib.direct.indexOf(s.clubId) >= 0) dest = 'Vaga direta na fase de grupos da Libertadores ' + (s.year + 1) + '.';
      else if (q.lib.p2.indexOf(s.clubId) >= 0) dest = 'Vaga na pré-Libertadores ' + (s.year + 1) + '.';
      else if (q.sul.groups.indexOf(s.clubId) >= 0) dest = 'Vaga na Sul-Americana ' + (s.year + 1) + '.';
    }
    const champ = s.clubs[t[0].clubId];
    const E = AT.events.ensure(s);
    E.pending.push({ uid: ++E.seq, type: 'liga_fim', tone: me.pos <= 7 ? 'positivo' : 'info', comp: 'brasileirao',
      eyebrow: 'BRASILEIRÃO SÉRIE A ' + s.year + ' · FIM', title: s.clubs[s.clubId].name + ' termina em ' + me.pos + 'º lugar',
      body: me.pts + ' pontos (' + me.v + 'V ' + me.e + 'E ' + me.d + 'D). O campeão foi o ' + champ.name + ', com ' + t[0].pts + ' pontos. ' + dest,
      details: [] });
    if (AT.press && me.pos === 2) AT.press.seasonPost(s, 'viceBR', t[0].clubId, s.clubs[s.clubId].name + ' termina o Brasileirão em 2º, ' +
      (t[0].pts - me.pts) + ' ponto' + (t[0].pts - me.pts === 1 ? '' : 's') + ' atrás do ' + champ.name + '.');
    else if (AT.press && me.pos > t.length - 4) AT.press.seasonPost(s, 'rebaixado', t[0].clubId, s.clubs[s.clubId].name + ' termina em ' + me.pos +
      'º e está rebaixado para a Série B.');
  }

  function checkLeader(s) {
    const t = table(s);
    if (!t[0] || t[0].j === 0) return;
    if (s.leader !== t[0].clubId) {
      if (s.leader) {
        const c = s.clubs[t[0].clubId];
        if (t[0].clubId === s.clubId && AT.press) AT.press.leaderColumn(s, t[0]);
        else addNews(s, 'TABELA', c.name + ' assume a liderança do Brasileirão', c.name + ' chega a ' + t[0].pts + ' pontos após ' + t[0].j + ' rodadas.');
      }
      s.leader = t[0].clubId;
    }
  }

  // Joga a partida do usuário marcada para hoje. Retorna o resultado completo (eventos) para a tela de partida.
  function playUserMatch(s) {
    const f = todayUserFixture(s);
    if (!f) return null;
    ensureLineup(s, false);
    // registra como o time jogou (usado pelos pedidos da diretoria)
    f.userXI = s.lineup.slots.slice(); f.userTactic = s.lineup.tactic; f.userFormation = s.lineup.formation;
    const pre = AT.ach ? AT.ach.preMatch(s, f) : null;
    const res = simulateFixture(s, f);
    applyResult(s, f, res);
    if (AT.coach) AT.coach.recordMatch(s, f);
    if (AT.ach) AT.ach.afterMatch(s, f, res, pre);
    s.lastMatch = { fixtureId: f.id, result: res };
    matchNews(s, f, res);
    if (AT.events) AT.events.afterMatch(s, f, res);
    simulateDay(s, s.date); // demais jogos da rodada
    return { fixture: f, result: res };
  }

  function matchNews(s, f, res) {
    const me = s.clubId, home = f.home === me;
    const my = s.clubs[me], opp = s.clubs[home ? f.away : f.home];
    const gf = home ? f.hg : f.ag, ga = home ? f.ag : f.hg;
    const classic = isClassic(s, f);
    let title;
    if (gf > ga) title = my.name + ' vence o ' + opp.name + ' por ' + gf + ' a ' + ga;
    else if (gf < ga) title = my.name + ' perde para o ' + opp.name + ' por ' + ga + ' a ' + gf;
    else title = my.name + ' e ' + opp.name + ' empatam em ' + gf + ' a ' + ga;
    const scorers = f.goals.filter(function (g) { return (g.side === 'home') === home; }).map(function (g) { return g.name; });
    const ctx = describeFixture(s, f);
    let tail = f.comp && f.comp !== 'brasileirao' ? ctx.short + ' · ' + ctx.detail + '.' : 'Rodada ' + f.round + ' do Brasileirão.';
    if (f.pens) tail += ' Pênaltis: ' + (home ? f.pens.home + ' x ' + f.pens.away : f.pens.away + ' x ' + f.pens.home) + '.';
    let cupResult = null, firstLeg = false;
    if (f.tie && AT.cups && f.comp !== 'brasileirao') {
      const cup = s.cups && s.cups[f.comp], tie = cup && AT.cups.tieFor(cup, f.stage, me);
      const legs = (tie && tie.legs) || [];
      if (tie && legs.length && legs[legs.length - 1] === f.id) {
        // o confronto ainda não foi resolvido pela copa (isso acontece no fim do dia): calcula numa cópia
        const r = tie.winner ? tie : AT.cups.resolveTie(cup, Object.assign({}, tie));
        cupResult = r.winner === me ? 'advance' : 'out';
      }
      else if (tie && !tie.winner && legs.length === 2 && legs[0] === f.id) firstLeg = true;
    }
    addNews(s, classic ? 'CLÁSSICO' : f.comp && f.comp !== 'brasileirao' && AT.cups ? AT.cups.newsTag(f) : 'RESULTADO', title,
      (scorers.length ? 'Gols: ' + scorers.join(', ') + '. ' : '') + tail + (AT.press ? AT.press.quoteFor(s, f, gf, ga, home, cupResult) : ''));
    const mvp = s.players[res.mvp];
    if (mvp && mvp.clubId === me && res.ratings[res.mvp] >= 8) {
      addNews(s, 'DESTAQUE', mvp.short + ' é o melhor em campo', 'Nota ' + res.ratings[res.mvp].toFixed(1) + (f.round ? ' na rodada ' + f.round + '.' : ' contra o ' + opp.name + '.'));
    }
    // sequências
    const form = recentResults(s, 15);
    if (AT.press) AT.press.afterMatch(s, f, gf, ga, home, form, classic, cupResult, firstLeg);
    else {
      const unbeaten = countStreak(form, function (r) { return r !== 'D'; });
      const losses = countStreak(form, function (r) { return r === 'D'; });
      if (unbeaten === 5 || unbeaten === 8 || unbeaten === 10) addNews(s, 'SEQUÊNCIA', my.name + ' chega a ' + unbeaten + ' jogos sem perder', 'Boa fase no Brasileirão.');
      if (losses === 3) addNews(s, 'PRESSÃO', 'Terceira derrota seguida acende o alerta', 'A diretoria cobra reação imediata.');
    }
  }

  function lastUserResult(s) {
    const played = userFixtures(s).filter(function (f) { return f.played; });
    return played[played.length - 1] || null;
  }

  function recentResults(s, n) {
    const me = s.clubId;
    return userFixtures(s).filter(function (f) { return f.played; }).slice(-(n || 5)).map(function (f) {
      const gf = f.home === me ? f.hg : f.ag, ga = f.home === me ? f.ag : f.hg;
      return gf > ga ? 'V' : gf < ga ? 'D' : 'E';
    });
  }
  function countStreak(list, pred) {
    let c = 0;
    for (let i = list.length - 1; i >= 0; i--) { if (pred(list[i])) c++; else break; }
    return c;
  }

  // ---------- Troca de clube (após demissão) ----------
  function goalForStrength(s, clubId) {
    const ranked = leagueIds(s).sort(function (a, b) { return s.clubs[b].strength - s.clubs[a].strength; });
    const r = ranked.indexOf(clubId) + 1;
    return r <= 3 ? 'titulo' : r <= 7 ? 'libertadores' : r <= 11 ? 'continental' : r <= 15 ? 'meio' : 'rebaixamento';
  }
  function changeClub(s, newId, reason) {
    if (AT.coach) AT.coach.ensure(s);
    const old = s.clubs[s.clubId];
    squad(s, old.id).forEach(function (p) {
      if (['sai', 'empresta', 'chega', 'emprestado'].indexOf(p.status) >= 0) p.status = 'ativo';
      ['saleValue', 'boughtFor', 'fromClub', 'loanClub', 'loanPlan'].forEach(function (k) { delete p[k]; });
    });
    const c = s.clubs[newId];
    s.clubId = newId;
    s.budget = seasonVerba(c);
    s.goal = s.prevPositions && s.prevPositions[newId] ? D.goalFromPosition(s.prevPositions[newId]) : goalForStrength(s, newId);
    s.lineup = { formation: c.formation, tactic: c.tactic, slots: [], reserves: null, showReserves: true };
    ensureLineup(s, true);
    if (AT.cups && s.cups) s.cupGoal = AT.cups.goalFor(s);
    s.clubHistory = (s.clubHistory || []).concat([{ from: old.id, to: newId, date: s.date, reason: reason || 'demissao' }]);
    if (AT.coach) AT.coach.onChange(s, old.id, newId, reason);
    squad(s, newId).forEach(function (p) { trackOvr(s, p); });
    if (AT.ach) AT.ach.onClubChange(s);
    addNews(s, 'CARREIRA', 'Novo desafio: ' + c.name, (reason === 'proposta' ? 'Depois de aceitar a proposta e deixar o ' : 'Após a saída do ') + old.name + ', ' + (AT.press && AT.press.coachName(s) ? AT.press.coachName(s) : 'o treinador') + ' assume o ' + c.name + '. Objetivo: ' +
      D.SEASON_GOALS[s.goal].name.toLowerCase() + '.');
  }

  // ---------- Avanço de tempo ----------
  function startOfDay(s) {
    const d = s.date;
    if (U.isoYear(d) > s.year) rollover(s);
    recoverAll(s);
    if (U.isoDay(d) === 1 && U.isoMonth(d) >= 2) developPlayers(s);
    if (U.isoDay(d) === 1 && AT.coach) AT.coach.monthly(s);
    if (U.isoDay(d) === 1) trackCash(s);
    S.windowsFor(s.year).forEach(function (w) {
      if (d === U.addDays(w.start, -7)) {
        addNews(s, 'MERCADO', 'A ' + w.name + ' abre em uma semana', 'O mercado abre em ' + U.fmtDateShort(w.start) + ' e vai até ' + U.fmtDateShort(w.end) + '. Hora de montar a lista de alvos.');
        notify(s, { kind: 'janela', icon: '📅', eyebrow: 'MERCADO DA BOLA', title: 'A ' + w.name + ' abre em 7 dias', body: 'Abre em ' + U.fmtDateShort(w.start) + ' e fica aberta até ' + U.fmtDateShort(w.end) + '.' });
      }
      if (d === U.addDays(w.end, -3)) {
        notify(s, { kind: 'janela', icon: '⏳', eyebrow: 'MERCADO DA BOLA', title: 'A ' + w.name + ' fecha em 3 dias', body: 'Últimos dias para contratar, vender e emprestar. Tudo é efetivado em ' + U.fmtDateShort(U.addDays(w.end, 1)) + '.', cta: true });
      }
      if (d === w.start) {
        notify(s, { kind: 'janela', icon: '🔓', eyebrow: 'MERCADO DA BOLA', title: 'A ' + w.name + ' está aberta', body: 'Contratações, vendas e empréstimos até ' + U.fmtDateShort(w.end) + '.', cta: true });
        addNews(s, 'MERCADO', 'Abre a ' + w.name + ' de transferências', 'O mercado fica aberto até ' + U.fmtDateShort(w.end) + '.');
        // quem tinha "Voltar" marcado com a janela fechada volta agora
        squad(s, s.clubId).forEach(function (p) { if (p.status === 'emprestado' && p.loanPlan === 'volta') returnFromLoan(s, p); });
      }
      if (d === U.addDays(w.end, 1)) closeWindow(s, w);
      else if (AT.market && d > w.start && d <= w.end) AT.market.daily(s, w);
    });
    if (AT.cups) AT.cups.daily(s);
    if (AT.events) AT.events.daily(s);
  }

  function closeWindow(s, w) {
    const me = s.clubs[s.clubId];
    const rng = U.createRng('close:' + s.seed + ':' + w.id + ':' + s.year);
    const aiClubs = leagueIds(s).filter(function (id) { return id !== s.clubId; });
    const leaving = [], loaned = [], back = [], sold = [], bought = [];
    function leave(p, destId) {
      const dest = s.clubs[destId];
      me.squad = me.squad.filter(function (id) { return id !== p.id; });
      dest.squad.push(p.id);
      p.clubId = dest.id; p.status = 'ativo';
      p.season = G.emptySeasonStats(); p.recent = []; p.form = 'regular';
      ['saleValue', 'boughtFor', 'fromClub', 'loanClub', 'loanPlan'].forEach(function (k) { delete p[k]; });
      return dest;
    }
    // 1) quem já estava emprestado segue o plano escolhido
    squad(s, s.clubId).forEach(function (p) {
      if (p.status !== 'emprestado') return;
      if (p.loanPlan === 'volta') {
        p.status = 'ativo'; delete p.loanClub; delete p.loanPlan; back.push(p.short);
      } else if (p.loanPlan === 'sai') {
        const price = p.value;
        if (AT.ach) AT.ach.onSale(s, p, price);
        const dest = leave(p, p.loanClub && s.clubs[p.loanClub] ? p.loanClub : rng.pick(aiClubs));
        s.budget += price; sold.push(p.id);
        leaving.push(p.short + ' (' + dest.name + ', ' + U.fmtMoney(price) + ')');
      }
    });
    // 2) movimentações marcadas nesta janela
    squad(s, s.clubId).forEach(function (p) {
      if (p.status === 'sai') {
        sold.push(p.id);
        if (AT.ach) AT.ach.onSale(s, p, p.saleValue || p.value);
        const dest = leave(p, rng.pick(aiClubs));
        leaving.push(p.short + ' (' + dest.name + ')');
      } else if (p.status === 'empresta') {
        p.status = 'emprestado'; p.loanClub = rng.pick(aiClubs); p.loanPlan = 'fica';
        loaned.push(p.short + ' (' + s.clubs[p.loanClub].name + ')');
      } else if (p.status === 'chega') {
        bought.push(p.id);
        p.status = 'ativo';
      }
      // contratação deixa de ser "nova" quando a janela fecha
      if (p.clubId === s.clubId) { delete p.boughtFor; delete p.fromClub; delete p.boughtIn; }
    });
    ensureLineup(s, false);
    const parts = [];
    if (leaving.length) parts.push('Deixam o clube: ' + leaving.join(', ') + '.');
    if (loaned.length) parts.push('Emprestados: ' + loaned.join(', ') + '.');
    if (back.length) parts.push('Voltam de empréstimo: ' + back.join(', ') + '.');
    addNews(s, 'MERCADO', 'Fecha a ' + w.name + ' de transferências', parts.join(' ') || 'Sem saídas confirmadas no elenco.');
    if (AT.market) AT.market.windowSummary(s, w);
    if (AT.events) AT.events.windowClosed(s, w, { sold: sold, bought: bought });
    if (AT.ach) AT.ach.onWindowClose(s, w);
  }

  // ---------- Evolução de overall (todo dia 1º, de fevereiro a dezembro) ----------
  // Tendência anual por idade e posição: jovens crescem, 23–29 ainda podem crescer,
  // a partir dos 30 a queda fica mais provável (goleiros só a partir dos 33; zagueiros e volantes aos 31).
  function declineAge(pos) { return pos === 'GOL' ? 33 : (pos === 'ZAG' || pos === 'VOL') ? 31 : 30; }
  function annualTrend(p) {
    const a = p.age, start = declineAge(p.pos);
    let m;
    if (a <= 19) m = 4; else if (a <= 21) m = 3; else if (a <= 22) m = 2; else if (a <= 24) m = 1;
    else if (a <= 26) m = 0.4; else if (a <= 29) m = 0;
    else if (a < start) m = p.pos === 'GOL' ? 0 : -0.6;
    else m = -(1.0 + (a - start) * 0.6);
    if (m > 0 && p.ovr >= 85) m *= 0.5;
    if (m > 0 && p.ovr >= 88) m *= 0.5;
    return m;
  }
  function developPlayers(s) {
    const rng = U.createRng('dev:' + s.seed + ':' + s.date);
    const changes = [];
    Object.keys(s.players).forEach(function (k) {
      const p = s.players[k];
      if (p.retired) return;
      if (p.ovrStart == null) p.ovrStart = p.ovr;
      const monthly = annualTrend(p) / 11;
      let up = Math.max(0, monthly) + 0.035, down = Math.max(0, -monthly) + 0.035;
      // quem joga bem evolui mais; quem vai mal tende a cair
      if (p.status === 'emprestado' && p.age <= 25) up += 0.08; // ganha minutos no clube que o recebeu
      if (p.recent && p.recent.length >= 2) {
        const avg = p.recent.reduce(function (x, y) { return x + y; }, 0) / p.recent.length;
        if (avg >= 7.0) up += 0.03; else if (avg < 6.2) down += 0.03;
      }
      const r = rng.next();
      const d = r < up ? 1 : r < up + down ? -1 : 0;
      if (!d) { if (p.clubId === s.clubId) trackOvr(s, p); return; }
      const before = p.ovr;
      p.ovr = U.clamp(p.ovr + d, 45, 94);
      // valor acompanha o overall (preserva o valor de mercado real como base)
      p.value = G.revalue(p, p.ovr - before);
      if (p.clubId === s.clubId) { changes.push(p.short + ' ' + (d > 0 ? '+1' : '-1')); trackOvr(s, p); }
    });
    if (changes.length) addNews(s, 'EVOLUÇÃO', 'Relatório mensal do elenco', changes.slice(0, 6).join(' · ') + (changes.length > 6 ? ' e mais ' + (changes.length - 6) + '.' : '.'));
  }

  function advanceOneDay(s) {
    if (todayUserFixture(s)) return false;
    if (AT.events && AT.events.blocking(s)) return false; // decisão pendente (ex.: escolher novo clube)
    simulateDay(s, s.date);
    s.date = U.addDays(s.date, 1);
    startOfDay(s);
    return true;
  }

  // Avança até a data alvo (inclusive) ou até um dia com jogo do usuário.
  function advanceTo(s, target) {
    let guard = 0;
    while (s.date < target && guard++ < 800) {
      if (!advanceOneDay(s)) break;
    }
    return { date: s.date, match: todayUserFixture(s) };
  }

  // Botão do Início: avança até o próximo jogo do clube (atravessa a virada de temporada se preciso).
  function advanceToNextMatch(s) {
    let guard = 0;
    while (!todayUserFixture(s) && guard++ < 800) { if (!advanceOneDay(s)) break; }
    return { date: s.date, match: todayUserFixture(s) };
  }

  // ---------- Objetivos (sempre esportivos) ----------
  function objectives(s) {
    const t = table(s);
    const row = t.find(function (r) { return r.clubId === s.clubId; });
    const played = row ? row.j : 0;
    const total = (leagueIds(s).length - 1) * 2;
    const finished = played >= total;
    const g = D.SEASON_GOALS[s.goal];
    const list = [];

    const onTrack = row && played > 0 && row.pos <= g.target;
    list.push({
      title: g.name, priority: 'Alta', context: 'Brasileirão',
      detail: (played ? row.pos + 'º colocado' : 'Temporada não iniciada') + ' · ' + g.label +
        (s.prevPositions && s.prevPositions[s.clubId] ? ' · ' + s.prevPositions[s.clubId] + 'º em ' + s.prevYear : ''),
      progress: played / total,
      status: finished ? (onTrack ? 'Concluído' : 'Não alcançado') : (played === 0 ? 'Em andamento' : onTrack ? 'Em dia' : 'Atenção')
    });

    const classics = userFixtures(s).filter(function (f) { return isClassic(s, f); });
    const playedC = classics.filter(function (f) { return f.played; });
    const wins = playedC.filter(function (f) { return (f.home === s.clubId ? f.hg > f.ag : f.ag > f.hg); }).length;
    const needW = Math.ceil(classics.length / 2);
    if (!classics.length) {
      // clubes sem rival definido: terceiro objetivo é defensivo
      const gaTarget = Math.round(total * U.clamp(1.5 - (s.clubs[s.clubId].strength - 68) * 0.04, 0.8, 1.5));
      const ga = row ? row.gc : 0;
      list.push({
        title: 'Defesa sólida', priority: 'Média', context: 'Brasileirão',
        detail: ga + ' gols sofridos · meta: no máximo ' + gaTarget,
        progress: played / total,
        status: ga > gaTarget ? 'Não alcançado' : (finished ? 'Concluído' : 'Em andamento')
      });
    } else {
      list.push({
        title: 'Vencer os clássicos', priority: 'Média', context: 'Clássicos',
        detail: wins + ' vitórias em ' + playedC.length + ' clássicos · meta: ' + needW + ' de ' + classics.length,
        progress: needW ? Math.min(1, wins / needW) : 1,
        status: wins >= needW ? 'Concluído' : (playedC.length === classics.length ? 'Não alcançado' : 'Em andamento')
      });
    }

    // em ano de copa, o terceiro objetivo é a campanha continental
    const cupObj = AT.cups && AT.cups.objective(s);
    if (cupObj) { list.push(cupObj); return list; }
    const goalsTarget = Math.round(total * U.clamp(0.9 + (s.clubs[s.clubId].strength - 68) * 0.05, 0.9, 1.6));
    const gf = row ? row.gp : 0;
    list.push({
      title: 'Ataque positivo', priority: 'Baixa', context: 'Brasileirão',
      detail: gf + ' / ' + goalsTarget + ' gols marcados',
      progress: Math.min(1, gf / goalsTarget),
      status: gf >= goalsTarget ? 'Concluído' : (finished ? 'Não alcançado' : 'Em andamento')
    });
    return list;
  }

  // ---------- Virada de temporada ----------
  const MIN_VERBA = 12.5e6;
  function seasonVerba(c) { return Math.max(MIN_VERBA, Math.round(c.budget * 0.6 / 1e5) * 1e5); }
  function titleBonus(comp) {
    const B = { 'Mundial de Clubes': 4e6, 'Libertadores': 3e6, 'Brasileirão': 3e6, 'Intercontinental': 2.5e6,
      'Copa do Brasil': 2e6, 'Sul-Americana': 2e6, 'Supercopa': 1e6 };
    return B[comp] || 1e6; // estaduais
  }
  function rollover(s) {
    const year = s.year;
    if (AT.ach) AT.ach.onRollover(s, year);
    const t = table(s);
    const champ = t[0];
    const me = t.find(function (r) { return r.clubId === s.clubId; });
    const rankOf = function (key, desc) {
      const sorted = t.slice().sort(function (a, b) { return desc ? b[key] - a[key] : a[key] - b[key]; });
      return sorted.findIndex(function (r) { return r.clubId === s.clubId; }) + 1;
    };
    const champClub = s.clubs[champ.clubId];
    const seasonObjectives = objectives(s);
    if (AT.events) AT.events.seasonEnd(s, seasonObjectives, me);
    const already = s.leagueTitle && s.leagueTitle.year === year;
    if (!already) {
      champClub.trophies.liga++;
      if (champ.clubId === s.clubId) s.titles.push({ year: year, comp: 'Brasileirão', clubId: s.clubId });
    }

    const allP = Object.keys(s.players).map(function (k) { return s.players[k]; }).filter(function (p) { return !p.retired; });
    // artilharia do Brasileirão: só gols da liga, só clubes da Série A
    const leagueStat = function (p, key) { return p.season[key] - (p.cupSeason ? p.cupSeason[key] : 0); };
    const top = function (key) {
      return allP.filter(function (p) { return s.clubs[p.clubId] && !outsideLeague(s, p.clubId); })
        .sort(function (a, b) { return leagueStat(b, key) - leagueStat(a, key); })[0];
    };
    const ts = top('g'), ta = top('a');
    const leagueOrder = t.map(function (r) { return r.clubId; });
    const cupSummary = AT.cups ? AT.cups.seasonEnd(s, leagueOrder) : {};
    s.history.push({
      cups: cupSummary,
      year: year, season: s.seasonNumber, pos: me.pos, pts: me.pts, v: me.v, e: me.e, d: me.d, gp: me.gp, gc: me.gc,
      gpRank: rankOf('gp', true), gcRank: rankOf('gc', false), clubId: s.clubId,
      champion: champ.clubId, objectives: seasonObjectives.map(function (o) { return { title: o.title, status: o.status }; }),
      topScorer: ts ? { name: ts.short, club: ts.clubId, g: leagueStat(ts, 'g') } : null,
      topAssist: ta ? { name: ta.short, club: ta.clubId, a: leagueStat(ta, 'a') } : null,
      relegated: t.slice(-4).map(function (r) { return r.clubId; }),
      track: (s.posTrack || []).slice()
    });
    s.posTrack = [];
    if (!already) addNews(s, 'TÍTULO', champClub.name + ' é campeão brasileiro de ' + year, 'Campanha com ' + champ.pts + ' pontos. ' +
      s.clubs[s.clubId].name + ' termina em ' + me.pos + 'º.');

    // envelhecimento, evolução simples, aposentadoria
    const rng = U.createRng('roll:' + s.seed + ':' + year);
    withWorld(s, function (w) {
      allP.forEach(function (p) {
        if (!s.players[p.id]) return; // elenco de estrangeiro que ficou fora das copas
        p.value = G.roundValue(p.value * G.ageFactor(p.age + 1) / G.ageFactor(p.age));
        p.age++;
        p.ovrStart = p.ovr; // variação de overall volta a zero na nova temporada
        p.season = G.emptySeasonStats(); p.recent = []; p.form = 'regular'; delete p.cupSeason; p.cond = 100;
        const retireAt = p.pos === 'GOL' ? 38 : 36;
        if (p.age >= retireAt + 3 || (p.age >= retireAt && rng.chance(0.3 + (p.age - retireAt) * 0.2))) {
          const c = s.clubs[p.clubId];
          c.squad = c.squad.filter(function (id) { return id !== p.id; });
          p.retired = true; p.clubId = null;
          if (c.id === s.clubId) addNews(s, 'ELENCO', p.short + ' anuncia a aposentadoria', 'Fim de carreira aos ' + p.age + ' anos.');
          else {
            // clube do computador repõe com um jovem da base (vai evoluir com o tempo)
            let yp;
            if (c.foreign) { s.nextPlayerId = w.nextPlayerId; yp = AT.cups.generateForeignPlayer(s, rng, c, p.pos, c.strength - 9 + rng.normal(0, 2)); w.nextPlayerId = s.nextPlayerId; }
            else yp = G.generatePlayer(w, rng, c.id, p.pos, c.strength - 9 + rng.normal(0, 2));
            yp.age = rng.int(17, 20); yp.ovrStart = yp.ovr; yp.value = G.playerValue(yp.ovr, yp.age, yp.pos); yp.cond = 100;
            c.squad.push(yp.id);
          }
        }
      });
    });
    // aposentados saem do save para não crescer indefinidamente
    Object.keys(s.players).forEach(function (k) { if (s.players[k].retired) delete s.players[k]; });

    s.prevPositions = {}; t.forEach(function (r) { s.prevPositions[r.clubId] = r.pos; });
    s.prevYear = year;
    s.goal = D.goalFromPosition(me.pos);

    s.year = year + 1;
    s.seasonNumber++;
    s.fixtures = S.buildFixtures(leagueIds(s), s.year, s.seed);
    // Virada do ano: metade da sobra passa para a temporada nova, a diretoria libera a verba anual
    // (mínimo de € 12,5 mi) e paga um bônus por título conquistado no ano que acabou.
    const leftover = Math.max(0, s.budget), carry = Math.round(leftover * 0.5 / 1e5) * 1e5, fresh = seasonVerba(s.clubs[s.clubId]);
    // bônus só pelo que foi ganho no clube atual (título conquistado no clube anterior não paga o novo)
    const won = (s.titles || []).filter(function (t) { return t.year === year && (t.clubId || s.clubId) === s.clubId; });
    const bonus = won.reduce(function (a, t) { return a + titleBonus(t.comp); }, 0);
    s.budget = carry + fresh + bonus;
    s.lastRollover = { year: year, leftover: leftover, carry: carry, fresh: fresh, bonus: bonus, titles: won.length, total: s.budget };
    s.leader = null;
    ensureLineup(s, false);
    addNews(s, 'CARREIRA', 'Começa a temporada ' + s.year, 'Verba de contratações: ' + U.fmtMoney(s.budget) + ' (metade da sobra de ' + U.fmtMoney(leftover) + ' = ' + U.fmtMoney(carry) + ' + ' + U.fmtMoney(fresh) + ' da diretoria' +
      (bonus ? ' + ' + U.fmtMoney(bonus) + ' de bônus por ' + won.length + (won.length > 1 ? ' títulos' : ' título') + ': ' + won.map(function (t) { return t.comp; }).join(', ') : '') + ')' +
      '. Depois do ' + me.pos + 'º lugar, a diretoria quer: ' + D.SEASON_GOALS[s.goal].name.toLowerCase() + '.');
  }

  AT.career = {
    SCHEMA, withWorld, createCareer, club, player, squad, available, isAvailable, weekOfYear, table, positionOf, leagueIds, outsideLeague, marketClubs, fixtureById, describeFixture,
    matchCost, recoverAll, userFixtures, nextUserFixture, todayUserFixture, isClassic, clubStrength,
    developmentBump: function (p, d) { const b = p.ovr; p.ovr = U.clamp(p.ovr + d, 45, 94); p.value = G.revalue(p, p.ovr - b); },
    ensureLineup, setFormation, setTactic, assignSlot, assignReserve, swapWithReserve, autoPick,
    windowState, setPlayerStatus, setLoanPlan, cycleStatus, sellNow, marketList, buyPlayer, cancelPurchase,
    changeClub, goalForStrength, playUserMatch, advanceOneDay, annualTrend, lastUserResult, advanceTo, advanceToNextMatch, recentResults, objectives, addNews
  };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
