/* Eventos inesperados e confiança da diretoria. Sem DOM.
   Cada evento: gatilho → pedido verificável → prazo → recompensa/punição (ou uma escolha).
   Estado no save: s.board.confidence e s.events { active, pending, cooldown, lastBig, seq }. */
(function (AT) {
  'use strict';
  const U = AT.util, D = AT.data;
  function C() { return AT.career; }

  const OFENSIVOS = ['pressao', 'pontas', 'meio'];
  const DEFENSIVOS = ['retranca', 'contra'];
  const SECTORS = {
    GOL: { name: 'goleiro', label: 'o gol', pos: ['GOL'] },
    DEF: { name: 'defensor', label: 'a defesa', pos: ['ZAG', 'LD', 'LE'] },
    MEI: { name: 'meio-campista', label: 'o meio-campo', pos: ['VOL', 'MEI'] },
    ATA: { name: 'atacante', label: 'o ataque', pos: ['ATA', 'PE', 'PD'] }
  };
  function sectorOf(pos) { return Object.keys(SECTORS).find(function (k) { return SECTORS[k].pos.indexOf(pos) >= 0; }); }

  // ---------- Estado e utilidades ----------
  function ensure(s) {
    if (!s.board) s.board = { confidence: 60 };
    if (!s.events) s.events = { active: [], pending: [], cooldown: {}, lastBig: null, seq: 0 };
    return s.events;
  }
  function confidence(s) { ensure(s); return s.board.confidence; }
  function conf(s, delta) { ensure(s); s.board.confidence = U.clamp(Math.round(s.board.confidence + delta), 0, 100); }
  function rngFor(s, tag) { return U.createRng('ev:' + s.seed + ':' + s.date + ':' + tag); }
  function played(s) { return C().userFixtures(s).filter(function (f) { return f.played; }); }
  function result(s, f) {
    const home = f.home === s.clubId;
    const gf = home ? f.hg : f.ag, ga = home ? f.ag : f.hg;
    return { f: f, gf: gf, ga: ga, r: gf > ga ? 'V' : gf < ga ? 'D' : 'E', pts: gf > ga ? 3 : gf === ga ? 1 : 0 };
  }
  function lastResults(s, n) { return played(s).slice(-n).map(function (f) { return result(s, f); }); }
  function base(s) { return s.clubs[s.clubId].budget; }
  function money(v) { return Math.max(5e5, Math.round(v / 5e5) * 5e5); }
  function club(s) { return s.clubs[s.clubId]; }
  function strengthRank(s) {
    const ids = C().leagueIds(s).sort(function (a, b) { return s.clubs[b].strength - s.clubs[a].strength; });
    return ids.indexOf(s.clubId) + 1;
  }
  function sinceCreated(s, a) { return played(s).slice(a.startPlayed); }
  function inXI(f, pid) { return (f.userXI || []).indexOf(pid) >= 0; }
  function userPlayer(s, pid) { const p = s.players[pid]; return p && p.clubId === s.clubId ? p : null; }

  // ---------- Frequência ----------
  function canStart(s, type, o) {
    const E = ensure(s);
    o = o || {};
    if (E.active.some(function (a) { return a.type === type; })) return false;
    if (E.cooldown[type] && s.date < E.cooldown[type]) return false;
    if (o.category && E.cooldown['cat:' + o.category] && s.date < E.cooldown['cat:' + o.category]) return false;
    if (o.challenge && E.active.filter(function (a) { return a.challenge; }).length >= 2) return false;
    if (!o.urgent && E.lastBig && U.daysBetween(E.lastBig, s.date) < 14) return false;
    return true;
  }

  // Cria o evento: abre a tela especial (pendente), registra na Imprensa e, se for desafio, acompanha o prazo.
  function start(s, spec) {
    const E = ensure(s);
    E.cooldown[spec.type] = U.addDays(s.date, spec.cooldown || 60);
    if (spec.category) E.cooldown['cat:' + spec.category] = U.addDays(s.date, spec.categoryCooldown || 45);
    E.lastBig = s.date;
    const uid = ++E.seq;
    if (spec.challenge || spec.restriction) {
      E.active.push({
        uid: uid, type: spec.type, challenge: !!spec.challenge, title: spec.title, body: spec.body, created: s.date,
        startPlayed: played(s).length, deadline: spec.deadline, params: spec.params || {},
        reward: spec.reward || {}, penalty: spec.penalty || {}
      });
    }
    if (spec.apply) spec.apply();
    if (spec.type === 'cobranca' && AT.ach) AT.ach.onCobranca(s);
    E.pending.push({
      uid: uid, type: spec.type, tone: spec.tone || 'desafio', eyebrow: spec.eyebrow, title: spec.title, body: spec.body,
      details: spec.details || detailsFor(s, spec), choices: spec.choices || null, params: spec.params || {}, blocking: !!spec.blocking
    });
    C().addNews(s, spec.newsTag || 'DIRETORIA', spec.title, spec.body);
    return uid;
  }

  function deadlineText(s, dl) {
    if (!dl) return '';
    if (dl.matches) return 'Prazo: próximos ' + dl.matches + ' jogos';
    if (dl.date) return 'Prazo: até ' + U.fmtDateShort(dl.date);
    return '';
  }
  function detailsFor(s, spec) {
    const out = [];
    if (spec.deadline) out.push(deadlineText(s, spec.deadline));
    const r = spec.reward || {}, p = spec.penalty || {};
    const rew = [];
    if (r.conf) rew.push('confiança +' + r.conf);
    if (r.money) rew.push('+' + U.fmtMoney(r.money) + ' no orçamento');
    if (r.bump) rew.push('overall +' + r.bump + ' para o jogador');
    if (rew.length) out.push('Se cumprir: ' + rew.join(', '));
    if (p.conf) out.push('Se falhar: confiança -' + p.conf);
    if (p.fired) out.push('Se falhar: demissão');
    return out;
  }

  // ---------- Definições de desafio (avaliação) ----------
  function pointsChallenge(n) {
    return {
      evaluate: function (s, a) {
        const ms = sinceCreated(s, a).slice(0, n).map(function (f) { return result(s, f); });
        const pts = ms.reduce(function (x, m) { return x + m.pts; }, 0);
        if (pts >= a.params.need) return 'ok';
        if (pts + 3 * (n - ms.length) < a.params.need) return 'fail';
        return null;
      },
      progress: function (s, a) {
        const ms = sinceCreated(s, a).slice(0, n).map(function (f) { return result(s, f); });
        return ms.reduce(function (x, m) { return x + m.pts; }, 0) + ' de ' + a.params.need + ' pontos · ' + ms.length + '/' + n + ' jogos';
      }
    };
  }
  function tacticChallenge(n, ok) {
    return {
      evaluate: function (s, a) {
        const ms = sinceCreated(s, a);
        for (let i = 0; i < Math.min(n, ms.length); i++) if (!ok(ms[i].userTactic, a)) return 'fail';
        return ms.length >= n ? 'ok' : null;
      },
      progress: function (s, a) { return Math.min(n, sinceCreated(s, a).length) + '/' + n + ' jogos cumpridos'; }
    };
  }
  const DEFS = {
    cobranca: pointsChallenge(3),
    ultimato: pointsChallenge(3),
    verba_condicionada: {
      evaluate: function (s, a) {
        const ms = sinceCreated(s, a).slice(0, 3).map(function (f) { return result(s, f); });
        if (ms.some(function (m) { return m.r === 'D'; })) return 'fail';
        return ms.length >= 3 ? 'ok' : null;
      },
      progress: function (s, a) { return Math.min(3, sinceCreated(s, a).length) + '/3 jogos sem perder'; }
    },
    mudanca_tatica: tacticChallenge(2, function (t, a) { return t !== a.params.avoid; }),
    estilo_ofensivo: tacticChallenge(2, function (t) { return OFENSIVOS.indexOf(t) >= 0; }),
    estilo_defensivo: tacticChallenge(2, function (t) { return DEFENSIVOS.indexOf(t) >= 0; }),
    mudanca_escalacao: {
      evaluate: function (s, a) {
        const f = sinceCreated(s, a)[0];
        if (!f) return null;
        const changes = (f.userXI || []).filter(function (id) { return id && a.params.lastXI.indexOf(id) < 0; }).length;
        return changes >= 3 ? 'ok' : 'fail';
      },
      progress: function () { return 'Vale para o próximo jogo'; }
    },
    jovem_promessa: {
      evaluate: function (s, a) {
        if (!userPlayer(s, a.params.pid)) return 'fail';
        const ms = sinceCreated(s, a).slice(0, 4);
        const starts = ms.filter(function (f) { return inXI(f, a.params.pid); }).length;
        if (starts >= 2) return 'ok';
        if (starts + (4 - ms.length) < 2) return 'fail';
        return null;
      },
      progress: function (s, a) {
        const ms = sinceCreated(s, a).slice(0, 4);
        return ms.filter(function (f) { return inXI(f, a.params.pid); }).length + '/2 jogos como titular · ' + ms.length + '/4 jogos';
      }
    },
    decepcionando: {
      evaluate: function (s, a) {
        const p = userPlayer(s, a.params.pid);
        if (!p || ['sai', 'empresta', 'emprestado'].indexOf(p.status) >= 0) return 'ok';
        const ms = sinceCreated(s, a).slice(0, 2);
        if (ms.some(function (f) { return inXI(f, a.params.pid); })) return 'fail';
        return ms.length >= 2 ? 'ok' : null;
      },
      progress: function (s, a) { return Math.min(2, sinceCreated(s, a).length) + '/2 jogos fora do time (ou negocie o jogador)'; }
    },
    venda_obrigatoria: {
      evaluate: function (s, a, ctx) {
        if (ctx && ctx.window) return ctx.sold.length ? 'ok' : 'fail';
        if (s.date > a.deadline.date) return 'fail';
        return null;
      },
      progress: function (s) {
        const n = C().squad(s, s.clubId).filter(function (p) { return p.status === 'sai' || (p.status === 'emprestado' && p.loanPlan === 'sai'); }).length;
        return n ? n + ' jogador(es) marcado(s) para sair' : 'Nenhum jogador marcado como Sai';
      }
    },
    reformulacao: {
      evaluate: function (s, a, ctx) {
        const sec = SECTORS[a.params.sector];
        const okP = C().squad(s, s.clubId).some(function (p) {
          return p.boughtFor && p.status === 'chega' && sec.pos.indexOf(p.pos) >= 0 && p.ovr >= a.params.target;
        });
        if (okP) return 'ok';
        if (ctx && ctx.window) {
          const got = ctx.bought.some(function (id) { const p = s.players[id]; return p && sec.pos.indexOf(p.pos) >= 0 && p.ovr >= a.params.target; });
          return got ? 'ok' : 'fail';
        }
        if (s.date > a.deadline.date) return 'fail';
        return null;
      },
      progress: function (s, a) { return 'Contratar ' + SECTORS[a.params.sector].name + ' com overall ' + a.params.target + '+'; }
    },
    intocavel: {
      evaluate: function (s, a, ctx) { return (ctx && ctx.window) || s.date > a.deadline.date ? 'expire' : null; },
      progress: function (s, a) { const p = s.players[a.params.pid]; return (p ? p.short : 'Jogador') + ' não pode sair nesta janela'; }
    }
  };

  // Resolve desafios ativos (após jogos, diariamente e no fechamento da janela).
  function evaluateAll(s, ctx) {
    const E = ensure(s);
    E.active.slice().forEach(function (a) {
      const def = DEFS[a.type];
      if (!def) return;
      const r = def.evaluate(s, a, ctx);
      if (!r) return;
      E.active = E.active.filter(function (x) { return x.uid !== a.uid; });
      if (r === 'expire') return;
      resolve(s, a, r === 'ok');
    });
  }

  function resolve(s, a, ok) {
    const E = ensure(s);
    const det = [];
    if (ok) {
      if (a.reward.conf) { conf(s, a.reward.conf); det.push('Confiança da diretoria +' + a.reward.conf); }
      if (a.reward.money) { s.budget += a.reward.money; det.push('+' + U.fmtMoney(a.reward.money) + ' no orçamento'); }
      if (a.reward.bump && userPlayer(s, a.params.pid)) {
        C().developmentBump(s.players[a.params.pid], a.reward.bump);
        det.push(s.players[a.params.pid].short + ' ganhou +' + a.reward.bump + ' de overall');
      }
    } else {
      if (a.penalty.conf) { conf(s, -a.penalty.conf); det.push('Confiança da diretoria -' + a.penalty.conf); }
    }
    // pedidos grandes mostram a tela de resultado; os pequenos (táticos) só vão para a Imprensa
    const big = ['ultimato', 'cobranca', 'reformulacao', 'reformulacao2', 'venda_obrigatoria', 'verba_condicionada', 'jovem_promessa'].indexOf(a.type) >= 0;
    if (big && !(a.type === 'ultimato' && !ok)) {
      E.pending.push({ uid: ++E.seq, type: 'resultado', tone: ok ? 'positivo' : 'desafio', eyebrow: ok ? 'PEDIDO CUMPRIDO' : 'PEDIDO NÃO CUMPRIDO',
        title: a.title, body: ok ? 'A diretoria reconhece que o pedido foi atendido.' : 'A diretoria registrou que o pedido não foi atendido.', details: det });
    }
    C().addNews(s, 'DIRETORIA', (ok ? 'Pedido cumprido: ' : 'Pedido não cumprido: ') + a.title, det.join(' · '));
    if (!ok && a.penalty.fired) fire(s);
  }

  // ---------- Demissão ----------
  function fire(s) {
    const E = ensure(s);
    const me = club(s);
    const others = C().leagueIds(s).filter(function (id) { return id !== s.clubId; })
      .sort(function (a, b) { return s.clubs[b].strength - s.clubs[a].strength; });
    let pool = others.filter(function (id) { return s.clubs[id].strength < me.strength; });
    if (pool.length < 3) pool = others.slice(-5);
    const rng = rngFor(s, 'fire');
    const offers = rng.shuffle(pool.slice(-8)).slice(0, 3);
    E.active = [];
    E.pending.push({
      uid: ++E.seq, type: 'demissao', tone: 'demissao', eyebrow: 'FIM DE CICLO', blocking: true,
      title: 'Você foi demitido do ' + me.name,
      body: 'A diretoria decidiu encerrar o seu trabalho. Três clubes procuraram você com propostas. Escolha o próximo desafio.',
      details: ['A temporada continua de onde parou.', 'O novo clube terá orçamento reduzido para esta temporada.'],
      choices: offers.map(function (id) { return { label: s.clubs[id].name, value: id, crest: id, note: 'força ' + s.clubs[id].strength }; })
    });
    const cn = AT.press ? AT.press.coachName(s) : '';
    C().addNews(s, 'DIRETORIA', (cn ? cn + ' é demitido do ' : 'Treinador demitido do ') + me.name, 'A sequência de resultados ruins custou o cargo.');
  }

  function blocking(s) {
    const E = ensure(s);
    return E.pending.some(function (p) { return p.blocking; });
  }

  // Resposta do jogador na tela do evento.
  function choose(s, uid, value) {
    const E = ensure(s);
    const item = E.pending.find(function (p) { return p.uid === uid; });
    if (!item) return;
    E.pending = E.pending.filter(function (p) { return p.uid !== uid; });
    if (item.type === 'demissao') {
      C().changeClub(s, value);
      s.board.confidence = 55;
      E.cooldown = {}; E.lastBig = s.date;
      E.pending.push({ uid: ++E.seq, type: 'boas_vindas', tone: 'positivo', eyebrow: 'NOVO CLUBE', title: 'Bem-vindo ao ' + club(s).name,
        body: 'A diretoria aposta no seu trabalho. Objetivo: ' + D.SEASON_GOALS[s.goal].name.toLowerCase() + '.',
        details: ['Orçamento disponível: ' + U.fmtMoney(s.budget), 'Confiança inicial da diretoria: 55'] });
    } else if (item.type === 'coletiva') {
      if (AT.press) AT.press.answer(s, item, value);
    } else if (item.type === 'posjogo') {
      if (AT.press) AT.press.answerPost(s, item, value);
    } else if (item.type === 'oferta') {
      const p = userPlayer(s, item.params.pid);
      if (value === 'aceitar' && p) {
        C().sellNow(s, p.id, item.params.club, item.params.price);
        conf(s, 2);
      } else if (p) {
        C().addNews(s, 'MERCADO', 'Proposta por ' + p.short + ' recusada', 'O ' + s.clubs[s.clubId].name + ' decidiu manter o jogador.');
      }
    }
  }
  function ack(s, uid) {
    const E = ensure(s);
    E.pending = E.pending.filter(function (p) { return p.uid !== uid || p.choices; });
  }

  // Restrições vigentes (ex.: jogador intocável).
  function blocks(s, pid, action) {
    if (action !== 'sai' && action !== 'empresta') return null;
    const E = ensure(s);
    const a = E.active.find(function (x) { return x.type === 'intocavel' && x.params.pid === pid; });
    return a ? 'A diretoria não autoriza a saída de ' + s.players[pid].short + ' nesta janela.' : null;
  }

  // ---------- Gatilhos após cada jogo ----------
  function afterMatch(s, f) {
    ensure(s);
    const m = result(s, f);
    const classic = C().isClassic(s, f);
    conf(s, m.r === 'V' ? (classic ? 4 : 2) : m.r === 'D' ? (classic ? -5 : -3) : (classic ? -1 : 0));
    evaluateAll(s, { match: f });
    // a entrevista pós-jogo (criada logo antes) não impede os demais gatilhos do jogo
    if (ensure(s).pending.some(function (p) { return p.blocking && p.type !== 'posjogo'; })) return;

    const all = played(s);
    const rank = strengthRank(s);
    const g = D.SEASON_GOALS[s.goal];
    const row = C().positionOf(s);
    const l3 = lastResults(s, 3), l4 = lastResults(s, 4), l5 = lastResults(s, 5);
    const c = club(s);

    // Ultimato: confiança muito baixa
    if (s.board.confidence < 25 && canStart(s, 'ultimato', { urgent: true })) {
      const need = rank <= 10 ? 5 : 4;
      start(s, { type: 'ultimato', challenge: true, urgent: true, cooldown: 30, tone: 'desafio', eyebrow: 'ULTIMATO',
        title: 'Os próximos 3 jogos vão definir o seu futuro',
        body: 'A paciência acabou. A diretoria exige ' + need + ' pontos nos próximos 3 jogos. Caso contrário, você será demitido.',
        deadline: { matches: 3 }, params: { need: need }, reward: { conf: 15 }, penalty: { fired: true } });
      return;
    }
    // Bônus por sequência de vitórias
    if (l4.length === 4 && l4.every(function (x) { return x.r === 'V'; }) && canStart(s, 'bonus_sequencia', { urgent: true })) {
      const v = money(base(s) * 0.06);
      start(s, { type: 'bonus_sequencia', cooldown: 150, tone: 'positivo', eyebrow: 'BÔNUS DE DESEMPENHO', newsTag: 'DIRETORIA',
        title: 'Diretoria libera bônus após 4 vitórias seguidas',
        body: 'A boa fase convenceu a diretoria a reforçar a verba de transferências.',
        details: ['+' + U.fmtMoney(v) + ' no orçamento', 'Confiança da diretoria +4'],
        apply: function () { s.budget += v; conf(s, 4); } });
      return;
    }
    // Cobrança por resultados
    const pts5 = l5.reduce(function (x, r) { return x + r.pts; }, 0);
    if (all.length >= 5 && pts5 <= 4 && (s.board.confidence < 55 || (row && row.pos > g.target + 3)) &&
        canStart(s, 'cobranca', { challenge: true })) {
      const need = rank <= 8 ? 5 : 4;
      start(s, { type: 'cobranca', challenge: true, cooldown: 45, eyebrow: 'COBRANÇA POR RESULTADOS',
        title: 'A diretoria exige uma reação',
        body: 'Foram só ' + pts5 + ' pontos nos últimos 5 jogos e a torcida perdeu a paciência. Queremos ' + need + ' pontos nos próximos 3 jogos.',
        deadline: { matches: 3 }, params: { need: need }, reward: { conf: 8 }, penalty: { conf: 10 } });
      return;
    }
    // Eventos táticos (um por vez, com intervalo entre eles)
    const tac = s.lineup.tactic;
    const tOpts = { category: 'tatica', challenge: true };
    if (l3.length === 3 && l3.every(function (x) { return x.r === 'D'; }) && canStart(s, 'mudanca_escalacao', tOpts)) {
      start(s, { type: 'mudanca_escalacao', challenge: true, category: 'tatica', cooldown: 60, categoryCooldown: 40, eyebrow: 'MUDANÇA DE ESCALAÇÃO',
        title: 'A escalação atual não está funcionando',
        body: 'Três derrotas seguidas. A diretoria quer pelo menos 3 mudanças no time titular para a próxima partida.',
        deadline: { matches: 1 }, params: { lastXI: (f.userXI || []).slice() }, reward: { conf: 4 }, penalty: { conf: 6 } });
      return;
    }
    if (l4.length === 4 && l4.filter(function (x) { return x.r === 'D'; }).length >= 3 &&
        l4.every(function (x) { return x.f.userTactic === tac; }) && canStart(s, 'mudanca_tatica', tOpts)) {
      start(s, { type: 'mudanca_tatica', challenge: true, category: 'tatica', cooldown: 60, categoryCooldown: 40, eyebrow: 'MUDANÇA TÁTICA',
        title: 'Os adversários já conhecem o nosso jogo',
        body: 'O estilo ' + D.TACTICS[tac].name + ' não está funcionando. Jogue os próximos 2 jogos com outro preset tático.',
        deadline: { matches: 2 }, params: { avoid: tac }, reward: { conf: 4 }, penalty: { conf: 6 } });
      return;
    }
    const ga5 = l5.reduce(function (x, r) { return x + r.ga; }, 0), gf5 = l5.reduce(function (x, r) { return x + r.gf; }, 0);
    if (l5.length === 5 && ga5 >= 10 && DEFENSIVOS.indexOf(tac) < 0 && canStart(s, 'estilo_defensivo', tOpts)) {
      start(s, { type: 'estilo_defensivo', challenge: true, category: 'tatica', cooldown: 60, categoryCooldown: 40, eyebrow: 'DEFESA VULNERÁVEL',
        title: 'Estamos sofrendo gols demais',
        body: ga5 + ' gols sofridos nos últimos 5 jogos. A diretoria quer uma abordagem mais defensiva (Retranca ou Contra-ataque) nos próximos 2 jogos.',
        deadline: { matches: 2 }, reward: { conf: 4 }, penalty: { conf: 5 } });
      return;
    }
    if (l5.length === 5 && gf5 <= 3 && OFENSIVOS.indexOf(tac) < 0 && canStart(s, 'estilo_ofensivo', tOpts)) {
      start(s, { type: 'estilo_ofensivo', challenge: true, category: 'tatica', cooldown: 60, categoryCooldown: 40, eyebrow: 'FALTA DE CRIATIVIDADE',
        title: 'O time está criando muito pouco',
        body: 'Só ' + gf5 + ' gols nos últimos 5 jogos. A diretoria quer um estilo mais ofensivo (Pressão alta, Jogo pelas pontas ou Jogo pelo meio) nos próximos 2 jogos.',
        deadline: { matches: 2 }, reward: { conf: 4 }, penalty: { conf: 5 } });
      return;
    }
    // Jogador decepcionando
    if (row && row.j >= 8 && canStart(s, 'decepcionando', { challenge: true })) {
      const ovrs = C().squad(s, s.clubId).map(function (p) { return p.ovr; }).sort(function (a, b) { return a - b; });
      const median = ovrs[Math.floor(ovrs.length / 2)];
      const flop = C().squad(s, s.clubId).filter(function (p) {
        return inXI(f, p.id) && p.season.j >= 6 && p.season.ratingSum / p.season.j < 6.25 && p.ovr >= median;
      }).sort(function (a, b) { return b.ovr - a.ovr; })[0];
      if (flop) {
        start(s, { type: 'decepcionando', challenge: true, cooldown: 60, eyebrow: 'JOGADOR DECEPCIONANDO',
          title: 'O desempenho de ' + flop.short + ' preocupa',
          body: flop.short + ' tem nota média ' + (flop.season.ratingSum / flop.season.j).toFixed(1) + ' na temporada. A diretoria quer que ele perca a titularidade nos próximos 2 jogos ou seja negociado.',
          deadline: { matches: 2 }, params: { pid: flop.id }, reward: { conf: 4 }, penalty: { conf: 5 } });
      }
    }
    void c;
  }

  // ---------- Gatilhos diários ----------
  function daily(s) {
    if (AT.press && AT.press.checkPress) AT.press.checkPress(s);
    ensure(s);
    evaluateAll(s, null);
    if (blocking(s)) return;
    const d = s.date, day = U.isoDay(d), month = U.isoMonth(d);
    if (month === 1 && day === 2) preseason(s);
    if (day === 1 && month >= 2) monthly(s);
    // clássico chegando
    const soon = C().userFixtures(s).find(function (f) { return !f.played && f.date === U.addDays(d, 2); });
    if (soon && C().isClassic(s, soon)) {
      const opp = s.clubs[soon.home === s.clubId ? soon.away : soon.home];
      C().addNews(s, 'CLÁSSICO', 'Clássico contra o ' + opp.name + ' mexe com a cidade', 'A imprensa trata o jogo como decisivo. Vitória vale mais confiança da diretoria; derrota pesa o dobro.');
    }
    if (U.weekday(d) === 1) weekly(s);
  }

  function monthly(s) {
    const row = C().positionOf(s);
    const g = D.SEASON_GOALS[s.goal];
    if (row && row.j >= 3) {
      if (row.pos <= g.target) conf(s, 2);
      else if (row.pos > g.target + 4) conf(s, -3);
    }
    // destaque do mês (média das últimas notas, mínimo de 3 jogos)
    let best = null, bestAvg = 0;
    Object.keys(s.players).forEach(function (k) {
      const p = s.players[k];
      if (!p.clubId || !p.recent || p.recent.length < 3 || (s.clubs[p.clubId] && (s.clubs[p.clubId].foreign || s.clubs[p.clubId].lower))) return;
      const avg = p.recent.reduce(function (a, b) { return a + b; }, 0) / p.recent.length;
      if (avg > bestAvg) { bestAvg = avg; best = p; }
    });
    if (!best) return;
    if (best.clubId === s.clubId) {
      const E = ensure(s);
      best.value = AT.gen.roundValue(best.value * 1.1);
      E.pending.push({ uid: ++E.seq, type: 'destaque', tone: 'positivo', eyebrow: 'PREMIAÇÃO INDIVIDUAL',
        title: best.short + ' é o destaque do mês', body: 'Média de ' + bestAvg.toFixed(1) + ' nos últimos jogos. O prêmio valoriza o jogador no mercado.',
        details: ['Valor de mercado +10%: ' + U.fmtMoney(best.value)] });
      C().addNews(s, 'PRÊMIO', best.short + ' é eleito o destaque do mês', 'Média ' + bestAvg.toFixed(1) + ' nas últimas partidas.');
    } else {
      C().addNews(s, 'PRÊMIO', best.short + ' (' + s.clubs[best.clubId].name + ') é o destaque do mês', 'Média ' + bestAvg.toFixed(1) + ' nas últimas partidas.');
    }
  }

  function weekly(s) {
    const rng = rngFor(s, 'week');
    const ws = C().windowState(s);
    const c = s.board.confidence;
    const cands = [];
    if (s.budget > 1e6) cands.push(['corte_verba', 0.025 + (c < 40 ? 0.03 : 0)]);
    cands.push(['patrocinador', 0.025 + (c > 70 ? 0.03 : 0)]);
    cands.push(['verba_condicionada', 0.035]);
    cands.push(['jovem_promessa', 0.15]);
    if (ws.open && ws.days >= 14) cands.push(['venda_obrigatoria', 0.06 + (s.budget < 1e6 ? 0.08 : 0)]);
    if (ws.open && ws.days >= 5) cands.push(['oferta', 0.12]);
    if (ws.open && ws.elapsed <= 14) cands.push(['intocavel', 0.15]);
    if (ws.open) cands.push(['rival_reforca', 0.1]);
    const order = rng.shuffle(cands);
    for (let i = 0; i < order.length; i++) {
      if (rng.chance(order[i][1]) && TRIGGERS[order[i][0]](s, rng, ws)) return;
    }
  }

  // Eventos sorteados (cada função retorna true se o evento começou).
  const TRIGGERS = {
    corte_verba: function (s, rng) {
      if (!canStart(s, 'corte_verba')) return false;
      const v = Math.min(s.budget, money(base(s) * rng.float(0.3, 0.5)));
      start(s, { type: 'corte_verba', cooldown: 150, eyebrow: 'CORTE DE ORÇAMENTO', newsTag: 'FINANÇAS',
        title: 'Diretoria corta a verba de transferências',
        body: 'Devido a problemas financeiros, o orçamento para contratações foi reduzido em ' + U.fmtMoney(v) + '.',
        details: ['Orçamento: ' + U.fmtMoney(s.budget) + ' → ' + U.fmtMoney(s.budget - v)], apply: function () { s.budget -= v; } });
      return true;
    },
    patrocinador: function (s, rng) {
      if (!canStart(s, 'patrocinador')) return false;
      const v = money(base(s) * rng.float(0.08, 0.18));
      start(s, { type: 'patrocinador', cooldown: 300, tone: 'positivo', eyebrow: 'INVESTIMENTO SURPRESA', newsTag: 'FINANÇAS',
        title: 'Novo patrocinador reforça o caixa',
        body: 'Uma empresa decidiu investir no clube. O orçamento para contratações aumentou em ' + U.fmtMoney(v) + '.',
        details: ['Orçamento: ' + U.fmtMoney(s.budget) + ' → ' + U.fmtMoney(s.budget + v)], apply: function () { s.budget += v; } });
      return true;
    },
    verba_condicionada: function (s, rng) {
      if (!canStart(s, 'verba_condicionada', { challenge: true }) || !C().nextUserFixture(s)) return false;
      const v = money(base(s) * rng.float(0.08, 0.15));
      start(s, { type: 'verba_condicionada', challenge: true, cooldown: 180, eyebrow: 'VERBA CONDICIONADA', newsTag: 'FINANÇAS',
        title: 'Mais dinheiro, se o time não perder',
        body: 'A diretoria liberará mais ' + U.fmtMoney(v) + ' se você passar os próximos 3 jogos sem derrota.',
        deadline: { matches: 3 }, reward: { money: v, conf: 2 }, penalty: {} });
      return true;
    },
    jovem_promessa: function (s) {
      if (!canStart(s, 'jovem_promessa', { challenge: true })) return false;
      const last3 = played(s).slice(-3);
      if (last3.length < 3) return false;
      const kid = C().available(s, s.clubId).filter(function (p) {
        return p.age <= 21 && p.ovr >= 60 && !last3.some(function (f) { return inXI(f, p.id); });
      }).sort(function (a, b) { return b.ovr - a.ovr; })[0];
      if (!kid) return false;
      start(s, { type: 'jovem_promessa', challenge: true, cooldown: 90, tone: 'positivo', eyebrow: 'JOVEM PROMESSA', newsTag: 'ELENCO',
        title: kid.short + ' pede uma chance',
        body: kid.short + ' (' + kid.age + ' anos, ' + kid.pos + ') vem se destacando nos treinos. A diretoria quer que ele seja titular em pelo menos 2 dos próximos 4 jogos.',
        deadline: { matches: 4 }, params: { pid: kid.id }, reward: { conf: 4, bump: 2 }, penalty: { conf: 3 } });
      return true;
    },
    venda_obrigatoria: function (s, rng, ws) {
      if (!canStart(s, 'venda_obrigatoria', { challenge: true })) return false;
      start(s, { type: 'venda_obrigatoria', challenge: true, cooldown: 150, eyebrow: 'VENDA OBRIGATÓRIA', newsTag: 'FINANÇAS',
        title: 'O clube precisa fazer caixa',
        body: 'A diretoria precisa levantar dinheiro. Venda pelo menos um jogador (marque como Sai) até o fechamento da ' + ws.window.name + '.',
        deadline: { date: ws.window.end }, reward: { conf: 4 }, penalty: { conf: 8 } });
      return true;
    },
    oferta: function (s, rng) {
      if (!canStart(s, 'oferta')) return false;
      const intoc = ensure(s).active.filter(function (a) { return a.type === 'intocavel'; }).map(function (a) { return a.params.pid; });
      const xi = s.lineup.slots.map(function (id) { return s.players[id]; })
        .filter(function (p) { return p && p.status === 'ativo' && intoc.indexOf(p.id) < 0 && p.pos !== 'GOL'; });
      if (!xi.length) return false;
      const p = rng.pick(xi.sort(function (a, b) { return b.value - a.value; }).slice(0, 6));
      const buyers = C().leagueIds(s).filter(function (id) { return id !== s.clubId; })
        .sort(function (a, b) { return s.clubs[b].strength - s.clubs[a].strength; }).slice(0, 8);
      const buyer = rng.pick(buyers);
      const price = money(p.value * rng.float(1.4, 1.8));
      start(s, { type: 'oferta', cooldown: 90, tone: 'info', eyebrow: 'OFERTA IRRECUSÁVEL', newsTag: 'MERCADO',
        title: 'O ' + s.clubs[buyer].name + ' quer ' + p.short,
        body: 'O ' + s.clubs[buyer].name + ' ofereceu ' + U.fmtMoney(price) + ' por ' + p.short + ', bem acima do valor de mercado (' + U.fmtMoney(p.value) + '). Se aceitar, ele sai agora.',
        details: ['Overall ' + p.ovr + ' · ' + p.pos + ' · ' + p.age + ' anos', 'Aceitar: +' + U.fmtMoney(price) + ' no orçamento e confiança +2'],
        params: { pid: p.id, club: buyer, price: price },
        choices: [{ label: 'Aceitar proposta', value: 'aceitar', primary: true }, { label: 'Recusar', value: 'recusar' }] });
      return true;
    },
    intocavel: function (s, rng, ws) {
      if (!canStart(s, 'intocavel')) return false;
      const star = C().squad(s, s.clubId).filter(function (p) { return p.status === 'ativo' || p.status === 'chega'; })
        .sort(function (a, b) { return b.ovr - a.ovr; })[0];
      if (!star) return false;
      start(s, { type: 'intocavel', restriction: true, cooldown: 150, tone: 'info', eyebrow: 'JOGADOR INTOCÁVEL',
        title: star.short + ' não está à venda',
        body: 'A diretoria considera ' + star.short + ' peça fundamental do projeto e não autoriza a saída dele nesta janela.',
        details: ['Vale até o fechamento da ' + ws.window.name + ' (' + U.fmtDateShort(ws.window.end) + ')'],
        deadline: { date: ws.window.end }, params: { pid: star.id } });
      return true;
    },
    rival_reforca: function (s, rng) {
      if (!canStart(s, 'rival_reforca')) return false;
      const me = club(s);
      const pool = me.rivals.length ? me.rivals : C().leagueIds(s).filter(function (id) { return id !== s.clubId; })
        .sort(function (a, b) { return s.clubs[b].strength - s.clubs[a].strength; }).slice(0, 3);
      const rival = s.clubs[rng.pick(pool)];
      const pos = rng.pick(['ATA', 'MEI', 'PE', 'PD', 'ZAG', 'VOL']);
      const w = { players: s.players, nextPlayerId: s.nextPlayerId, usedNames: new Set(Object.keys(s.players).map(function (k) { return s.players[k].short; })) };
      const np = AT.gen.generatePlayer(w, rng, rival.id, pos, rival.strength + rng.int(4, 7));
      np.age = U.clamp(np.age, 23, 30); np.value = AT.gen.playerValue(np.ovr, np.age, np.pos);
      s.nextPlayerId = w.nextPlayerId;
      rival.squad.push(np.id);
      start(s, { type: 'rival_reforca', cooldown: 60, tone: 'info', eyebrow: 'RIVAL SE REFORÇA', newsTag: 'MERCADO',
        title: 'O ' + rival.name + ' anuncia ' + np.short,
        body: 'O rival contratou ' + np.name + ' (' + D.POSITIONS[pos].name.toLowerCase() + ', overall ' + np.ovr + '), vindo do futebol europeu por ' + U.fmtMoney(np.value) + '.',
        details: ['O ' + rival.name + ' fica mais forte para a sequência da temporada.'] });
      return true;
    }
  };

  // ---------- Diagnóstico de pré-temporada (2 de janeiro) ----------
  function sectorAverages(s, clubId) {
    const c = s.clubs[clubId];
    const formation = clubId === s.clubId ? s.lineup.formation : c.formation;
    const ids = clubId === s.clubId ? s.lineup.slots : AT.engine.autoLineup(formation, C().available(s, clubId));
    const acc = { GOL: [], DEF: [], MEI: [], ATA: [] };
    const slots = D.FORMATIONS[formation];
    ids.forEach(function (id, i) { const p = s.players[id]; if (p) acc[sectorOf(slots[i].role)].push(p.ovr); });
    const out = {}; let all = [];
    Object.keys(acc).forEach(function (k) { all = all.concat(acc[k]); out[k] = acc[k].length ? acc[k].reduce(function (a, b) { return a + b; }, 0) / acc[k].length : 60; });
    out.ALL = all.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, all.length);
    return out;
  }

  function preseason(s) {
    C().ensureLineup(s, false);
    const mine = sectorAverages(s, s.clubId);
    const league = { GOL: 0, DEF: 0, MEI: 0, ATA: 0, ALL: 0 };
    const others = C().leagueIds(s).filter(function (id) { return id !== s.clubId; });
    others.forEach(function (id) { const a = sectorAverages(s, id); Object.keys(league).forEach(function (k) { league[k] += a[k] / others.length; }); });
    const rel = {};
    ['GOL', 'DEF', 'MEI', 'ATA'].forEach(function (k) { rel[k] = (mine[k] - mine.ALL) - (league[k] - league.ALL); });
    const last = (s.history || []).filter(function (h) { return h.year === s.year - 1 && h.clubId === s.clubId; })[0];
    const demands = [];
    if (last && last.gcRank >= 15) {
      demands.push({ sector: rel.GOL < rel.DEF ? 'GOL' : 'DEF', reason: 'Sofremos ' + last.gc + ' gols em ' + last.year + ', a ' + (21 - last.gcRank) + 'ª pior defesa do campeonato.' });
    }
    if (last && last.gpRank >= 15) {
      demands.push({ sector: 'ATA', reason: 'Marcamos só ' + last.gp + ' gols em ' + last.year + ', o ' + (21 - last.gpRank) + 'º pior ataque do campeonato.' });
    }
    if (!demands.length) {
      const weakest = Object.keys(rel).sort(function (a, b) { return rel[a] - rel[b]; })[0];
      if (rel[weakest] <= -2.5) demands.push({ sector: weakest, reason: 'Nossa avaliação mostra que ' + SECTORS[weakest].label + ' está abaixo do restante do time.' });
    }
    const ws = S().windowsFor(s.year)[0];
    demands.slice(0, 2).forEach(function (dm, i) {
      if (!canStart(s, 'reformulacao' + (i ? '2' : ''), { challenge: true, urgent: true })) return;
      const sec = SECTORS[dm.sector];
      const bestNow = Math.max.apply(null, C().squad(s, s.clubId).filter(function (p) { return sec.pos.indexOf(p.pos) >= 0; }).map(function (p) { return p.ovr; }).concat([50]));
      const affordable = C().marketList(s, {}).filter(function (p) { return sec.pos.indexOf(p.pos) >= 0 && p.value <= s.budget * 1.2; });
      if (!affordable.length) return;
      const maxAff = Math.max.apply(null, affordable.map(function (p) { return p.ovr; }));
      const target = Math.min(bestNow + 1, maxAff);
      if (target < bestNow - 1) return;
      start(s, { type: i ? 'reformulacao2' : 'reformulacao', challenge: true, urgent: true, cooldown: 300, eyebrow: 'PRÉ-TEMPORADA · DIRETORIA',
        title: 'Reformulação: ' + sec.label.replace(/^(o|a) /, ''),
        body: dm.reason + ' A diretoria quer um novo ' + sec.name + ' com overall ' + target + ' ou mais, contratado até o fechamento da ' + ws.name + '.',
        deadline: { date: ws.end }, params: { sector: dm.sector, target: target }, reward: { conf: 8 }, penalty: { conf: 8 } });
    });
  }
  function S() { return AT.season; }
  DEFS.reformulacao2 = DEFS.reformulacao;

  // ---------- Fechamento de janela e fim de temporada ----------
  function windowClosed(s, w, ctx) {
    ensure(s);
    evaluateAll(s, { window: w, sold: ctx.sold, bought: ctx.bought });
  }

  function seasonEnd(s, objs, row) {
    ensure(s);
    const main = objs[0];
    const delta = main.status === 'Concluído' ? 12 : -15;
    conf(s, delta);
    const E = s.events;
    E.pending.push({ uid: ++E.seq, type: 'balanco', tone: delta > 0 ? 'positivo' : 'desafio', eyebrow: 'BALANÇO DA TEMPORADA ' + s.year,
      title: delta > 0 ? 'Objetivo cumprido' : 'Objetivo não cumprido',
      body: club(s).name + ' terminou em ' + row.pos + 'º com ' + row.pts + ' pontos. Meta: ' + main.title.toLowerCase() + '.',
      details: ['Confiança da diretoria ' + (delta > 0 ? '+' : '') + delta + ' (agora ' + s.board.confidence + ')'] });
  }

  // Texto de acompanhamento para os pedidos ativos.
  function describe(s, a) {
    const def = DEFS[a.type];
    return { title: a.title, progress: def && def.progress ? def.progress(s, a) : '', deadline: deadlineText(s, a.deadline).replace('Prazo: ', '') };
  }

  AT.events = { ensure, confidence, conf, afterMatch, daily, windowClosed, seasonEnd, choose, ack, blocks, blocking, describe, fire, OFENSIVOS, DEFENSIVOS };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
