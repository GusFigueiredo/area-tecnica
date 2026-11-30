// Estaduais, Supercopa, Intercontinental e Mundial: 3 temporadas (2027–2029) com o usuário no Flamengo.
const path = require('path');
['util', 'data', 'continental', 'realdata', 'realdata_cont', 'realdata_world', 'generate', 'engine', 'season', 'career', 'events', 'cups', 'domestic', 'world', 'press', 'market', 'coach', 'achievements', 'lz', 'storage']
  .forEach(function (f) { require(path.join(__dirname, '..', 'js', 'core', f + '.js')); });
const AT = globalThis.AT, C = AT.career, K = AT.continental;
let fails = 0;
function check(ok, msg) { console.log((ok ? '  ok: ' : '  FALHA: ') + msg); if (!ok) fails++; }

const s = C.createCareer({ clubId: 'flamengo', seed: 'comp', coach: 'Teste' });
check(s.cups.est && s.cups.est.groups.length === 8 && s.cups.est.groups.every(function (g) { return g.clubs.length === 8; }), '8 estaduais com 8 clubes');
check(s.cups.sup && s.cups.sup.fixtures.length === 1, 'Supercopa marcada (' + s.cups.sup.fixtures[0].date + ')');
check(s.cups.int && s.cups.int.stage === 'wait' && !s.cups.mun, 'Intercontinental aguardando; sem Mundial em 2027');
// nenhum clube com dois jogos no mesmo dia
function clashes(st) {
  const by = {};
  C.userFixtures(st).length; // força o cálculo
  const all = AT.cups.allFixtures(st).concat(st.fixtures || []);
  let n = 0;
  all.forEach(function (f) { [f.home, f.away].forEach(function (id) { const k = id + '@' + f.date; if (by[k]) n++; by[k] = true; }); });
  return n;
}
check(clashes(s) === 0, 'sem clube com dois jogos no mesmo dia (início de 2027)');
// pênaltis coerentes: só no jogo que decide o confronto, só com empate no agregado, e quem vence nos pênaltis avança
const pk = { idaComPens: 0, pensSemEmpate: 0, empateSemPens: 0, vencedorErrado: 0, decididos: 0 };
function auditPens(st) {
  Object.keys(st.cups || {}).forEach(function (k) {
    const cup = st.cups[k];
    Object.keys(cup.ties || {}).forEach(function (stg) {
      cup.ties[stg].forEach(function (t) {
        if (t.audited || !t.winner) return;
        const fx = t.legs.map(function (id) { return cup.fixtures.find(function (f) { return f.id === id; }); });
        if (!fx.every(function (f) { return f && f.played; })) return;
        t.audited = true;
        const last = fx[fx.length - 1];
        const aA = fx.length === 1 ? last.hg : fx[0].hg + fx[1].ag, aB = fx.length === 1 ? last.ag : fx[0].ag + fx[1].hg;
        fx.slice(0, -1).forEach(function (f) { if (f.pens) pk.idaComPens++; });
        if (last.pens && aA !== aB) pk.pensSemEmpate++;
        if (!last.pens && aA === aB) pk.empateSemPens++;
        if (last.pens && aA === aB) {
          pk.decididos++;
          if ((last.pens.home > last.pens.away ? last.home : last.away) !== t.winner) pk.vencedorErrado++;
        }
      });
    });
  });
}
let guard = 0, maxClash = 0;
while (s.date < '2030-01-02' && guard++ < 5000) {
  auditPens(s);
  if (s.events) s.events.pending.slice().forEach(function (p) { if (p.choices) AT.events.choose(s, p.uid, p.choices[0].value); else AT.events.ack(s, p.uid); });
  if (C.todayUserFixture(s)) C.playUserMatch(s);
  C.advanceOneDay(s);
  if (s.date.slice(5) === '07-01') maxClash = Math.max(maxClash, clashes(s));
}
check(maxClash === 0, 'sem choque de datas no meio dos anos');
check(pk.decididos > 20 && !pk.idaComPens && !pk.pensSemEmpate && !pk.empateSemPens && !pk.vencedorErrado,
  'pênaltis coerentes em todas as copas (' + pk.decididos + ' confrontos nos pênaltis): ' + JSON.stringify(pk));
const h = s.cupHistory;
check(h.length === 3, '3 temporadas no histórico');
check(h.every(function (x) { return x.est && Object.keys(x.est.champions).length === 8; }), 'campeões dos 8 estaduais todo ano');
check(h.every(function (x) { return x.sup && x.sup.champion; }), 'Supercopa decidida todo ano');
check(h.every(function (x) { return x.int && x.int.champion && x.int.runnerUp; }), 'Intercontinental decidida todo ano: ' + h.map(function (x) { return s.clubs[x.int.champion].name; }).join(', '));
const mun = h.find(function (x) { return x.mun; });
check(mun && mun.year === 2029 && mun.mun.champion, 'Mundial de Clubes 2029: ' + (mun && s.clubs[mun.mun.champion].name));
check(Object.keys(s.world.champs).length >= 5, 'campeões continentais registrados (' + Object.keys(s.world.champs).join(', ') + ')');
const season = AT.season.roundDates(2029, 38);
check(season[season.length - 1] < '2029-12-12', 'Brasileirão 2029 (ano de Mundial) termina em ' + season[season.length - 1]);
console.log(fails ? fails + ' falha(s).' : 'Tudo certo.');
process.exit(fails ? 1 : 0);
