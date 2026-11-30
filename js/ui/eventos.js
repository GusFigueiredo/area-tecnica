/* Tela especial dos eventos inesperados (interrompe o avanço) e barra de confiança da diretoria. */
(function (AT) {
  'use strict';
  const UI = AT.ui, esc = UI.esc;

  function level(v) { return v >= 60 ? 'ok' : v >= 35 ? 'warn' : 'bad'; }
  function levelText(v) { return v >= 80 ? 'Muito satisfeita' : v >= 60 ? 'Satisfeita' : v >= 35 ? 'Atenta' : v >= 20 ? 'Insatisfeita' : 'No limite'; }

  // Barra do canto superior direito, como no modo carreira do FIFA.
  function meter(app) {
    const v = AT.events.confidence(app.state);
    return '<div class="board-meter" title="Confiança da diretoria: ' + v + '/100 · ' + levelText(v) + '">' +
      '<span class="eyebrow-sm">DIRETORIA</span><div class="bm-bar"><div class="bm-fill bm-' + level(v) + '" style="width:' + v + '%"></div></div>' +
      '<strong class="bm-' + level(v) + '-text">' + v + '</strong></div>';
  }

  // Pedidos ativos, listados junto aos objetivos.
  function activeList(app) {
    const s = app.state;
    const act = (s.events ? s.events.active : []);
    if (!act.length) return '';
    return '<div class="divider"></div><div class="eyebrow-sm">PEDIDOS DA DIRETORIA</div>' + act.map(function (a) {
      const d = AT.events.describe(s, a);
      return '<div class="request"><div class="row-between"><strong>' + esc(d.title) + '</strong><span class="pill pill-warn">' + esc(d.deadline || 'ATIVO') + '</span></div>' +
        '<div class="muted small">' + esc(d.progress) + '</div></div>';
    }).join('');
  }

  function show(app) {
    const s = app.state;
    if (!s || !s.events || !s.events.pending.length) { hide(); return; }
    if (document.getElementById('match')) return;
    // ordem na tela: avisos e resultados (título, eliminação…) primeiro, depois a entrevista pós-jogo e por último a coletiva do próximo jogo
    const RANK = { posjogo: 1, coletiva: 2 };
    const ev = s.events.pending.slice().sort(function (a, b) { return (RANK[a.type] || 0) - (RANK[b.type] || 0); })[0];
    const cur = document.getElementById('event-modal');
    if (cur && cur.dataset.uid === String(ev.uid)) return;
    if (cur) cur.remove();
    const club = s.clubs[s.clubId];
    const buttons = ev.choices
      ? '<div class="ev-choices' + (ev.type === 'demissao' ? ' clubs' : ev.choices.some(function (c) { return c.note; }) ? ' stack' : '') + '">' + ev.choices.map(function (c) {
        const crest = c.crest && s.clubs[c.crest] ? UI.crest(s.clubs[c.crest], 44) : '';
        return '<button class="btn ' + (c.primary || ev.type === 'demissao' ? 'primary' : '') + ' ev-choice" data-action="event-choice" data-uid="' + ev.uid + '" data-value="' + esc(c.value) + '">' +
          crest + '<span>' + esc(c.label) + (c.note ? '<span class="tiny muted-dark">' + esc(c.note) + '</span>' : '') + '</span></button>';
      }).join('') + '</div>'
      : '<div class="row-gap">' + (ev.comp ? '<button class="btn" data-action="event-ack" data-uid="' + ev.uid + '" data-cls="' + esc(ev.comp) + '">' + (ev.comp === 'brasileirao' ? 'Ver classificação' : 'Ver chaveamento') + '</button>' : '') +
        '<button class="btn primary" data-action="event-ack" data-uid="' + ev.uid + '">' + (ev.trophy ? 'Comemorar →' : 'Entendido →') + '</button></div>';
    const el = document.createElement('div');
    el.id = 'event-modal';
    el.dataset.uid = ev.uid;
    el.className = 'ev-backdrop';
    const compColor = ev.comp && AT.continental && AT.continental.COMPS[ev.comp] ? AT.continental.COMPS[ev.comp].color : ev.comp ? 'var(--accent)' : null;
    const crests = ev.crests && ev.crests.length ? '<div class="ev-crests">' + ev.crests.map(function (id) {
      const c = s.clubs[id];
      return c ? '<div class="ev-crest' + (id === s.clubId ? ' me' : '') + '">' + UI.crest(c, 52) + '<span class="small">' + esc(c.name) + '</span>' +
        (c.foreign ? '<span class="tiny muted-dark">' + AT.continental.COUNTRIES[c.country].flag + ' ' + esc(AT.continental.COUNTRIES[c.country].name) + '</span>' :
          '<span class="tiny muted-dark">🇧🇷 ' + (c.lower ? esc(c.division) : 'Brasil') + '</span>') + '</div>' : '';
    }).join('') + '</div>' : '';
    el.innerHTML = '<div class="ev-card ev-' + esc(ev.tone || 'info') + (ev.comp ? ' ev-comp' : '') + '"' + (compColor ? ' style="--comp:' + compColor + '"' : '') + '>' +
      (ev.trophy ? '<div class="ev-trophy">' + (UI.festa ? '<span class="trophy-glow"></span>' + UI.festa.trophySvg() : '🏆') + '</div>' : '') + '<div class="ev-top">' + UI.crest(club, 64) +
      '<div><div class="ev-eyebrow">' + esc(ev.eyebrow || 'DIRETORIA') + '</div><h2 class="ev-title">' + esc(ev.title) + '</h2></div></div>' +
      crests + '<p class="ev-body">' + esc(ev.body) + '</p>' +
      (ev.details && ev.details.length ? '<ul class="ev-details">' + ev.details.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="ev-foot"><span class="tiny ev-count">' + (s.events.pending.length > 1 ? (s.events.pending.length - 1) + ' outro(s) aviso(s) em seguida' : '') + '</span>' + buttons + '</div></div>';
    document.body.appendChild(el);
    if (ev.trophy && UI.festa) UI.festa.celebrate(club);
  }

  function hide() { const el = document.getElementById('event-modal'); if (el) el.remove(); }

  UI.eventos = { meter: meter, activeList: activeList, show: show, hide: hide };
})(window.AT);
