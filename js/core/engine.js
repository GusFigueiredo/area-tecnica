/* Motor de partida. Gera a partida inteira como uma lista de eventos com semente.
   A simulação rápida mostra o resultado; a completa reproduz a mesma lista. Sem DOM. */
(function (AT) {
  'use strict';
  const D = AT.data, U = AT.util;

  const FORM_BONUS = { otima: 1.5, regular: 0, ma: -1.5 };

  function effective(player, role) {
    return player.ovr * D.compatibility(player, role) + (FORM_BONUS[player.form] || 0);
  }

  // Penalidade de escolha para quem está cansado (não altera o overall, só a decisão de escalar).
  function tiredPenalty(p) { const c = p.cond == null ? 100 : p.cond; return c < 80 ? (80 - c) * 0.45 : 0; }

  // Melhor XI para uma formação (atribuição gulosa pelos melhores pares jogador × função).
  // opts.rest: poupa quem está com condição física baixa (usado pelo computador e pelo "Escalar automaticamente").
  function autoLineup(formation, players, prefer, opts) {
    const slots = D.FORMATIONS[formation];
    const rest = opts && opts.rest;
    const pairs = [];
    slots.forEach(function (s, si) {
      players.forEach(function (p) {
        pairs.push({ si: si, p: p, score: effective(p, s.role) + (prefer && prefer[p.id] ? 3 : 0) - (rest ? tiredPenalty(p) : 0) });
      });
    });
    pairs.sort(function (a, b) { return b.score - a.score; });
    const result = new Array(slots.length).fill(null);
    const used = {};
    pairs.forEach(function (pr) {
      if (result[pr.si] === null && !used[pr.p.id]) { result[pr.si] = pr.p.id; used[pr.p.id] = true; }
    });
    return result;
  }

  // Monta a ficha do time para o motor a partir dos IDs escalados.
  function buildSheet(club, playersById, formation, tactic, slotIds) {
    const slots = D.FORMATIONS[formation];
    const lineup = [];
    slots.forEach(function (s, i) {
      const p = slotIds[i] && playersById[slotIds[i]];
      if (p) lineup.push({ id: p.id, short: p.short, role: s.role, ovr: p.ovr, eff: effective(p, s.role), cond: p.cond == null ? 100 : p.cond });
    });
    return { clubId: club.id, name: club.name, formation: formation, tactic: tactic, lineup: lineup };
  }

  function wavg(lineup, weights) {
    let s = 0, w = 0;
    lineup.forEach(function (p) { const k = weights[p.role] || 0; s += p.eff * k; w += k; });
    return w > 0 ? s / w : 50;
  }

  function teamRatings(sheet) {
    const L = sheet.lineup;
    // time incompleto é punido
    const missing = Math.max(0, 11 - L.length);
    const r = {
      att: wavg(L, { ATA: 1.2, PE: 1, PD: 1, MEI: 0.8, VOL: 0.2 }),
      mid: wavg(L, { MEI: 1, VOL: 1, PE: 0.3, PD: 0.3 }),
      def: wavg(L, { ZAG: 1, LD: 0.8, LE: 0.8, VOL: 0.6 }),
      gk: wavg(L, { GOL: 1 })
    };
    if (!L.some(function (p) { return p.role === 'GOL'; })) r.gk = 35;
    ['att', 'mid', 'def'].forEach(function (k) { r[k] -= missing * 4; });
    return r;
  }

  const SHOOT_W = { ATA: 5, PE: 3.2, PD: 3.2, MEI: 2.2, VOL: 0.9, LD: 0.6, LE: 0.6, ZAG: 0.6, GOL: 0 };
  const ASSIST_W = { MEI: 3, PE: 3, PD: 3, LD: 1.6, LE: 1.6, ATA: 1.4, VOL: 1.1, ZAG: 0.4, GOL: 0.05 };
  const FOUL_W = { VOL: 3, ZAG: 2.5, LD: 2, LE: 2, MEI: 1.5, PE: 1.2, PD: 1.2, ATA: 1.2, GOL: 0.1 };
  const OFFSIDE_W = { ATA: 5, PE: 2, PD: 2, MEI: 0.5 };

  function tacticShootBoost(tactic, role) {
    if (tactic === 'pontas' && (role === 'PE' || role === 'PD')) return 1.3;
    if (tactic === 'meio' && role === 'MEI') return 1.3;
    if (tactic === 'bola_longa' && role === 'ATA') return 1.2;
    return 1;
  }
  function tacticAssistBoost(tactic, role) {
    if (tactic === 'pontas' && (role === 'PE' || role === 'PD' || role === 'LD' || role === 'LE')) return 1.3;
    if (tactic === 'meio' && role === 'MEI') return 1.3;
    return 1;
  }

  // Fôlego do time: média da condição física dos titulares. Abaixo de ~82, o time cai de rendimento no 2º tempo
  // (finaliza menos e cede mais chances). O overall dos jogadores não muda.
  function fatigueOf(sheet) {
    const L = sheet.lineup;
    if (!L.length) return 0;
    const avg = L.reduce(function (a, p) { return a + (p.cond == null ? 100 : p.cond); }, 0) / L.length;
    return U.clamp((85 - avg) / 30, 0, 1);
  }

  /**
   * Simula uma partida.
   * @param {object} opts { home: sheet, away: sheet, seed: string,
   *   neutral?: campo neutro, tie?: { prevHome, prevAway } gols do jogo de ida (mata-mata: pênaltis se o agregado empatar),
   *   extraTime?: jogo único que precisa de vencedor (prorrogação e pênaltis) }
   * @returns {object} resultado completo com eventos, estatísticas e notas
   */
  function simulate(opts) {
    const rng = U.createRng(opts.seed);
    const sides = { home: opts.home, away: opts.away };
    const R = { home: teamRatings(opts.home), away: teamRatings(opts.away) };
    const M = { home: D.TACTICS[opts.home.tactic].mods, away: D.TACTICS[opts.away.tactic].mods };
    const fav = {
      home: D.FORMATION_STYLES[opts.home.formation].indexOf(opts.home.tactic) >= 0,
      away: D.FORMATION_STYLES[opts.away.formation].indexOf(opts.away.tactic) >= 0
    };

    function lambda(s, o, homeFactor) {
      const defMix = 0.7 * R[o].def + 0.3 * R[o].gk;
      let lam = 1.12 * Math.exp(0.045 * (R[s].att - defMix) + 0.02 * (R[s].mid - R[o].mid)) * homeFactor;
      lam *= (1 + M[s].att) * (1 - M[o].def);
      if (fav[s]) lam *= 1.04;
      if (fav[o]) lam *= 0.97;
      return U.clamp(lam, 0.25, 2.9);
    }
    const lam = opts.neutral ? { home: lambda('home', 'away', 1.0), away: lambda('away', 'home', 1.0) } :
      { home: lambda('home', 'away', 1.18), away: lambda('away', 'home', 0.88) };
    const FAT = { home: fatigueOf(opts.home), away: fatigueOf(opts.away) };
    function fatMul(s, o, t) {
      if (t.min < 46) return 1;
      const r = Math.min(1.3, (t.min - 45) / 45);
      return (1 - 0.35 * FAT[s] * r) * (1 + 0.25 * FAT[o] * r);
    }

    let poss = 50 + (R.home.mid - R.away.mid) * 1.5 + M.home.poss - M.away.poss + (opts.neutral ? 0 : 2) + rng.normal(0, 3);
    poss = Math.round(U.clamp(poss, 28, 72));

    const st = {};
    ['home', 'away'].forEach(function (s) {
      st[s] = { goals: 0, shots: 0, onTarget: 0, corners: 0, fouls: 0, yellow: 0, red: 0, offsides: 0, saves: 0, poss: s === 'home' ? poss : 100 - poss };
    });

    const shotsExp = {}, xgShot = {}, penRate = {};
    ['home', 'away'].forEach(function (s) {
      penRate[s] = 0.13 * (lam[s] / 1.25);
      const open = Math.max(0.15, lam[s] - penRate[s] * 0.78);
      shotsExp[s] = 12 * Math.sqrt(lam[s] / 1.25) * (1 + M[s].shots);
      xgShot[s] = U.clamp(open / shotsExp[s] * (1 + M[s].quality), 0.03, 0.45);
    });

    const events = [];
    const pstats = {}; // por jogador
    const sent = {}; // expulsos
    const yellows = {};
    const redMinute = {};
    function ps(id) { return pstats[id] || (pstats[id] = { g: 0, a: 0, shots: 0, saves: 0, ca: 0, cv: 0, fouls: 0 }); }
    function active(s) { return sides[s].lineup.filter(function (p) { return !sent[p.id]; }); }
    function other(s) { return s === 'home' ? 'away' : 'home'; }
    function pickW(s, W, boostFn, exclude) {
      const list = active(s).filter(function (p) { return !exclude || p.id !== exclude; });
      if (!list.length) return null;
      return rng.weighted(list, function (p) {
        const careful = (W === FOUL_W && yellows[p.id]) ? 0.5 : 1;
        return (W[p.role] != null ? W[p.role] : 0.1) * Math.pow(p.eff / 70, 2) * careful * (boostFn ? boostFn(sides[s].tactic, p.role) : 1);
      });
    }
    function gk(s) { return active(s).find(function (p) { return p.role === 'GOL'; }) || null; }
    function redFactor(s) { return active(s).length < sides[s].lineup.length ? 0.85 : 1; }
    function push(ev) { events.push(ev); return ev; }

    const extra1 = rng.int(1, 4), extra2 = rng.int(2, 6);
    const timeline = [];
    for (let m = 1; m <= 45 + extra1; m++) timeline.push({ half: 1, min: m });
    for (let m = 46; m <= 90 + extra2; m++) timeline.push({ half: 2, min: m });
    const N = timeline.length;

    function goal(s, t, scorer, assist, kind) {
      st[s].goals++; st[s].onTarget++; st[s].shots++;
      ps(scorer.id).g++; ps(scorer.id).shots++;
      if (assist) ps(assist.id).a++;
      push({ half: t.half, min: t.min, side: s, type: 'goal', kind: kind || 'open', player: scorer.id, playerName: scorer.short,
        assist: assist ? assist.id : null, assistName: assist ? assist.short : null,
        score: [st.home.goals, st.away.goals] });
    }

    function playMinute(t) {
      ['home', 'away'].forEach(function (s) {
        const o = other(s);
        const rf = redFactor(s), orf = redFactor(o);
        const boostVsTen = orf < 1 ? 1.12 : 1;
        // estado de jogo: quem goleia tira o pé
        const lead = st[s].goals - st[o].goals;
        const gameState = lead >= 3 ? 0.45 : lead === 2 ? 0.75 : 1;
        // Finalização
        if (rng.chance(shotsExp[s] / N * rf * boostVsTen * gameState * fatMul(s, o, t))) {
          const shooter = pickW(s, SHOOT_W, tacticShootBoost);
          if (shooter) {
            if (rng.chance(xgShot[s] * boostVsTen)) {
              const assist = rng.chance(0.75) ? pickW(s, ASSIST_W, tacticAssistBoost, shooter.id) : null;
              goal(s, t, shooter, assist, 'open');
            } else if (rng.chance(0.36)) {
              st[s].shots++; st[s].onTarget++; ps(shooter.id).shots++;
              const keeper = gk(o);
              if (keeper) { st[o].saves++; ps(keeper.id).saves++; }
              push({ half: t.half, min: t.min, side: s, type: 'save', player: shooter.id, playerName: shooter.short,
                keeper: keeper ? keeper.id : null, keeperName: keeper ? keeper.short : null });
              if (rng.chance(0.35)) {
                st[s].corners++; push({ half: t.half, min: t.min, side: s, type: 'corner', minor: true });
                // goleiro sobe para o último escanteio quando o time perde por um gol nos acréscimos (raro!)
                if (t.half === 2 && t.min >= 90 && st[s].goals === st[o].goals - 1 && gk(s) && rng.chance(0.05)) goal(s, t, gk(s), null, 'header');
              }
            } else {
              st[s].shots++; ps(shooter.id).shots++;
              push({ half: t.half, min: t.min, side: s, type: 'chance', player: shooter.id, playerName: shooter.short, minor: !rng.chance(0.35) });
            }
          }
        }
        // Pênalti
        if (rng.chance(penRate[s] / N * rf)) {
          const fouler = pickW(o, FOUL_W);
          push({ half: t.half, min: t.min, side: s, type: 'penalty', fouler: fouler ? fouler.id : null, foulerName: fouler ? fouler.short : null });
          st[o].fouls++;
          const taker = active(s).filter(function (p) { return p.role !== 'GOL'; })
            .sort(function (a, b) { return (b.role === 'ATA') - (a.role === 'ATA') || b.eff - a.eff; })[0];
          if (taker) {
            if (rng.chance(0.78)) goal(s, t, taker, null, 'penalty');
            else {
              st[s].shots++; st[s].onTarget++; ps(taker.id).shots++;
              const keeper = gk(o);
              if (keeper) { st[o].saves++; ps(keeper.id).saves++; }
              push({ half: t.half, min: t.min, side: s, type: 'penalty_miss', player: taker.id, playerName: taker.short,
                keeper: keeper ? keeper.id : null, keeperName: keeper ? keeper.short : null });
            }
          }
        }
        // Escanteio espontâneo
        if (rng.chance(3.2 / N * rf)) { st[s].corners++; push({ half: t.half, min: t.min, side: s, type: 'corner', minor: true }); }
        // Impedimento
        if (rng.chance(2 / N)) {
          const p = pickW(s, OFFSIDE_W);
          if (p) { st[s].offsides++; push({ half: t.half, min: t.min, side: s, type: 'offside', player: p.id, playerName: p.short, minor: true }); }
        }
        // Falta (cometida pelo time s)
        if (rng.chance(13 / N * (1 + M[s].fouls))) {
          const p = pickW(s, FOUL_W);
          if (p) {
            st[s].fouls++; ps(p.id).fouls++;
            if (rng.chance(0.003)) {
              sent[p.id] = true; redMinute[p.id] = t.min; st[s].red++; ps(p.id).cv++;
              push({ half: t.half, min: t.min, side: s, type: 'red', player: p.id, playerName: p.short });
            } else if (rng.chance(yellows[p.id] ? 0.08 : 0.17)) {
              yellows[p.id] = (yellows[p.id] || 0) + 1;
              st[s].yellow++; ps(p.id).ca++;
              if (yellows[p.id] >= 2) {
                sent[p.id] = true; redMinute[p.id] = t.min; st[s].red++; ps(p.id).cv++;
                push({ half: t.half, min: t.min, side: s, type: 'red', second: true, player: p.id, playerName: p.short });
              } else {
                push({ half: t.half, min: t.min, side: s, type: 'yellow', player: p.id, playerName: p.short });
              }
            } else {
              push({ half: t.half, min: t.min, side: s, type: 'foul', player: p.id, playerName: p.short, minor: true });
            }
          }
        }
      });
    }
    timeline.forEach(playMinute);

    // Prorrogação (só em jogo único que precisa de vencedor)
    let aet = false;
    if (opts.extraTime && st.home.goals === st.away.goals) {
      aet = true;
      for (let m = 91; m <= 105; m++) playMinute({ half: 3, min: m });
      for (let m = 106; m <= 120; m++) playMinute({ half: 4, min: m });
    }

    // Disputa de pênaltis
    let pens = null;
    const aggH = st.home.goals + (opts.tie ? opts.tie.prevHome : 0), aggA = st.away.goals + (opts.tie ? opts.tie.prevAway : 0);
    if ((opts.tie || opts.extraTime) && aggH === aggA) {
      pens = { home: 0, away: 0 };
      const takers = {};
      ['home', 'away'].forEach(function (s) {
        takers[s] = active(s).filter(function (p) { return p.role !== 'GOL'; }).sort(function (a, b) { return b.eff - a.eff; });
        if (!takers[s].length) takers[s] = active(s).slice();
      });
      const first = rng.chance(0.5) ? 'home' : 'away';
      const order = [first, other(first)];
      const taken = { home: 0, away: 0 };
      const endMin = aet ? 120 : 90;
      for (let round = 1; round <= 30; round++) {
        let decided = false;
        for (let k = 0; k < 2; k++) {
          const s = order[k], o = other(s);
          const list = takers[s];
          const taker = list[taken[s] % list.length];
          const keeper = gk(o);
          const p = U.clamp(0.75 + (taker.eff - (keeper ? keeper.eff : 60)) * 0.004, 0.6, 0.88);
          const scored = rng.chance(p);
          taken[s]++;
          if (scored) pens[s]++;
          push({ half: 5, min: endMin, side: s, type: 'shootout', round: round, scored: scored, player: taker.id, playerName: taker.short,
            keeper: keeper ? keeper.id : null, keeperName: keeper ? keeper.short : null, pens: [pens.home, pens.away] });
          // decisão antecipada nas 5 primeiras cobranças
          if (round <= 5) {
            const leftH = 5 - taken.home, leftA = 5 - taken.away;
            if (pens.home > pens.away + leftA || pens.away > pens.home + leftH) { decided = true; break; }
          }
        }
        if (decided) break;
        if (round >= 5 && taken.home === taken.away && pens.home !== pens.away) break;
      }
    }

    // Notas individuais
    const ratings = {};
    const result = { home: Math.sign(st.home.goals - st.away.goals), away: Math.sign(st.away.goals - st.home.goals) };
    ['home', 'away'].forEach(function (s) {
      const o = other(s);
      const conceded = st[o].goals;
      sides[s].lineup.forEach(function (p) {
        const x = ps(p.id);
        let r = 6.5 + (result[s] > 0 ? 0.35 : result[s] < 0 ? -0.3 : 0);
        r += x.g * 1.0 + x.a * 0.6 + x.shots * 0.05 - x.ca * 0.3 - x.cv * 1.5;
        if (p.role === 'GOL') { r += x.saves * 0.25 - conceded * 0.35 + (conceded === 0 ? 0.7 : 0); }
        else if (['ZAG', 'LD', 'LE', 'VOL'].indexOf(p.role) >= 0) { r += (conceded === 0 ? 0.5 : 0) - conceded * 0.2; }
        r += (p.eff - 72) * 0.02 + rng.normal(0, 0.35);
        ratings[p.id] = Math.round(U.clamp(r, 3.5, 10) * 10) / 10;
      });
    });
    let mvp = null;
    Object.keys(ratings).forEach(function (id) { if (!mvp || ratings[id] > ratings[mvp]) mvp = id; });

    // Ordena eventos (mesmo minuto: mandante primeiro, já estão em ordem de geração)
    events.forEach(function (e, i) { e.seq = i; });

    const lastMin = { 1: 45 + extra1, 2: 90 + extra2 };
    if (aet) { lastMin[3] = 105; lastMin[4] = 120; }
    const full = aet ? 120 : 90;
    const minutes = {};
    ['home', 'away'].forEach(function (s) {
      sides[s].lineup.forEach(function (p) {
        minutes[p.id] = redMinute[p.id] ? Math.min(full, redMinute[p.id]) : full;
      });
    });

    return {
      seed: opts.seed,
      home: { clubId: opts.home.clubId, name: opts.home.name, score: st.home.goals, stats: st.home, formation: opts.home.formation, tactic: opts.home.tactic },
      away: { clubId: opts.away.clubId, name: opts.away.name, score: st.away.goals, stats: st.away, formation: opts.away.formation, tactic: opts.away.tactic },
      lineups: {
        home: opts.home.lineup.map(function (p) { return { id: p.id, short: p.short, role: p.role }; }),
        away: opts.away.lineup.map(function (p) { return { id: p.id, short: p.short, role: p.role }; })
      },
      events: events, playerStats: pstats, ratings: ratings, minutes: minutes, mvp: mvp,
      halfLength: lastMin, xg: { home: lam.home, away: lam.away }, aet: aet, pens: pens, neutral: !!opts.neutral,
      fatigue: FAT
    };
  }

  function minuteLabel(ev) {
    if (ev.half === 5) return 'Pên.';
    if (ev.half === 1 && ev.min > 45) return "45+" + (ev.min - 45) + "'";
    if (ev.half === 2 && ev.min > 90) return "90+" + (ev.min - 90) + "'";
    return ev.min + "'";
  }

  function eventText(ev, homeName, awayName) {
    const club = ev.side === 'home' ? homeName : awayName;
    switch (ev.type) {
      case 'goal':
        if (ev.kind === 'penalty') return 'GOL! ' + ev.playerName + ' converte o pênalti para o ' + club + '.';
        return 'GOL! ' + ev.playerName + ' marca para o ' + club + (ev.assistName ? ', com assistência de ' + ev.assistName : '') + '.';
      case 'save': return (ev.keeperName || 'O goleiro') + ' defende a finalização de ' + ev.playerName + '.';
      case 'chance': return ev.playerName + ' finaliza, mas a bola vai para fora.';
      case 'penalty': return 'Pênalti para o ' + club + '!' + (ev.foulerName ? ' Falta de ' + ev.foulerName + '.' : '');
      case 'penalty_miss': return ev.playerName + ' cobra e ' + (ev.keeperName ? ev.keeperName + ' defende!' : 'desperdiça!');
      case 'corner': return 'Escanteio para o ' + club + '.';
      case 'offside': return ev.playerName + ' estava em impedimento.';
      case 'foul': return 'Falta cometida por ' + ev.playerName + '.';
      case 'yellow': return 'Cartão amarelo para ' + ev.playerName + ' (' + club + ').';
      case 'red': return (ev.second ? 'Segundo amarelo! ' : 'Cartão vermelho direto! ') + ev.playerName + ' é expulso.';
      case 'shootout': return ev.scored ? ev.playerName + ' (' + club + ') converte. ' + ev.pens[0] + ' x ' + ev.pens[1] + ' nos pênaltis.' :
        ev.playerName + ' (' + club + ') ' + (ev.keeperName ? 'para em ' + ev.keeperName : 'desperdiça') + '! ' + ev.pens[0] + ' x ' + ev.pens[1] + '.';
      default: return '';
    }
  }

  AT.engine = { effective, tiredPenalty, fatigueOf, autoLineup, buildSheet, teamRatings, simulate, minuteLabel, eventText };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
