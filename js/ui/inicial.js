/* Tela inicial: lista de carreiras salvas e criação de uma nova carreira. */
(function (AT) {
  'use strict';
  const UI = AT.ui, D = AT.data, U = AT.util, esc = UI.esc;

  function render(app) {
    const saves = AT.storage.list();
    const sel = app.ui.newClub || 'botafogo';
    const prevPos = D.PREV_SEASON.positions[sel];
    const goal = D.goalFromPosition(prevPos);
    const base = D.CLUBS.find(function (c) { return c.id === sel; });
    return '<div class="start"><div class="brand big-brand"><span class="brand-mark">|||</span> ÁREA TÉCNICA</div>' +
      '<p class="muted">Simulador de carreira · Brasileirão Série A · protótipo</p>' +
      '<div class="grid-start">' +
      '<section class="card"><h2>Carreiras salvas</h2>' +
      (saves.length ? saves.map(function (m) {
        const c = D.CLUBS.find(function (x) { return x.id === m.clubId; });
        return '<div class="save-row">' + UI.crest(c, 36) + '<div class="grow"><strong>' + esc(m.name) + '</strong><div class="muted small">' + (m.coach ? 'Técnico do ' : '') + esc(m.clubName) + ' · Temporada ' +
          m.year + ' · ' + esc(U.fmtDateShort(m.date)) + ' · salva em ' + new Date(m.savedAt).toLocaleString('pt-BR') + '</div></div>' +
          '<button class="btn primary small" data-action="load" data-id="' + m.id + '">Continuar</button>' +
          '<button class="btn small" data-action="delete-save" data-id="' + m.id + '">Excluir</button></div>';
      }).join('') : '<p class="muted">Nenhuma carreira ainda.</p>') +
      '<div class="divider"></div><label class="btn small file-btn">Importar carreira (.json)<input type="file" accept=".json,application/json" id="import-file" hidden></label></section>' +
      '<section class="card"><h2>Nova carreira</h2>' +
      '<label class="field"><span class="eyebrow-sm">NOME DO TÉCNICO</span><input id="new-coach" maxlength="24" autocomplete="off" placeholder="Ex.: Bassoto" value="' + esc(app.ui.newCoach || '') + '">' +
      '<span class="muted tiny">Vira o nome da carreira e aparece nas manchetes da CazéTV, TNT Sports BR e BTB Sports.</span></label>' +
      '<div class="eyebrow-sm">CLUBE</div><div class="club-grid">' + D.CLUBS.map(function (c) {
        return '<button class="club-opt' + (c.id === sel ? ' active' : '') + '" data-action="new-club" data-id="' + c.id + '">' + UI.crest(c, 34) + '<span>' + esc(c.name) +
          '</span><span class="muted tiny">' + D.PREV_SEASON.positions[c.id] + 'º em ' + D.PREV_SEASON.year + ' · força ' + c.strength + '</span></button>';
      }).join('') + '</div>' +
      '<div class="eyebrow-sm">OBJETIVO DA TEMPORADA (DEFINIDO PELA DIRETORIA)</div>' +
      '<div class="goal-box"><strong>' + esc(D.SEASON_GOALS[goal].name) + '</strong> <span class="muted small">' + D.SEASON_GOALS[goal].label + '</span>' +
      '<div class="muted small">Base: ' + prevPos + 'º lugar no Brasileirão ' + D.PREV_SEASON.year + ' (' + D.PREV_SEASON.note + '). A diretoria pede um degrau acima da campanha anterior.</div></div>' +
      '<div class="row-between"><span class="muted small">' + esc(base.fullName) + ' · orçamento ' + U.fmtMoney(base.budget) + ' · início em 1º de janeiro de ' + D.FIRST_YEAR + '</span>' +
      '<button class="btn primary" data-action="create">Começar carreira →</button></div></section></div></div>';
  }

  UI.screens.inicial = { render: render };
})(window.AT);
