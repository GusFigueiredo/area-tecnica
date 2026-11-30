/* Tela Elenco: grupos por posição (rolagem vertical), cards com Fica/Sai/Empresta/Volta, Chegadas e mercado. */
(function (AT) {
  'use strict';
  const UI = AT.ui, U = AT.util, C = AT.career, D = AT.data, esc = UI.esc;

  // Botão de cada situação. Emprestado usa o plano escolhido (vale na próxima janela que fechar).
  function buttonFor(p) {
    if (p.status === 'emprestado') {
      return { fica: { label: 'Emprestado', cls: 'st-empresta' }, volta: { label: 'Voltar', cls: 'st-volta' }, sai: { label: 'Sai', cls: 'st-sai' } }[p.loanPlan || 'fica'];
    }
    return { ativo: { label: 'Fica', cls: 'st-fica' }, sai: { label: 'Sai', cls: 'st-sai' }, empresta: { label: 'Empresta', cls: 'st-empresta' },
      chega: { label: 'Chega', cls: 'st-chega' } }[p.status] || { label: 'Fica', cls: 'st-fica' };
  }
  function labelFor(s, p, locked) {
    if (locked) return '<div class="pcard-label lock">🔒 Intocável</div>';
    if (p.status === 'emprestado') {
      const c = s.clubs[p.loanClub];
      const plan = p.loanPlan === 'volta' ? ' · volta quando a próxima janela abrir' : p.loanPlan === 'sai' ? ' · vendido quando a próxima janela fechar' : '';
      return '<div class="pcard-label warn" title="Emprestado' + (c ? ' ao ' + esc(c.name) : '') + plan + '">Emprestado' + (c ? ' · ' + esc(c.short) : '') + '</div>';
    }
    if (p.status === 'sai') return '<div class="pcard-label bad">Sai ao fechar</div>';
    if (p.status === 'empresta') return '<div class="pcard-label warn">Emprestado ao fechar</div>';
    return '<div class="pcard-label"></div>';
  }

  function card(s, p, windowOpen, locked) {
    const b = buttonFor(p);
    const loan = p.status === 'emprestado';
    const enabled = loan || windowOpen;
    const hint = loan ? (windowOpen ? 'Clique para escolher: Emprestado → Voltar (volta agora) → Sai (vendido quando a janela fechar)'
      : 'Clique para escolher: Emprestado → Voltar (volta quando a próxima janela abrir) → Sai (vendido quando a próxima janela fechar)') :
      !windowOpen ? 'Janela fechada' :
      p.status === 'sai' ? 'Sai quando a janela fechar. Clique para emprestar' :
      p.status === 'empresta' ? 'Será emprestado quando a janela fechar. Clique para manter (Fica)' :
      p.status === 'chega' ? 'Contratado nesta janela. Clique para vender' : 'Clique para colocar à venda';
    return '<div class="pcard-wrap">' + labelFor(s, p, locked) +
      '<div class="pcard' + (loan ? ' faded' : '') + '">' +
      '<button class="pcard-photo" data-action="player-card" data-id="' + p.id + '" title="Ver ficha de ' + esc(p.short) + '">' + UI.avatar(p, 76) + '<span class="badge-value">' + U.fmtMoneyShort(p.value) + '</span><span class="badge-flag">' + p.flag + '</span></button>' +
      UI.condBar(p, 'card-cond') +
      '<button class="pcard-name linkrow" data-action="player-card" data-id="' + p.id + '">' + esc(p.short) + '</button>' +
      '<div class="muted small">' + p.pos + ' · ' + p.age + ' anos</div>' +
      '<div class="pcard-ind">' + UI.formDot(p) + '<span class="small">' + UI.FORM_LABEL[p.form] + '</span><span class="ovr" title="Overall atual e variação na temporada">' + UI.ovrBadge(p) + '</span></div>' +
      '<button class="st-btn ' + b.cls + '" data-action="cycle-status" data-id="' + p.id + '" title="' + esc(hint) + '"' + (enabled ? '' : ' disabled') + '>' + b.label + '</button>' +
      (p.status === 'sai' || p.status === 'empresta' ? '<button class="linkbtn tiny" data-action="set-status" data-id="' + p.id + '" data-st="fica"' + (windowOpen ? '' : ' disabled') + '>desfazer</button>' : '') +
      (p.status === 'chega' ? '<button class="linkbtn tiny" data-action="cancel-buy" data-id="' + p.id + '"' + (windowOpen ? '' : ' disabled') + '>desfazer</button>' : '') +
      '</div></div>';
  }

  function render(app) {
    const s = app.state, club = s.clubs[s.clubId];
    const ws = C.windowState(s);
    const all = C.squad(s, s.clubId);
    const arrivals = all.filter(function (p) { return p.status === 'chega'; });
    const locked = {};
    (s.events ? s.events.active : []).forEach(function (x) { if (x.type === 'intocavel') locked[x.params.pid] = true; });
    const roster = all.filter(function (p) { return p.status !== 'chega'; });
    const order = function (a, b) { return a.pos.localeCompare(b.pos) || b.ovr - a.ovr; };

    let html = UI.pageHead(app, UI.seasonEyebrow(app), 'Elenco', 'As peças que constroem a sua temporada.') +
      '<section class="card club-bar">' + UI.crest(club, 44) +
      '<div class="grow"><h2>' + esc(club.fullName) + '</h2><div class="muted small">Planejamento da equipe principal · ' + roster.length +
      ' atletas + ' + arrivals.length + ' chegada' + (arrivals.length === 1 ? '' : 's') + ' · ' +
      (ws.open ? '<span class="accent">' + ws.window.name + ' aberta · fecha em ' + ws.days + ' dia' + (ws.days === 1 ? '' : 's') + '</span>' :
        'Janela fechada · ' + ws.window.name + ' abre em ' + ws.days + ' dias') + '</div></div>' +
      '<div class="budget"><div class="eyebrow-sm">ORÇAMENTO DISPONÍVEL</div><div class="budget-value">' + U.fmtMoney(s.budget) + '</div></div></section>' +
      '<div class="eyebrow-sm section-label">ELENCO &amp; MOVIMENTAÇÕES</div>';

    D.GROUPS.forEach(function (g) {
      const inG = function (p) { return g.positions.indexOf(p.pos) >= 0; };
      const cur = roster.filter(inG).sort(order);
      const arr = arrivals.filter(inG).sort(order);
      html += '<section class="pos-group" id="grupo-' + g.id + '"><h3>' + g.name + ' <span class="muted small">' + cur.length + '</span></h3>' +
        '<div class="pos-row"><div class="cards">' + (cur.length ? cur.map(function (p) { return card(s, p, ws.open, locked[p.id]); }).join('') : '<div class="muted small empty">Nenhum atleta</div>') + '</div>' +
        '<div class="vdivider"></div><div class="cards">' + arr.map(function (p) { return card(s, p, ws.open, locked[p.id]); }).join('') +
        '<div class="pcard-wrap"><div class="pcard-label"></div><button class="pcard add-card" data-action="open-market" data-group="' + g.id + '"><span class="plus">+</span>Contratar jogador</button></div>' +
        '</div></div></section>';
    });
    return html;
  }

  // ---------- Mercado ----------
  // Opções de clube do mercado, agrupadas por liga/país (respeita o filtro de região).
  function clubOptions(s, f) {
    const groups = C.marketClubs(s).filter(function (g) {
      return !f.region || f.region === g.id || (f.region === 'ext' && g.id !== 'bra');
    });
    return '<option value="">Todos os clubes</option>' + groups.map(function (g) {
      return '<optgroup label="' + esc(g.name) + '">' + g.clubs.map(function (id) {
        return '<option value="' + id + '"' + (f.club === id ? ' selected' : '') + '>' + esc(s.clubs[id].name) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
  }
  function regionOptions(s, f) {
    const K = AT.continental;
    const opts = [['', 'Todas as ligas'], ['bra', 'Brasileirão'], ['ext', 'Exterior (todos)']].concat(
      C.marketClubs(s).filter(function (g) { return g.id !== 'bra'; }).map(function (g) { return [g.id, K.COUNTRIES[g.id].flag + ' ' + g.name]; }));
    return opts.map(function (o) { return '<option value="' + o[0] + '"' + (f.region === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('');
  }
  // nomes em português das nacionalidades (o mapa completo está em tools/nats.json)
  const NAT_NAMES = { ALB: 'Albânia', ALG: 'Argélia', ARG: 'Argentina', AUS: 'Austrália', AUT: 'Áustria', BEL: 'Bélgica', BFA: 'Burkina Faso', BIH: 'Bósnia', BOL: 'Bolívia', BRA: 'Brasil', BUL: 'Bulgária', CAN: 'Canadá', CHI: 'Chile', CIV: 'Costa do Marfim', CMR: 'Camarões', COD: 'RD Congo', COL: 'Colômbia', CPV: 'Cabo Verde', CRC: 'Costa Rica', CRO: 'Croácia', CZE: 'Tchéquia', DEN: 'Dinamarca', ECU: 'Equador', EGY: 'Egito', ENG: 'Inglaterra', ESP: 'Espanha', FRA: 'França', GAM: 'Gâmbia', GEO: 'Geórgia', GER: 'Alemanha', GHA: 'Gana', GRE: 'Grécia', HAI: 'Haiti', HUN: 'Hungria', IRL: 'Irlanda', ISL: 'Islândia', ISR: 'Israel', ITA: 'Itália', JAM: 'Jamaica', JPN: 'Japão', KOR: 'Coreia do Sul', LUX: 'Luxemburgo', MAR: 'Marrocos', MAS: 'Malásia', MEX: 'México', MLI: 'Mali', MOZ: 'Moçambique', MTN: 'Mauritânia', NED: 'Holanda', NGA: 'Nigéria', NIR: 'Irlanda do Norte', NOR: 'Noruega', NZL: 'Nova Zelândia', PAN: 'Panamá', PAR: 'Paraguai', POL: 'Polônia', POR: 'Portugal', SCO: 'Escócia', SEN: 'Senegal', SRB: 'Sérvia', SUI: 'Suíça', SVK: 'Eslováquia', SVN: 'Eslovênia', SWE: 'Suécia', SYR: 'Síria', TUR: 'Turquia', UKR: 'Ucrânia', URU: 'Uruguai', USA: 'Estados Unidos', UZB: 'Uzbequistão', VEN: 'Venezuela', WAL: 'País de Gales' };
  // Nacionalidades presentes no mercado (as mais comuns primeiro).
  function natOptions(s, f) {
    const count = {}, flag = {};
    C.marketList(s, {}).forEach(function (p) { if (p.nat && p.nat !== 'BRA') { count[p.nat] = (count[p.nat] || 0) + 1; flag[p.nat] = p.flag; } });
    const K = AT.continental;
    const nats = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; });
    const label = function (n) { return (flag[n] || '') + ' ' + (K.COUNTRIES[n] ? K.COUNTRIES[n].name : NAT_NAMES[n] || n); };
    return [['', 'Todas as nacionalidades'], ['BRA', '🇧🇷 Brasileiros'], ['EXT', 'Estrangeiros (todos)']].concat(nats.map(function (n) { return [n, label(n)]; }))
      .map(function (o) { return '<option value="' + o[0] + '"' + (f.nat === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('');
  }

  function marketModal(app) {
    const s = app.state;
    const f = app.ui.market || (app.ui.market = { name: '', group: '', maxAge: '', maxValue: '', club: '', region: '', nat: '' });
    const ws = C.windowState(s);
    UI.modal('<div class="row-between"><div><h2>Mercado de transferências</h2><div class="muted small">' +
      (ws.open ? ws.window.name + ' aberta · fecha em ' + ws.days + ' dias' : 'Janela fechada · você pode pesquisar, mas não contratar') +
      ' · Série A e clubes do exterior</div></div><div class="row-gap"><div class="budget"><div class="eyebrow-sm">ORÇAMENTO</div><div class="budget-value" id="mk-budget">' + U.fmtMoney(s.budget) +
      '</div></div><button class="iconbtn" data-action="close-modal">✕</button></div></div>' +
      '<div class="filters mk-filters">' +
      '<input id="mk-name" placeholder="Nome" value="' + esc(f.name) + '">' +
      '<select id="mk-group"><option value="">Todas as posições</option>' + D.GROUPS.map(function (g) {
        return '<option value="' + g.id + '"' + (f.group === g.id ? ' selected' : '') + '>' + g.name + '</option>';
      }).join('') + '</select>' +
      '<input id="mk-age" type="number" min="16" max="40" placeholder="Idade máx." value="' + esc(f.maxAge) + '">' +
      '<input id="mk-value" type="number" min="0" step="0.5" placeholder="Valor máx. (€ mi)" value="' + esc(f.maxValue) + '">' +
      '<select id="mk-region" title="Liga do clube atual">' + regionOptions(s, f) + '</select>' +
      '<select id="mk-club">' + clubOptions(s, f) + '</select>' +
      '<select id="mk-nat" title="Nacionalidade do atleta">' + natOptions(s, f) + '</select></div>' +
      '<div id="mk-results" class="market-results"></div>', 'wide');
    ['mk-name', 'mk-group', 'mk-age', 'mk-value', 'mk-region', 'mk-club', 'mk-nat'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', function () {
        f.name = document.getElementById('mk-name').value;
        f.group = document.getElementById('mk-group').value;
        f.maxAge = document.getElementById('mk-age').value;
        f.maxValue = document.getElementById('mk-value').value;
        f.nat = document.getElementById('mk-nat').value;
        f.club = document.getElementById('mk-club').value;
        if (id === 'mk-region') {
          f.region = document.getElementById('mk-region').value;
          const cl = s.clubs[f.club];
          const inRegion = cl && (!f.region || (f.region === 'bra' ? !cl.foreign : f.region === 'ext' ? cl.foreign : cl.country === f.region));
          if (!inRegion) f.club = '';
          document.getElementById('mk-club').innerHTML = clubOptions(s, f);
        }
        renderResults(app);
      });
    });
    renderResults(app);
  }

  // Colunas do mercado: [chave, rótulo, descrição (tooltip), tipo]
  const MK_COLS = [
    ['name', 'Atleta', 'Nome do atleta', 'text'],
    ['club', 'Clube', 'Clube atual', 'text'],
    ['pos', 'Pos.', 'Posição', 'text'],
    ['age', 'Idade', 'Idade', 'num'],
    ['ovr', 'Geral', 'Nível geral do atleta', 'num'],
    ['g', 'G', 'Gols na temporada', 'num'],
    ['a', 'A', 'Assistências na temporada', 'num'],
    ['fd', '%FD', 'Finalizações defendidas (só goleiros)', 'num'],
    ['form', 'Fase', 'Fase atual', 'num'],
    ['value', 'Valor', 'Valor de mercado', 'num']
  ];
  const POS_ORDER = ['GOL', 'LD', 'LE', 'ZAG', 'VOL', 'MEI', 'PE', 'PD', 'ATA'];
  const FORM_ORDER = { ma: 0, regular: 1, otima: 2 };

  function fdPct(p) {
    const sv = p.season.sv || 0, gs = p.season.gs || 0;
    return sv + gs > 0 ? Math.round(sv / (sv + gs) * 100) : null;
  }
  function sortValue(s, p, key) {
    switch (key) {
      case 'name': return p.name;
      case 'club': return s.clubs[p.clubId].name;
      case 'pos': return POS_ORDER.indexOf(p.pos);
      case 'g': return p.pos === 'GOL' ? -1 : p.season.g;
      case 'a': return p.pos === 'GOL' ? -1 : p.season.a;
      case 'fd': { const v = fdPct(p); return p.pos !== 'GOL' ? -2 : v === null ? -1 : v; }
      case 'form': return FORM_ORDER[p.form];
      default: return p[key];
    }
  }

  // 1º clique: maior → menor (texto: A → Z). 2º clique inverte.
  function toggleSort(app, key) {
    const f = app.ui.market;
    const col = MK_COLS.find(function (c) { return c[0] === key; });
    const first = col[3] === 'text' ? 'asc' : 'desc';
    if (f.sort && f.sort.key === key) f.sort.dir = f.sort.dir === 'asc' ? 'desc' : 'asc';
    else f.sort = { key: key, dir: first };
    renderResults(app);
  }

  function renderResults(app) {
    const s = app.state, f = app.ui.market;
    const sort = f.sort || (f.sort = { key: 'ovr', dir: 'desc' });
    const ws = C.windowState(s);
    const list = C.marketList(s, {
      name: f.name, group: f.group, maxAge: f.maxAge ? +f.maxAge : 0,
      maxValue: f.maxValue ? +f.maxValue * 1e6 : 0, club: f.club, region: f.region, nat: f.nat
    });
    const sign = sort.dir === 'asc' ? 1 : -1;
    list.sort(function (x, y) {
      const a = sortValue(s, x, sort.key), b = sortValue(s, y, sort.key);
      const c = typeof a === 'string' ? a.localeCompare(b) : a - b;
      return c * sign || y.ovr - x.ovr;
    });
    const shown = list.slice(0, 60);
    const locks = AT.market ? AT.market.rivalLocks(s) : {};
    const el = document.getElementById('mk-results');
    if (!el) return;
    el.innerHTML = '<table class="data-table market-table"><thead><tr>' + MK_COLS.map(function (c) {
      const on = sort.key === c[0];
      return '<th title="' + esc(c[2]) + '"><button class="th-sort' + (on ? ' active' : '') + '" data-action="mk-sort" data-key="' + c[0] + '" title="' + esc(c[2]) + '">' +
        c[1] + (on ? (sort.dir === 'desc' ? ' ↓' : ' ↑') : '') + '</button></th>';
    }).join('') + '<th></th></tr></thead><tbody>' +
      (shown.length ? shown.map(function (p) {
        const c = s.clubs[p.clubId];
        const afford = s.budget >= p.value;
        const gk = p.pos === 'GOL';
        const fd = fdPct(p);
        return '<tr><td class="mt-club" title="' + esc(p.name) + '">' + UI.avatar(p, 26) + '<span>' + esc(p.name) + ' ' + p.flag + '</span></td>' +
          '<td class="mt-club">' + UI.crest(c, 18) + '<span>' + esc(c.name) + (c.foreign ? ' <span class="tiny" title="' + esc(AT.continental.COUNTRIES[c.country].name) + '">' + AT.continental.COUNTRIES[c.country].flag + '</span>' : '') + '</span></td>' +
          '<td title="' + esc(AT.data.POSITIONS[p.pos].name) + '">' + p.pos + '</td><td>' + p.age + '</td><td>' + UI.ovrBadge(p) + '</td>' +
          '<td>' + (gk ? '<span class="muted">—</span>' : p.season.g) + '</td><td>' + (gk ? '<span class="muted">—</span>' : p.season.a) + '</td>' +
          '<td>' + (gk ? (fd === null ? '<span class="muted">0 jogos</span>' : fd + '%') : '<span class="muted">—</span>') + '</td>' +
          '<td title="' + UI.FORM_LABEL[p.form] + '">' + UI.formDot(p) + '</td><td>' + U.fmtMoney(p.value) + '</td>' +
          (locks[p.id] ? '<td><span class="lock-tag" title="Titular do ' + esc(locks[p.id]) + ', rival de clássico: não negocia com você. Os reservas estão liberados.">🔒 Rival</span></td></tr>' :
          '<td><button class="btn small ' + (afford && ws.open ? 'primary' : '') + '" data-action="buy" data-id="' + p.id + '"' +
          (afford && ws.open ? '' : ' disabled title="' + (ws.open ? 'Orçamento insuficiente' : 'Janela fechada') + '"') + '>Contratar</button></td></tr>');
      }).join('') : '<tr><td colspan="11" class="muted">Nenhum atleta encontrado.</td></tr>') + '</tbody></table>' +
      '<p class="muted small">' + list.length + ' atletas encontrados, mostrando os 60 primeiros. Clique no título de uma coluna para ordenar (de novo para inverter). ' +
      'G, A e %FD são da temporada atual. Preço definido pelo sistema (valor de mercado), sem negociação.</p>';
    const b = document.getElementById('mk-budget');
    if (b) b.textContent = U.fmtMoney(s.budget);
  }

  UI.screens.elenco = { render: render, marketModal: marketModal, renderResults: renderResults, toggleSort: toggleSort };
})(window.AT);
