/* Carreira do técnico: passagens por clubes, retrospecto, reputação e propostas de outros clubes. Sem DOM. */
(function (AT) {
  'use strict';
  const U = AT.util;
  function C() { return AT.career; }

  const COOLDOWN_DAYS = 120;      // depois de trocar de clube, ninguém sonda por ~4 meses
  const TITLE_REP = { 'Mundial de Clubes': 12, 'Libertadores': 10, 'Brasileirão': 10, 'Intercontinental': 6, 'Copa do Brasil': 6,
    'Sul-Americana': 5, 'Supercopa': 2 };

  function blankRec() { return { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 }; }

  // Cria os dados do técnico; em saves antigos reconstrói passagens e retrospecto a partir do histórico.
  function ensure(s) {
    if (s.coachData) return s.coachData;
    const firstYear = s.history.length ? s.history[0].year : s.year;
    const start = U.makeIso(firstYear, 1, 1);
    const moves = s.clubHistory || [];
    const stints = [];
    let cur = moves.length ? moves[0].from : s.clubId, from = start;
    moves.forEach(function (m) { stints.push({ clubId: cur, from: from, to: m.date, reason: m.reason || 'demissao' }); cur = m.to; from = m.date; });
    stints.push({ clubId: cur, from: from, to: null });
    const rec = {};
    // temporadas encerradas: só o Brasileirão está guardado no histórico
    s.history.forEach(function (h) {
      const r = rec[h.clubId] || (rec[h.clubId] = blankRec());
      r.j += h.v + h.e + h.d; r.v += h.v; r.e += h.e; r.d += h.d; r.gp += h.gp; r.gc += h.gc;
    });
    const cd = s.coachData = { stints: stints, rec: rec, offers: [], lastMove: moves.length ? moves[moves.length - 1].date : null };
    // temporada atual: todos os jogos já disputados
    C().userFixtures(s).forEach(function (f) { if (f.played) addMatch(s, f); });
    return cd;
  }

  function addMatch(s, f) {
    const cd = s.coachData, home = f.home === s.clubId;
    const gf = home ? f.hg : f.ag, ga = home ? f.ag : f.hg;
    const r = cd.rec[s.clubId] || (cd.rec[s.clubId] = blankRec());
    r.j++; r.gp += gf; r.gc += ga;
    if (gf > ga) r.v++; else if (gf < ga) r.d++; else r.e++;
  }
  function recordMatch(s, f) { if (!s.coachData) ensure(s); else addMatch(s, f); } // ensure já conta os jogos disputados

  function total(s) {
    const cd = ensure(s), t = blankRec();
    Object.keys(cd.rec).forEach(function (k) { ['j', 'v', 'e', 'd', 'gp', 'gc'].forEach(function (x) { t[x] += cd.rec[k][x]; }); });
    return t;
  }
  function aproveitamento(r) { return r.j ? Math.round((r.v * 3 + r.e) / (r.j * 3) * 100) : 0; }

  // posição do clube no ranking de força da Série A (1 = mais forte)
  function strengthRank(s, clubId) {
    const ids = C().leagueIds(s).slice().sort(function (a, b) { return s.clubs[b].strength - s.clubs[a].strength; });
    const i = ids.indexOf(clubId);
    return i < 0 ? ids.length : i + 1;
  }

  // Reputação 0–100: títulos, campanhas acima do esperado para o elenco e o momento com a diretoria.
  function reputation(s) {
    ensure(s);
    let rep = 40;
    let t = 0;
    (s.titles || []).forEach(function (x) { t += TITLE_REP[x.comp] || 2; });
    rep += Math.min(45, t);
    s.history.forEach(function (h) {
      const exp = strengthRank(s, h.clubId);
      rep += U.clamp((exp - h.pos) * 0.6, -5, 6);
    });
    const conf = s.board ? s.board.confidence : 60;
    rep += (conf - 60) * 0.08;
    return U.clamp(Math.round(rep), 5, 99);
  }
  function repLabel(r) {
    return r >= 85 ? 'Lenda' : r >= 70 ? 'Consagrado' : r >= 55 ? 'Respeitado' : r >= 40 ? 'Promessa' : 'Em baixa';
  }
  // melhor posição de ranking de força que ainda procura o técnico
  function topReach(rep) { return U.clamp(Math.round(21 - rep / 4.4), 1, 17); }

  // Todo dia 1º: clubes da Série A podem sondar o técnico (propostas valem até o fim do mês).
  function monthly(s) {
    const cd = ensure(s);
    cd.offers = (cd.offers || []).filter(function (o) { return o.until >= s.date; });
    if (cd.lastMove && U.daysBetween(cd.lastMove, s.date) < COOLDOWN_DAYS) return;
    if (U.isoMonth(s.date) === 1 && U.isoDay(s.date) === 1) return; // virada do ano: espera a temporada começar
    const rep = reputation(s), reach = topReach(rep);
    const rng = U.createRng('coach:' + s.seed + ':' + s.date);
    const chance = U.clamp(0.25 + (rep - 40) / 120, 0.12, 0.7);
    if (!rng.chance(chance)) return;
    const firedFrom = cd.stints.filter(function (x) { return x.to && x.reason === 'demissao'; }).map(function (x) { return x.clubId; });
    const pool = C().leagueIds(s).filter(function (id) {
      const r = strengthRank(s, id);
      return id !== s.clubId && r >= reach && r <= reach + 8 && firedFrom.indexOf(id) < 0 &&
        !cd.offers.some(function (o) { return o.clubId === id; });
    });
    if (!pool.length) return;
    const n = Math.min(pool.length, rng.chance(0.3) ? 2 : 1);
    const y = U.isoYear(s.date), m = U.isoMonth(s.date);
    const until = U.addDays(m === 12 ? U.makeIso(y + 1, 1, 1) : U.makeIso(y, m + 1, 1), -1); // último dia do mês
    const picked = rng.shuffle(pool).slice(0, n);
    picked.forEach(function (id) { cd.offers.push({ clubId: id, date: s.date, until: until }); });
    const names = picked.map(function (id) { return s.clubs[id].name; });
    const cn = AT.press && AT.press.coachName(s);
    C().addNews(s, 'CARREIRA', (names.length > 1 ? names.join(' e ') + ' sondam ' : names[0] + ' sonda ') + (cn || 'o técnico'),
      'A diretoria ' + (names.length > 1 ? 'dos clubes' : 'do ' + names[0]) + ' fez contato. A proposta fica de pé até o fim do mês — veja na aba Técnico.',
      { src: 'btb' });
  }

  function offers(s) {
    const cd = ensure(s);
    return (cd.offers || []).filter(function (o) { return o.until >= s.date && o.clubId !== s.clubId; });
  }

  // Aceitar proposta: troca de clube no meio da temporada (o caminho é o mesmo da demissão).
  function accept(s, clubId) {
    const cd = ensure(s);
    const o = offers(s).find(function (x) { return x.clubId === clubId; });
    if (!o) return false;
    const old = s.clubs[s.clubId];
    C().changeClub(s, clubId, 'proposta');
    cd.offers = [];
    if (AT.events) {
      const E = AT.events.ensure(s);
      s.board.confidence = 65;
      E.cooldown = {}; E.lastBig = s.date; E.active = [];
      E.pending.push({ uid: ++E.seq, type: 'boas_vindas', tone: 'positivo', eyebrow: 'NOVO CLUBE', title: 'Bem-vindo ao ' + s.clubs[clubId].name,
        body: 'Você deixa o ' + old.name + ' e assume o ' + s.clubs[clubId].name + '. Objetivo: ' + AT.data.SEASON_GOALS[s.goal].name.toLowerCase() + '.',
        details: ['Orçamento disponível: ' + U.fmtMoney(s.budget), 'Confiança inicial da diretoria: 65'] });
    }
    return true;
  }

  // chamado por career.changeClub (demissão ou proposta)
  function onChange(s, oldId, newId, reason) {
    const cd = ensure(s);
    const cur = cd.stints[cd.stints.length - 1];
    if (cur && !cur.to) { cur.to = s.date; cur.reason = reason || 'demissao'; }
    cd.stints.push({ clubId: newId, from: s.date, to: null });
    cd.lastMove = s.date;
  }

  // Passagens com temporadas, melhor campanha e títulos de cada uma.
  function stints(s) {
    const cd = ensure(s);
    return cd.stints.map(function (st, i) {
      const fromY = U.isoYear(st.from), toY = st.to ? U.isoYear(st.to) : s.year;
      const seasons = s.history.filter(function (h) { return h.clubId === st.clubId && h.year >= fromY && h.year <= toY; });
      const titles = (s.titles || []).filter(function (t) { return (t.clubId || s.clubId) === st.clubId && t.year >= fromY && t.year <= toY; });
      const best = seasons.reduce(function (a, h) { return a == null || h.pos < a ? h.pos : a; }, null);
      return { clubId: st.clubId, from: st.from, to: st.to, reason: st.reason, current: !st.to && i === cd.stints.length - 1,
        seasons: seasons, best: best, titles: titles, rec: cd.rec[st.clubId] || blankRec() };
    });
  }

  AT.coach = { ensure, recordMatch, total, aproveitamento, reputation, repLabel, topReach, monthly, offers, accept, onChange, stints, strengthRank };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
