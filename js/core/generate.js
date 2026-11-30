/* Geração do mundo: clubes e elencos fictícios. Sem DOM. */
(function (AT) {
  'use strict';
  const D = AT.data, U = AT.util;

  // Mesma escala usada para estimar o overall dos jogadores reais a partir do valor de mercado.
  function ageFactor(age) {
    if (age <= 19) return 3.0; if (age <= 21) return 2.2; if (age <= 23) return 1.5; if (age <= 28) return 1.0;
    if (age <= 30) return 1 / 1.3; if (age <= 32) return 1 / 1.8; if (age <= 34) return 1 / 2.5; return 1 / 3.2;
  }
  function roundValue(v) {
    // abaixo de 1 mi arredonda de 10 em 10 mil, para pequenas valorizações não se perderem
    if (v < 1e6) return Math.max(5e4, Math.round(v / 1e4) * 1e4);
    return Math.round(v / 1e5) * 1e5;
  }
  // valor após variação de overall: escala o valor atual e, quando o jogador evolui,
  // puxa parte da distância até o valor "justo" pela fórmula (jovem barato que cresce se valoriza)
  function revalue(p, delta) {
    let v = p.value * Math.pow(2, delta / 3.3);
    if (delta > 0) {
      const fair = playerValue(p.ovr, p.age, p.pos);
      if (fair > v) v += (fair - v) * Math.min(0.4, 0.08 * delta);
    }
    return roundValue(v);
  }
  function playerValue(ovr, age, pos) {
    let v = 0.5e6 * Math.pow(2, (ovr - 64) / 3.3) * ageFactor(age);
    if (pos === 'GOL') v /= 1.6;
    return roundValue(v);
  }

  function emptySeasonStats() {
    return { j: 0, tit: 0, min: 0, g: 0, a: 0, ca: 0, cv: 0, cs: 0, ratingSum: 0, sv: 0, gs: 0 };
  }

  function makeName(rng, used) {
    for (let tries = 0; tries < 50; tries++) {
      let nat = D.BRA, full, short;
      if (rng.chance(0.13)) {
        nat = rng.pick(D.FOREIGN);
        const f = rng.pick(nat.first), l = rng.pick(nat.last);
        full = f + ' ' + l; short = f[0] + '. ' + l;
      } else if (rng.chance(0.18)) {
        full = short = rng.pick(D.NICKNAMES);
      } else {
        const f = rng.pick(D.FIRST_NAMES), l = rng.pick(D.LAST_NAMES);
        full = f + ' ' + l; short = f[0] + '. ' + l;
      }
      if (!used.has(short) || tries === 49) {
        used.add(short);
        return { full: full, short: short, nat: nat.nat, flag: nat.flag };
      }
    }
  }

  function pickAge(rng) {
    const a = Math.round(rng.normal(26, 4.2));
    return U.clamp(a, 17, 36);
  }

  function generatePlayer(world, rng, clubId, pos, ovr) {
    const age = pickAge(rng);
    // jovens um pouco abaixo, veteranos mantêm
    let o = ovr + (age <= 20 ? -3 : 0);
    o = Math.round(U.clamp(o, 52, 90));
    const nm = makeName(rng, world.usedNames);
    const alt = [];
    if (pos !== 'GOL' && rng.chance(0.55)) alt.push(rng.pick(D.NEIGHBORS[pos]));
    if ((pos === 'LD' || pos === 'LE') && rng.chance(0.4) && alt.indexOf(pos === 'LD' ? 'LE' : 'LD') < 0) alt.push(pos === 'LD' ? 'LE' : 'LD');
    const p = {
      id: 'p' + (world.nextPlayerId++),
      name: nm.full, short: nm.short, nat: nm.nat, flag: nm.flag,
      age: age, pos: pos, alt: alt, ovr: o, ovrStart: o, value: playerValue(o, age, pos),
      clubId: clubId, status: 'ativo', form: 'regular', recent: [], cond: 100,
      season: emptySeasonStats(), career: emptySeasonStats()
    };
    world.players[p.id] = p;
    return p;
  }

  function generateSquad(world, rng, club) {
    const squad = [];
    D.SQUAD_TEMPLATE.forEach(function (entry) {
      const pos = entry[0], n = entry[1];
      for (let i = 0; i < n; i++) {
        // primeiro de cada posição (titular provável) acima da média do clube
        const bump = i === 0 ? 2.5 : (i === 1 && (pos === 'ZAG' || pos === 'ATA' || pos === 'VOL' || pos === 'MEI') ? 1 : -3.5);
        const ovr = club.strength + bump + rng.normal(0, 2.5);
        squad.push(generatePlayer(world, rng, club.id, pos, ovr).id);
      }
    });
    return squad;
  }

  // Elenco real (pacote de dados), quando existir para o clube.
  function realSquad(world, club) {
    const rows = AT.realData && AT.realData.clubs[club.id];
    if (!rows) return null;
    return rows.map(function (r) {
      const p = {
        id: 'p' + (world.nextPlayerId++), name: r[0], short: r[1], pos: r[2], alt: r[3].slice(), age: r[4],
        value: r[5], ovr: r[6], ovrStart: r[6], nat: r[7], flag: r[8], real: true,
        clubId: club.id, status: 'ativo', form: 'regular', recent: [], cond: 100,
        season: emptySeasonStats(), career: emptySeasonStats()
      };
      world.players[p.id] = p;
      world.usedNames.add(p.short);
      return p.id;
    });
  }

  // Força de referência do clube: média dos 16 melhores overalls do elenco real.
  function realStrength(clubId) {
    const rows = AT.realData && AT.realData.clubs[clubId];
    if (!rows) return null;
    const top = rows.map(function (r) { return r[6]; }).sort(function (a, b) { return b - a; }).slice(0, 16);
    return Math.round(top.reduce(function (a, b) { return a + b; }, 0) / top.length);
  }
  if (AT.realData) D.CLUBS.forEach(function (c) { const s = realStrength(c.id); if (s) c.strength = s; });

  // Cria o "mundo" inicial de uma carreira.
  function createWorld(seed) {
    const rng = U.createRng('world:' + seed);
    const world = { players: {}, clubs: {}, nextPlayerId: 1, usedNames: new Set() };
    D.CLUBS.forEach(function (base) {
      const club = U.deepClone(base);
      const bt = AT.continental && AT.continental.BR_TITLES[club.id];
      if (bt) { club.trophies.continental = Math.max(club.trophies.continental || 0, bt[0]); club.trophies.sula = bt[1]; }
      club.squad = realSquad(world, club) || generateSquad(world, rng, club);
      // IA escolhe uma formação e um estilo compatíveis
      club.formation = rng.pick(D.FORMATION_ORDER);
      club.tactic = rng.pick(D.FORMATION_STYLES[club.formation]);
      world.clubs[club.id] = club;
    });
    delete world.usedNames;
    return world;
  }

  AT.gen = { playerValue, ageFactor, roundValue, revalue, emptySeasonStats, generatePlayer, createWorld, makeName };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
