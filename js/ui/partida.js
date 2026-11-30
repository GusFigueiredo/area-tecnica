/* Tela de partida: reproduz a lista de eventos gerada pelo motor (2 min por tempo em 1x).
   O campo mostra os 22 jogadores: os blocos sobem e descem com a bola, e a bola passa entre companheiros.
   Seu time sempre ataca da esquerda para a direita (o gol da esquerda é o seu). */
(function (AT) {
  'use strict';
  const UI = AT.ui, U = AT.util, E = AT.engine, D = AT.data, esc = UI.esc;

  const REAL_SECONDS_PER_HALF = 120;
  const MIN_PER_SEC = 45 / REAL_SECONDS_PER_HALF;
  const FEED_TYPES = { goal: 1, save: 1, chance: 1, penalty: 1, penalty_miss: 1, yellow: 1, red: 1, corner: 1, offside: 1, shootout: 1 };
  const ICON = { goal: '⚽', save: '🧤', chance: '↗', penalty: '❗', penalty_miss: '✋', yellow: '🟨', red: '🟥', corner: '⚑', offside: '🚩', foul: '•' };
  function iconOf(e) { return e.type === 'shootout' ? (e.scored ? '🎯' : '✋') : ICON[e.type]; }
  const PERIOD_LABEL = { 1: '1º tempo', 2: '2º tempo', 3: 'Prorrogação · 1º tempo', 4: 'Prorrogação · 2º tempo' };
  const PERIOD_END = { 1: 45, 2: 90, 3: 105, 4: 120 };

  let M = null; // estado da reprodução

  function other(side) { return side === 'home' ? 'away' : 'home'; }

  // ---------- Jogadores em campo ----------
  function buildPlayers(res, leftSide) {
    const list = [];
    ['home', 'away'].forEach(function (side) {
      const form = D.FORMATIONS[res[side].formation];
      const left = side === leftSide;
      res.lineups[side].forEach(function (lp, i) {
        const slot = form[i] || { x: 50, y: 50 };
        // y da formação (0 = ataque, 100 = gol) vira profundidade no campo horizontal
        const depth = 6 + (100 - slot.y) * 0.42; // 10 (goleiro) .. 46 (atacante)
        list.push({
          id: lp.id, short: lp.short, role: lp.role, side: side, left: left,
          bx: left ? depth : 100 - depth, by: left ? slot.x : 100 - slot.x,
          x: 0, y: 0, phase: Math.random() * 6.28, out: false
        });
      });
    });
    return list;
  }

  function dirOf(side) { return side === M.leftSide ? 1 : -1; }
  function goalX(attackingSide) { return attackingSide === M.leftSide ? 100 : 0; }

  function layoutPlayers(now) {
    const b = M.ball;
    const shift = (b.x - 50) * 0.35;
    M.players.forEach(function (p) {
      const gk = p.role === 'GOL';
      let x = p.bx + shift * (gk ? 0.12 : 1);
      if (!gk && M.poss === p.side) x += 6 * dirOf(p.side);
      if (!gk && M.poss && M.poss !== p.side) x -= 3 * dirOf(p.side);
      // abre/fecha levemente em direção à bola, com pequena oscilação
      let y = p.by + (b.y - p.by) * (gk ? 0.25 : 0.12) + Math.sin(now / 900 + p.phase) * 2;
      x += Math.cos(now / 1100 + p.phase) * 1.5;
      p.x = U.clamp(x, gk ? 2 : 4, gk ? 98 : 96);
      p.y = U.clamp(y, 4, 96);
    });
  }

  function playerById(id) { return M.players.find(function (p) { return p.id === id; }); }
  function teamOf(side) { return M.players.filter(function (p) { return p.side === side && !p.out; }); }
  function nearest(side, x, y) {
    let best = null, bd = 1e9;
    teamOf(side).forEach(function (p) { const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < bd) { bd = d; best = p; } });
    return best;
  }
  function keeper(side) { return teamOf(side).find(function (p) { return p.role === 'GOL'; }) || teamOf(side)[0]; }

  // Escolhe o próximo receptor: de preferência alguém mais à frente.
  function nextReceiver() {
    const c = M.carrier;
    const mates = teamOf(M.poss).filter(function (p) { return p !== c && p.role !== 'GOL'; });
    if (!mates.length) return c;
    const d = dirOf(M.poss);
    return mates.reduce(function (acc, p) {
      const forward = c ? (p.x - c.x) * d : 0;
      const dist = c ? Math.hypot(p.x - c.x, p.y - c.y) : 30;
      const w = Math.max(0.05, 1 + forward / 25) * (dist < 40 ? 1 : 0.3) * (0.6 + Math.random());
      return w > acc.w ? { p: p, w: w } : acc;
    }, { p: mates[0], w: -1 }).p;
  }

  function animateBall(now) {
    if (M.shot) {
      if (now < M.shot.until) { M.ball.x = M.shot.x; M.ball.y = M.shot.y; return; }
      const after = M.shot.after; M.shot = null;
      if (after) after();
    }
    if (M.hold && now < M.hold) return;
    if (!M.carrier || M.carrier.out) M.carrier = nearest(M.poss, M.ball.x, M.ball.y);
    if (now >= M.nextPass) {
      const oppPoss = M.poss === 'home' ? 100 - M.res.home.stats.poss : M.res.home.stats.poss;
      if (Math.random() < 0.13 * oppPoss / 50) {
        M.poss = other(M.poss);
        M.carrier = nearest(M.poss, M.ball.x, M.ball.y);
      } else {
        M.carrier = nextReceiver();
      }
      M.nextPass = now + (700 + Math.random() * 700) / M.speed;
    }
    if (M.carrier) { M.ball.x = M.carrier.x + dirOf(M.poss) * 1.2; M.ball.y = M.carrier.y + 1; }
  }

  // Reage a um evento novo do motor.
  function reactTo(e, now) {
    const side = e.side;
    const shooter = e.player ? playerById(e.player) : null;
    const gx = goalX(side);
    const dur = 650 / Math.max(1, M.speed / 2);
    switch (e.type) {
      case 'goal':
        M.poss = side; if (shooter) M.carrier = shooter;
        M.shot = { x: gx === 100 ? 99.5 : 0.5, y: 46 + Math.random() * 8, until: now + dur * 1.6,
          after: function () { M.ball.x = 50; M.ball.y = 50; M.poss = other(side); M.carrier = nearest(M.poss, 50, 50); M.hold = performance.now() + 500; } };
        break;
      case 'chance':
        M.poss = side; if (shooter) M.carrier = shooter;
        M.shot = { x: gx === 100 ? 99 : 1, y: Math.random() < 0.5 ? 34 : 66, until: now + dur,
          after: function () { M.poss = other(side); M.carrier = keeper(M.poss); M.hold = performance.now() + 500; } };
        break;
      case 'save': case 'penalty_miss':
        M.poss = side; if (shooter) M.carrier = shooter;
        M.shot = { x: gx === 100 ? 96 : 4, y: 50 + (Math.random() - 0.5) * 10, until: now + dur,
          after: function () { M.poss = other(side); M.carrier = keeper(M.poss); M.hold = performance.now() + 500; } };
        break;
      case 'penalty':
        M.poss = side; M.carrier = null;
        M.ball.x = gx === 100 ? 89 : 11; M.ball.y = 50; M.hold = now + 900;
        break;
      case 'corner':
        M.poss = side; M.carrier = null;
        M.ball.x = gx === 100 ? 99 : 1; M.ball.y = Math.random() < 0.5 ? 2 : 98; M.hold = now + 700;
        break;
      case 'shootout':
        M.carrier = null; M.ball.x = 89; M.ball.y = 50;
        M.shot = { x: e.scored ? 99.5 : 96, y: 44 + Math.random() * 12, until: now + 500 / Math.max(1, M.speed / 2), after: null };
        break;
      case 'foul': case 'yellow': case 'red': case 'offside':
        M.poss = other(side);
        M.carrier = nearest(M.poss, M.ball.x, M.ball.y);
        M.hold = now + 500;
        if (e.type === 'red' && shooter) shooter.out = true;
        break;
    }
  }

  function renderPitch() {
    const el = document.getElementById('m-players');
    if (!el) return;
    if (!el.childElementCount) {
      el.innerHTML = M.players.map(function (p, i) {
        const c = M.clubs[p.side];
        const gk = p.role === 'GOL';
        const bg = gk ? (p.left ? '#f0c96a' : '#8fd3ff') : (UI.vis ? UI.vis.kitCss(c) : c.colors[0]);
        const edge = UI.vis ? UI.vis.styleOf(c)[2] : c.colors[1];
        return '<div class="pl' + (gk ? ' gk' : '') + '" id="pl' + i + '" title="' + esc(p.short) + ' (' + p.role + ')" style="background:' +
          esc(bg) + ';border-color:' + esc(gk ? '#111' : edge) + '"><span>' + esc(U.initials(p.short)) + '</span></div>';
      }).join('');
    }
    M.players.forEach(function (p, i) {
      const d = document.getElementById('pl' + i);
      if (!d) return;
      d.style.left = p.x + '%'; d.style.top = p.y + '%';
      d.classList.toggle('out', p.out);
      d.classList.toggle('carrier', p === M.carrier && !M.shot);
    });
    const b = document.getElementById('m-ball');
    if (b) { b.style.left = M.ball.x + '%'; b.style.top = M.ball.y + '%'; }
  }

  // ---------- Abertura e controle ----------
  function open(app, fixture, res, onClose) {
    close();
    const s = app.state;
    const home = s.clubs[fixture.home], away = s.clubs[fixture.away];
    const userSide = fixture.home === s.clubId ? 'home' : 'away';
    const d = AT.career.describeFixture(s, fixture);
    const hl = res.halfLength;
    const periods = [{ half: 1, start: 0, len: hl[1] }, { half: 2, start: 45, len: hl[2] - 45 }];
    if (hl[3]) periods.push({ half: 3, start: 90, len: 15 }, { half: 4, start: 105, len: 15 });
    const shoot = res.events.filter(function (e) { return e.type === 'shootout'; });
    M = { app: app, f: fixture, res: res, home: home, away: away, clubs: { home: home, away: away }, leftSide: userSide, desc: d,
      periods: periods, pi: 0, phase: 'play', shoot: shoot, shown: 0, shootT: 0,
      half: 1, clock: 0, speed: 1, paused: false, done: false, interval: 0, seen: 0,
      ball: { x: 50, y: 50 }, poss: userSide === 'home' ? 'home' : 'away', carrier: null, nextPass: 0, shot: null, hold: 0,
      onClose: onClose, timer: null, lastTick: performance.now() };
    M.players = buildPlayers(res, userSide);
    const me = s.clubs[s.clubId], opp = userSide === 'home' ? away : home;
    const el = document.createElement('div');
    el.id = 'match';
    el.className = 'match-overlay';
    el.innerHTML =
      '<div class="match-inner">' +
      '<div class="match-top"><span class="row-gap">' + UI.compPill(d.comp) + '<span class="eyebrow">' + esc((d.name + ' · ' + d.detail + ' · ' + d.stadium).toUpperCase()) + '</span></span>' +
      '<div class="row-gap" id="m-controls"></div></div>' +
      '<div class="scoreboard"><div class="sb-team">' + UI.crest(home, 56) + '<strong>' + esc(home.name) + '</strong></div>' +
      '<div class="sb-center"><div class="sb-score" id="m-score">0 – 0</div><div class="sb-clock" id="m-clock">0\'</div><div class="sb-agg" id="m-agg"></div></div>' +
      '<div class="sb-team right"><strong>' + esc(away.name) + '</strong>' + UI.crest(away, 56) + '</div></div>' +
      '<div id="m-shoot"></div><div id="m-summary"></div>' +
      '<div class="match-body"><div class="match-left"><div class="mpitch">' +
      '<div class="mpitch-lines"><div class="mp-box left"></div><div class="mp-box right"></div><div class="mp-circle"></div>' +
      '<div class="mp-goal left"></div><div class="mp-goal right"></div></div>' +
      '<div id="m-players"></div><div class="mball" id="m-ball"></div><div id="m-goalfx"></div>' +
      '<span class="mpitch-label left">' + esc(me.short) + ' ataca →</span><span class="mpitch-label right">← ' + esc(opp.short) + ' ataca</span></div>' +
      '<div class="muted tiny pitch-note">Gol da esquerda: ' + esc(me.name) + ' · Gol da direita: ' + esc(opp.name) + '</div>' +
      '<div id="m-press" class="mpress"></div>' +
      '<div id="m-stats" class="mstats"></div></div>' +
      '<div class="match-right"><div class="eyebrow-sm">LANCE A LANCE</div><div id="m-feed" class="mfeed"></div></div></div></div>';
    document.body.appendChild(el);
    document.body.classList.add('no-scroll');
    M.carrier = nearest(M.poss, 50, 50);
    layoutPlayers(performance.now());
    renderControls();
    update(true);
    M.timer = setInterval(tick, 100);
  }

  function close() {
    if (M && M.timer) clearInterval(M.timer);
    const el = document.getElementById('match');
    if (el) el.remove();
    document.body.classList.remove('no-scroll');
    M = null;
  }

  function renderControls() {
    const c = document.getElementById('m-controls');
    if (!c) return;
    if (M.done) { c.innerHTML = ''; return; }
    c.innerHTML = [1, 2, 4].map(function (v) {
      return '<button class="fbtn small' + (M.speed === v && !M.paused ? ' active' : '') + '" data-maction="speed" data-v="' + v + '">' + v + 'x</button>';
    }).join('') + '<button class="fbtn small' + (M.paused ? ' active' : '') + '" data-maction="pause">' + (M.paused ? '▶' : '❚❚') + '</button>' +
      '<button class="btn primary small" data-maction="finish">Simular até o final</button>';
  }

  function curPeriod() { return M.periods[M.pi]; }
  function visible(ev) {
    if (ev.half === 5) return M.phase === 'done' || (M.phase === 'shootout' && M.shoot.indexOf(ev) < M.shown);
    if (M.phase === 'done' || M.phase === 'shootout') return true;
    const cur = curPeriod();
    if (ev.half < cur.half) return true;
    if (ev.half > cur.half) return false;
    return ev.min <= cur.start + M.clock;
  }

  function tick() {
    if (!M || M.done) return;
    const now = performance.now();
    const dt = Math.min(0.5, (now - M.lastTick) / 1000);
    M.lastTick = now;
    if (M.paused) return;
    if (M.phase === 'break') {
      M.interval -= dt;
      if (M.interval <= 0) {
        M.pi++; M.clock = 0; M.phase = 'play'; M.half = curPeriod().half;
        M.ball.x = 50; M.ball.y = 50; M.poss = M.pi % 2 ? other(M.leftSide) : M.leftSide; M.carrier = nearest(M.poss, 50, 50);
      }
      update(false);
      return;
    }
    if (M.phase === 'shootout') {
      M.shootT += dt * M.speed;
      if (M.shown < M.shoot.length && M.shootT >= 1.5) { M.shootT = 0; M.shown++; }
      else if (M.shown >= M.shoot.length && M.shootT >= 1.8) { finish(); return; }
      update(false);
      return;
    }
    if (M.freeze && now < M.freeze) { update(false); return; } // comemoração do gol: relógio para um instante
    M.clock += dt * MIN_PER_SEC * M.speed;
    const cur = curPeriod();
    if (M.clock >= cur.len) {
      M.clock = cur.len;
      if (M.pi < M.periods.length - 1) { M.phase = 'break'; M.interval = M.pi === 1 ? 2.5 : 1.5; M.ball.x = 50; M.ball.y = 50; M.carrier = null; }
      else if (M.shoot.length) { M.phase = 'shootout'; M.shootT = 1; M.carrier = null; M.ball.x = 89; M.ball.y = 50; }
      else { finish(); return; }
    }
    update(false);
  }

  function liveStats(events) {
    const st = { home: { goals: 0, shots: 0, onTarget: 0, corners: 0, fouls: 0, yellow: 0, red: 0, offsides: 0, pens: 0 } };
    st.away = JSON.parse(JSON.stringify(st.home));
    events.forEach(function (e) {
      const t = st[e.side], o = st[other(e.side)];
      if (e.type === 'shootout') { if (e.scored) t.pens++; return; }
      if (e.type === 'goal') { t.goals++; t.shots++; t.onTarget++; }
      else if (e.type === 'save' || e.type === 'penalty_miss') { t.shots++; t.onTarget++; }
      else if (e.type === 'chance') t.shots++;
      else if (e.type === 'corner') t.corners++;
      else if (e.type === 'offside') t.offsides++;
      else if (e.type === 'foul') t.fouls++;
      else if (e.type === 'yellow') { t.fouls++; t.yellow++; }
      else if (e.type === 'red') { t.fouls++; t.red++; }
      else if (e.type === 'penalty') o.fouls++;
    });
    return st;
  }

  function statRow(label, h, a) {
    const tot = h + a || 1;
    return '<div class="srow"><span>' + h + '</span><div class="sbar left"><div class="sbar-h" style="width:' + (h / tot * 100) + '%"></div></div><span class="slabel">' + label +
      '</span><div class="sbar"><div class="sbar-a" style="width:' + (a / tot * 100) + '%"></div></div><span>' + a + '</span></div>';
  }

  function clockText() {
    if (M.phase === 'done') return M.shoot.length ? 'Fim de jogo · pênaltis' : M.res.aet ? 'Fim de jogo · prorrogação' : 'Fim de jogo';
    if (M.phase === 'shootout') return 'Disputa de pênaltis';
    if (M.phase === 'break') return M.pi === 0 ? 'Intervalo' : M.pi === 1 ? 'Fim do tempo normal · vai para a prorrogação' : 'Intervalo da prorrogação';
    const cur = curPeriod();
    const m = Math.floor(cur.start + M.clock);
    const base = PERIOD_END[cur.half];
    return (m > base ? base + '+' + (m - base) : Math.max(m, cur.start)) + "' · " + PERIOD_LABEL[cur.half];
  }

  // Agregado ao vivo (jogo de volta) ou aviso de final única.
  function aggText(st) {
    const d = M.desc;
    if (d.comp === 'brasileirao') return '';
    if (M.f.stage === 'final') return 'FINAL ÚNICA · CAMPO NEUTRO';
    if (M.f.leg === 2 && d.first && d.first.played) {
      const h = st.home.goals + d.first.ag, a = st.away.goals + d.first.hg;
      return 'AGREGADO ' + h + ' – ' + a;
    }
    return M.f.leg === 1 ? 'JOGO DE IDA' : '';
  }

  function shootPanel() {
    const el = document.getElementById('m-shoot');
    if (!el) return;
    if (!M.shoot.length || (M.phase !== 'shootout' && M.phase !== 'done')) { el.innerHTML = ''; return; }
    const shown = M.phase === 'done' ? M.shoot.length : M.shown;
    const row = function (side) {
      const kicks = M.shoot.filter(function (e) { return e.side === side; });
      const dots = [];
      const n = Math.max(5, kicks.length);
      for (let i = 0; i < n; i++) {
        const e = kicks[i];
        const seen = e && M.shoot.indexOf(e) < shown;
        dots.push('<span class="pk ' + (!seen ? 'pk-wait' : e.scored ? 'pk-in' : 'pk-out') + '" title="' + (seen ? esc(e.playerName) : '') + '"></span>');
      }
      return '<div class="pk-row"><span class="pk-team">' + UI.crest(M.clubs[side], 22) + esc(M.clubs[side].short) + '</span>' + dots.join('') + '</div>';
    };
    const last = shown ? M.shoot[shown - 1] : null;
    el.innerHTML = '<div class="shootout card"><div class="row-between"><div class="eyebrow">DISPUTA DE PÊNALTIS</div>' +
      (last ? '<span class="small ' + (last.scored ? 'accent' : 'bad-text') + '">' + esc(E.eventText(last, M.home.name, M.away.name)) + '</span>' : '<span class="small muted">Os cobradores se preparam…</span>') + '</div>' +
      row('home') + row('away') + '</div>';
  }

  function update(force) {
    const now = performance.now();
    const evs = M.res.events.filter(visible);
    const st = liveStats(evs);
    const pens = M.shoot.length && (M.phase === 'shootout' || M.phase === 'done');
    document.getElementById('m-score').innerHTML = (pens ? '<span class="sb-pen">(' + st.home.pens + ')</span> ' : '') + st.home.goals + ' – ' + st.away.goals +
      (pens ? ' <span class="sb-pen">(' + st.away.pens + ')</span>' : '');
    document.getElementById('m-clock').textContent = clockText();
    const agg = document.getElementById('m-agg');
    if (agg) agg.textContent = aggText(st);

    if (evs.length !== M.seen || force) {
      const newOnes = evs.slice(M.seen);
      M.seen = evs.length;
      if (!M.done) newOnes.forEach(function (e) { reactTo(e, now); if (e.type === 'goal' && !force) goalFx(e); });
      else newOnes.forEach(function (e) { if (e.type === 'red') { const p = playerById(e.player); if (p) p.out = true; } });
      const feed = evs.filter(function (e) { return FEED_TYPES[e.type]; }).slice().reverse();
      document.getElementById('m-feed').innerHTML = feed.length ? feed.map(function (e) {
        return '<div class="fitem ' + e.type + (e.type === 'shootout' ? (e.scored ? ' pk-scored' : ' pk-missed') : '') + ' ' + e.side + '"><span class="fmin">' + E.minuteLabel(e) + '</span><span class="ficon">' + iconOf(e) + '</span><span>' +
          esc(E.eventText(e, M.home.name, M.away.name)) + '</span></div>';
      }).join('') : '<div class="muted small">A bola vai rolar.</div>';
      const poss = M.res.home.stats.poss;
      document.getElementById('m-stats').innerHTML = statRow('Posse %', poss, 100 - poss) + statRow('Finalizações', st.home.shots, st.away.shots) +
        statRow('No alvo', st.home.onTarget, st.away.onTarget) + statRow('Escanteios', st.home.corners, st.away.corners) +
        statRow('Faltas', st.home.fouls, st.away.fouls) + statRow('Impedimentos', st.home.offsides, st.away.offsides) +
        statRow('Amarelos', st.home.yellow, st.away.yellow) + statRow('Vermelhos', st.home.red, st.away.red);
      shootPanel();
    }
    if (!M.done && M.phase === 'play') animateBall(now);
    else if (M.phase === 'shootout') {
      if (M.shot && now < M.shot.until) { M.ball.x = M.shot.x; M.ball.y = M.shot.y; }
      else { M.shot = null; M.ball.x = 89; M.ball.y = 50; }
    }
    layoutPlayers(now);
    renderPitch();
    pressure();
  }

  // ---------- Pressão: quem estava por cima em cada faixa de 5 minutos ----------
  const PRESS_W = { goal: 4, penalty: 3, save: 2.4, penalty_miss: 2.4, chance: 1.8, corner: 1, offside: .6 };
  function nowMinute() {
    if (M.phase === 'done' || M.phase === 'shootout') return M.periods[M.periods.length - 1].start + M.periods[M.periods.length - 1].len;
    const cur = curPeriod();
    return cur.start + M.clock;
  }
  function pressure() {
    const el = document.getElementById('m-press');
    if (!el) return;
    const total = M.periods.length > 2 ? 120 : 90, nowM = Math.min(total, nowMinute());
    const key = M.seen + '|' + Math.floor(nowM);
    if (M.pressKey === key) return;
    M.pressKey = key;
    const B = 5, nb = total / B, h = new Array(nb).fill(0), a = new Array(nb).fill(0), goals = [];
    M.res.events.forEach(function (e) {
      if (e.half === 5 || !PRESS_W[e.type] || !visible(e)) return;
      const m = Math.min(total - 1, e.half === 1 ? Math.min(e.min, 44.9) : e.min);
      const bi = Math.floor(m / B);
      // espalha um pouco para os vizinhos (pressão não é instantânea)
      [[bi, 1], [bi - 1, .35], [bi + 1, .35]].forEach(function (q) {
        if (q[0] < 0 || q[0] >= nb || (q[0] + 1) * B > nowM + B) return;
        (e.side === 'home' ? h : a)[q[0]] += PRESS_W[e.type] * q[1];
      });
      if (e.type === 'goal') goals.push({ m: m, side: e.side });
    });
    const W = 600, H = 92, mid = H / 2, bw = W / nb, max = Math.max(4, Math.max.apply(null, h.concat(a)));
    const hc = UI.vis ? UI.vis.styleOf(M.home)[1] : M.home.colors[0], ac = UI.vis ? UI.vis.styleOf(M.away)[1] : M.away.colors[0];
    const pick = function (c, alt) { return UI.vis && (UI.vis.luminance(c) < 0.12 || UI.vis.luminance(c) > 0.92) ? alt : c; };
    const hcol = pick(hc, '#c6f06a'), acol = pick(ac, '#8fd3ff');
    let bars = '';
    for (let i = 0; i < nb; i++) {
      if (i * B > nowM) break;
      const hh = h[i] / max * (mid - 6), aa = a[i] / max * (mid - 6);
      if (hh > 0) bars += '<rect x="' + (i * bw + 1.5).toFixed(1) + '" y="' + (mid - hh).toFixed(1) + '" width="' + (bw - 3).toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="2" fill="' + hcol + '"/>';
      if (aa > 0) bars += '<rect x="' + (i * bw + 1.5).toFixed(1) + '" y="' + mid + '" width="' + (bw - 3).toFixed(1) + '" height="' + aa.toFixed(1) + '" rx="2" fill="' + acol + '" opacity=".85"/>';
    }
    const gx = goals.map(function (g) {
      const x = g.m / total * W;
      return '<g><line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="4" y2="' + (H - 4) + '" stroke="rgba(255,255,255,.25)" stroke-dasharray="2 3"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (g.side === 'home' ? 12 : H - 4) + '" text-anchor="middle" font-size="10">⚽</text></g>';
    }).join('');
    const cx = (nowM / total * W).toFixed(1);
    const ticks = [45, 90].concat(total > 90 ? [105] : []).map(function (m) {
      const x = (m / total * W).toFixed(1);
      return '<line x1="' + x + '" x2="' + x + '" y1="0" y2="' + H + '" stroke="rgba(255,255,255,.12)"/><text x="' + x + '" y="' + (H - 2) + '" font-size="8" fill="rgba(255,255,255,.35)" text-anchor="end" dx="-3">' + m + "'</text>";
    }).join('');
    el.innerHTML = '<div class="row-between"><span class="eyebrow-sm">PRESSÃO NO JOGO</span><span class="tiny muted"><i class="lg" style="background:' + hcol + '"></i>' + esc(M.home.short) +
      ' <i class="lg" style="background:' + acol + '"></i>' + esc(M.away.short) + '</span></div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" class="press-svg"><line x1="0" x2="' + W + '" y1="' + mid + '" y2="' + mid + '" stroke="rgba(255,255,255,.2)"/>' + ticks + bars + gx +
      (M.phase === 'play' || M.phase === 'break' ? '<line x1="' + cx + '" x2="' + cx + '" y1="0" y2="' + H + '" stroke="var(--accent)" stroke-width="1.5"/>' : '') + '</svg>';
  }

  // ---------- Comemoração do gol ----------
  function goalFx(e) {
    const box = document.getElementById('m-goalfx');
    if (!box) return;
    const club = M.clubs[e.side], mine = club.id === M.app.state.clubId;
    const st = UI.vis ? UI.vis.styleOf(club) : ['plain', club.colors[0], club.colors[1]];
    const scorer = e.playerName || (E.eventText(e, M.home.name, M.away.name).split(' ')[0]);
    box.innerHTML = '<div class="goal-fx' + (mine ? ' mine' : ' theirs') + '" style="--g1:' + esc(st[1]) + ';--g2:' + esc(st[2]) + '">' +
      '<span class="gfx-ring"></span><span class="gfx-ring r2"></span>' +
      '<div class="gfx-card">' + UI.crest(club, 64) + '<div><div class="gfx-title">GOOOL!</div><div class="gfx-sub">' + esc(scorer) + ' · ' + esc(club.name) + '</div></div></div></div>';
    const sc = document.getElementById('m-score');
    if (sc) { sc.classList.remove('sb-flash'); void sc.offsetWidth; sc.classList.add('sb-flash'); }
    clearTimeout(M.fxT);
    M.fxT = setTimeout(function () { if (box) box.innerHTML = ''; }, 2300);
    M.freeze = performance.now() + 1600 / Math.max(1, M.speed / 2);
  }

  function finish() {
    const overlay = document.getElementById('match');
    const keep = overlay ? overlay.scrollTop : 0;
    M.pi = M.periods.length - 1; M.clock = curPeriod().len; M.phase = 'done'; M.half = curPeriod().half; M.interval = 0; M.done = true;
    M.ball.x = 50; M.ball.y = 50; M.carrier = null; M.shot = null; M.poss = null;
    update(true);
    renderControls();
    summary();
    if (overlay) overlay.scrollTop = keep; // mantém a mesma altura da página
  }

  // Desfecho do confronto para o usuário (mata-mata e final).
  function outcome() {
    const s = M.app.state, f = M.f, d = M.desc;
    // título do Brasileirão garantido neste dia
    const lt = s.leagueTitle;
    if (d.comp === 'brasileirao' && lt && lt.year === s.year && lt.date === f.date && lt.clubId === s.clubId) {
      return { won: true, final: true, title: 'É CAMPEÃO BRASILEIRO!', color: 'var(--accent)',
        detail: lt.left ? 'Título garantido com ' + lt.left + ' rodada' + (lt.left > 1 ? 's' : '') + ' de antecedência · ' + lt.pts + ' pontos' : 'Título na última rodada · ' + lt.pts + ' pontos' };
    }
    if (d.comp === 'brasileirao' || f.stage === 'groups' || f.stage === 'league' || f.leg === 1 || !f.tie) return null;
    let winner;
    let aggH = f.hg, aggA = f.ag;
    if (f.leg === 2 && d.first) { aggH += d.first.ag; aggA += d.first.hg; }
    if (aggH !== aggA) winner = aggH > aggA ? f.home : f.away;
    else winner = f.pens && f.pens.home > f.pens.away ? f.home : f.away;
    const meta = AT.continental.COMPS[f.comp];
    const won = winner === s.clubId;
    const next = { p1: '2ª fase preliminar', p2: '3ª fase preliminar', p3: 'fase de grupos', po: 'oitavas de final', f5: 'oitavas de final', r16: 'quartas de final',
      qf: 'semifinal', sf: 'final', r1: 'Copa África-Ásia-Pacífico', aap: 'Copa Challenger', derby: 'Copa Challenger', chal: 'final' }[f.stage] || 'próxima fase';
    // "do Carioca", "da Supercopa", "do Mundial de Clubes"
    const name = d.short || meta.short;
    const art = /^(Supercopa|Copa|Libertadores|Sul-Americana|Intercontinental)/.test(name) ? 'DA ' : 'DO ';
    let title;
    if (f.stage === 'final') title = won ? 'CAMPEÃO ' + art + name.toUpperCase() + '!' : 'VICE-CAMPEÃO';
    else title = won ? 'CLASSIFICADO PARA A ' + next.toUpperCase() + '!' : 'ELIMINADO';
    const detail = (f.leg === 2 ? 'Agregado ' + aggH + ' a ' + aggA : 'Placar ' + f.hg + ' a ' + f.ag) +
      (f.pens ? ' · pênaltis ' + f.pens.home + ' x ' + f.pens.away : f.aet ? ' · na prorrogação' : '');
    return { won: won, title: title, detail: detail, final: f.stage === 'final', color: meta.color };
  }

  function summary() {
    const s = M.app.state, r = M.res;
    const side = M.f.home === s.clubId ? 'home' : 'away';
    const mine = r.lineups[side];
    const mvp = s.players[r.mvp];
    const goals = r.events.filter(function (e) { return e.type === 'goal'; });
    let oc = null;
    try { oc = outcome(); } catch (err) { oc = null; } // o resumo (e o botão Continuar) aparece mesmo se o desfecho falhar
    const banner = oc ? '<div class="outcome ' + (oc.won ? 'won' : 'lost') + (oc.final && oc.won ? ' champion' : '') + '" style="--comp:' + oc.color + '">' +
      (oc.final && oc.won ? '<span class="outcome-cup">🏆</span>' : '') + '<strong>' + esc(oc.title) + '</strong><span>' + esc(oc.detail) + '</span></div>' : '';
    document.getElementById('m-summary').innerHTML = '<div class="msummary card">' + banner + '<div class="row-between"><h2>Fim de jogo · ' + esc(M.home.name) + ' ' + r.home.score + ' – ' +
      r.away.score + ' ' + esc(M.away.name) + (r.pens ? ' (pên. ' + r.pens.home + ' x ' + r.pens.away + ')' : '') + '</h2><button class="btn primary" data-maction="close">Continuar →</button></div>' +
      '<div class="grid-2"><div><div class="eyebrow-sm">GOLS</div>' + (goals.length ? goals.map(function (g) {
        return '<div class="small">' + E.minuteLabel(g) + ' ⚽ ' + esc(g.playerName) + ' (' + esc(g.side === 'home' ? M.home.short : M.away.short) + ')' +
          (g.assistName ? ' · assist. ' + esc(g.assistName) : '') + (g.kind === 'penalty' ? ' · pênalti' : '') + '</div>';
      }).join('') : '<div class="muted small">Sem gols.</div>') +
      (mvp ? '<div class="eyebrow-sm" style="margin-top:12px">MELHOR EM CAMPO</div><div><strong>' + esc(mvp.short) + '</strong> · nota ' + r.ratings[r.mvp].toFixed(1) + '</div>' : '') + '</div>' +
      '<div><div class="eyebrow-sm">NOTAS DO SEU TIME</div><div class="ratings">' + mine.map(function (lp) {
        const x = r.playerStats[lp.id] || {};
        const p = s.players[lp.id];
        return '<div class="rt"><span class="muted tiny">' + lp.role + '</span><span>' + esc(lp.short) + (x.g ? ' ⚽' + (x.g > 1 ? x.g : '') : '') + (x.a ? ' 🅰' : '') + (x.ca ? ' 🟨' : '') + (x.cv ? ' 🟥' : '') +
          '</span>' + (p ? UI.condBar(p, 'mini') : '') + '<strong class="' + (r.ratings[lp.id] >= 7 ? 'accent' : r.ratings[lp.id] < 6 ? 'bad-text' : '') + '">' + r.ratings[lp.id].toFixed(1) + '</strong></div>';
      }).join('') + '</div><div class="muted tiny">Barra: condição física depois do jogo.</div></div></div></div>';
  }

  document.addEventListener('click', function (e) {
    const b = e.target.closest('[data-maction]');
    if (!b || !M) return;
    e.preventDefault();
    const a = b.getAttribute('data-maction');
    if (a === 'speed') { M.speed = +b.getAttribute('data-v'); M.paused = false; M.lastTick = performance.now(); renderControls(); }
    else if (a === 'pause') { M.paused = !M.paused; M.lastTick = performance.now(); renderControls(); }
    else if (a === 'finish') finish();
    else if (a === 'close') { const cb = M.onClose; close(); if (cb) cb(); }
  });

  UI.screens.partida = { open: open, close: close, live: function () { return !!(M && document.getElementById('match') && !M.done); } };
})(window.AT);
