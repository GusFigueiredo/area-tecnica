/* Diagnóstico de balanceamento (node tests/balance.js) */
'use strict';
const path = require('path');
['util', 'data', 'continental', 'realdata', 'realdata_cont', 'realdata_world', 'generate', 'engine', 'season', 'career', 'events', 'cups', 'domestic', 'world', 'press', 'market', 'coach'].forEach(function (f) {
  require(path.join(__dirname, '..', 'js', 'core', f + '.js'));
});
const AT = globalThis.AT, C = AT.career, E = AT.engine;

function xiAvg(s, id) {
  const c = s.clubs[id];
  const f = id === s.clubId ? s.lineup.formation : c.formation;
  const ids = id === s.clubId ? s.lineup.slots : E.autoLineup(f, C.available(s, id));
  const v = ids.filter(Boolean).map(function (x) { return s.players[x].ovr; });
  return v.reduce(function (a, b) { return a + b; }, 0) / v.length;
}
function playSeason(s) {
  const y = s.year; let g = 0;
  while (s.year === y && g++ < 800) {
    if (C.todayUserFixture(s)) C.playUserMatch(s);
    s.events.pending = []; s.board.confidence = 70; // sem demissão no teste
    C.advanceOneDay(s);
  }
}

// 1) Time dominante: todos os jogadores com no mínimo 82
const N = +(process.argv[2] || 20);
let titles = 0; const pos = []; let gap = 0;
for (let i = 0; i < N; i++) {
  const s = C.createCareer({ clubId: 'botafogo', seed: 'dom' + i });
  C.squad(s, 'botafogo').forEach(function (p) { p.ovr = Math.max(p.ovr, 82); p.ovrStart = p.ovr; });
  C.ensureLineup(s, true);
  const others = C.leagueIds(s).filter(function (id) { return id !== 'botafogo'; }).map(function (id) { return xiAvg(s, id); }).sort(function (a, b) { return b - a; });
  gap += xiAvg(s, 'botafogo') - others[0];
  playSeason(s);
  const h = s.history[s.history.length - 1];
  pos.push(h.pos); if (h.pos === 1) titles++;
}
console.log('Botafogo 82+ (vantagem média de XI sobre o 2º melhor: ' + (gap / N).toFixed(1) + '): títulos ' + titles + '/' + N + ' | posições ' + pos.join(' '));

// 2) Inflação da liga ao longo dos anos
if (process.argv[3] === 'drift') {
  const s = C.createCareer({ clubId: 'botafogo', seed: 'drift' });
  for (let k = 0; k < 6; k++) {
    const avgs = C.leagueIds(s).map(function (id) { return xiAvg(s, id); });
    console.log(s.year + ': média dos XI da liga ' + (avgs.reduce(function (a, b) { return a + b; }, 0) / avgs.length).toFixed(1) +
      ' | melhor ' + Math.max.apply(null, avgs).toFixed(1) + ' | pior ' + Math.min.apply(null, avgs).toFixed(1));
    playSeason(s);
  }
}
