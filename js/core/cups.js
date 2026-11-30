/* Copas continentais: Libertadores e Sul-Americana integradas à carreira. Sem DOM.
   Vagas pela tabela do ano anterior → pré-Libertadores → fase de grupos (8 × 4) → playoffs (Sul-Americana)
   → oitavas → quartas → semifinal (ida e volta, pênaltis se o agregado empatar) → final única em campo neutro.
   Estado no save: s.cups = { year, lib, sul }, s.cupHistory = [...], s.cupGoal (objetivo do usuário). */
(function (AT) {
  'use strict';
  const U = AT.util, K = AT.continental;
  function C() { return AT.career; }
  function G() { return AT.gen; }
  function EV() { return AT.events; }

  const KICK = ['19h', '21h30'];
  const STAGE_RANK = { p1: 1, p2: 2, p3: 3, league: 4, r1: 4, groups: 4, aap: 5, f5: 5, po: 5, derby: 6, r16: 6, qf: 7, sf: 8, chal: 8, final: 9, champion: 10 };
  const NEXT = { p1: 'p2', p2: 'p3', p3: 'groups', po: 'r16', f5: 'r16', r16: 'qf', qf: 'sf', sf: 'final' };
  const COMP_IDS = ['lib', 'sul', 'cdb'];
  // Competições extras (estaduais, Supercopa, Intercontinental, Mundial) se registram aqui com seu próprio passo.
  // plugin: { step(s, cup), start(s, year, table, champs)?, describe(s, f, cup)?, summary(s, cup)?, keep(s, year)? }
  const PLUGINS = {};
  function register(id, plugin) { PLUGINS[id] = plugin; if (COMP_IDS.indexOf(id) < 0) COMP_IDS.push(id); }
  function cupsList(s) { return s.cups ? COMP_IDS.map(function (k) { return s.cups[k]; }).filter(Boolean) : []; }
  const GROUP_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  // Rodadas da fase de grupos (índices dos 4 clubes do grupo): cada um joga 3 em casa e 3 fora.
  const ROUNDS = [[[0, 3], [1, 2]], [[2, 0], [3, 1]], [[0, 1], [2, 3]], [[3, 0], [2, 1]], [[0, 2], [1, 3]], [[1, 0], [3, 2]]];

  // ---------- Clubes estrangeiros ----------
  // Estrangeiros da CONMEBOL (os de outros continentes têm world: true e não entram nas vagas sul-americanas).
  function foreignIds(s) { return Object.keys(s.clubs).filter(function (id) { return s.clubs[id].foreign && !s.clubs[id].world; }); }
  function countryOf(s, id) { const c = s.clubs[id]; return c && c.foreign ? c.country : 'BRA'; }
  function isReal(id) { return !!(AT.realData && AT.realData.foreign && AT.realData.foreign[id]); }

  function newPlayerFields() {
    return { status: 'ativo', form: 'regular', recent: [], season: G().emptySeasonStats(), career: G().emptySeasonStats(), cond: 100 };
  }

  // Adiciona os clubes estrangeiros ao mundo. Os 8 grandes ganham elenco real; os demais, elenco gerado quando se classificam.
  function setupForeign(s) {
    const rng = U.createRng('foreign:' + s.seed);
    K.CLUBS.forEach(function (base) {
      if (s.clubs[base.id]) return;
      const club = U.deepClone(base);
      club.squad = [];
      club.budget = 0;
      const cb = K.COUNTRIES[club.country].boost;
      club.baseStrength = club.strength + (cb != null ? cb : K.FOREIGN_BOOST || 0);
      club.strength = club.baseStrength;
      club.formation = rng.pick(AT.data.FORMATION_ORDER);
      club.tactic = rng.pick(AT.data.FORMATION_STYLES[club.formation]);
      s.clubs[club.id] = club;
      if (isReal(club.id)) buildRealSquad(s, club);
    });
    // clubes das Séries B, C e D (Copa do Brasil)
    K.LOWER.forEach(function (base) {
      if (s.clubs[base.id]) return;
      const club = U.deepClone(base);
      club.squad = []; club.budget = 0; club.country = 'BRA';
      club.formation = rng.pick(AT.data.FORMATION_ORDER);
      club.tactic = rng.pick(AT.data.FORMATION_STYLES[club.formation]);
      club.baseStrength = club.strength;
      s.clubs[club.id] = club;
    });
    Object.keys(K.BR_CDB).forEach(function (id) { if (s.clubs[id]) s.clubs[id].trophies.copa = Math.max(s.clubs[id].trophies.copa || 0, K.BR_CDB[id]); });
    if (s.leagueRef == null) s.leagueRef = leagueLevel(s);
  }
  // Elenco real (pacote realdata_cont) com o ajuste de nível do país.
  // Clubes que já tinham nível calibrado no continental.js (strength > 0) mantêm esse nível: o ajuste
  // desloca o elenco real até a média dos 16 melhores bater com o alvo (dentro de uma faixa perto do ajuste do país).
  function realAdj(club) {
    const base = AT.realData.foreign[club.id], C0 = K.COUNTRIES[club.country];
    const adj = C0.adj || 0;
    const def = K.CLUBS.find(function (b) { return b.id === club.id; });
    if (!def || !def.strength) return adj;
    const target = def.strength + (C0.boost != null ? C0.boost : K.FOREIGN_BOOST || 0);
    const top = base.map(function (r) { return r[6]; }).sort(function (a, b) { return b - a; }).slice(0, 16);
    const raw = top.reduce(function (a, b) { return a + b; }, 0) / top.length;
    return U.clamp(Math.round((target - raw) * 2) / 2, adj - 1, adj + 4);
  }
  function buildRealSquad(s, club) {
    const adj = realAdj(club);
    club.squad = AT.realData.foreign[club.id].map(function (r) {
      const ovr = U.clamp(Math.round(r[6] + adj), 52, 90);
      const p = Object.assign({
        id: 'p' + (s.nextPlayerId++), name: r[0], short: r[1], pos: r[2], alt: r[3].slice(), age: r[4],
        value: G().roundValue(r[5] * Math.pow(2, adj / 3.3)), ovr: ovr, ovrStart: ovr, nat: r[7], flag: r[8], real: true, clubId: club.id
      }, newPlayerFields());
      s.players[p.id] = p;
      return p.id;
    });
    club.strength = club.baseStrength = topStrength(s, club.id);
  }
  // Saves antigos (v4 → v5): clubes que ganharam elenco real trocam o elenco gerado pelo real.
  // Atletas desses clubes que já foram contratados pelo usuário continuam com ele.
  function migrateReal(s) {
    if (!s.clubs || !AT.realData || !AT.realData.foreign) return;
    // overall fracionado (ajuste de 2,5 da Argentina nas versões anteriores) vira inteiro
    Object.keys(s.players).forEach(function (k) {
      const p = s.players[k];
      if (p.ovr % 1) p.ovr = Math.round(p.ovr);
      if (p.ovrStart % 1) p.ovrStart = Math.round(p.ovrStart);
    });
    Object.keys(AT.realData.foreign).forEach(function (id) {
      const club = s.clubs[id];
      if (!club || !club.foreign) return;
      const hasReal = club.squad.some(function (pid) { return s.players[pid] && s.players[pid].real; });
      if (hasReal) return;
      club.squad.forEach(function (pid) { const p = s.players[pid]; if (p && p.clubId === id) delete s.players[pid]; });
      buildRealSquad(s, club);
      // escalações de jogos já marcados usam o elenco do dia, nada a ajustar
    });
  }
  // Nível médio atual da Série A (média dos 16 melhores de cada clube): os estrangeiros gerados acompanham a inflação da liga.
  function leagueLevel(s) {
    const ids = Object.keys(s.clubs).filter(function (id) { return !s.clubs[id].foreign && !s.clubs[id].lower; });
    const avgs = ids.map(function (id) { return topStrength(s, id); });
    return avgs.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, avgs.length);
  }
  function topStrength(s, id) {
    const top = s.clubs[id].squad.map(function (pid) { return s.players[pid].ovr; }).sort(function (a, b) { return b - a; }).slice(0, 16);
    return top.length ? Math.round(top.reduce(function (a, b) { return a + b; }, 0) / top.length) : s.clubs[id].strength;
  }

  function foreignName(rng, country) {
    const loc = K.LOCAL[country] || { first: [], last: [] };
    const local = loc.only ? 1 : 0.3; // fora da América do Sul, só nomes locais
    const f = rng.chance(local) && loc.first.length ? rng.pick(loc.first) : rng.pick(K.FIRST);
    const l = rng.chance(local) && loc.last.length ? rng.pick(loc.last) : rng.pick(K.LAST);
    return { full: f + ' ' + l, short: f[0] + '. ' + l };
  }
  function generateForeignPlayer(s, rng, club, pos, ovr) {
    const w = { players: s.players, nextPlayerId: s.nextPlayerId, usedNames: new Set() };
    const p = G().generatePlayer(w, rng, club.id, pos, ovr);
    s.nextPlayerId = w.nextPlayerId;
    const nm = foreignName(rng, club.country);
    const cc = rng.chance(0.88) ? club.country : rng.pick(K.COUNTRY_ORDER);
    p.name = nm.full; p.short = nm.short; p.nat = cc; p.flag = K.COUNTRIES[cc].flag; p.cond = 100;
    return p;
  }
  // Garante o elenco de um clube estrangeiro (gerado na primeira classificação).
  function ensureSquad(s, id) {
    const club = s.clubs[id];
    if (!club || !(club.foreign || club.lower) || club.squad.length) return;
    const drift = s.leagueRef != null ? Math.round(leagueLevel(s) - s.leagueRef) : 0;
    club.strength = (club.baseStrength || club.strength) + drift;
    const rng = U.createRng('fsquad:' + s.seed + ':' + id + ':' + s.year);
    K.SQUAD_TEMPLATE.forEach(function (e) {
      for (let i = 0; i < e[1]; i++) {
        const bump = i === 0 ? 2.5 : (i === 1 && (e[0] === 'ZAG' || e[0] === 'ATA' || e[0] === 'MEI') ? 1 : -3.5);
        const ovr = club.strength + bump + rng.normal(0, 2.5);
        if (club.lower) {
          const w = { players: s.players, nextPlayerId: s.nextPlayerId, usedNames: new Set() };
          const p = G().generatePlayer(w, rng, club.id, e[0], ovr);
          s.nextPlayerId = w.nextPlayerId; p.cond = 100;
          club.squad.push(p.id);
        } else club.squad.push(generateForeignPlayer(s, rng, club, e[0], ovr).id);
      }
    });
  }
  // Clubes gerados que ficaram fora das copas deixam de ter elenco salvo (o save não cresce à toa).
  function pruneForeign(s, keep) {
    Object.keys(s.clubs).filter(function (id) { return s.clubs[id].foreign || s.clubs[id].lower; }).forEach(function (id) {
      const club = s.clubs[id];
      if (keep[id] || isReal(id) || !club.squad.length) return;
      club.squad.forEach(function (pid) { delete s.players[pid]; });
      club.squad = [];
    });
  }

  // ---------- Vagas ----------
  function rankDomestic(s, year, country) {
    const rng = U.createRng('dom:' + s.seed + ':' + year + ':' + country);
    return foreignIds(s).filter(function (id) { return s.clubs[id].country === country; })
      .map(function (id) { return { id: id, v: s.clubs[id].strength + rng.normal(0, 2.5) }; })
      .sort(function (a, b) { return b.v - a.v; }).map(function (x) { return x.id; });
  }

  // table: ids da Série A na ordem final do ano anterior · champs: { lib, sul } campeões do ano anterior.
  function qualify(s, year, table, champs) {
    const used = {};
    const lib = { direct: [], p1: [], p2: [] }, sul = { groups: [] };
    const take = function (list, id) { list.push(id); used[id] = true; };
    const holders = [champs && champs.lib, champs && champs.sul].filter(function (id) { return id && s.clubs[id]; });
    holders.forEach(function (id) { take(lib.direct, id); });
    // Brasil: G4 + campeão da Copa do Brasil direto; 5º + vice da Copa do Brasil na pré.
    // Se os finalistas já estão na zona, a vaga desce na tabela (G6, G7...). Sem Copa do Brasil: G5 + 6º e 7º.
    let brDirect = 0, brPre = 0;
    const cdbC = champs && champs.cdb, cdbV = champs && champs.cdbVice;
    if (cdbC && s.clubs[cdbC] && !used[cdbC]) { take(lib.direct, cdbC); brDirect++; }
    table.forEach(function (id) { if (!used[id] && brDirect < K.BRAZIL.lib) { take(lib.direct, id); brDirect++; } });
    if (cdbV && s.clubs[cdbV] && !used[cdbV]) { take(lib.p2, cdbV); brPre++; }
    table.forEach(function (id) { if (!used[id] && brPre < K.BRAZIL.pre) { take(lib.p2, id); brPre++; } });
    K.COUNTRY_ORDER.forEach(function (cc) {
      const c = K.COUNTRIES[cc];
      const r = rankDomestic(s, year, cc).filter(function (id) { return !used[id]; });
      r.slice(0, c.lib).forEach(function (id) { take(lib.direct, id); });
      r.slice(c.lib, c.lib + c.pre).forEach(function (id, i) { take(i >= c.pre - c.p1 ? lib.p1 : lib.p2, id); });
    });
    // vagas de campeão sem dono (primeira temporada): melhores estrangeiros ainda fora
    const extra = 2 - holders.length;
    if (extra > 0) {
      foreignIds(s).filter(function (id) { return !used[id]; })
        .sort(function (a, b) { return s.clubs[b].strength - s.clubs[a].strength; }).slice(0, extra)
        .forEach(function (id) { take(lib.direct, id); });
    }
    table.filter(function (id) { return !used[id]; }).slice(0, K.BRAZIL.sul).forEach(function (id) { take(sul.groups, id); });
    K.COUNTRY_ORDER.forEach(function (cc) {
      rankDomestic(s, year, cc).filter(function (id) { return !used[id]; }).slice(0, K.COUNTRIES[cc].sul)
        .forEach(function (id) { take(sul.groups, id); });
    });
    return { lib: lib, sul: sul };
  }

  // ---------- Temporada ----------
  function newCup(id, year, entrants) {
    return { id: id, year: year, stage: null, entrants: entrants, ties: {}, groups: null, fixtures: [], progress: {}, out: {},
      champion: null, runnerUp: null, extra: {} };
  }

  function startSeason(s, year, table, champs) {
    const q = qualify(s, year, table, champs);
    const keep = {};
    [q.lib.direct, q.lib.p1, q.lib.p2, q.sul.groups].forEach(function (l) { l.forEach(function (id) { keep[id] = true; }); });
    Object.keys(PLUGINS).forEach(function (k) { if (PLUGINS[k].keep) PLUGINS[k].keep(s, year, table, champs).forEach(function (id) { keep[id] = true; }); });
    pruneForeign(s, keep);
    Object.keys(keep).forEach(function (id) { ensureSquad(s, id); });
    const lib = newCup('lib', year, q.lib), sul = newCup('sul', year, q.sul);
    const cdb = newCup('cdb', year, { serieA: Object.keys(s.clubs).filter(function (id) { return !s.clubs[id].foreign && !s.clubs[id].lower; }) });
    q.lib.direct.forEach(function (id) { lib.progress[id] = 'groups'; });
    q.lib.p1.forEach(function (id) { lib.progress[id] = 'p1'; });
    q.lib.p2.forEach(function (id) { lib.progress[id] = 'p2'; });
    q.sul.groups.forEach(function (id) { sul.progress[id] = 'groups'; });
    s.cups = { year: year, lib: lib, sul: sul, cdb: cdb };
    Object.keys(PLUGINS).forEach(function (k) { if (PLUGINS[k].start) PLUGINS[k].start(s, year, table, champs); });
    s.cupGoal = goalFor(s);
  }

  function champsOf(s) {
    if (!s.cups) return null;
    return { lib: s.cups.lib && s.cups.lib.champion, sul: s.cups.sul && s.cups.sul.champion,
      cdb: s.cups.cdb && s.cups.cdb.champion, cdbVice: s.cups.cdb && s.cups.cdb.runnerUp };
  }

  // ---------- Objetivo do usuário ----------
  const GOAL_LABEL = { groups: 'Chegar à fase de grupos', r16: 'Passar da fase de grupos', qf: 'Chegar às quartas de final',
    sf: 'Chegar à semifinal', final: 'Chegar à final', champion: 'Conquistar o título' };
  function userComp(s) {
    if (!s.cups) return null;
    if (s.cups.lib.progress[s.clubId]) return 'lib';
    if (s.cups.sul.progress[s.clubId]) return 'sul';
    return null;
  }
  function goalFor(s) {
    const comp = userComp(s);
    if (!comp) return null;
    const cup = s.cups[comp];
    const field = Object.keys(cup.progress).sort(function (a, b) { return s.clubs[b].strength - s.clubs[a].strength; });
    const rank = field.indexOf(s.clubId) + 1;
    const start = cup.progress[s.clubId];
    let target;
    if (rank <= 2) target = 'final';
    else if (rank <= 5) target = 'sf';
    else if (rank <= 10) target = 'qf';
    else if (STAGE_RANK[start] < STAGE_RANK.groups) target = 'groups';
    else target = 'r16';
    return { comp: comp, target: target, label: GOAL_LABEL[target], start: start };
  }

  // ---------- Fixtures ----------
  function allFixtures(s) { return cupsList(s).reduce(function (a, c) { return a.concat(c.fixtures); }, []); }
  function fixtureById(s, id) { return allFixtures(s).find(function (f) { return f.id === id; }) || null; }
  function cupOf(s, f) { return s.cups && f && COMP_IDS.indexOf(f.comp) >= 0 ? s.cups[f.comp] || null : null; }
  function newsTag(f) { const m = f && K.COMPS[f.comp]; return m ? m.news || m.short.toUpperCase() : 'RESULTADO'; }

  function addFixture(cup, f) {
    f.comp = cup.id; f.played = false; f.hg = null; f.ag = null;
    cup.fixtures.push(f);
    return f;
  }

  // Cria um confronto. b decide em casa (jogo de volta). Final: jogo único em campo neutro.
  function makeTie(s, cup, stage, idx, a, b) {
    const d = K.dates(cup.year);
    const id = cup.id + cup.year + '-' + stage + '-' + idx;
    const tie = { id: id, stage: stage, idx: idx, a: a, b: b, legs: [], winner: null, aggA: 0, aggB: 0, pens: null };
    if (stage === 'final') {
      const v = cup.id === 'cdb' ? K.CDB_VENUES[cup.year % K.CDB_VENUES.length] : K.NEUTRAL_VENUES[(cup.year + (cup.id === 'lib' ? 0 : 3)) % K.NEUTRAL_VENUES.length];
      const f = addFixture(cup, { id: id + '-1', stage: stage, tie: id, leg: 0, date: cup.id === 'lib' ? d.finalLib : cup.id === 'sul' ? d.finalSul : d.cdb.final,
        time: '17h', home: a, away: b, neutral: true, venue: v[0] + ', ' + v[1] });
      tie.legs = [f.id];
    } else {
      const ds = cup.id === 'cdb' ? d.cdb[stage] : d[stage];
      const t = KICK[idx % 2];
      tie.legs = [
        addFixture(cup, { id: id + '-1', stage: stage, tie: id, leg: 1, date: ds[0], time: t, home: a, away: b }).id,
        addFixture(cup, { id: id + '-2', stage: stage, tie: id, leg: 2, date: ds[1], time: t, home: b, away: a }).id
      ];
    }
    cup.ties[stage] = cup.ties[stage] || [];
    cup.ties[stage].push(tie);
    return tie;
  }

  function rankScore(s, id) {
    const c = s.clubs[id];
    return c.strength + 0.4 * Math.min(6, (c.trophies && c.trophies.continental) || 0);
  }

  // Sorteia pares aleatórios; o mais bem ranqueado decide em casa.
  function pairRandom(s, cup, stage, ids, rng) {
    // evita confronto entre clubes do mesmo país nas fases preliminares (quando possível)
    let sh = rng.shuffle(ids);
    for (let attempt = 0; attempt < (cup.id === 'cdb' ? 0 : 200); attempt++) {
      let ok = true;
      for (let i = 0; i + 1 < sh.length; i += 2) if (countryOf(s, sh[i]) === countryOf(s, sh[i + 1])) { ok = false; break; }
      if (ok) break;
      sh = rng.shuffle(ids);
    }
    for (let i = 0; i + 1 < sh.length; i += 2) {
      const x = sh[i], y = sh[i + 1];
      const better = rankScore(s, x) >= rankScore(s, y) ? x : y;
      makeTie(s, cup, stage, i / 2, better === x ? y : x, better);
    }
  }

  // Pares entre duas listas (seeds decidem em casa), evitando o mesmo grupo quando informado.
  function pairCross(s, cup, stage, seeds, others, rng, sameGroup) {
    let best = null;
    for (let attempt = 0; attempt < 300 && !best; attempt++) {
      const sh = rng.shuffle(others);
      if (!sameGroup || seeds.every(function (x, i) { return !sameGroup(x, sh[i]); })) best = sh;
    }
    best = best || others;
    seeds.forEach(function (x, i) { makeTie(s, cup, stage, i, best[i], x); });
  }

  // Sorteio da fase de grupos: 4 potes, sem dois clubes do mesmo país no grupo (exceto os vindos da pré).
  function drawGroups(s, cup, pots, relaxed, rng) {
    let groups = null;
    for (let attempt = 0; attempt < 400 && !groups; attempt++) {
      const gs = GROUP_NAMES.map(function () { return []; });
      let ok = true;
      for (let p = 0; p < 4 && ok; p++) {
        const sh = rng.shuffle(pots[p]);
        for (let k = 0; k < sh.length && ok; k++) {
          const id = sh[k];
          const cand = gs.map(function (g, gi) { return gi; }).filter(function (gi) {
            if (gs[gi].length !== p) return false;
            if (relaxed[id] || attempt > 300) return true;
            return !gs[gi].some(function (o) { return !relaxed[o] && countryOf(s, o) === countryOf(s, id); });
          });
          if (!cand.length) { ok = false; break; }
          gs[rng.pick(cand)].push(id);
        }
      }
      if (ok) groups = gs;
    }
    cup.groups = groups.map(function (ids, gi) { return { name: GROUP_NAMES[gi], clubs: ids }; });
    const d = K.dates(cup.year).groups;
    cup.groups.forEach(function (g, gi) {
      ROUNDS.forEach(function (round, md) {
        round.forEach(function (pair, k) {
          addFixture(cup, { id: cup.id + cup.year + '-g' + gi + '-' + (md + 1) + '-' + k, stage: 'groups', group: gi, md: md + 1,
            date: d[md], time: KICK[(gi + k) % 2], home: g.clubs[pair[0]], away: g.clubs[pair[1]] });
        });
      });
    });
  }
  function groupClubs(cup) { return cup.groups.reduce(function (a, g) { return a.concat(g.clubs); }, []); }

  function potsFor(s, ids, extraLast, first) {
    const sorted = ids.filter(function (id) { return id !== first; }).sort(function (a, b) { return rankScore(s, b) - rankScore(s, a); });
    const all = (first ? [first] : []).concat(sorted).concat(extraLast);
    return [all.slice(0, 8), all.slice(8, 16), all.slice(16, 24), all.slice(24, 32)];
  }

  // ---------- Classificação de grupo ----------
  function groupTable(s, cup, gi) {
    const g = cup.groups[gi];
    const fx = cup.fixtures.filter(function (f) { return f.stage === 'groups' && f.group === gi; });
    const rows = AT.season.standings(fx, g.clubs, s.clubs);
    rows.forEach(function (r) {
      r.next = null;
      const nf = fx.find(function (f) { return !f.played && (f.home === r.clubId || f.away === r.clubId); });
      if (nf) r.next = nf.home === r.clubId ? nf.away : nf.home;
    });
    return rows;
  }

  // ---------- Resolução ----------
  function stageFixtures(cup, stage) { return cup.fixtures.filter(function (f) { return f.stage === stage; }); }
  function stageDone(cup, stage) { const fx = stageFixtures(cup, stage); return fx.length > 0 && fx.every(function (f) { return f.played; }); }

  function resolveTie(cup, tie) {
    const f1 = cup.fixtures.find(function (f) { return f.id === tie.legs[0]; });
    if (tie.legs.length === 1) {
      tie.aggA = f1.hg; tie.aggB = f1.ag;
      tie.pens = f1.pens ? { a: f1.pens.home, b: f1.pens.away } : null;
      tie.aet = !!f1.aet;
    } else {
      const f2 = cup.fixtures.find(function (f) { return f.id === tie.legs[1]; });
      tie.aggA = f1.hg + f2.ag; tie.aggB = f1.ag + f2.hg;
      tie.pens = f2.pens ? { a: f2.pens.away, b: f2.pens.home } : null;
    }
    if (tie.aggA !== tie.aggB) tie.winner = tie.aggA > tie.aggB ? tie.a : tie.b;
    else tie.winner = tie.pens && tie.pens.a > tie.pens.b ? tie.a : tie.b;
    tie.loser = tie.winner === tie.a ? tie.b : tie.a;
    return tie;
  }

  // Pontos de campanha (decide quem joga a volta em casa a partir das quartas).
  function campaign(cup, id) {
    let pts = 0, gd = 0;
    cup.fixtures.forEach(function (f) {
      if (!f.played || (f.home !== id && f.away !== id)) return;
      const gf = f.home === id ? f.hg : f.ag, ga = f.home === id ? f.ag : f.hg;
      pts += gf > ga ? 3 : gf === ga ? 1 : 0; gd += gf - ga;
    });
    return pts + gd * 0.01;
  }

  function enterStage(s, cup, ids, stage) {
    ids.forEach(function (id) {
      if (!cup.progress[id] || STAGE_RANK[stage] > STAGE_RANK[cup.progress[id]]) cup.progress[id] = stage;
      if (id === s.clubId) userEntered(s, cup, stage);
    });
  }
  function eliminate(s, cup, ids, stage) {
    ids.forEach(function (id) {
      cup.out[id] = stage;
      if (id === s.clubId) userEliminated(s, cup, stage);
    });
  }

  // Tenta avançar a copa (chamado depois de cada dia de jogos). Retorna true se algo mudou.
  // Copa do Brasil: 12 sobreviventes das fases 1–4 (Séries B, C e D) + 20 da Série A na 5ª fase; depois sorteio a cada fase.
  function stepCdb(s, cup) {
    const rng = U.createRng('cup:' + s.seed + ':cdb:' + cup.year + ':' + (cup.stage || 'start'));
    const d = K.dates(cup.year).cdb;
    if (!cup.stage) {
      if (s.date < d.draw) return false;
      const lower = K.LOWER.map(function (c) { return { id: c.id, v: s.clubs[c.id].strength + rng.normal(0, 3) }; })
        .sort(function (a, b) { return b.v - a.v; }).slice(0, 12).map(function (x) { return x.id; });
      lower.forEach(function (id) { ensureSquad(s, id); });
      cup.extra.lower = lower;
      const all = cup.entrants.serieA.concat(lower).sort(function (a, b) { return rankScore(s, b) - rankScore(s, a); });
      pairCross(s, cup, 'f5', all.slice(0, 16), rng.shuffle(all.slice(16)), rng, null);
      cup.stage = 'f5';
      C().addNews(s, 'COPA DO BRASIL', 'Sorteados os confrontos da 5ª fase', 'Os 20 clubes da Série A estreiam contra os 12 que passaram pelas fases iniciais: ' +
        listText(names(s, lower)) + '.');
      enterStage(s, cup, all, 'f5');
      return true;
    }
    const st = cup.stage;
    if (st === 'done' || !stageDone(cup, st)) return false;
    const ties = cup.ties[st].map(function (t) { return resolveTie(cup, t); });
    const winners = ties.map(function (t) { return t.winner; });
    if (st === 'final') {
      const t = ties[0];
      cup.champion = t.winner; cup.runnerUp = t.loser; cup.progress[t.winner] = 'champion'; cup.stage = 'done';
      crown(s, cup, t);
      return true;
    }
    eliminate(s, cup, ties.map(function (t) { return t.loser; }), st);
    const next = NEXT[st];
    if (next === 'final') {
      const x = winners[0], y = winners[1];
      const host = campaign(cup, x) >= campaign(cup, y) ? x : y;
      makeTie(s, cup, 'final', 0, host, host === x ? y : x);
    } else pairRandom(s, cup, next, winners, rng); // novo sorteio a cada fase
    cup.stage = next;
    koNews(s, cup, st, ties);
    enterStage(s, cup, winners, next);
    return true;
  }

  function step(s, cup) {
    if (PLUGINS[cup.id]) return PLUGINS[cup.id].step(s, cup);
    if (cup.id === 'cdb') return stepCdb(s, cup);
    const other = cup.id === 'lib' ? s.cups.sul : s.cups.lib;
    const rng = U.createRng('cup:' + s.seed + ':' + cup.id + ':' + cup.year + ':' + (cup.stage || 'start'));
    const d = K.dates(cup.year);
    // início
    if (!cup.stage) {
      if (cup.id === 'lib' && s.date >= d.drawPre) {
        pairRandom(s, cup, 'p1', cup.entrants.p1, rng);
        cup.stage = 'p1';
        drawNews(s, cup, 'p1');
        enterStage(s, cup, cup.entrants.p1, 'p1');
        return true;
      }
      if (cup.id === 'sul' && other.extra.p3Losers) {
        drawGroups(s, cup, potsFor(s, cup.entrants.groups, other.extra.p3Losers), mapOf(other.extra.p3Losers), rng);
        cup.stage = 'groups';
        drawNews(s, cup, 'groups');
        enterStage(s, cup, groupClubs(cup), 'groups');
        return true;
      }
      return false;
    }
    const st = cup.stage;
    if (st === 'done') return false;
    if (st === 'groups') {
      if (!stageDone(cup, 'groups')) return false;
      const tables = cup.groups.map(function (g, gi) { return groupTable(s, cup, gi); });
      const winners = tables.map(function (t) { return t[0].clubId; });
      const runners = tables.map(function (t) { return t[1].clubId; });
      const thirds = tables.map(function (t) { return t[2].clubId; });
      const fourths = tables.map(function (t) { return t[3].clubId; });
      const groupOf = {};
      cup.groups.forEach(function (g, gi) { g.clubs.forEach(function (id) { groupOf[id] = gi; }); });
      if (cup.id === 'lib') {
        pairCross(s, cup, 'r16', winners, runners, rng, function (a, b) { return groupOf[a] === groupOf[b]; });
        cup.extra.thirds = thirds;
        eliminate(s, cup, fourths, 'groups');
        eliminate(s, cup, thirds, 'groups');
        enterStage(s, cup, winners.concat(runners), 'r16');
        cup.stage = 'r16';
        groupsNews(s, cup, winners.concat(runners), thirds);
      } else {
        if (!other.extra.thirds) return false; // espera os terceiros da Libertadores
        cup.extra.winners = winners;
        pairCross(s, cup, 'po', other.extra.thirds, runners, rng, null);
        eliminate(s, cup, thirds.concat(fourths), 'groups');
        enterStage(s, cup, runners.concat(other.extra.thirds), 'po');
        enterStage(s, cup, winners, 'r16');
        cup.stage = 'po';
        groupsNews(s, cup, winners.concat(runners), []);
      }
      return true;
    }
    if (!stageDone(cup, st)) return false;
    const ties = cup.ties[st].map(function (t) { return resolveTie(cup, t); });
    const winners = ties.map(function (t) { return t.winner; });
    const losers = ties.map(function (t) { return t.loser; });
    if (st === 'final') {
      const t = ties[0];
      cup.champion = t.winner; cup.runnerUp = t.loser;
      cup.progress[t.winner] = 'champion';
      cup.stage = 'done';
      crown(s, cup, t);
      return true;
    }
    eliminate(s, cup, losers, st);
    const next = NEXT[st];
    if (st === 'p3') {
      cup.extra.p3Losers = losers;
      drawGroups(s, cup, potsFor(s, cup.entrants.direct, winners, null), mapOf(winners), rng);
      cup.stage = 'groups';
      koNews(s, cup, st, ties);
      drawNews(s, cup, 'groups');
      enterStage(s, cup, groupClubs(cup), 'groups');
      // perdedores da 3ª fase vão para a Sul-Americana
      losers.forEach(function (id) { s.cups.sul.progress[id] = 'groups'; if (id === s.clubId) userToSul(s); });
      return true;
    }
    if (st === 'p1') {
      pairRandom(s, cup, 'p2', cup.entrants.p2.concat(winners), rng);
    } else if (st === 'p2') {
      pairRandom(s, cup, 'p3', winners, rng);
    } else if (st === 'po') {
      pairCross(s, cup, 'r16', cup.extra.winners, winners, rng, null);
      // quem ganhou o grupo já estava nas oitavas: agora conhece o adversário
      if (cup.extra.winners.indexOf(s.clubId) >= 0) userEntered(s, cup, 'r16', true);
    } else {
      // chaveamento fixo: vencedores dos confrontos 0 e 1 se enfrentam, e assim por diante
      for (let i = 0; i + 1 < winners.length; i += 2) {
        const x = winners[i], y = winners[i + 1];
        const host = campaign(cup, x) >= campaign(cup, y) ? x : y;
        if (next === 'final') makeTie(s, cup, 'final', 0, host, host === x ? y : x);
        else makeTie(s, cup, next, i / 2, host === x ? y : x, host);
      }
    }
    cup.stage = next;
    koNews(s, cup, st, ties);
    enterStage(s, cup, st === 'p1' ? cup.entrants.p2.concat(winners) : winners, next);
    return true;
  }
  function mapOf(ids) { const m = {}; (ids || []).forEach(function (id) { m[id] = true; }); return m; }

  function afterDay(s) {
    if (!s.cups) return;
    let guard = 0;
    while (guard++ < 10 && cupsList(s).reduce(function (a, c) { return step(s, c) | a; }, 0)) { /* avança até estabilizar */ }
  }

  // ---------- Partidas ----------
  // Opções do motor para a partida de copa.
  function simOpts(s, f) {
    const cup = cupOf(s, f);
    if (!cup) return {};
    if (f.pensOnly) return { neutral: !!f.neutral, tie: { prevHome: 0, prevAway: 0 } }; // empate vai direto aos pênaltis
    // ida e volta (inclusive final de estadual): a ida nunca tem pênaltis; a volta decide pelo agregado
    if (f.leg === 1) return {};
    if (f.leg === 2) {
      const f1 = cup.fixtures.find(function (x) { return x.id === f.tie + '-1'; });
      return f1 && f1.played ? { tie: { prevHome: f1.ag, prevAway: f1.hg } } : {};
    }
    if (f.stage === 'final' || f.single) return { neutral: !!f.neutral || f.stage === 'final', extraTime: true };
    return {};
  }

  // Depois do resultado de uma partida de copa (prêmio por vitória na fase de grupos).
  function afterResult(s, f, res) {
    const cup = cupOf(s, f);
    if (!cup) return;
    if (res.pens) f.pens = { home: res.pens.home, away: res.pens.away };
    if (res.aet) f.aet = true;
    if (f.stage === 'groups' && (f.home === s.clubId || f.away === s.clubId)) {
      const mine = f.home === s.clubId;
      if ((mine ? f.hg > f.ag : f.ag > f.hg)) s.budget += K.COMPS[cup.id].prize.groupWin || 0;
    }
  }

  // Contexto de exibição de uma partida (competição, fase, perna, agregado).
  function describe(s, f) {
    if (!f || f.comp === 'brasileirao' || !f.comp) {
      return { comp: 'brasileirao', name: 'Brasileirão Série A', short: 'Brasileirão', tag: 'BRA', color: null,
        stage: f ? f.round + 'ª rodada' : '', detail: f ? f.round + 'ª rodada' : '', stadium: f ? s.clubs[f.home].stadium : '' };
    }
    const cup = cupOf(s, f), meta = K.COMPS[f.comp];
    if (PLUGINS[f.comp] && PLUGINS[f.comp].describe) return PLUGINS[f.comp].describe(s, f, cup, meta);
    let detail = K.STAGE_NAMES[f.stage], leg = '';
    if (f.stage === 'groups') detail = 'Fase de grupos · Grupo ' + GROUP_NAMES[f.group] + ' · ' + f.md + 'ª rodada';
    else if (f.stage === 'final') { detail = 'Final · jogo único'; leg = 'Jogo único'; }
    else { leg = f.leg === 1 ? 'Ida' : 'Volta'; detail = K.STAGE_NAMES[f.stage] + ' · ' + (f.leg === 1 ? 'jogo de ida' : 'jogo de volta'); }
    let first = null;
    if (f.leg === 2) first = cup.fixtures.find(function (x) { return x.id === f.tie + '-1'; });
    return { comp: f.comp, name: meta.name, short: meta.short, tag: meta.tag, color: meta.color, stage: K.STAGE_NAMES[f.stage], detail: detail,
      leg: leg, group: f.stage === 'groups' ? GROUP_NAMES[f.group] : null, first: first,
      stadium: f.neutral ? f.venue : s.clubs[f.home].stadium };
  }

  function tagOf(cup) { const m = K.COMPS[cup.id]; return cup.id === 'lib' ? 'LIBERTADORES' : cup.id === 'sul' ? 'SUL-AMERICANA' : m.news || m.short.toUpperCase(); }
  // "na fase de grupos", "nas quartas de final"
  function naFase(stage) { const n = K.STAGE_NAMES[stage].toLowerCase(); return (/^(oitavas|quartas)/.test(n) ? 'nas ' : 'na ') + n; }

  // ---------- Notícias, prêmios e telas ----------
  function compName(cup) { return K.COMPS[cup.id].short; }
  function names(s, ids) { return ids.map(function (id) { return s.clubs[id].name; }); }
  function listText(arr) { return arr.length <= 1 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1]; }
  function brazilians(s, ids) { return ids.filter(function (id) { return s.clubs[id] && !s.clubs[id].foreign; }); }

  function pending(s, ev) {
    if (!EV()) return;
    const E = EV().ensure(s);
    ev.uid = ++E.seq;
    E.pending.push(ev);
  }

  function prizeKey(cup, stage) { return (stage === 'p1' || stage === 'p2' || stage === 'p3') ? 'pre' : stage; }

  function userEntered(s, cup, stage, noPay) {
    const P = K.COMPS[cup.id].prize;
    const prize = noPay ? 0 : P[prizeKey(cup, stage)] || 0;
    if (prize) s.budget += prize;
    const me = s.clubs[s.clubId];
    const tag = tagOf(cup);
    const reached = goalReached(s, cup.id, stage) && !s.cupGoal.done;
    if (reached) { s.cupGoal.done = true; if (EV()) EV().conf(s, 6); }
    const tie = tieFor(cup, stage, s.clubId);
    const extras = (prize ? ['Premiação: +' + U.fmtMoney(prize) + ' no orçamento'] : [])
      .concat(reached ? ['Objetivo da diretoria cumprido: ' + s.cupGoal.label.toLowerCase() + ' (confiança +6)'] : []);
    if (stage === 'groups') {
      C().addNews(s, tag, me.name + ' está na fase de grupos da ' + compName(cup), prize ? 'Premiação de ' + U.fmtMoney(prize) + ' entra no orçamento.' : '');
      const cameFromPre = cup.id === 'lib' && cup.entrants.direct.indexOf(s.clubId) < 0;
      if (cameFromPre) {
        pending(s, { type: 'copa_fase', tone: 'positivo', eyebrow: K.COMPS[cup.id].name.toUpperCase(), comp: cup.id,
          title: 'Classificado para a fase de grupos!', body: me.name + ' passa pela pré-Libertadores e entra no sorteio dos grupos.', details: extras });
      }
      return;
    }
    if (!tie) return;
    const opp = tie.a === s.clubId ? tie.b : tie.a, oc = s.clubs[opp];
    const fx = tie.legs.map(function (id) { return cup.fixtures.find(function (f) { return f.id === id; }); });
    const when = stage === 'final' ? 'Final única em ' + fx[0].venue + ', ' + U.fmtDateLong(fx[0].date).toLowerCase() + '.' :
      'Ida ' + (fx[0].home === s.clubId ? 'em casa' : 'fora') + ' (' + U.fmtDateShort(fx[0].date) + ') e volta ' + (fx[1].home === s.clubId ? 'em casa' : 'fora') +
      ' (' + U.fmtDateShort(fx[1].date) + ').';
    const advance = STAGE_RANK[stage] >= STAGE_RANK.qf;
    C().addNews(s, tag, K.STAGE_NAMES[stage] + ': ' + me.name + ' x ' + oc.name, when + (prize ? ' Premiação: ' + U.fmtMoney(prize) + '.' : ''));
    pending(s, { type: 'copa_fase', tone: advance ? 'positivo' : 'info', eyebrow: K.COMPS[cup.id].name.toUpperCase() + ' · ' + K.STAGE_NAMES[stage].toUpperCase(), comp: cup.id,
      title: stage === 'final' ? 'Estamos na final!' : (advance ? 'Classificado! ' : '') + K.STAGE_NAMES[stage] + ' contra o ' + oc.name,
      body: when + (stage === 'final' ? '' : ' Empate no agregado vai direto para os pênaltis.') + (cup.id === 'cdb' && stage === 'f5' ? ' É a estreia na Copa do Brasil.' : ''), crests: [s.clubId, opp],
      details: ['Adversário: ' + oc.name + ' (' + (oc.foreign ? K.COUNTRIES[oc.country].name : oc.lower ? oc.division : 'Brasil') + ') · força ' + oc.strength].concat(extras) });
  }
  function goalReached(s, comp, stage) {
    const g = s.cupGoal;
    return !!(g && g.comp === comp && STAGE_RANK[stage] >= STAGE_RANK[g.target]);
  }

  function userEliminated(s, cup, stage) {
    const me = s.clubs[s.clubId];
    const g = s.cupGoal;
    const missed = g && g.comp === cup.id && !g.done;
    if (missed && EV()) EV().conf(s, -8);
    const toSul = cup.id === 'lib' && stage === 'p3';
    const thirdToSul = cup.id === 'lib' && stage === 'groups' && cup.extra.thirds && cup.extra.thirds.indexOf(s.clubId) >= 0;
    C().addNews(s, tagOf(cup), me.name + ' está fora da ' + compName(cup),
      'Eliminação ' + naFase(stage) + '.' + (toSul || thirdToSul ? ' O time segue na Sul-Americana.' : ''));
    pending(s, { type: 'copa_eliminado', tone: toSul || thirdToSul ? 'info' : 'desafio', eyebrow: K.COMPS[cup.id].name.toUpperCase() + ' · ELIMINADO', comp: cup.id,
      title: toSul || thirdToSul ? 'Fim do sonho da Libertadores' : 'Fim da jornada continental',
      body: me.name + ' foi eliminado ' + naFase(stage) + '. ' + (toSul || thirdToSul ? 'O consolo é seguir na Sul-Americana.' : 'A temporada continua no Brasileirão.'),
      details: g && g.comp === cup.id ? [missed ? 'A diretoria esperava: ' + g.label.toLowerCase() + ' (confiança -8)' : 'O objetivo da diretoria já tinha sido cumprido: ' + g.label.toLowerCase()] : [] });
    if (toSul || thirdToSul) userToSul(s);
    if (stage === 'groups' && AT.press) AT.press.groupExit(s, cup.id, K.COMPS[cup.id].short, me.name + ' cai na fase de grupos da ' + K.COMPS[cup.id].short + '.' +
      (thirdToSul ? ' O consolo é a Sul-Americana.' : ''));
  }
  function userToSul(s) {
    if (s.cupGoal && s.cupGoal.comp === 'lib') {
      s.cupGoal = { comp: 'sul', target: 'qf', label: GOAL_LABEL.qf, start: 'groups', from: 'lib' };
    }
  }

  function crown(s, cup, tie) {
    const champ = s.clubs[tie.winner], vice = s.clubs[tie.loser];
    const key = cup.id === 'lib' ? 'continental' : cup.id === 'sul' ? 'sula' : 'copa';
    const prize = { lib: 'O campeão garante vaga direta na próxima Libertadores.', sul: 'O título vale vaga na fase de grupos da Libertadores.',
      cdb: 'O campeão vai direto à fase de grupos da Libertadores; o vice, à pré.' }[cup.id];
    champ.trophies[key] = (champ.trophies[key] || 0) + 1;
    const wA = tie.winner === tie.a;
    const score = (wA ? tie.aggA : tie.aggB) + ' a ' + (wA ? tie.aggB : tie.aggA) + (tie.pens ? ' (' + Math.max(tie.pens.a, tie.pens.b) + ' a ' + Math.min(tie.pens.a, tie.pens.b) + ' nos pênaltis)' : tie.aet ? ' na prorrogação' : '');
    const mine = tie.winner === s.clubId && AT.press;
    C().addNews(s, 'TÍTULO', champ.name + (mine && AT.press.coachName(s) ? ' de ' + AT.press.coachName(s) : '') + ' é campeão da ' + K.COMPS[cup.id].short + ' ' + cup.year,
      'Final contra o ' + vice.name + ': ' + score + '. ' + prize + (mine ? AT.press.titleQuote(s, cup.id) : ''));
    const P = K.COMPS[cup.id].prize;
    if (tie.winner === s.clubId) {
      s.budget += P.champion;
      s.titles.push({ year: cup.year, comp: K.COMPS[cup.id].short, clubId: s.clubId });
      if (EV()) EV().conf(s, cup.id === 'lib' ? 15 : 10);
      pending(s, { type: 'copa_campeao', tone: 'trofeu', eyebrow: K.COMPS[cup.id].name.toUpperCase() + ' ' + cup.year, comp: cup.id, trophy: true,
        title: cup.id === 'lib' ? 'GLÓRIA ETERNA!' : cup.id === 'sul' ? 'CAMPEÃO DA SUL-AMERICANA!' : 'CAMPEÃO DA COPA DO BRASIL!',
        body: champ.name + ' vence o ' + vice.name + ' na final (' + score + ') e conquista a ' + K.COMPS[cup.id].short + '.',
        details: ['Premiação: +' + U.fmtMoney(P.champion) + ' no orçamento', 'Confiança da diretoria +' + (cup.id === 'lib' ? 15 : 10),
          cup.id === 'lib' ? 'Vaga garantida na Libertadores ' + (cup.year + 1) : 'Vaga na fase de grupos da Libertadores ' + (cup.year + 1),
          'Troféu adicionado à sala de troféus'] });
    } else if (tie.loser === s.clubId) {
      s.budget += P.runnerUp;
      if (EV()) EV().conf(s, s.cupGoal && s.cupGoal.done ? 2 : 0);
      pending(s, { type: 'copa_vice', tone: 'info', eyebrow: K.COMPS[cup.id].name.toUpperCase() + ' · FINAL', comp: cup.id,
        title: 'Vice-campeão', body: 'O ' + champ.name + ' venceu a final (' + score + '). A campanha até a decisão ficou marcada.',
        details: ['Premiação de vice: +' + U.fmtMoney(P.runnerUp) + ' no orçamento'].concat(cup.id === 'cdb' ? ['Vaga na pré-Libertadores ' + (cup.year + 1)] : []) });
    }
  }

  function drawNews(s, cup, stage) {
    const tag = tagOf(cup);
    if (stage === 'p1') {
      C().addNews(s, tag, 'Começa a pré-Libertadores ' + cup.year, 'A 1ª fase reúne ' + cup.entrants.p1.length + ' clubes. ' +
        listText(names(s, brazilians(s, cup.entrants.p2))) + ' entram na 2ª fase.');
      return;
    }
    if (stage === 'groups') {
      const gi = cup.groups.findIndex(function (g) { return g.clubs.indexOf(s.clubId) >= 0; });
      const br = brazilians(s, Object.keys(cup.progress).filter(function (id) { return cup.progress[id] === 'groups'; }));
      C().addNews(s, tag, 'Sorteados os grupos da ' + compName(cup), br.length + ' brasileiros na fase de grupos: ' + listText(names(s, br)) + '.');
      if (gi >= 0) {
        const g = cup.groups[gi];
        const opp = g.clubs.filter(function (id) { return id !== s.clubId; });
        const first = cup.fixtures.filter(function (f) { return f.stage === 'groups' && (f.home === s.clubId || f.away === s.clubId); })
          .sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0];
        pending(s, { type: 'copa_sorteio', tone: 'info', eyebrow: 'SORTEIO · ' + K.COMPS[cup.id].name.toUpperCase(), comp: cup.id,
          title: 'Grupo ' + g.name + ': ' + listText(names(s, opp)), crests: g.clubs,
          body: 'Os dois primeiros avançam às oitavas.' + (cup.id === 'lib' ? ' O terceiro vai para os playoffs da Sul-Americana.' : ' O primeiro vai direto às oitavas; o segundo joga os playoffs.'),
          details: opp.map(function (id) { const c = s.clubs[id]; return (c.foreign ? K.COUNTRIES[c.country].flag + ' ' : '🇧🇷 ') + c.name + ' · força ' + c.strength; })
            .concat(first ? ['Estreia: ' + U.fmtDateShort(first.date) + ' contra o ' + s.clubs[first.home === s.clubId ? first.away : first.home].name + (first.home === s.clubId ? ' (em casa)' : ' (fora)')] : [])
            .concat(s.cupGoal && s.cupGoal.comp === cup.id ? ['Meta da diretoria: ' + s.cupGoal.label.toLowerCase()] : []) });
      }
    }
  }

  function tieFor(cup, stage, id) { return (cup.ties[stage] || []).find(function (t) { return t.a === id || t.b === id; }) || null; }

  function koNews(s, cup, stage, ties) {
    const tag = tagOf(cup);
    const br = ties.filter(function (t) { return !s.clubs[t.a].foreign || !s.clubs[t.b].foreign; });
    if (br.length) {
      const up = brazilians(s, ties.map(function (t) { return t.winner; })).filter(function (id) { return id !== s.clubId; });
      const down = brazilians(s, ties.map(function (t) { return t.loser; })).filter(function (id) { return id !== s.clubId; });
      if (up.length || down.length) {
        C().addNews(s, tag, 'Brasileiros na ' + K.STAGE_NAMES[stage].toLowerCase(),
          (up.length ? listText(names(s, up)) + (up.length > 1 ? ' avançam' : ' avança') + '. ' : '') +
          (down.length ? listText(names(s, down)) + (down.length > 1 ? ' caem' : ' cai') + '.' : ''));
      }
    }
  }

  function groupsNews(s, cup, advanced, thirds) {
    const tag = tagOf(cup);
    const br = brazilians(s, advanced);
    C().addNews(s, tag, 'Definidos os classificados da fase de grupos da ' + compName(cup),
      br.length + ' brasileiros seguem vivos' + (br.length ? ': ' + listText(names(s, br)) : '') + '.' +
      (thirds.length ? ' Os terceiros colocados vão aos playoffs da Sul-Americana.' : ''));
  }

  // Aviso de início de temporada continental (2 de janeiro).
  function daily(s) {
    if (!s.cups || s.cups.year !== s.year) return;
    Object.keys(PLUGINS).forEach(function (k) { if (PLUGINS[k].daily) PLUGINS[k].daily(s); });
    const d = s.date;
    if (U.isoMonth(d) === 1 && U.isoDay(d) === 2) {
      const g = s.cupGoal;
      if (!g) return;
      const cup = s.cups[g.comp];
      const me = s.clubs[s.clubId];
      const where = g.start === 'p1' || g.start === 'p2' ? 'na pré-Libertadores (' + (g.start === 'p1' ? '1ª' : '2ª') + ' fase)' : 'na fase de grupos';
      pending(s, { type: 'copa_temporada', tone: 'info', eyebrow: 'TEMPORADA CONTINENTAL ' + s.year, comp: g.comp,
        title: me.name + ' na ' + K.COMPS[g.comp].short + ' ' + s.year,
        body: 'Pela campanha de ' + (s.prevYear || s.year - 1) + ', o clube começa ' + (g.comp === 'lib' ? where : 'na fase de grupos da Sul-Americana') +
          '. Jogos no meio da semana: atenção ao desgaste do elenco.',
        details: ['Meta da diretoria: ' + g.label.toLowerCase(), g.comp === 'lib' && (g.start === 'p1' || g.start === 'p2') ? 'Adversário da pré definido após a 1ª fase (fevereiro)' : 'Sorteio dos grupos em março',
          'Premiação por fase entra direto no orçamento'] });
      void cup;
    }
  }

  // ---------- Fim de temporada ----------
  function summaryFor(s, cup, id) {
    const p = cup.progress[id];
    if (!p) return null;
    if (p === 'champion') return 'Campeão';
    if (cup.runnerUp === id) return 'Vice';
    return K.STAGE_NAMES[p];
  }
  function seasonEnd(s, table) {
    if (!s.cups) return {};
    const out = { lib: summaryFor(s, s.cups.lib, s.clubId), sul: summaryFor(s, s.cups.sul, s.clubId), cdb: s.cups.cdb ? summaryFor(s, s.cups.cdb, s.clubId) : null };
    const hist = { year: s.cups.year,
      lib: { champion: s.cups.lib.champion, runnerUp: s.cups.lib.runnerUp }, sul: { champion: s.cups.sul.champion, runnerUp: s.cups.sul.runnerUp },
      cdb: s.cups.cdb ? { champion: s.cups.cdb.champion, runnerUp: s.cups.cdb.runnerUp } : null };
    Object.keys(PLUGINS).forEach(function (k) {
      const cup = s.cups[k];
      if (!cup) return;
      hist[k] = PLUGINS[k].summary ? PLUGINS[k].summary(s, cup) : { champion: cup.champion, runnerUp: cup.runnerUp };
      if (cup.progress[s.clubId]) out[k] = summaryFor(s, cup, s.clubId);
    });
    s.cupHistory = (s.cupHistory || []).concat([hist]);
    if (s.cupHistory.length > 30) s.cupHistory = s.cupHistory.slice(-30);
    const champs = champsOf(s);
    startSeason(s, s.year + 1, table, champs);
    return out;
  }

  // ---------- Consultas para a interface ----------
  function userFixtures(s) {
    return allFixtures(s).filter(function (f) { return f.home === s.clubId || f.away === s.clubId; });
  }
  function stagesOf(comp) { return comp === 'lib' ? ['p1', 'p2', 'p3', 'groups', 'r16', 'qf', 'sf', 'final'] : comp === 'cdb' ? ['f5', 'r16', 'qf', 'sf', 'final'] : ['groups', 'po', 'r16', 'qf', 'sf', 'final']; }
  // O clube do usuário ainda está vivo na Copa do Brasil?
  function inCdb(s) { const c = s.cups && s.cups.cdb; return !!(c && c.progress[s.clubId] && !c.out[s.clubId] && c.stage !== 'done'); }
  function objective(s) {
    const g = s.cupGoal;
    if (!g || !s.cups) return null;
    const cup = s.cups[g.comp];
    const prog = cup.progress[s.clubId];
    if (!prog) return null;
    const reached = prog && STAGE_RANK[prog] >= STAGE_RANK[g.target];
    const out = cup.out[s.clubId] && !reached;
    const startR = STAGE_RANK[g.start] || 1, targetR = STAGE_RANK[g.target];
    const progress = reached ? 1 : Math.max(0, ((STAGE_RANK[prog] || startR) - startR) / Math.max(1, targetR - startR));
    return { title: g.label, priority: g.comp === 'lib' ? 'Alta' : 'Média', context: K.COMPS[g.comp].short,
      detail: K.COMPS[g.comp].short + ' · ' + (cup.out[s.clubId] ? 'eliminado ' + naFase(cup.out[s.clubId]) :
        prog === 'champion' ? 'campeão' : 'fase atual: ' + K.STAGE_NAMES[prog].toLowerCase()),
      progress: progress, status: reached ? 'Concluído' : out ? 'Não alcançado' : 'Em andamento' };
  }

  // ---------- Migração de saves antigos ----------
  // v4: Copa do Brasil e clubes das Séries B/C. A copa começa na próxima temporada (a tabela da atual já foi gerada).
  function migrateCdb(st) {
    setupForeign(st);
    if (st.cups && st.cups.cdb === undefined) st.cups.cdb = null;
  }
  function migrate(st) {
    if (st.cups !== undefined) return;
    Object.keys(st.players).forEach(function (k) { if (st.players[k].cond == null) st.players[k].cond = 100; });
    setupForeign(st);
    Object.keys(AT.continental.BR_TITLES).forEach(function (id) {
      const c = st.clubs[id];
      if (!c) return;
      const t = AT.continental.BR_TITLES[id];
      c.trophies.continental = Math.max(c.trophies.continental || 0, t[0]);
      c.trophies.sula = Math.max(c.trophies.sula || 0, t[1]);
    });
    // a temporada em curso fica sem copas se já passou de janeiro; as vagas valem a partir da próxima
    const table = Object.keys(st.prevPositions || {}).sort(function (a, b) { return st.prevPositions[a] - st.prevPositions[b]; });
    if (st.date < U.makeIso(st.year, 2, 1) && table.length) startSeason(st, st.year, table, null);
    else st.cups = null;
  }

  AT.cups = {
    STAGE_RANK, GROUP_NAMES, setupForeign, ensureSquad, generateForeignPlayer, qualify, startSeason, allFixtures, fixtureById, cupOf,
    simOpts, afterResult, afterDay, daily, goalFor, migrateCdb, inCdb, cupsList, COMP_IDS, describe, groupTable, seasonEnd, userFixtures, userComp, objective, stagesOf, campaign,
    resolveTie, tieFor, migrate, countryOf, foreignIds, migrateReal, buildRealSquad,
    // usados pelos módulos de competições extras
    PLUGINS, register, newCup, addFixture, stageDone, stageFixtures, enterStage, eliminate, pending, listText, names,
    rankScore, newsTag, isReal, pruneForeign, NEXT
  };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
