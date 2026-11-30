/* Conquistas: regras, XP e contadores. Sem DOM.
   Desbloqueios ficam em s.achv.got (permanente no save) e entram em s.achv.queue para a notificação na tela. */
(function (AT) {
  'use strict';
  const U = AT.util;
  function C() { return AT.career; }

  // raridade → XP
  const TIERS = { bronze: 50, prata: 100, ouro: 250, platina: 500, secreta: 750 };
  const CATS = { titulos: 'Títulos', partidas: 'Partidas', mercado: 'Mercado', carreira: 'Carreira', zoeira: 'Momentos inesquecíveis', secretas: 'Secretas' };

  // [id, nome, descrição, ícone, raridade, categoria, secreta?]
  const DEFS = [
    ['primeiro-titulo', 'Primeiro de muitos', 'Ganhe seu primeiro título', '🏆', 'bronze', 'titulos'],
    ['dinastia', 'O começo de uma dinastia', 'Conquiste 3 títulos', '👑', 'prata', 'titulos'],
    ['colecionador', 'Colecionador de taças', 'Conquiste 5 títulos', '🏺', 'ouro', 'titulos'],
    ['sala-respeito', 'Uma sala de respeito', 'Conquiste 10 títulos', '🏛️', 'platina', 'titulos'],
    ['rei-brasil', 'Rei do Brasil', 'Ganhe o Brasileirão', '🇧🇷', 'ouro', 'titulos'],
    ['gloria-eterna', 'Glória Eterna', 'Ganhe a Libertadores', '🌎', 'platina', 'titulos'],
    ['continente', 'O continente é nosso', 'Ganhe a Sul-Americana', '🧭', 'ouro', 'titulos'],
    ['dobradinha', 'Dobradinha', 'Ganhe 2 títulos na mesma temporada', '✌️', 'prata', 'titulos'],
    ['temporada-perfeita', 'Temporada perfeita', 'Ganhe todas as competições que disputar numa temporada (mínimo de duas)', '💎', 'platina', 'titulos'],
    ['triplice-coroa', 'Tríplice coroa', 'Conquiste 3 títulos na mesma temporada', '🔱', 'ouro', 'titulos'],

    ['lavada', 'Lavada histórica', 'Vença uma partida por 5 ou mais gols de diferença', '🌊', 'prata', 'partidas'],
    ['respeita-camisa', 'Respeita a camisa', 'Vença um clube com força 15+ pontos acima da sua', '🛡️', 'ouro', 'partidas'],
    ['imbativel', 'Imbatível', 'Fique 10 jogos sem perder', '🧱', 'prata', 'partidas'],
    ['maquina', 'Máquina de vencer', 'Vença 10 jogos consecutivos', '⚙️', 'ouro', 'partidas'],
    ['muralha', 'Muralha', 'Fique 5 jogos seguidos sem sofrer gols', '🧤', 'prata', 'partidas'],
    ['virada-epica', 'Virada épica', 'Vire uma partida após estar perdendo por 2 gols', '🔄', 'ouro', 'partidas'],
    ['folego', 'De tirar o fôlego', 'Ganhe uma partida com gol nos acréscimos', '⏱️', 'prata', 'partidas'],
    ['seis-pontos', 'Jogo de seis pontos', 'Vença um adversário direto pela liderança do Brasileirão', '⚔️', 'prata', 'partidas'],
    ['ate-o-fim', 'Campeão até o fim', 'Garanta o Brasileirão na última rodada', '🏁', 'ouro', 'partidas'],
    ['consistencia', 'Consistência', 'Termine um Brasileirão com 75% ou mais de aproveitamento', '📈', 'ouro', 'partidas'],

    ['negocio-mestre', 'Negócio de mestre', 'Venda um jogador por 3x o valor de compra', '🤝', 'ouro', 'mercado'],
    ['cofres-cheios', 'Cofres cheios', 'Acumule € 100 milhões de orçamento', '💰', 'ouro', 'mercado'],
    ['pe-no-chao', 'Pé no chão', 'Termine uma janela de transferências sem gastar nada', '🧘', 'bronze', 'mercado'],
    ['mao-de-vaca', 'Mão de vaca', 'Complete uma temporada sem contratar', '🐄', 'prata', 'mercado'],
    ['as-compras', 'Às compras!', 'Contrate 5 jogadores em uma janela', '🛒', 'prata', 'mercado'],
    ['renovacao', 'Renovação completa', 'Troque 50% do elenco que você recebeu ao chegar', '♻️', 'ouro', 'mercado'],
    ['emprestimos', 'Rei dos empréstimos', 'Tenha 5 jogadores emprestados ao mesmo tempo', '📦', 'prata', 'mercado'],
    ['venda-historica', 'Venda histórica', 'Venda um jogador por mais de € 88 milhões', '💸', 'platina', 'mercado'],
    ['compra-historica', 'Compra histórica', 'Compre um jogador por mais de € 42 milhões', '🧾', 'platina', 'mercado'],

    ['primeira-temporada', 'Estamos apenas começando', 'Complete sua primeira temporada', '🌱', 'bronze', 'carreira'],
    ['mais-um-ano', 'Fica mais um ano!', 'Complete 3 temporadas no mesmo clube', '📅', 'prata', 'carreira'],
    ['longo-prazo', 'Projeto de longo prazo', 'Complete 5 temporadas no mesmo clube', '🏗️', 'ouro', 'carreira'],
    ['uma-era', 'Uma era', 'Complete 10 temporadas no mesmo clube', '🗿', 'platina', 'carreira'],
    ['uma-camisa', 'Homem de uma só camisa', 'Complete 5 temporadas sem nunca trocar de clube', '👕', 'ouro', 'carreira'],
    ['novo-desafio', 'Novo desafio', 'Troque de clube pela primeira vez', '🧳', 'bronze', 'carreira'],
    ['andarilho', 'Andarilho', 'Treine 3 clubes diferentes', '🗺️', 'prata', 'carreira'],
    ['legado', 'Legado', 'Acumule 100 vitórias na carreira', '🎖️', 'ouro', 'carreira'],
    ['historia', 'História sendo escrita', 'Dispute 250 partidas', '📖', 'prata', 'carreira'],
    ['lenda', 'Lenda', 'Dispute 500 partidas', '🌟', 'platina', 'carreira'],

    ['nao-queria-entrar', 'A bola não queria entrar', 'Termine uma partida com 15+ finalizações e não marque', '🥅', 'bronze', 'zoeira'],
    ['entregada', 'Entregada histórica', 'Perca uma partida após estar vencendo por 3 gols', '🫠', 'prata', 'zoeira'],
    ['que-fase', 'Que fase, hein?', 'Perca 5 jogos consecutivos', '🌧️', 'bronze', 'zoeira'],
    ['preocupado', 'Tô começando a ficar preocupado', 'Fique 10 partidas sem vencer', '😰', 'bronze', 'zoeira'],
    ['meu-deus', 'Meu Deus, o que foi isso?', 'Sofra uma derrota por 6+ gols', '😱', 'prata', 'zoeira'],
    ['lei-do-ex', 'Lei do ex', 'Tome um gol de um jogador que você vendeu', '💔', 'prata', 'zoeira'],
    ['heroi-improvavel', 'O herói improvável', 'Seu goleiro marca um gol', '🦸', 'ouro', 'zoeira'],
    ['so-da-ele', 'Só dá ele', 'Um jogador seu marca 5 gols em uma partida', '🔥', 'ouro', 'zoeira'],
    ['eu-avisei', 'Eu avisei', 'Receba uma cobrança da diretoria e perca o jogo seguinte', '☝️', 'bronze', 'zoeira'],
    ['nem-o-torcedor', 'Nem o torcedor acredita', 'Ganhe um jogo com menos de 30% de posse de bola', '🙈', 'prata', 'zoeira'],
    ['inexplicavel', 'Futebol é inexplicável', 'Ganhe uma partida tendo menos finalizações que o adversário', '🤷', 'bronze', 'zoeira'],

    ['tempo-botafogo', 'Tempo de Botafogo', 'Vença a final da Libertadores com um jogador expulso', '⭐', 'secreta', 'secretas', true],
    ['coringao', 'Coringão', 'Conquiste a Libertadores sem perder nenhuma partida', '🦅', 'secreta', 'secretas', true],
    ['mengo', 'Mengo', 'Vire a final da Libertadores nos últimos 10 minutos', '🔴', 'secreta', 'secretas', true]
  ].map(function (d) { return { id: d[0], name: d[1], desc: d[2], icon: d[3], tier: d[4], cat: d[5], secret: !!d[6], xp: TIERS[d[4]] }; });
  const BY_ID = {}; DEFS.forEach(function (d) { BY_ID[d.id] = d; });

  // ---------- estado ----------
  function ensure(s) {
    if (s.achv) return s.achv;
    const a = s.achv = { got: {}, queue: [], st: { unbeaten: 0, wins: 0, clean: 0, losses: 0, winless: 0 },
      season: { comps: [], buys: 0 }, win: null, sold: [], orig: null };
    snapshotSquad(s);
    // saves antigos: o que já aconteceu na carreira desbloqueia sem notificar (não dá para refazer o passado)
    a.silent = true; tick(s); a.silent = false;
    return a;
  }
  function snapshotSquad(s) { s.achv.orig = { clubId: s.clubId, ids: C().squad(s, s.clubId).map(function (p) { return p.id; }) }; }

  function unlock(s, id) {
    const a = s.achv || ensure(s);
    if (a.got[id] || !BY_ID[id]) return false;
    a.got[id] = { d: s.date, club: s.clubId };
    if (!a.silent) a.queue.push(id);
    return true;
  }
  function has(s, id) { return !!(s.achv && s.achv.got[id]); }
  function xp(s) { const a = s.achv || {}; return Object.keys(a.got || {}).reduce(function (t, id) { return t + (BY_ID[id] ? BY_ID[id].xp : 0); }, 0); }
  function takeQueue(s) { const a = s.achv; if (!a || !a.queue.length) return []; const q = a.queue.slice(); a.queue = []; return q; }

  // ---------- partida ----------
  function compKey(f) { return f.comp && f.comp !== 'brasileirao' ? f.comp : 'br'; }

  // chamado antes da simulação (posição na tabela antes do jogo)
  function preMatch(s, f) {
    if (f.comp && f.comp !== 'brasileirao') return null;
    const t = C().table(s), me = s.clubId, opp = f.home === me ? f.away : f.home;
    const pm = t.findIndex(function (r) { return r.clubId === me; }) + 1, po = t.findIndex(function (r) { return r.clubId === opp; }) + 1;
    const playedAny = t.some(function (r) { return r.j > 0; });
    return { pos: pm, oppPos: po, played: playedAny };
  }

  // linha do tempo do placar (do ponto de vista do usuário)
  function goalLine(res, side) {
    return res.events.filter(function (e) { return e.type === 'goal' && e.half !== 5; }).map(function (e) {
      return { mine: e.side === side, half: e.half, min: e.min, player: e.player };
    });
  }

  function afterMatch(s, f, res, pre) {
    const a = ensure(s), me = s.clubId, home = f.home === me, side = home ? 'home' : 'away', oside = home ? 'away' : 'home';
    const gf = home ? f.hg : f.ag, ga = home ? f.ag : f.hg;
    const pensWin = f.pens ? (home ? f.pens.home > f.pens.away : f.pens.away > f.pens.home) : null;
    const won = gf > ga, lost = gf < ga;
    const my = s.clubs[me], opp = s.clubs[home ? f.away : f.home];
    const st = a.st, myS = res[side].stats, opS = res[oside].stats;
    const prevCobranca = a.cobranca; a.cobranca = null;

    // sequências (empate nos pênaltis conta como empate)
    st.unbeaten = lost ? 0 : st.unbeaten + 1;
    st.wins = won ? st.wins + 1 : 0;
    st.clean = ga === 0 ? st.clean + 1 : 0;
    st.losses = lost ? st.losses + 1 : 0;
    st.winless = won ? 0 : st.winless + 1;
    if (st.unbeaten >= 10) unlock(s, 'imbativel');
    if (st.wins >= 10) unlock(s, 'maquina');
    if (st.clean >= 5) unlock(s, 'muralha');
    if (st.losses >= 5) unlock(s, 'que-fase');
    if (st.winless >= 10) unlock(s, 'preocupado');
    const ck = compKey(f);
    if (a.season.comps.indexOf(ck) < 0) a.season.comps.push(ck);

    if (gf - ga >= 5) unlock(s, 'lavada');
    if (ga - gf >= 6) unlock(s, 'meu-deus');
    if (won && opp.strength - my.strength >= 15) unlock(s, 'respeita-camisa');
    if (myS.shots >= 15 && gf === 0) unlock(s, 'nao-queria-entrar');
    if (won && myS.poss < 30) unlock(s, 'nem-o-torcedor');
    if (won && myS.shots < opS.shots) unlock(s, 'inexplicavel');
    if (lost && prevCobranca) unlock(s, 'eu-avisei');

    // placar minuto a minuto
    const goals = goalLine(res, side);
    let mg = 0, og = 0, worst = 0, best = 0, behindAt80 = false, lastLead = null;
    const scorers = {};
    goals.forEach(function (g) {
      const before = mg - og;
      if (g.mine) { mg++; scorers[g.player] = (scorers[g.player] || 0) + 1; } else og++;
      const d = mg - og;
      worst = Math.min(worst, d); best = Math.max(best, d);
      if (before <= 0 && d > 0) lastLead = g;   // gol que colocou o time na frente
      else if (d <= 0) lastLead = null;          // perdeu a vantagem
    });
    // estava atrás no placar aos 80'?
    let m80 = 0, o80 = 0;
    goals.forEach(function (g) { if (g.half <= 2 && g.min <= 80) { if (g.mine) m80++; else o80++; } });
    behindAt80 = m80 < o80;
    if (won && worst <= -2) unlock(s, 'virada-epica');
    if (lost && best >= 3) unlock(s, 'entregada');
    if (won && lastLead && ((lastLead.half === 2 && lastLead.min > 90) || (lastLead.half === 1 && lastLead.min > 45))) unlock(s, 'folego');
    // quem estava no gol: a posição na escalação (não a posição de origem do atleta)
    const F = AT.data.FORMATIONS[f.userFormation] || null;
    const keeperId = F && f.userXI ? f.userXI[F.findIndex(function (x) { return x.role === 'GOL'; })] : null;
    Object.keys(scorers).forEach(function (pid) {
      if (scorers[pid] >= 5) unlock(s, 'so-da-ele');
      if (pid === keeperId) unlock(s, 'heroi-improvavel');
    });
    if (goals.some(function (g) { return !g.mine && a.sold.indexOf(g.player) >= 0; })) unlock(s, 'lei-do-ex');
    if (won && pre && pre.played && ((pre.pos === 1 && pre.oppPos === 2) || (pre.pos === 2 && pre.oppPos === 1))) unlock(s, 'seis-pontos');

    // finais de Libertadores (secretas)
    if (f.comp === 'lib' && f.stage === 'final') {
      const champion = pensWin != null ? pensWin : won;
      if (champion && res.events.some(function (e) { return e.type === 'red' && e.side === side; })) unlock(s, 'tempo-botafogo');
      if (won && behindAt80) unlock(s, 'mengo');
    }
    careerCounts(s);
  }

  // ---------- checagens gerais (fim do dia, virada do mês) ----------
  function careerCounts(s) {
    if (AT.coach) {
      const t = AT.coach.total(s);
      if (t.v >= 100) unlock(s, 'legado');
      if (t.j >= 250) unlock(s, 'historia');
      if (t.j >= 500) unlock(s, 'lenda');
      const clubs = {}; AT.coach.stints(s).forEach(function (x) { clubs[x.clubId] = 1; });
      if (Object.keys(clubs).length >= 2) unlock(s, 'novo-desafio');
      if (Object.keys(clubs).length >= 3) unlock(s, 'andarilho');
    }
  }
  function tick(s) {
    const a = s.achv || ensure(s);
    const titles = s.titles || [];
    if (titles.length >= 1) unlock(s, 'primeiro-titulo');
    if (titles.length >= 3) unlock(s, 'dinastia');
    if (titles.length >= 5) unlock(s, 'colecionador');
    if (titles.length >= 10) unlock(s, 'sala-respeito');
    const byYear = {};
    titles.forEach(function (t) {
      byYear[t.year] = (byYear[t.year] || 0) + 1;
      if (t.comp === 'Brasileirão') unlock(s, 'rei-brasil');
      if (t.comp === 'Sul-Americana') unlock(s, 'continente');
      if (t.comp === 'Libertadores') {
        unlock(s, 'gloria-eterna');
        if (t.year === s.year && !has(s, 'coringao') && libUnbeaten(s, t.clubId || s.clubId)) unlock(s, 'coringao');
      }
    });
    Object.keys(byYear).forEach(function (y) { if (byYear[y] >= 2) unlock(s, 'dobradinha'); if (byYear[y] >= 3) unlock(s, 'triplice-coroa'); });
    if (s.leagueTitle && s.leagueTitle.clubId === s.clubId && s.leagueTitle.year === s.year && s.leagueTitle.left === 0) unlock(s, 'ate-o-fim');
    if (s.budget >= 100e6) unlock(s, 'cofres-cheios');
    const loaned = C().squad(s, s.clubId).filter(function (p) { return p.status === 'emprestado'; }).length;
    if (loaned >= 5) unlock(s, 'emprestimos');
    if (a.orig && a.orig.clubId === s.clubId && a.orig.ids.length) {
      const now = s.clubs[s.clubId].squad;
      const gone = a.orig.ids.filter(function (id) { return now.indexOf(id) < 0; }).length;
      if (gone / a.orig.ids.length >= 0.5) unlock(s, 'renovacao');
    }
    // temporadas encerradas (histórico)
    const hist = s.history || [];
    if (hist.length >= 1) unlock(s, 'primeira-temporada');
    let same = 0;
    for (let i = hist.length - 1; i >= 0 && hist[i].clubId === s.clubId; i--) same++;
    if (same >= 3) unlock(s, 'mais-um-ano');
    if (same >= 5) unlock(s, 'longo-prazo');
    if (same >= 10) unlock(s, 'uma-era');
    if (hist.length >= 5 && AT.coach && AT.coach.stints(s).length === 1) unlock(s, 'uma-camisa');
    hist.forEach(function (h) {
      const j = h.v + h.e + h.d;
      if (j >= 30 && (h.v * 3 + h.e) / (j * 3) >= 0.75) unlock(s, 'consistencia');
    });
    careerCounts(s);
  }
  // Libertadores do ano sem nenhuma derrota no tempo normal/prorrogação
  function libUnbeaten(s, clubId) {
    const cup = s.cups && s.cups.lib;
    if (!cup || !cup.fixtures) return false;
    const mine = cup.fixtures.filter(function (f) { return f.played && (f.home === clubId || f.away === clubId); });
    return mine.length > 0 && mine.every(function (f) { const h = f.home === clubId; return (h ? f.hg : f.ag) >= (h ? f.ag : f.hg); });
  }

  // ---------- mercado ----------
  function onBuy(s, p, price) {
    const a = ensure(s);
    const key = p.boughtIn || null;
    if (!a.win || a.win.key !== key) a.win = { key: key, spent: 0, buys: 0 };
    a.win.spent += price; a.win.buys++;
    a.season.buys++;
    p.paid = price; // valor de compra fica guardado (o "boughtFor" some quando a janela fecha)
    if (a.win.buys >= 5) unlock(s, 'as-compras');
    if (price > 42e6) unlock(s, 'compra-historica');
  }
  function onSale(s, p, price) {
    const a = ensure(s);
    if (a.sold.indexOf(p.id) < 0) a.sold.push(p.id);
    if (a.sold.length > 300) a.sold.splice(0, a.sold.length - 300);
    if (p.paid && price >= p.paid * 3) unlock(s, 'negocio-mestre');
    if (price > 88e6) unlock(s, 'venda-historica');
    if (s.budget >= 100e6) unlock(s, 'cofres-cheios');
  }
  function onWindowClose(s, w) {
    const a = ensure(s);
    const key = U.isoYear(s.date) + '-' + w.id;
    if (!a.win || a.win.key !== key || a.win.spent === 0) unlock(s, 'pe-no-chao');
    a.win = null;
    tick(s);
  }
  // virada do ano: antes de zerar os contadores da temporada
  function onRollover(s, year) {
    const a = ensure(s);
    const comps = a.season.comps;
    const won = (s.titles || []).filter(function (t) { return t.year === year && (t.clubId || s.clubId) === s.clubId; }).length;
    if (comps.length >= 2 && won >= comps.length) unlock(s, 'temporada-perfeita');
    if (a.season.buys === 0 && s.history.length && s.history[s.history.length - 1].clubId === s.clubId) unlock(s, 'mao-de-vaca');
    a.season = { comps: [], buys: 0 };
    tick(s);
  }
  function onCancelBuy(s, p, price) {
    const a = ensure(s);
    if (a.win) { a.win.spent = Math.max(0, a.win.spent - price); a.win.buys = Math.max(0, a.win.buys - 1); }
    a.season.buys = Math.max(0, a.season.buys - 1);
    delete p.paid;
  }
  function onClubChange(s) { const a = ensure(s); snapshotSquad(s); a.season.buys = 0; tick(s); }
  function onCobranca(s) { ensure(s).cobranca = true; }

  AT.ach = { DEFS, BY_ID, TIERS, CATS, ensure, unlock, has, xp, takeQueue, preMatch, afterMatch, tick, onBuy, onCancelBuy, onSale, onWindowClose, onRollover, onClubChange, onCobranca };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
