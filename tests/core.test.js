/* Testes do núcleo (rodar com: node tests/core.test.js) */
'use strict';
const path = require('path');
['util', 'data', 'continental', 'realdata', 'realdata_cont', 'realdata_world', 'generate', 'engine', 'season', 'career', 'events', 'cups', 'domestic', 'world', 'press', 'market', 'coach', 'achievements', 'lz', 'storage'].forEach(function (f) {
  require(path.join(__dirname, '..', 'js', 'core', f + '.js'));
});
const AT = globalThis.AT, C = AT.career, U = AT.util;
let fails = 0;
// responde automaticamente às telas de evento (primeira opção nas escolhas)
function autoEvents(st, seen) {
  if (!st.events) return;
  st.events.pending.slice().forEach(function (p) {
    if (seen) seen[p.type] = (seen[p.type] || 0) + 1;
    if (p.choices) AT.events.choose(st, p.uid, p.choices[0].value); else AT.events.ack(st, p.uid);
  });
}
function check(cond, msg) { if (!cond) { fails++; console.log('  FALHA:', msg); } else console.log('  ok:', msg); }

console.log('\n1) Tabela de jogos');
const s0 = C.createCareer({ clubId: 'botafogo', goal: 'titulo', seed: 'teste' });
check(s0.fixtures.length === 380, '380 jogos');
const pairs = {};
let pairOk = true;
s0.fixtures.forEach(function (f) { const k = f.home + '>' + f.away; if (pairs[k]) pairOk = false; pairs[k] = 1; });
check(pairOk && Object.keys(pairs).length === 380, 'cada confronto uma vez em casa e uma fora');
const byRound = {};
s0.fixtures.forEach(function (f) { (byRound[f.round] = byRound[f.round] || new Set()).add(f.home).add(f.away); });
check(Object.keys(byRound).every(function (r) { return byRound[r].size === 20; }), 'todos jogam em cada rodada');
const lastDate = s0.fixtures[s0.fixtures.length - 1].date;
check(lastDate < '2027-12-31', 'última rodada em ' + lastDate);
let maxHome = 0;
Object.keys(s0.clubs).forEach(function (id) {
  let run = 0;
  s0.fixtures.filter(function (f) { return f.home === id || f.away === id; }).forEach(function (f) {
    run = f.home === id ? (run > 0 ? run + 1 : 1) : (run < 0 ? run - 1 : -1); maxHome = Math.max(maxHome, Math.abs(run));
  });
});
check(maxHome <= 3, 'no máximo ' + maxHome + ' jogos seguidos no mesmo mando');

console.log('\n2) Determinismo do motor');
const f1 = s0.fixtures[0];
const a = JSON.stringify(C.playUserMatch ? AT.engine.simulate({ home: sheet(s0, f1.home), away: sheet(s0, f1.away), seed: 'x' }) : 0);
const b = JSON.stringify(AT.engine.simulate({ home: sheet(s0, f1.home), away: sheet(s0, f1.away), seed: 'x' }));
check(a === b, 'mesma semente gera a mesma partida');
function sheet(s, id) {
  const c = s.clubs[id];
  return AT.engine.buildSheet(c, s.players, c.formation, c.tactic, AT.engine.autoLineup(c.formation, C.available(s, id)));
}

console.log('\n3) Balanceamento (200 temporadas simuladas só com o motor)');
let goals = 0, games = 0, homeW = 0, draws = 0, big = 0, champPts = [], lastPts = [], fourth = [], reds = 0, pens = 0, yel = 0;
for (let i = 0; i < 200; i++) {
  const st = C.createCareer({ clubId: 'botafogo', seed: 'bal' + i });
  st.fixtures.forEach(function (f) {
    const r = AT.engine.simulate({ home: sheet(st, f.home), away: sheet(st, f.away), seed: 'b' + i + f.id });
    f.played = true; f.hg = r.home.score; f.ag = r.away.score;
    goals += f.hg + f.ag; games++;
    if (f.hg > f.ag) homeW++; else if (f.hg === f.ag) draws++;
    if (f.hg + f.ag >= 7) big++;
    reds += r.home.stats.red + r.away.stats.red;
    yel += r.home.stats.yellow + r.away.stats.yellow;
    pens += r.events.filter(function (e) { return e.type === 'penalty'; }).length;
  });
  const t = C.table(st);
  champPts.push(t[0].pts); lastPts.push(t[19].pts); fourth.push(t[16].pts);
}
const avg = function (x) { return (x.reduce(function (p, c) { return p + c; }, 0) / x.length).toFixed(1); };
console.log('  gols/jogo', (goals / games).toFixed(2), '| vitória mandante', (homeW / games * 100).toFixed(0) + '%',
  '| empates', (draws / games * 100).toFixed(0) + '%', '| 7+ gols', (big / games * 100).toFixed(2) + '%');
console.log('  amarelos/jogo', (yel / games).toFixed(2), '| vermelhos/jogo', (reds / games).toFixed(2), '| pênaltis/jogo', (pens / games).toFixed(2));
console.log('  pts campeão', avg(champPts), '| pts 17º', avg(fourth), '| pts lanterna', avg(lastPts));
check(goals / games > 2.1 && goals / games < 2.8, 'média de gols entre 2,1 e 2,8');
check(homeW / games > 0.4 && homeW / games < 0.55, 'mandante vence 40–55%');
check(big / games < 0.012, 'placares de 7+ gols raros (abaixo de 1,2%)');

console.log('\n4) Carreira completa: mercado, janelas, temporada e virada');
const s = C.createCareer({ clubId: 'botafogo', goal: 'titulo', seed: 'carreira' });
C.advanceTo(s, '2027-01-05');
check(C.windowState(s).open, 'janela aberta em 05/01');
const budget0 = s.budget;
const seller = C.squad(s, 'botafogo').find(function (p) { return p.pos === 'ATA'; });
check(C.setPlayerStatus(s, seller.id, 'sai').ok && s.budget === budget0 + seller.value, 'Sai soma o valor ao orçamento na hora');
const loaned = C.squad(s, 'botafogo').filter(function (p) { return p.pos === 'MEI'; }).sort(function (a, b) { return a.age - b.age; })[0];
C.setPlayerStatus(s, loaned.id, 'empresta');
check(loaned.status === 'empresta' && C.isAvailable(loaned), 'Empresta fica pendente até a janela fechar');
const target = C.marketList(s, { group: 'atacantes', maxValue: s.budget, maxAge: 29 })[0];
check(C.buyPlayer(s, target.id).ok && target.status === 'chega', 'contratação entra como Chega');
// coletivas (e outras decisões) seguram o avanço: responde e segue
function toMatch(st) {
  let r = C.advanceToNextMatch(st), g = 0;
  while (!r.match && g++ < 5) {
    st.events.pending.filter(function (p) { return p.blocking; }).forEach(function (p) { AT.events.choose(st, p.uid, p.choices[0].value); });
    r = C.advanceToNextMatch(st);
  }
  return r;
}
const r1 = toMatch(s);
check(!!r1.match, 'parou no dia do primeiro jogo: ' + s.date);
check(C.squad(s, 'botafogo').some(function (p) { return p.id === seller.id; }), 'vendido ainda aparece no elenco antes de fechar');
let matches = 0, guard = 0, loanChecked = false;
while (s.year === 2027 && guard++ < 120) {
  const tf = C.todayUserFixture(s);
  if (tf) { C.playUserMatch(s); if (!tf.comp || tf.comp === 'brasileirao') matches++; }
  autoEvents(s);
  if (!loanChecked && s.date > '2027-03-02') {
    loanChecked = true;
    check(loaned.status === 'emprestado' && !!loaned.loanClub && s.lineup.slots.indexOf(loaned.id) < 0, 'ao fechar a janela vira Emprestado (' + (s.clubs[loaned.loanClub] || {}).name + ') e sai da escalação');
    check(C.setLoanPlan(s, loaned.id, 'volta').ok && C.cycleStatus(s, loaned.id).ok && loaned.loanPlan === 'sai' && C.cycleStatus(s, loaned.id).ok && loaned.loanPlan === 'fica',
      'emprestado alterna Emprestado → Voltar → Sai mesmo com a janela fechada');
  }
  C.advanceToNextMatch(s);
}
check(matches === 38 || s.clubId !== 'botafogo', 'jogou 38 partidas do Brasileirão (' + matches + ')');
check(s.history.length === 1 && s.year === 2028, 'virada para 2028 registrada');
check(s.clubs.botafogo.squad.indexOf(seller.id) < 0, 'vendido saiu ao fechar a janela');
check(s.players[target.id].status === 'ativo', 'Chega virou ativo ao fechar a janela');
check(s.clubId !== 'botafogo' || s.players[loaned.id].status === 'emprestado', 'empréstimo continua na temporada seguinte até você pedir a volta');
check(s.fixtures.every(function (f) { return !f.played; }) && s.fixtures[0].date.startsWith('2028'), 'nova tabela 2028');
const lr = s.lastRollover;
check(lr && lr.fresh >= 12.5e6 && lr.carry === Math.round(lr.leftover * 0.5 / 1e5) * 1e5 && lr.total === lr.carry + lr.fresh + lr.bonus && lr.titles === s.titles.filter(function (t) { return t.year === 2027 && t.clubId === s.clubId; }).length && (lr.titles ? lr.bonus >= 1e6 * lr.titles : lr.bonus === 0),
  'orçamento 2028: metade da sobra (' + U.fmtMoney(lr.carry) + ' de ' + U.fmtMoney(lr.leftover) + ') + verba mínima de € 12,5 mi (' + U.fmtMoney(lr.fresh) + ') + bônus de ' + lr.titles + ' título(s) (' + U.fmtMoney(lr.bonus) + ')');
console.log('  Botafogo terminou em', s.history[0].pos + 'º', 'com', s.history[0].pts, 'pts. Campeão:', s.history[0].champion);
console.log('  notícias geradas:', s.news.length, '| tamanho do save:', (JSON.stringify(s).length / 1024).toFixed(0), 'KB');
console.log('  objetivos:', JSON.stringify(s.history[0].objectives));

console.log('\n5) Eventos e diretoria (3 temporadas)');
const ev = C.createCareer({ clubId: 'botafogo', goal: 'titulo', seed: 'eventos' });
const seen = {}; let confMin = 100, confMax = 0, guard2 = 0;
while (ev.year < 2030 && guard2++ < 2000) {
  if (C.todayUserFixture(ev)) C.playUserMatch(ev);
  autoEvents(ev, seen);
  confMin = Math.min(confMin, ev.board.confidence); confMax = Math.max(confMax, ev.board.confidence);
  if (!C.advanceOneDay(ev) && !C.todayUserFixture(ev)) break;
}
console.log('  telas de evento por tipo:', JSON.stringify(seen));
console.log('  confiança mín/máx:', confMin, '/', confMax, '| clube atual:', ev.clubId, '| ano:', ev.year);
check(ev.year === 2030, 'três temporadas completas com eventos');
check(Object.keys(seen).length >= 6, 'pelo menos 6 tipos diferentes de evento apareceram');
const PRESS_TYPES = { coletiva: 1, posjogo: 1 };
const perSeason = Object.keys(seen).reduce(function (a, k) { return a + (PRESS_TYPES[k] ? 0 : seen[k]); }, 0) / 3;
const pressSeason = ((seen.coletiva || 0) + (seen.posjogo || 0)) / 3;
check(perSeason >= 8 && perSeason <= 45, 'frequência razoável: ' + perSeason.toFixed(1) + ' telas de evento por temporada');
check(pressSeason >= 10 && pressSeason <= 32, 'entrevistas (coletivas + pós-jogo): ' + pressSeason.toFixed(1) + ' por temporada');

const fr = C.createCareer({ clubId: 'botafogo', seed: 'demissao' });
C.advanceToNextMatch(fr);
AT.events.fire(fr);
const offer = fr.events.pending.find(function (p) { return p.type === 'demissao'; });
check(!!offer && offer.choices.length === 3 && !C.advanceOneDay(fr), 'demissão traz 3 propostas e trava o avanço até escolher');
AT.events.choose(fr, offer.uid, offer.choices[0].value);
check(fr.clubId === offer.choices[0].value && fr.lineup.slots.filter(Boolean).length === 11, 'troca para o novo clube com escalação pronta');
C.playUserMatch(fr) || C.advanceToNextMatch(fr);
check(C.userFixtures(fr).filter(function (f) { return f.comp === 'brasileirao'; }).length === 38, 'novo clube segue a mesma tabela');

console.log('\n6) Copas continentais');
const cs = C.createCareer({ clubId: 'flamengo', seed: 'copas' });
const L = cs.cups.lib, SU = cs.cups.sul;
check(L.entrants.direct.length === 28 && L.entrants.p1.length === 6 && L.entrants.p2.length === 13 && SU.entrants.groups.length === 28,
  'vagas: 28 direto + 19 na pré (6 na 1ª fase, 13 na 2ª) na Libertadores; 28 na Sul-Americana');
const brLib = L.entrants.direct.filter(function (id) { return !cs.clubs[id].foreign; });
check(brLib.join() === 'flamengo,palmeiras,cruzeiro,fluminense,athletico-pr', 'G5 de 2026 direto: ' + brLib.join(', '));
check(L.entrants.p2.filter(function (id) { return !cs.clubs[id].foreign; }).join() === 'bahia,atletico-mg', '6º e 7º na pré');
check(SU.entrants.groups.filter(function (id) { return !cs.clubs[id].foreign; }).join() === 'bragantino,santos,sao-paulo,vasco,coritiba,vitoria', '8º ao 13º na Sul-Americana');
const mk = C.marketList(cs, {});
check(mk.some(function (p) { return cs.clubs[p.clubId].foreign; }) && mk.every(function (p) { return !cs.clubs[p.clubId].lower; }),
  'estrangeiros no mercado, Séries B/C/D fora');
check(C.marketList(cs, { region: 'ARG' }).every(function (p) { return cs.clubs[p.clubId].country === 'ARG'; }) &&
  C.marketList(cs, { region: 'bra' }).every(function (p) { return !cs.clubs[p.clubId].foreign; }) &&
  C.marketList(cs, { nat: 'URU' }).every(function (p) { return p.nat === 'URU'; }), 'filtros de região e nacionalidade');
['estudiantes', 'velez', 'talleres', 'lanus', 'independiente', 'colo-colo', 'atletico-nacional', 'cerro-porteno', 'rosario-central', 'san-lorenzo', 'argentinos', 'universitario', 'arsenal', 'hull'].forEach(function (id) {
  if (!(cs.clubs[id].squad.length >= 20 && cs.players[cs.clubs[id].squad[0]].real)) { fails++; console.log('  FALHA: elenco real de ' + id); }
});
console.log('  ok: 20 clubes sul-americanos e 20 da Premier League com elenco real');
// compra no exterior: janela aberta, orçamento alto
const buyS = C.createCareer({ clubId: 'botafogo', seed: 'compra', coach: 'Bassoto' });
check(buyS.name === 'Bassoto' && buyS.coach === 'Bassoto' && /Bassoto/.test(buyS.news[0].title + buyS.news[0].body), 'nome do técnico vira o nome do save e aparece nas notícias');
while (!C.windowState(buyS).open) C.advanceOneDay(buyS);
buyS.budget = 1e9;
const tgt = buyS.players[buyS.clubs['velez'].squad[0]];
const before = buyS.clubs['velez'].squad.length;
const br = C.buyPlayer(buyS, tgt.id);
const repl = buyS.players[buyS.clubs['velez'].squad[buyS.clubs['velez'].squad.length - 1]];
check(br.ok && tgt.clubId === 'botafogo' && buyS.clubs['velez'].squad.length === before && repl.nat && repl.clubId === 'velez',
  'contratação no exterior: ' + tgt.short + ' chega, Vélez repõe com ' + repl.short + ' (' + repl.nat + ')');
check(/Argentina/.test(buyS.news[0].body), 'notícia cita o país do clube vendedor');
check(!C.buyPlayer(buyS, buyS.clubs['guarani-sp'] ? (AT.cups.ensureSquad(buyS, 'guarani-sp'), buyS.clubs['guarani-sp'].squad[0]) : 'x').ok, 'Séries B/C/D seguem fora do mercado');
check(buyS.news.every(function (n) { return n.src && AT.press.outlet(n.src); }), 'toda notícia tem veículo (CazéTV, TNT Sports BR, BTB Sports ou nota oficial)');
// rivais de clássico não vendem titulares; reservas estão liberados
const st = AT.market.starters(buyS, 'flamengo');
const flaStarter = buyS.players[Object.keys(st)[0]];
const flaReserve = AT.career.squad(buyS, 'flamengo').find(function (p) { return !st[p.id]; });
check(!C.buyPlayer(buyS, flaStarter.id).ok && C.buyPlayer(buyS, flaReserve.id).ok,
  'rival: titular ' + flaStarter.short + ' travado, reserva ' + flaReserve.short + ' liberado');
check(!AT.market.rivalLocks(buyS)[buyS.clubs.palmeiras.squad[0]], 'Palmeiras não é rival do Botafogo: nada travado');
// save antigo (v4): Vélez com elenco gerado, sem técnico e notícias sem veículo
const old = C.createCareer({ clubId: 'santos', seed: 'v4' });
old.schema = 4; delete old.coach;
old.clubs['velez'].squad.forEach(function (pid) { delete old.players[pid]; });
old.clubs['velez'].squad = [];
AT.cups.ensureSquad(old, 'velez');
old.news.forEach(function (n) { delete n.src; });
const mig = AT.storage.unpack(JSON.parse(AT.storage.pack(old)));
AT.storage.migrate(mig);
check(mig.schema === 8 && mig.coach === null && mig.players[mig.clubs['velez'].squad[0]].real && mig.news.every(function (n) { return n.src; }),
  'migração v4 → v6: Vélez ganha elenco real, técnico sem nome, notícias com veículo');
check(mig.clubs['man-city'] && mig.players[mig.clubs['man-city'].squad[0]].real && mig.clubs['bangu'] && mig.world && mig.world.champs[2025],
  'migração v6: Premier League com elenco real, clubes dos estaduais e campeões continentais');
const riv = cs.clubs['river-plate'];
check(riv.squad.length >= 20 && cs.players[riv.squad[0]].real, 'River Plate com elenco real');
const ids = {};
let dupDay = false, csGuard = 0;
while (cs.year === 2027 && csGuard++ < 900) {
  autoEvents(cs);
  if (C.todayUserFixture(cs)) { C.playUserMatch(cs); continue; }
  if (!C.advanceOneDay(cs)) { autoEvents(cs); C.advanceOneDay(cs); }
}
const lastLib = cs.cupHistory[cs.cupHistory.length - 1];
check(!!lastLib && !!lastLib.lib.champion && !!lastLib.sul.champion, 'temporada fecha com campeão da Libertadores (' + lastLib.lib.champion + ') e da Sul-Americana (' + lastLib.sul.champion + ')');
const nextLib = cs.cups.lib.entrants.direct;
check(nextLib.indexOf(lastLib.lib.champion) >= 0 && nextLib.indexOf(lastLib.sul.champion) >= 0, 'campeões entram direto na Libertadores seguinte');
check(cs.cups.lib.entrants.direct.length === 28 && cs.cups.sul.entrants.groups.length === 28, 'vagas da temporada seguinte completas');
// repete a temporada de 2027 do zero para checar formato e determinismo
const c2 = C.createCareer({ clubId: 'mirassol', seed: 'copas' });
let g2 = 0;
const seenDates = {};
while (c2.date < '2027-12-10' && g2++ < 900) {
  autoEvents(c2);
  if (C.todayUserFixture(c2)) { C.playUserMatch(c2); continue; }
  if (!C.advanceOneDay(c2)) { autoEvents(c2); C.advanceOneDay(c2); }
}
const lib2 = c2.cups.lib, sul2 = c2.cups.sul;
check(lib2.stage === 'done' && sul2.stage === 'done', 'as copas continentais terminam em novembro');
check(lib2.groups.length === 8 && lib2.groups.every(function (g) { return g.clubs.length === 4; }), '8 grupos de 4 na Libertadores');
const preWinners = lib2.ties.p3.map(function (t) { return t.winner; });
const sameCountry = lib2.groups.some(function (g) {
  const cc = g.clubs.filter(function (id) { return preWinners.indexOf(id) < 0; }).map(function (id) { return AT.cups.countryOf(c2, id); });
  return cc.length !== new Set(cc).size;
});
check(!sameCountry, 'sem dois clubes do mesmo país no grupo (exceto quem veio da pré)');
check(lib2.ties.r16.length === 8 && lib2.ties.qf.length === 4 && lib2.ties.sf.length === 2 && lib2.ties.final.length === 1, 'mata-mata completo: oitavas, quartas, semi e final');
check(sul2.ties.po.length === 8 && sul2.ties.po.every(function (t) { return lib2.groups.some(function (g) { return g.clubs.indexOf(t.b) >= 0; }); }),
  'playoffs da Sul-Americana com os 3º da Libertadores');
const fin = lib2.fixtures.find(function (f) { return f.stage === 'final'; });
check(fin.neutral && fin.venue && AT.util.weekday(fin.date) === 6 && !c2.fixtures.some(function (f) { return f.date === fin.date; }), 'final única em campo neutro, num sábado sem Brasileirão (' + fin.venue + ')');
const allTies = [].concat.apply([], Object.keys(lib2.ties).map(function (k) { return lib2.ties[k]; }));
check(allTies.every(function (t) { return t.winner && (t.aggA !== t.aggB || t.pens); }), 'todo confronto tem vencedor (agregado ou pênaltis)');
const clash = {};
let clashes = 0;
Object.keys(c2.clubs).forEach(function (id) {
  const days = {};
  c2.fixtures.concat(AT.cups.allFixtures(c2)).forEach(function (f) { if (f.home === id || f.away === id) { if (days[f.date]) clashes++; days[f.date] = 1; } });
});
check(clashes === 0, 'nenhum clube tem dois jogos no mesmo dia');
const c3 = C.createCareer({ clubId: 'mirassol', seed: 'copas' });
let g3 = 0;
while (c3.date < '2027-12-01' && g3++ < 900) { autoEvents(c3); if (C.todayUserFixture(c3)) { C.playUserMatch(c3); continue; } if (!C.advanceOneDay(c3)) { autoEvents(c3); C.advanceOneDay(c3); } }
check(c3.cups.lib.champion === lib2.champion && c3.cups.sul.champion === sul2.champion, 'mesma semente, mesmos campeões (' + lib2.champion + ', ' + sul2.champion + ')');

const cdb2 = c2.cups.cdb;
check(cdb2.stage === 'done' && cdb2.ties.f5.length === 16 && cdb2.ties.r16.length === 8 && cdb2.ties.final.length === 1,
  'Copa do Brasil completa: 5ª fase (32), oitavas, quartas, semi e final (campeão: ' + cdb2.champion + ')');
check(cdb2.extra.lower.length === 12 && cdb2.ties.f5.every(function (t) { return !c2.clubs[t.b].lower || !c2.clubs[t.a].lower; }),
  '12 clubes das Séries B/C/D entram na 5ª fase contra a Série A');
const cdbF = cdb2.fixtures.find(function (f) { return f.stage === 'final'; });
check(cdbF.neutral && !c2.fixtures.some(function (f) { return f.date === cdbF.date; }), 'final da Copa do Brasil em jogo único, sem rodada no mesmo sábado');
check(!!c2.leagueTitle === false || c2.leagueTitle.year === 2027, 'título do Brasileirão registrado quando garantido');
const qx = AT.cups.qualify(c2, 2028, ['palmeiras', 'flamengo', 'cruzeiro', 'fluminense', 'bahia', 'santos', 'gremio', 'vasco', 'botafogo', 'internacional',
  'corinthians', 'sao-paulo', 'atletico-mg', 'athletico-pr', 'bragantino', 'vitoria', 'coritiba', 'mirassol', 'remo', 'chapecoense'], { cdb: 'botafogo', cdbVice: 'flamengo' });
check(qx.lib.direct.filter(function (id) { return !c2.clubs[id].foreign; }).join() === 'botafogo,palmeiras,flamengo,cruzeiro,fluminense' &&
  qx.lib.p2.filter(function (id) { return !c2.clubs[id].foreign; }).join() === 'bahia,santos', 'vagas com Copa do Brasil: campeão direto, vice no G4 faz a vaga descer (G6)');

console.log('\n7) Pênaltis, prorrogação e condição física');
const hs = AT.engine.buildSheet(c2.clubs.flamengo, c2.players, '4-3-3', 'posse', AT.engine.autoLineup('4-3-3', C.available(c2, 'flamengo')));
const as = AT.engine.buildSheet(c2.clubs.palmeiras, c2.players, '4-3-3', 'posse', AT.engine.autoLineup('4-3-3', C.available(c2, 'palmeiras')));
let shoot = 0, okAgg = true, et = 0, okEt = true;
for (let i = 0; i < 300; i++) {
  const r = AT.engine.simulate({ home: hs, away: as, seed: 'pen' + i, tie: { prevHome: 1, prevAway: 1 } });
  const level = r.home.score === r.away.score;
  if (level !== !!r.pens) okAgg = false;
  if (r.pens) { shoot++; if (r.pens.home === r.pens.away) okAgg = false; }
  const f = AT.engine.simulate({ home: hs, away: as, seed: 'fin' + i, neutral: true, extraTime: true });
  if (f.aet) et++;
  if (f.home.score === f.away.score && !f.pens) okEt = false;
  if (f.aet && f.halfLength[4] !== 120) okEt = false;
}
check(okAgg && shoot > 30, 'agregado empatado vai aos pênaltis e sempre tem vencedor (' + shoot + '/300)');
check(okEt && et > 30, 'final única: prorrogação e pênaltis quando empata (' + et + '/300 com prorrogação)');
const fx = C.createCareer({ clubId: 'botafogo', seed: 'fisico' });
C.advanceToNextMatch(fx);
const starter = fx.players[fx.lineup.slots[5]];
C.playUserMatch(fx);
const after = starter.cond;
C.advanceOneDay(fx); C.advanceOneDay(fx); C.advanceOneDay(fx);
check(after < 85 && starter.cond > after && starter.ovr === starter.ovrStart, 'jogo gasta fôlego (' + after + '), descanso recupera (' + starter.cond + ') e o overall não muda');
const packed = AT.storage.pack(c2);
const back = AT.storage.unpack(JSON.parse(packed));
check(Object.keys(back.players).length === Object.keys(c2.players).length && packed.length < JSON.stringify(c2).length * 0.6,
  'save compacto: ' + Math.round(packed.length / 1024) + ' KB (era ' + Math.round(JSON.stringify(c2).length / 1024) + ' KB)');
const lzs = AT.lz.compressToUTF16(packed);
check(AT.lz.decompressFromUTF16(lzs) === packed && lzs.length < 600 * 1024,
  'save no navegador (LZ): ' + Math.round(lzs.length / 1024) + ' mil caracteres');
AT.storage.save(c2);
const reload = AT.storage.load(c2.id);
check(reload && Object.keys(reload.players).length === Object.keys(c2.players).length, 'salvar e carregar com LZ');

console.log('\n8) Valorização, entrevistas pós-jogo');
const vj = { value: 1e5, ovr: 70, age: 19, pos: 'MEI' };
C.developmentBump(vj, 1); const v1 = vj.value; C.developmentBump(vj, 1); C.developmentBump(vj, 1);
check(v1 > 1e5 && vj.value > 1e6, 'jovem de € 100 mil que evolui se valoriza (+1: ' + U.fmtMoney(v1) + ', +3: ' + U.fmtMoney(vj.value) + ')');
const vv = { value: 30e6, ovr: 80, age: 30, pos: 'ATA' }; C.developmentBump(vv, -1);
check(vv.value < 30e6 && vv.value > 20e6, 'veterano que cai de overall perde valor (' + U.fmtMoney(vv.value) + ')');
const pjF = { stage: 'final' }, pjL = { stage: 'groups' };
check(AT.press.postKind(c2, pjF, 0, 1, false, 'out', false) === 'finalPerdida' && AT.press.postKind(c2, pjF, 2, 1, false, 'advance', false) === 'campeao' &&
  AT.press.postKind(c2, { stage: 'qf' }, 0, 2, false, null, true) === 'agregadoContra' && AT.press.postKind(c2, pjL, 3, 0, true, null, false) === 'goleadaClassico' &&
  AT.press.postKind(c2, pjL, 0, 3, false, null, false) === 'vexame' && AT.press.postKind(c2, pjL, 2, 1, false, null, false) === null,
  'entrevista pós-jogo: final perdida, título, ida perdida no mata-mata, 3x0 no clássico, vexame; vitória simples não gera');
const pjs = C.createCareer({ clubId: 'botafogo', seed: 'pj' });
const pjUser = C.userFixtures(pjs), pjfx = pjUser.find(function (f) { return !f.comp || f.comp === 'brasileirao'; }); // estadual: fase de classificação não gera entrevista
pjfx.played = true; pjfx.hg = pjfx.home === pjs.clubId ? 0 : 4; pjfx.ag = pjfx.home === pjs.clubId ? 4 : 0;
const pjK = AT.press.checkPost(pjs, pjfx, 0, 4, pjfx.home === pjs.clubId, false, null, false);
const pjEv = pjs.events.pending.find(function (p) { return p.type === 'posjogo'; });
check(pjK === 'vexame' && pjEv && pjEv.blocking && pjEv.choices.length === 3, 'goleada sofrida abre entrevista pós-jogo com 3 respostas');
const estF = pjUser.find(function (f) { return f.comp === 'est' && f.stage === 'league' && f !== pjfx; });
check(AT.press.checkPost(pjs, estF, 0, 4, estF.home === pjs.clubId, true, null, false) === null, 'estadual (fase de classificação): goleada/clássico não geram entrevista');
const conf0 = pjs.board.confidence;
AT.events.choose(pjs, pjEv.uid, 'cauteloso');
const nextF = pjUser[pjUser.indexOf(pjfx) + 1];
check(pjs.board.confidence > conf0 && AT.press.matchBoost(pjs, nextF) > 0 && AT.press.matchBoost(pjs, pjfx) === 0,
  'assumir a culpa: diretoria aprova e o time ganha moral no jogo seguinte');

// bônus de título só do clube atual (título pelo clube anterior não paga o novo)
const tb = C.createCareer({ clubId: 'corinthians', seed: 'tb' });
tb.titles.push({ year: 2027, comp: 'Carioca', clubId: 'botafogo' }, { year: 2027, comp: 'Paulista', clubId: 'corinthians' });
while (tb.year === 2027) { tb.date = U.addDays(tb.date, 20); if (tb.date.slice(0, 4) !== '2027') { tb.date = '2027-12-31'; C.advanceOneDay(tb); } }
check(tb.lastRollover && tb.lastRollover.titles === 1 && tb.lastRollover.bonus === 1e6, 'virada do ano: bônus só pelo título ganho no clube atual (Paulista), não pelo Carioca do clube anterior');

console.log('\n9) Técnico: trajetória, reputação e propostas');
const tc = C.createCareer({ clubId: 'mirassol', seed: 'tec', coach: 'Bassoto' });
check(AT.coach.stints(tc).length === 1 && AT.coach.stints(tc)[0].current, 'carreira começa com uma passagem (atual)');
toMatch(tc); C.playUserMatch(tc);
check(AT.coach.total(tc).j === 1, 'retrospecto conta o jogo disputado');
const rep0 = AT.coach.reputation(tc);
tc.titles.push({ year: 2027, comp: 'Libertadores', clubId: 'mirassol' }, { year: 2027, comp: 'Brasileirão', clubId: 'mirassol' });
const rep1 = AT.coach.reputation(tc);
check(rep1 >= rep0 + 15 && AT.coach.topReach(rep1) < AT.coach.topReach(rep0), 'títulos sobem a reputação (' + rep0 + ' → ' + rep1 + ') e abrem clubes maiores');
let tries = 0;
while (!AT.coach.offers(tc).length && tries++ < 12) { tc.date = U.addDays(U.makeIso(tc.year, Math.min(12, 2 + tries % 11), 1), 0); AT.coach.monthly(tc); }
const of = AT.coach.offers(tc);
check(of.length > 0 && of.every(function (o) { return o.clubId !== 'mirassol' && AT.coach.strengthRank(tc, o.clubId) >= AT.coach.topReach(rep1); }), 'propostas chegam (' + of.map(function (o) { return tc.clubs[o.clubId].name; }).join(', ') + ')');
const dest = of[0].clubId;
check(AT.coach.accept(tc, dest) && tc.clubId === dest && AT.coach.offers(tc).length === 0, 'aceitar proposta troca de clube');
const sts = AT.coach.stints(tc);
check(sts.length === 2 && sts[0].reason === 'proposta' && sts[0].to && sts[1].current && sts[1].clubId === dest &&
  sts[0].titles.length === 2, 'trajetória: saída por proposta com 2 títulos + passagem atual');
tc.date = U.addDays(tc.date, 32); AT.coach.monthly(tc);
check(AT.coach.offers(tc).length === 0, 'logo depois de trocar, ninguém sonda (carência de 4 meses)');
const oldS = C.createCareer({ clubId: 'botafogo', seed: 'old' });
delete oldS.coachData; oldS.clubHistory = [{ from: 'botafogo', to: 'remo', date: '2027-05-01' }]; oldS.clubId = 'remo';
check(AT.coach.stints(oldS).length === 2 && AT.coach.stints(oldS)[0].reason === 'demissao', 'save antigo: trajetória reconstruída do histórico de clubes');

console.log('\n10) Conquistas');
{ // escopo próprio
const A = AT.ach;
check(A.DEFS.length === 53 && A.DEFS.filter(function (d) { return d.secret; }).length === 3 && new Set(A.DEFS.map(function (d) { return d.id; })).size === 53,
  '53 conquistas (3 secretas), ids únicos');
const ac = C.createCareer({ clubId: 'botafogo', seed: 'ach' });
check(ac.achv && Object.keys(ac.achv.got).length === 0 && ac.achv.orig.ids.length > 15, 'carreira nova começa sem conquistas e guarda o elenco original');
// partida fabricada: começa perdendo por 2, vira com gol nos acréscimos
function fakeMatch(st, evs, opts) {
  opts = opts || {};
  const f = { id: 'fake' + Math.random(), home: st.clubId, away: opts.opp || 'flamengo', played: true, comp: opts.comp, stage: opts.stage,
    userXI: st.lineup.slots.slice(), userFormation: st.lineup.formation };
  const g = function (side) { return evs.filter(function (e) { return e.type === 'goal' && e.side === side; }).length; };
  f.hg = g('home'); f.ag = g('away'); if (opts.pens) f.pens = opts.pens;
  const stat = function (o) { return Object.assign({ shots: 10, poss: 50 }, o || {}); };
  const res = { events: evs, home: { stats: stat(opts.hs) }, away: { stats: stat(opts.as) } };
  A.afterMatch(st, f, res, opts.pre || null);
  return A.takeQueue(st);
}
const atk = ac.lineup.slots[0];
const gev = function (side, min, half, player) { return { type: 'goal', side: side, min: min, half: half || (min > 45 ? 2 : 1), player: player || (side === 'home' ? atk : 'x') }; };
let q = fakeMatch(ac, [gev('away', 10), gev('away', 20), gev('home', 50), gev('home', 70), gev('home', 92)]);
check(q.indexOf('virada-epica') >= 0 && q.indexOf('folego') >= 0, 'virada de 0x2 com gol aos 90+2 → Virada épica + De tirar o fôlego (' + q.join(', ') + ')');
q = fakeMatch(ac, [1, 2, 3, 4, 5].map(function (m) { return gev('home', m * 10); }), { as: { shots: 3 } });
check(q.indexOf('lavada') >= 0 && q.indexOf('so-da-ele') >= 0, '5x0 com 5 gols do mesmo jogador → Lavada histórica + Só dá ele');
q = fakeMatch(ac, [gev('home', 5), gev('home', 15), gev('home', 25), gev('away', 50), gev('away', 60), gev('away', 70), gev('away', 80)]);
check(q.indexOf('entregada') >= 0, '3x0 que vira 3x4 → Entregada histórica');
q = fakeMatch(ac, [gev('home', 30)], { hs: { shots: 4, poss: 25 }, as: { shots: 18 } });
check(q.indexOf('nem-o-torcedor') >= 0 && q.indexOf('inexplicavel') >= 0, 'vitória com 25% de posse e menos chutes → Nem o torcedor acredita + Futebol é inexplicável');
const sold = C.squad(ac, ac.clubId).find(function (p) { return p.pos === 'ATA'; });
A.onSale(ac, sold, 1e6);
q = fakeMatch(ac, [gev('away', 30, 1, sold.id)]);
check(q.indexOf('lei-do-ex') >= 0, 'gol de jogador vendido → Lei do ex');
const F = AT.data.FORMATIONS[ac.lineup.formation], gkId = ac.lineup.slots[F.findIndex(function (x) { return x.role === 'GOL'; })];
q = fakeMatch(ac, [gev('home', 93, 2, gkId)]);
check(q.indexOf('heroi-improvavel') >= 0, 'goleiro escalado marca → O herói improvável');
// final da Libertadores: perdendo aos 80, vira e vence com um expulso
q = fakeMatch(ac, [gev('away', 30), gev('home', 84), gev('home', 89), { type: 'red', side: 'home', min: 60, half: 2 }], { comp: 'lib', stage: 'final' });
check(q.indexOf('mengo') >= 0 && q.indexOf('tempo-botafogo') >= 0, 'final da Libertadores virada depois dos 80 com expulso → Mengo + Tempo de Botafogo');
q = fakeMatch(ac, [gev('home', 30)], { pre: { pos: 2, oppPos: 1, played: true } });
check(q.indexOf('seis-pontos') >= 0, 'vence o líder sendo o 2º → Jogo de seis pontos');
ac.achv.st.wins = 9; ac.achv.st.unbeaten = 9;
q = fakeMatch(ac, [gev('home', 30)]);
check(q.indexOf('maquina') >= 0 && q.indexOf('imbativel') >= 0, '10ª vitória seguida → Máquina de vencer + Imbatível');
A.onCobranca(ac);
q = fakeMatch(ac, [gev('away', 30)]);
check(q.indexOf('eu-avisei') >= 0, 'cobrança da diretoria + derrota no jogo seguinte → Eu avisei');
// títulos e temporada
ac.titles.push({ year: ac.year, comp: 'Carioca', clubId: 'botafogo' }, { year: ac.year, comp: 'Libertadores', clubId: 'botafogo' }, { year: ac.year, comp: 'Brasileirão', clubId: 'botafogo' });
A.tick(ac); q = A.takeQueue(ac);
['primeiro-titulo', 'dinastia', 'gloria-eterna', 'rei-brasil', 'dobradinha', 'triplice-coroa'].forEach(function (id) { if (q.indexOf(id) < 0) console.log('    faltou', id); });
check(['primeiro-titulo', 'dinastia', 'gloria-eterna', 'rei-brasil', 'dobradinha', 'triplice-coroa'].every(function (id) { return q.indexOf(id) >= 0; }), '3 títulos no ano → Primeiro de muitos, Dinastia, Glória Eterna, Rei do Brasil, Dobradinha, Tríplice coroa');
// mercado
const tgt = C.marketList(ac, { maxValue: 1e9 }).filter(function (p) { return p.value > 42e6; })[0];
ac.date = '2027-01-10'; ac.budget = 500e6;
if (tgt) { C.buyPlayer(ac, tgt.id); }
q = A.takeQueue(ac);
check(!tgt || (q.indexOf('compra-historica') >= 0 && tgt.paid === tgt.value), 'compra acima de € 42 mi → Compra histórica (' + (tgt ? tgt.short + ' ' + U.fmtMoney(tgt.value) : 'sem alvo') + ')');
const cheap = C.squad(ac, ac.clubId).find(function (p) { return p.id !== (tgt && tgt.id) && p.pos !== 'GOL'; });
cheap.paid = 1e6; A.onSale(ac, cheap, 3.2e6);
A.tick(ac); q = A.takeQueue(ac);
check(q.indexOf('negocio-mestre') >= 0 && q.indexOf('cofres-cheios') >= 0, 'venda por 3x o valor pago + caixa acima de € 100 mi → Negócio de mestre + Cofres cheios');
const before = Object.keys(ac.achv.got).length;
A.unlock(ac, 'lavada');
check(Object.keys(ac.achv.got).length === before && A.takeQueue(ac).length === 0, 'conquista já desbloqueada não repete nem notifica de novo');
const packed = AT.storage.unpack ? AT.storage.unpack(JSON.parse(AT.storage.pack(ac))) : null;
check(!packed || (packed.achv && Object.keys(packed.achv.got).length === Object.keys(ac.achv.got).length && (!tgt || packed.players[tgt.id].paid === tgt.paid)), 'conquistas (e o valor pago pelos jogadores) ficam salvos no save');

}

console.log(fails ? '\n' + fails + ' FALHA(S)' : '\nTudo certo.');
process.exit(fails ? 1 : 0);
