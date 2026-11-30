/* Mercado entre clubes: regra dos rivais (titular de rival de clássico não é negociado) e transferências
   entre clubes da IA durante as janelas. Sem DOM, determinístico. */
(function (AT) {
  'use strict';
  const U = AT.util, D = AT.data;
  function C() { return AT.career; }
  function E() { return AT.engine; }

  function isRival(s, a, b) {
    const A = s.clubs[a], B = s.clubs[b];
    if (!A || !B || a === b) return false;
    return (A.rivals || []).indexOf(b) >= 0 || (B.rivals || []).indexOf(a) >= 0;
  }
  // Titulares = XI que a IA escalaria hoje (sem considerar cansaço).
  function starters(s, clubId) {
    const c = s.clubs[clubId];
    const ids = E().autoLineup(c.formation || '4-3-3', C().available(s, clubId));
    const set = {};
    ids.forEach(function (id) { if (id) set[id] = true; });
    return set;
  }
  // Atletas travados para o comprador: { pid: nome do clube rival }.
  function rivalLocks(s, buyerId) {
    buyerId = buyerId || s.clubId;
    const locks = {};
    Object.keys(s.clubs).forEach(function (id) {
      if (!isRival(s, buyerId, id)) return;
      const st = starters(s, id);
      Object.keys(st).forEach(function (pid) { locks[pid] = s.clubs[id].name; });
    });
    return locks;
  }
  function blockReason(s, buyerId, p) {
    if (!isRival(s, buyerId, p.clubId)) return null;
    if (!starters(s, p.clubId)[p.id]) return null;
    return 'O ' + s.clubs[p.clubId].name + ' não negocia titulares com um rival de clássico. Os reservas estão liberados.';
  }

  // ---------- IA negociando ----------
  // Rodadas a cada 4 dias de janela aberta. Cada clube da Série A tem chance de fazer um negócio;
  // clubes do exterior com elenco também compram (menos vezes) — é por aí que brasileiros saem para fora.
  const ROUND_EVERY = 4, P_LEAGUE = 0.08, P_FOREIGN = 0.025;

  // Clube que fica no save de uma temporada para outra (Série A ou estrangeiro com elenco real).
  // Os estrangeiros gerados são descartados quando saem das copas, então não compram nem recebem atletas em troca.
  function persistent(id) {
    return !id || !AT.realData || !AT.realData.foreign ? false : !!AT.realData.foreign[id];
  }
  function keeps(s, id) { const c = s.clubs[id]; return c && !c.lower && (!c.foreign || persistent(id)); }
  function groupOf(p) { return D.POSITIONS[p.pos].group; }
  function spend(s, c) { // orçamento de transferências da IA na temporada
    if (c.aiSpend == null || c.aiSpendYear !== s.year) {
      c.aiSpendYear = s.year;
      c.aiSpend = c.budget ? c.budget * 0.7 : c.foreign ? 8e6 + Math.max(0, (c.strength || 70) - 70) * 4e6 : 2e6;
    }
    return c.aiSpend;
  }
  function sellers(s, buyerId) {
    return Object.keys(s.clubs).filter(function (id) {
      const c = s.clubs[id];
      return id !== buyerId && id !== s.clubId && !c.lower && c.squad.length >= 18;
    });
  }
  function tryDeal(s, rng, buyerId, deals) {
    const buyer = s.clubs[buyerId];
    const xi = E().autoLineup(buyer.formation || '4-3-3', C().available(s, buyerId)).filter(Boolean).map(function (id) { return s.players[id]; });
    if (xi.length < 11) return;
    // posição mais fraca do XI (goleiro conta como grupo próprio)
    const weakest = xi.slice().sort(function (a, b) { return a.ovr - b.ovr; })[rng.int(0, 2)];
    const g = groupOf(weakest);
    const cash = spend(s, buyer);
    const cands = [];
    sellers(s, buyerId).forEach(function (sid) {
      const seller = s.clubs[sid];
      let locks = null;
      seller.squad.forEach(function (pid) {
        const p = s.players[pid];
        if (!p || p.retired || p.status !== 'ativo' || groupOf(p) !== g) return;
        if (p.ovr < weakest.ovr + 2 || p.ovr > weakest.ovr + 9 || p.value > cash || p.age > 33) return;
        if (p.lastMove && U.daysBetween(p.lastMove, s.date) < 150) return;
        if (isRival(s, buyerId, sid)) { locks = locks || starters(s, sid); if (locks[pid]) return; }
        cands.push(p);
      });
    });
    if (!cands.length) return;
    cands.sort(function (a, b) { return (b.ovr - b.value / 4e6) - (a.ovr - a.value / 4e6); });
    const p = cands[rng.int(0, Math.min(4, cands.length - 1))];
    move(s, rng, p, buyerId, weakest, deals);
  }
  function move(s, rng, p, buyerId, outgoing, deals) {
    const buyer = s.clubs[buyerId], seller = s.clubs[p.clubId];
    const fee = p.value;
    seller.squad = seller.squad.filter(function (id) { return id !== p.id; });
    buyer.squad.push(p.id);
    p.clubId = buyerId; p.lastMove = s.date;
    p.season = AT.gen.emptySeasonStats(); p.recent = []; p.form = 'regular';
    buyer.aiSpend = spend(s, buyer) - fee;
    // o vendedor repõe: recebe o atleta que perdeu espaço no comprador, se couber; senão gera um da posição
    const outOk = outgoing && outgoing.ovr <= p.ovr - 2 && buyer.squad.length > 22 && keeps(s, seller.id) && !seller.foreign === !buyer.foreign;
    if (outOk) {
      buyer.squad = buyer.squad.filter(function (id) { return id !== outgoing.id; });
      seller.squad.push(outgoing.id);
      outgoing.clubId = seller.id; outgoing.lastMove = s.date;
      outgoing.season = AT.gen.emptySeasonStats(); outgoing.recent = []; outgoing.form = 'regular';
    } else if (seller.foreign && AT.cups) {
      seller.squad.push(AT.cups.generateForeignPlayer(s, rng, seller, p.pos, p.ovr - 2).id);
    } else {
      C().withWorld(s, function (w) { seller.squad.push(AT.gen.generatePlayer(w, rng, seller.id, p.pos, p.ovr - 2).id); });
    }
    seller.aiSpend = spend(s, seller) + fee * 0.5;
    deals.push({ pid: p.id, from: seller.id, to: buyerId, fee: fee, swap: outOk ? outgoing.id : null });
  }

  function daily(s, w) {
    const day = U.daysBetween(w.start, s.date);
    if (day < 2 || day % ROUND_EVERY) return;
    const rng = U.createRng('ai-mkt:' + s.seed + ':' + s.date);
    const deals = [];
    C().leagueIds(s).forEach(function (id) { if (id !== s.clubId && rng.next() < P_LEAGUE) tryDeal(s, rng, id, deals); });
    Object.keys(s.clubs).forEach(function (id) {
      const c = s.clubs[id];
      if (c.foreign && keeps(s, id) && c.squad.length >= 18 && rng.next() < (c.world ? P_FOREIGN * 0.4 : P_FOREIGN)) tryDeal(s, rng, id, deals);
    });
    const log = s.aiDeals || (s.aiDeals = []);
    deals.forEach(function (d) {
      log.push({ d: s.date, pid: d.pid, from: d.from, to: d.to, fee: d.fee });
      const p = s.players[d.pid], to = s.clubs[d.to], from = s.clubs[d.from];
      const br = function (c) { return !c.foreign; };
      // manchete só para negócio relevante: atleta forte, saída para o exterior ou envolvendo seus rivais
      const rival = isRival(s, s.clubId, d.to) || isRival(s, s.clubId, d.from);
      if (p.ovr >= 77 || rival || (br(from) && !br(to) && p.ovr >= 73) || (!br(from) && br(to))) {
        const abroad = to.foreign && AT.continental ? ' (' + AT.continental.COUNTRIES[to.country].name + ')' : '';
        const origin = from.foreign && AT.continental ? ' (' + AT.continental.COUNTRIES[from.country].name + ')' : '';
        C().addNews(s, 'MERCADO', p.short + ' troca o ' + from.name + ' pelo ' + to.name,
          to.name + abroad + ' acerta a compra junto ao ' + from.name + origin + ' por ' + U.fmtMoney(d.fee) + '.' +
          (d.swap ? ' ' + s.players[d.swap].short + ' faz o caminho inverso.' : ''));
      }
    });
    if (log.length > 120) log.splice(0, log.length - 120);
  }
  // Fechamento: resumo dos negócios da janela.
  function windowSummary(s, w) {
    const log = (s.aiDeals || []).filter(function (d) { return d.d >= w.start && d.d <= w.end; });
    if (!log.length) return;
    const top = log.slice().sort(function (a, b) { return b.fee - a.fee; }).slice(0, 3).map(function (d) {
      return s.players[d.pid].short + ' (' + s.clubs[d.from].short + ' → ' + s.clubs[d.to].short + ', ' + U.fmtMoney(d.fee) + ')';
    });
    C().addNews(s, 'MERCADO', log.length + ' negociações entre clubes na ' + w.name,
      'As maiores: ' + top.join('; ') + '.');
  }
  function dealsFor(s, from, to) {
    return (s.aiDeals || []).filter(function (d) { return d.d >= from && d.d <= to; });
  }

  AT.market = { isRival, starters, rivalLocks, blockReason, daily, windowSummary, dealsFor };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
