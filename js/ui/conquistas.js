/* Conquistas na tela: notificação estilo Steam (canto inferior direito, em fila) e a seção com todas as conquistas. */
(function (AT) {
  'use strict';
  const UI = AT.ui, A = AT.ach, esc = UI.esc;
  const SHOW_MS = 6000, MAX_VISIBLE = 3;
  const TIER_NAME = { bronze: 'Bronze', prata: 'Prata', ouro: 'Ouro', platina: 'Platina', secreta: 'Secreta' };

  // Medalha no padrão do site: azulejo escuro com borda verde-limão e o ícone no centro
  // (bloqueada: cinza com cadeado; secreta bloqueada: interrogação)
  function badge(def, size, locked) {
    const glyph = locked ? (def.secret ? '?' : '🔒') : def.icon;
    return '<span class="ach-badge' + (locked ? ' locked' : '') + (def.secret ? ' secret' : '') + '" style="width:' + size + 'px;height:' + size + 'px">' +
      '<span class="ach-glyph" style="font-size:' + Math.round(size * 0.44) + 'px">' + glyph + '</span></span>';
  }

  // ---------- Som (opcional, guardado no navegador) ----------
  function soundOn() { try { return localStorage.getItem('at.achSound') !== '0'; } catch (e) { return true; } }
  function setSound(on) { try { localStorage.setItem('at.achSound', on ? '1' : '0'); } catch (e) { /* sem storage */ } }
  let actx = null;
  function chime(tier) {
    if (!soundOn()) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const notes = tier === 'platina' || tier === 'secreta' ? [659.3, 830.6, 987.8, 1318.5] : tier === 'ouro' ? [587.3, 740, 880] : [523.3, 659.3];
      const t0 = actx.currentTime + 0.02;
      notes.forEach(function (f, i) {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.12, t0 + i * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.09 + 0.55);
        o.connect(g); g.connect(actx.destination);
        o.start(t0 + i * 0.09); o.stop(t0 + i * 0.09 + 0.6);
      });
    } catch (e) { /* navegador sem áudio */ }
  }

  // ---------- Notificações ----------
  const waiting = [];
  let app = null;
  function stack() {
    let el = document.getElementById('ach-stack');
    if (!el) { el = document.createElement('div'); el.id = 'ach-stack'; el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    return el;
  }
  // não mostra durante o replay da partida nem na disputa de pênaltis (seria spoiler do resultado)
  function busy() {
    return !!document.getElementById('pk-modal') || !!document.getElementById('tour') || !!(UI.screens.partida && UI.screens.partida.live && UI.screens.partida.live());
  }
  function pump() {
    if (!app || !app.state) return;
    A.takeQueue(app.state).forEach(function (id) { if (A.BY_ID[id]) waiting.push(id); });
    const ns = app.state.notices;
    if (ns && ns.length) { ns.splice(0).forEach(function (n) { waiting.push(n); }); }
    if (!waiting.length || busy()) return;
    const box = stack();
    while (waiting.length && box.children.length < MAX_VISIBLE) showToast(box, waiting.shift());
  }
  function showToast(box, item) {
    const el = document.createElement('div');
    if (typeof item === 'string') {
      const d = A.BY_ID[item];
      el.className = 'ach-toast tier-' + d.tier;
      el.innerHTML = badge(d, 52) + '<div class="ach-text"><div class="eyebrow">' + (d.secret ? 'CONQUISTA SECRETA DESBLOQUEADA' : 'CONQUISTA DESBLOQUEADA') + '</div>' +
        '<div class="ach-name">' + esc(d.name) + '</div><div class="ach-desc">' + esc(d.desc) + '.</div>' +
        '<div class="ach-foot"><span class="ach-tier">' + TIER_NAME[d.tier] + '</span><span class="pill pill-ok">+ ' + d.xp + ' XP</span></div></div>' +
        '<span class="ach-timer"></span>';
      chime(d.tier);
    } else {
      // aviso (ex.: janela de transferências)
      el.className = 'ach-toast notice';
      el.innerHTML = '<span class="ach-badge notice-badge" style="width:52px;height:52px"><span class="ach-glyph" style="font-size:22px">' + item.icon + '</span></span>' +
        '<div class="ach-text"><div class="eyebrow">' + esc(item.eyebrow || 'AVISO') + '</div><div class="ach-name">' + esc(item.title) + '</div>' +
        '<div class="ach-desc">' + esc(item.body) + '</div>' +
        (item.cta ? '<div class="ach-foot"><span></span><button class="btn small primary" data-action="open-market">Ver mercado →</button></div>' : '') + '</div>' +
        '<span class="ach-timer"></span>';
    }
    el.addEventListener('click', function (e) { if (!e.target.closest('[data-action]')) dismiss(el); else setTimeout(function () { dismiss(el); }, 50); });
    box.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('in'); });
    el._t = setTimeout(function () { dismiss(el); }, SHOW_MS);
  }
  function dismiss(el) {
    if (el._gone) return;
    el._gone = true; clearTimeout(el._t);
    el.classList.remove('in'); el.classList.add('out');
    setTimeout(function () { el.remove(); pump(); }, 420);
  }
  function attach(a) {
    app = a;
    if (attach.done) return;
    attach.done = true;
    setInterval(pump, 1000);
  }

  // ---------- Seção "Conquistas" (aba Técnico) ----------
  function section(a) {
    const s = a.state;
    A.ensure(s);
    const got = s.achv.got, tab = a.ui.achTab || 'todas';
    const all = A.DEFS, n = all.filter(function (d) { return got[d.id]; }).length;
    const total = all.reduce(function (t, d) { return t + d.xp; }, 0), xp = A.xp(s);
    const level = Math.floor(xp / 500) + 1, inLevel = xp % 500;
    const filters = [['todas', 'Todas', all.length], ['desbloqueadas', 'Desbloqueadas', n],
      ['bloqueadas', 'Bloqueadas', all.filter(function (d) { return !got[d.id] && !d.secret; }).length],
      ['secretas', 'Secretas', all.filter(function (d) { return d.secret; }).length]];
    const pick = all.filter(function (d) {
      if (tab === 'desbloqueadas') return !!got[d.id];
      if (tab === 'bloqueadas') return !got[d.id] && !d.secret;
      if (tab === 'secretas') return d.secret;
      return true;
    });
    const groups = {};
    pick.forEach(function (d) { (groups[d.cat] = groups[d.cat] || []).push(d); });
    const body = Object.keys(A.CATS).filter(function (k) { return groups[k]; }).map(function (k) {
      return '<div class="ach-group"><div class="eyebrow-sm">' + esc(A.CATS[k].toUpperCase()) + '</div><div class="ach-grid">' + groups[k].map(function (d) {
        const g = got[d.id], hide = d.secret && !g;
        return '<div class="ach-item' + (g ? ' got' : ' locked') + '">' + badge(d, 46, !g) +
          '<div class="ach-text"><div class="ach-name">' + (hide ? 'Conquista secreta' : esc(d.name)) + '</div>' +
          '<div class="ach-desc">' + (hide ? 'Continue jogando para descobrir.' : esc(d.desc) + '.') + '</div>' +
          '<div class="ach-meta"><span class="pill ' + (g ? 'pill-ok' : 'pill-neutral') + '">' + TIER_NAME[d.tier].toUpperCase() + ' · ' + d.xp + ' XP</span>' +
          (g ? '<span>' + AT.util.fmtDateShort(g.d) + (s.clubs[g.club] ? ' · ' + esc(s.clubs[g.club].short) : '') + '</span>' : '') + '</div></div></div>';
      }).join('') + '</div></div>';
    }).join('') || '<div class="muted small" style="margin-top:12px">Nenhuma conquista aqui ainda.</div>';
    return '<section class="card ach-section"><div class="row-between"><h2>Conquistas</h2>' +
      '<label class="ach-sound"><input type="checkbox" data-action="ach-sound"' + (soundOn() ? ' checked' : '') + '> Som ao desbloquear</label></div>' +
      '<div class="ach-summary"><div><strong class="kpi accent">' + n + '</strong><span class="eyebrow-sm">DE ' + all.length + ' DESBLOQUEADAS</span></div>' +
      '<div><strong class="kpi">' + xp + '</strong><span class="eyebrow-sm">XP (DE ' + total + ')</span></div>' +
      '<div class="ach-level"><div class="row-between"><span class="eyebrow-sm">NÍVEL ' + level + '</span><span class="tiny muted">' + inLevel + ' / 500 XP</span></div>' +
      '<div class="rep-bar"><i style="width:' + (inLevel / 5) + '%"></i></div></div></div>' +
      '<div class="mini-toggle ach-tabs">' + filters.map(function (f) {
        return '<button class="' + (tab === f[0] ? 'active' : '') + '" data-action="ach-tab" data-tab="' + f[0] + '">' + f[1] + ' <span class="tiny muted">' + f[2] + '</span></button>';
      }).join('') + '</div>' + body + '</section>';
  }

  UI.conquistas = { badge: badge, attach: attach, pump: pump, section: section, setSound: setSound, chime: chime };
})(window.AT);
