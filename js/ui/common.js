/* Componentes de interface compartilhados (HTML em string). */
(function (AT) {
  'use strict';
  const U = AT.util, D = AT.data;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Escudo provisório: círculo com as cores e a sigla do clube.
  // Mostra só as N primeiras linhas (chips que quebram linha ou linhas de tabela) e rola o restante.
  function limitRows(root) {
    (root || document).querySelectorAll('.scroll-rows[data-rows]').forEach(function (el) {
      const n = +el.dataset.rows || 3;
      el.style.maxHeight = '';
      el.classList.add('is-scrolling'); // mede já com a barra de rolagem (ela estreita a área e pode quebrar linhas)
      const table = el.querySelector('table');
      let h = 0;
      if (table) {
        const rows = table.tBodies[0] ? Array.prototype.slice.call(table.tBodies[0].rows) : [];
        if (rows.length <= n) { el.classList.remove('is-scrolling'); return; }
        h = 1 + (table.tHead ? table.tHead.offsetHeight : 0) + rows.slice(0, n).reduce(function (a, r) { return a + r.offsetHeight; }, 0);
      } else {
        const kids = Array.prototype.slice.call(el.children), tops = [];
        kids.forEach(function (k) { if (tops.indexOf(k.offsetTop) < 0) tops.push(k.offsetTop); });
        if (tops.length <= n) { el.classList.remove('is-scrolling'); return; }
        const cut = kids.find(function (k) { return k.offsetTop === tops[n]; });
        h = cut.offsetTop - 6; // .scroll-rows é position: relative, então offsetTop é relativo a ele
      }
      el.style.maxHeight = h + 'px';
    });
  }

  function crest(club, size) {
    size = size || 32;
    const fg = club.colors[1], bg = club.colors[0];
    return '<span class="crest" style="width:' + size + 'px;height:' + size + 'px;background:' + esc(bg) +
      ';border-color:' + esc(fg) + ';color:' + esc(fg) + ';font-size:' + Math.max(8, Math.round(size * 0.3)) + 'px" title="' +
      esc(club.name) + '">' + esc(club.short) + '</span>';
  }

  // Foto provisória: quadrado com as iniciais do atleta.
  function avatar(p, size) {
    size = size || 40;
    const hue = U.hashString(p.id) % 360;
    return '<span class="avatar" style="width:' + size + 'px;height:' + size + 'px;background:hsl(' + hue + ',25%,32%);font-size:' +
      Math.round(size * 0.36) + 'px">' + esc(U.initials(p.short)) + '</span>';
  }

  const FORM_LABEL = { otima: 'Ótima fase', regular: 'Regular', ma: 'Má fase' };
  function formDot(p) {
    return '<span class="form-dot form-' + p.form + '" title="' + FORM_LABEL[p.form] + '"></span>';
  }

  // Overall atual com a variação da temporada sobrescrita (ex.: 80 ⁺5).
  function ovrBadge(p) {
    const d = p.ovr - (p.ovrStart == null ? p.ovr : p.ovrStart);
    return '<span class="ovr-wrap"><strong>' + p.ovr + '</strong>' + (d ? '<sup class="' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '+' : '') + d + '</sup>' : '') + '</span>';
  }

  function pageHead(app, eyebrow, title, subtitle) {
    const s = app.state;
    return '<div class="page-head"><div><div class="eyebrow">' + esc(eyebrow) + '</div><h1>' + esc(title) + '</h1>' +
      '<p class="muted">' + esc(subtitle) + '</p></div>' +
      dateBox(app) + '</div>';
  }

  // Card do dia: data em destaque. Pulsa enquanto o tempo avança.
  function dateBox(app) {
    const s = app.state, d = s.date;
    return '<div class="date-box' + (app.advancing ? ' advancing' : '') + '" id="date-box"><div class="db-day">' + String(U.isoDay(d)).padStart(2, '0') + '</div>' +
      '<div class="db-info"><strong>' + U.WEEKDAYS[U.weekday(d)].toUpperCase() + '</strong><span>' + U.MONTHS[U.isoMonth(d) - 1].toUpperCase() + ' ' + U.isoYear(d) +
      '</span><span class="muted small">' + (app.advancing ? '<span class="accent">Avançando…</span>' : 'Semana ' + AT.career.weekOfYear(d) + ' · Temporada ' +
      String(s.seasonNumber).padStart(2, '0')) + '</span></div></div>';
  }

  function seasonEyebrow(app) {
    const comp = AT.cups && AT.cups.userComp(app.state);
    return 'TEMPORADA ' + app.state.year + ' / BRASILEIRÃO' + (comp ? ' · ' + AT.continental.COMPS[comp].short.toUpperCase() : '');
  }

  // Selo da competição (Brasileirão, Libertadores, Sul-Americana).
  function compPill(comp, label) {
    const meta = AT.continental && AT.continental.COMPS[comp] ? AT.continental.COMPS[comp] : { tag: 'BRA', short: 'Brasileirão' };
    return '<span class="comp-pill comp-' + esc(comp || 'brasileirao') + '">' + esc(label || meta.short.toUpperCase()) + '</span>';
  }

  // Condição física (0–100). Abaixo de 85 o time começa a cair no 2º tempo; o overall não muda.
  function condLevel(v) { return v >= 85 ? 'ok' : v >= 70 ? 'warn' : 'bad'; }
  function condBar(p, cls) {
    const v = Math.round(p.cond == null ? 100 : p.cond);
    return '<span class="cond ' + (cls || '') + '" title="Condição física: ' + v + '%"><i class="cond-' + condLevel(v) + '" style="width:' + v + '%"></i></span>';
  }

  const TABS = [['inicio', 'Início'], ['elenco', 'Elenco'], ['escalacao', 'Escalação'], ['calendario', 'Calendário'], ['clube', 'Clube'], ['tecnico', 'Técnico']];

  function header(app) {
    const s = app.state, c = s.clubs[s.clubId];
    return '<header class="topbar"><div class="topbar-inner">' +
      '<div class="brand"><span class="brand-mark">|||</span> ÁREA TÉCNICA</div>' +
      '<nav class="tabs">' + TABS.map(function (t) {
        const dot = t[0] === 'tecnico' && AT.coach && AT.coach.offers(s).length ? '<span class="tab-dot" title="Proposta de outro clube"></span>' : '';
        return '<a href="#' + t[0] + '" class="tab' + (app.view === t[0] ? ' active' : '') + '">' + t[1] + dot + '</a>';
      }).join('') + '</nav>' +
      UI_EV_METER(app) + (AT.ui.tutorial ? AT.ui.tutorial.helpButton() : '') +
      '<button class="club-chip" data-action="go-saves" title="Voltar à lista de carreiras">' + crest(c, 30) +
      '<span><strong>' + esc(c.name.toUpperCase()) + '</strong><span class="muted small">' + (s.coach ? esc(s.coach) + ' · ' : 'Carreira · ') + s.year + '</span></span></button>' +
      '</div></header>';
  }

  function UI_EV_METER(app) { return AT.ui.eventos ? AT.ui.eventos.meter(app) : ''; }

  function footer(app) {
    const s = app.state, c = s.clubs[s.clubId];
    const t = s.savedAt ? new Date(s.savedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
    return '<footer class="footbar"><span><span class="dot-ok"></span> CARREIRA SALVA ' + (t ? '· ' + t : '') +
      ' <button class="linkbtn" data-action="export">Exportar</button></span><span>' + esc(c.fullName.toUpperCase()) + '</span><span>BRASIL / SÉRIE A</span></footer>';
  }

  function progress(v) {
    return '<div class="bar"><div class="bar-fill" style="width:' + Math.round(U.clamp(v, 0, 1) * 100) + '%"></div></div>';
  }

  const STATUS_CLASS = { 'Em dia': 'ok', 'Concluído': 'ok', 'Atenção': 'warn', 'Não alcançado': 'bad', 'Em andamento': 'neutral' };
  function objectivesPanel(app) {
    const list = AT.career.objectives(app.state);
    const t = AT.career.positionOf(app.state);
    return '<section class="card" data-tour="objetivos"><h2>Objetivos da temporada</h2><div class="eyebrow-sm">O QUE A DIRETORIA ESPERA DE VOCÊ</div>' +
      list.map(function (o) {
        return '<div class="objective"><div class="row-between"><div><div class="obj-title">' + esc(o.title) + '</div>' +
          '<div class="muted small">' + esc(o.detail) + ' · prioridade ' + esc(o.priority.toLowerCase()) + '</div></div>' +
          '<span class="pill pill-' + (STATUS_CLASS[o.status] || 'neutral') + '">' + esc(o.status.toUpperCase()) + '</span></div>' + progress(o.progress) + '</div>';
      }).join('') +
      '<div class="muted small">Temporada ' + (t && t.j >= 38 ? 'encerrada' : 'em andamento') + ' · ' + (t ? t.j : 0) + ' de 38 rodadas</div>' +
      (AT.ui.eventos ? AT.ui.eventos.activeList(app) : '') + '</section>';
  }

  function toast(msg, kind) {
    let el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
    el.className = 'toast show ' + (kind || '');
    el.textContent = msg;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.className = 'toast'; }, 2600);
  }

  function modal(html, cls) {
    closeModal();
    const el = document.createElement('div');
    el.id = 'modal';
    el.className = 'modal-backdrop';
    el.innerHTML = '<div class="modal ' + (cls || '') + '">' + html + '</div>';
    el.addEventListener('mousedown', function (e) { if (e.target === el) closeModal(); });
    document.body.appendChild(el);
    return el;
  }
  function closeModal() { const m = document.getElementById('modal'); if (m) m.remove(); }

  const STATE_NAMES = { RJ: 'Carioca', SP: 'Paulista', MG: 'Mineiro', RS: 'Gaúcho', BA: 'Baiano', CE: 'Cearense', PR: 'Paranaense', PE: 'Pernambucano', SC: 'Catarinense', PA: 'Paraense' };

  AT.ui = { esc, limitRows, crest, avatar, compPill, condBar, condLevel, formDot, ovrBadge, FORM_LABEL, pageHead, seasonEyebrow, header, footer, progress, objectivesPanel, toast, modal, closeModal, STATE_NAMES, screens: {} };
})(window.AT = window.AT || {});
