/* Ficha do jogador: rosto, dados, números da temporada e evolução do overall mês a mês. */
(function (AT) {
  'use strict';
  const UI = AT.ui, U = AT.util, D = AT.data, esc = UI.esc;

  function ovrChart(s, p) {
    const h = (p.oh || []).slice();
    const key = s.date.slice(0, 7);
    if (!h.length || h[h.length - 1][0] !== key) h.push([key, p.ovr]);
    if (h.length < 2) return '<div class="muted small">A evolução aparece a partir do próximo relatório mensal.</div>';
    const ys = h.map(function (x) { return x[1]; });
    const lo = Math.max(40, Math.min.apply(null, ys) - 3), hi = Math.min(99, Math.max.apply(null, ys) + 3);
    const ticks = []; for (let v = Math.ceil(lo / 2) * 2; v <= hi; v += hi - lo > 12 ? 4 : 2) ticks.push(v);
    const xt = [];
    // um rótulo por ano (no primeiro mês registrado de cada ano)
    h.forEach(function (x, i) { if (i === 0 || x[0].slice(0, 4) !== h[i - 1][0].slice(0, 4)) xt.push({ x: i, label: x[0].slice(0, 4) }); });
    const first = h[0][1], diff = p.ovr - first;
    return '<div class="row-between"><span class="eyebrow-sm">EVOLUÇÃO DO OVERALL</span><span class="small ' + (diff > 0 ? 'ok-text' : diff < 0 ? 'bad-text' : 'muted') + '">' +
      (diff > 0 ? '+' : '') + diff + ' desde ' + h[0][0].split('-').reverse().join('/') + '</span></div>' +
      '<div class="chart-box">' + UI.chart({ w: 520, h: 170, xMin: 0, xMax: h.length - 1, yMin: lo, yMax: hi, yTicks: ticks, xTicks: xt,
        series: [{ pts: h.map(function (x, i) { return [i, x[1]]; }), color: 'var(--accent)', area: true, lastLabel: String(p.ovr) }] }) + '</div>';
  }

  function stat(label, v) { return '<div><strong class="kpi">' + v + '</strong><span class="eyebrow-sm">' + label + '</span></div>'; }

  function open(app, id) {
    const s = app.state, p = s.players[id];
    if (!p) return;
    const c = s.clubs[p.clubId];
    const se = p.season || {}, ca = p.career || {};
    const nota = se.j ? (se.ratingSum / se.j).toFixed(1) : '—';
    const pos = D.POSITIONS[p.pos] ? D.POSITIONS[p.pos].name : p.pos;
    const alt = (p.alt || []).filter(Boolean);
    const status = { ativo: 'No elenco', sai: 'Sai ao fechar a janela', empresta: 'Será emprestado', emprestado: 'Emprestado', chega: 'Chega na janela' }[p.status] || '';
    UI.modal('<div class="pl-head">' + UI.avatar(p, 112) +
      '<div class="pl-id"><div class="eyebrow">' + esc(pos.toUpperCase()) + (alt.length ? ' · também ' + esc(alt.join(', ')) : '') + '</div>' +
      '<h2 class="big">' + esc(p.name) + '</h2>' +
      '<div class="muted small">' + p.flag + ' ' + esc(p.nat) + ' · ' + p.age + ' anos · ' + (c ? UI.crest(c, 18) + ' ' + esc(c.name) + ' ' + (c.foreign && AT.continental.COUNTRIES[c.country] ? AT.continental.COUNTRIES[c.country].flag : '🇧🇷') : 'Sem clube') + (status && p.clubId === s.clubId ? ' · ' + status : '') + '</div>' +
      '<div class="pl-tags"><span class="pill pill-neutral">Valor ' + U.fmtMoney(p.value) + '</span>' + UI.formDot(p) + '<span class="small">' + UI.FORM_LABEL[p.form] + '</span>' + UI.condBar(p, 'mini') + '</div></div>' +
      '<div class="pl-ovr">' + UI.ovrBadge(p) + '<span class="eyebrow-sm">OVERALL</span></div></div>' +
      '<div class="divider"></div>' +
      '<div class="kpis pl-kpis">' + stat('JOGOS', se.j || 0) + stat('GOLS', se.g || 0) + stat('ASSIST.', se.a || 0) + stat('NOTA', nota) +
      stat('CARREIRA', (ca.j || 0) + ' J · ' + (ca.g || 0) + ' G') + '</div>' +
      '<div class="divider"></div>' + ovrChart(s, p) +
      '<div class="row-between" style="margin-top:14px"><span class="muted tiny">Números da temporada ' + s.year + ' em todas as competições.</span><button class="btn" data-action="close-modal">Fechar</button></div>', 'pl-modal');
  }

  UI.screens.jogador = { open: open };
})(window.AT);
