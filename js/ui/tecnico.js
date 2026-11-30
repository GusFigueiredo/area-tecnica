/* Tela Técnico: reputação, retrospecto, passagens por clubes com títulos e propostas de outros clubes. */
(function (AT) {
  'use strict';
  const UI = AT.ui, C = AT.career, CO = AT.coach, U = AT.util, esc = UI.esc;

  function yearsLabel(st, s) {
    const a = U.isoYear(st.from), b = st.to ? U.isoYear(st.to) : s.year;
    return a === b ? String(a) : a + '–' + b;
  }

  function hero(app) {
    const s = app.state, c = s.clubs[s.clubId];
    const rep = CO.reputation(s), t = CO.total(s);
    const nTit = (s.titles || []).length, clubs = {};
    CO.stints(s).forEach(function (x) { clubs[x.clubId] = 1; });
    const name = app.ui.coachEdit || !s.coach
      ? '<div class="coach-edit"><input id="coach-name" maxlength="24" placeholder="Seu nome de técnico" value="' + esc(s.coach || '') + '">' +
        '<button class="btn small primary" data-action="coach-save">Salvar</button>' +
        (s.coach ? '<button class="btn small" data-action="coach-edit" data-on="0">Cancelar</button>' : '') + '</div>'
      : '<h2 class="big">' + esc(s.coach) + ' <button class="linkbtn" data-action="coach-edit" data-on="1">Editar</button></h2>';
    return '<section class="card coach-hero">' +
      '<div class="coach-id">' + UI.crest(c, 72) + '<div><div class="eyebrow">TÉCNICO DO ' + esc(c.name.toUpperCase()) + '</div>' + name +
        '<div class="muted small">' + Object.keys(clubs).length + (Object.keys(clubs).length > 1 ? ' clubes' : ' clube') + ' na carreira · ' +
        (s.seasonNumber || 1) + 'ª temporada</div></div></div>' +
      '<div class="coach-rep"><div class="row-between"><span class="eyebrow-sm">REPUTAÇÃO</span><strong class="accent">' + CO.repLabel(rep) + '</strong></div>' +
        '<div class="rep-bar"><i style="width:' + rep + '%"></i></div>' +
        '<div class="muted tiny">' + rep + '/100 · títulos, campanhas acima do esperado para o elenco e a confiança da diretoria. Quanto maior, maiores os clubes que procuram você.</div></div>' +
      '<div class="kpis coach-kpis">' +
        '<div><strong class="kpi accent">' + nTit + '</strong><span class="eyebrow-sm">TÍTULOS</span></div>' +
        '<div><strong class="kpi">' + t.j + '</strong><span class="eyebrow-sm">JOGOS</span></div>' +
        '<div><strong class="kpi">' + t.v + '-' + t.e + '-' + t.d + '</strong><span class="eyebrow-sm">V-E-D</span></div>' +
        '<div><strong class="kpi">' + CO.aproveitamento(t) + '%</strong><span class="eyebrow-sm">APROV.</span></div></div>' +
      '</section>';
  }

  function offersCard(app) {
    const s = app.state, list = CO.offers(s);
    const confirm = app.ui.offerConfirm;
    let body;
    if (!list.length) {
      const cd = CO.ensure(s);
      const wait = cd.lastMove && U.daysBetween(cd.lastMove, s.date) < 120;
      body = '<div class="muted small">' + (wait ? 'Você acabou de chegar. Os outros clubes esperam alguns meses antes de sondar de novo.' :
        'Nenhuma proposta no momento. Os clubes sondam no começo de cada mês, e vencer chama atenção.') + '</div>';
    } else {
      body = list.map(function (o) {
        const oc = s.clubs[o.clubId];
        const goal = AT.data.SEASON_GOALS[C.goalForStrength(s, o.clubId)].name;
        const row = '<div class="offer">' + UI.crest(oc, 40) + '<div class="offer-info"><strong>' + esc(oc.name) + '</strong>' +
          '<div class="muted tiny">Força ' + oc.strength + ' · ' + CO.strengthRank(s, o.clubId) + 'º elenco da Série A · objetivo: ' + esc(goal.toLowerCase()) +
          ' · vale até ' + U.fmtDateShort(o.until) + '</div></div>';
        if (confirm === o.clubId) {
          return row + '<div class="offer-actions"><span class="small warn">Deixar o ' + esc(s.clubs[s.clubId].name) + ' agora?</span>' +
            '<button class="btn small primary" data-action="offer-accept" data-club="' + o.clubId + '">Confirmar</button>' +
            '<button class="btn small" data-action="offer-ask" data-club="">Cancelar</button></div></div>';
        }
        return row + '<div class="offer-actions"><button class="btn small" data-action="offer-ask" data-club="' + o.clubId + '">Aceitar proposta</button></div></div>';
      }).join('');
    }
    return '<section class="card"><div class="row-between"><h2>Propostas</h2><span class="eyebrow-sm">MERCADO DE TÉCNICOS</span></div>' +
      '<div class="muted small" style="margin:4px 0 12px">Ao aceitar, você assume o novo clube na hora: elenco, objetivo e orçamento passam a ser os dele. A temporada continua de onde parou.</div>' +
      body + '</section>';
  }

  function trajectory(app) {
    const s = app.state;
    const list = CO.stints(s).slice().reverse();
    return '<section class="card"><div class="row-between"><h2>Trajetória</h2><span class="eyebrow-sm">CLUBES E CONQUISTAS</span></div><div class="stints">' +
      list.map(function (st) {
        const c = s.clubs[st.clubId], r = st.rec;
        const seasons = st.seasons.map(function (h) { return '<span class="pill pill-neutral">' + h.year + ': ' + h.pos + 'º</span>'; }).join(' ');
        const titles = st.titles.length ? '<div class="stint-titles">' + st.titles.map(function (t) {
          return '<span class="my-title small"><span class="cup">🏆</span>' + esc(t.comp) + ' ' + t.year + '</span>';
        }).join('') + '</div>' : '<div class="muted tiny">Sem títulos nesta passagem' + (st.current ? ' (ainda)' : '') + '.</div>';
        const end = st.current ? '<span class="pill pill-ok">ATUAL</span>' :
          '<span class="pill ' + (st.reason === 'proposta' ? 'pill-neutral' : 'pill-bad') + '">' + (st.reason === 'proposta' ? 'SAIU POR PROPOSTA' : 'DEMITIDO') + '</span>';
        return '<div class="stint' + (st.current ? ' current' : '') + '">' + UI.crest(c, 48) +
          '<div class="stint-body"><div class="row-between"><div><strong>' + esc(c.name) + '</strong> <span class="muted small">' + yearsLabel(st, s) + '</span></div>' + end + '</div>' +
          '<div class="muted small">' + (r.j ? r.j + ' jogos · ' + r.v + 'V ' + r.e + 'E ' + r.d + 'D · ' + CO.aproveitamento(r) + '% de aproveitamento · ' + r.gp + ' gols marcados' : 'Ainda sem jogos') +
          (st.best ? ' · melhor Brasileirão: ' + st.best + 'º' : '') + '</div>' +
          (seasons ? '<div class="stint-seasons">' + seasons + '</div>' : '') + titles + '</div></div>';
      }).join('') + '</div></section>';
  }

  UI.screens.tecnico = {
    render: function (app) {
      return UI.pageHead(app, UI.seasonEyebrow(app), 'Técnico', 'Sua história no banco de reservas.') +
        '<div class="grid-coach">' + hero(app) + offersCard(app) + '</div>' + trajectory(app) + (UI.conquistas ? '<div style="height:18px"></div>' + UI.conquistas.section(app) : '');
    }
  };
})(window.AT);
