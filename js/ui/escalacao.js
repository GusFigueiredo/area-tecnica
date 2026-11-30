/* Tela Escalação: campo interativo, painel Esquema e Tactical Preset. */
(function (AT) {
  'use strict';
  const UI = AT.ui, C = AT.career, D = AT.data, E = AT.engine, esc = UI.esc;

  const COMPAT_CLASS = { natural: 'c-nat', 'secundária': 'c-sec', adaptado: 'c-adp', improvisado: 'c-imp' };

  // Diagramas ilustrativos simples para cada estilo (SVG 200×110).
  const DIAGRAMS = {
    posse: '<circle cx="60" cy="80" r="6"/><circle cx="140" cy="80" r="6"/><circle cx="100" cy="30" r="6"/>' +
      '<path d="M66 78 L134 78 M136 74 L104 36 M96 36 L64 74" class="arrow"/>',
    contra: '<circle cx="40" cy="90" r="6"/><circle cx="160" cy="20" r="6"/><path d="M46 86 L154 24" class="arrow"/>' +
      '<rect x="20" y="70" width="60" height="30" class="zone"/>',
    pressao: '<circle cx="70" cy="40" r="6"/><circle cx="130" cy="40" r="6"/><circle cx="100" cy="20" r="6" class="opp"/>' +
      '<path d="M74 36 L94 24 M126 36 L106 24" class="arrow"/><rect x="20" y="5" width="160" height="40" class="zone"/>',
    retranca: '<circle cx="40" cy="80" r="5"/><circle cx="80" cy="80" r="5"/><circle cx="120" cy="80" r="5"/><circle cx="160" cy="80" r="5"/>' +
      '<circle cx="60" cy="62" r="5"/><circle cx="100" cy="62" r="5"/><circle cx="140" cy="62" r="5"/><rect x="20" y="52" width="160" height="40" class="zone"/>',
    pontas: '<circle cx="25" cy="80" r="6"/><circle cx="175" cy="80" r="6"/><circle cx="100" cy="22" r="6"/>' +
      '<path d="M25 74 L25 30 L92 22 M175 74 L175 30 L108 22" class="arrow"/>',
    meio: '<circle cx="100" cy="90" r="6"/><circle cx="80" cy="58" r="6"/><circle cx="120" cy="40" r="6"/><circle cx="100" cy="15" r="6"/>' +
      '<path d="M98 84 L82 64 M86 56 L114 42 M116 34 L102 20" class="arrow"/>',
    bola_longa: '<circle cx="100" cy="95" r="6"/><circle cx="100" cy="15" r="6"/><path d="M100 89 Q160 50 104 20" class="arrow"/>'
  };
  function diagram(id) {
    return '<svg viewBox="0 0 200 110" class="diagram"><defs><marker id="ah" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">' +
      '<path d="M0,0 L6,3 L0,6 z" class="arrowhead"/></marker></defs>' + DIAGRAMS[id] + '</svg>';
  }

  function slotHtml(app, i) {
    const s = app.state, L = s.lineup;
    const slot = D.FORMATIONS[L.formation][i];
    const p = s.players[L.slots[i]];
    const pos = 'left:' + slot.x + '%;top:' + slot.y + '%';
    if (!p) {
      return '<div class="slot" style="' + pos + '"><button class="slot-btn empty" data-action="pick-slot" data-slot="' + i + '">+</button><div class="slot-name">' + slot.role + '</div></div>';
    }
    const comp = D.compatibility(p, slot.role);
    const lbl = D.compatLabel(comp);
    let reserve = '';
    if (L.showReserves) {
      const r = s.players[(L.reserves || [])[i]];
      reserve = r ? '<button class="slot-res" data-action="swap-reserve" data-slot="' + i + '" title="Reserva: ' + esc(r.short) + '. Clique para trocar com o titular">' + esc(r.short) + ' ⇅</button>' :
        '<button class="slot-res" data-action="pick-slot" data-slot="' + i + '" data-mode="reserva">sem reserva +</button>';
    }
    return '<div class="slot" style="' + pos + '">' +
      '<button class="slot-btn" data-action="pick-slot" data-slot="' + i + '" title="Trocar jogador">' + UI.shirt(app.state.clubs[app.state.clubId], 50, shirtNumber(L.formation, i), slot.role === 'GOL') + '<span class="slot-flag">' + p.flag + '</span></button>' +
      '<div class="slot-name ' + COMPAT_CLASS[lbl] + '" title="' + esc(D.POSITIONS[slot.role].name) + ' · compatibilidade ' + lbl + '">' + esc(p.short) + '</div>' +
      UI.condBar(p, 'slot-cond') +
      '<div class="slot-role">' + slot.role + (lbl !== 'natural' ? ' · ' + lbl : '') +
      (p.status === 'sai' ? ' · <span class="bad-text">Sai</span>' : p.status === 'empresta' ? ' · <span class="warn-text">Empresta</span>' : '') + '</div>' + reserve + '</div>';
  }

  // numeração clássica pela função na formação (goleiro 1, laterais 2/6, zagueiros 3/4, volante 5, meias 8/10, pontas 7/11, centroavante 9)
  function shirtNumber(formation, i) {
    const N = { GOL: [1], LD: [2], ZAG: [3, 4, 14], LE: [6], VOL: [5, 15, 16], MEI: [10, 8, 18], PD: [7], PE: [11], ATA: [9, 19, 17] };
    const F = D.FORMATIONS[formation], role = F[i].role;
    const k = F.slice(0, i).filter(function (x) { return x.role === role; }).length;
    const list = N[role] || [];
    return list[k] != null ? list[k] : 20 + i;
  }

  function render(app) {
    const s = app.state, L = s.lineup, club = s.clubs[s.clubId];
    C.ensureLineup(s, false);
    const tac = D.TACTICS[L.tactic];
    const fav = D.FORMATION_STYLES[L.formation].indexOf(L.tactic) >= 0;
    const sheet = E.buildSheet(club, s.players, L.formation, L.tactic, L.slots);
    const R = E.teamRatings(sheet);
    const xi = L.slots.map(function (id) { return s.players[id]; }).filter(Boolean);
    const cond = xi.length ? Math.round(xi.reduce(function (a, p) { return a + (p.cond == null ? 100 : p.cond); }, 0) / xi.length) : 100;
    const tired = xi.filter(function (p) { return (p.cond == null ? 100 : p.cond) < 70; });
    const slots = D.FORMATIONS[L.formation].map(function (_, i) { return slotHtml(app, i); }).join('');

    return UI.pageHead(app, UI.seasonEyebrow(app), 'Escalação', 'Uma ideia de jogo. Onze protagonistas.') +
      '<div class="grid-lineup"><section class="card pitch-card"><div class="row-between"><div class="eyebrow-sm">' + esc(club.name.toUpperCase()) +
      ' · EQUIPE TITULAR</div><div class="accent strong">' + L.formation + '</div></div>' +
      '<div class="pitch"><div class="pitch-lines"><div class="box top"></div><div class="halfway"></div><div class="circle"></div><div class="box bottom"></div></div>' + slots + '</div>' +
      '<div class="ratings-row"><span>Ataque <strong>' + Math.round(R.att) + '</strong></span><span>Meio <strong>' + Math.round(R.mid) +
      '</strong></span><span>Defesa <strong>' + Math.round(R.def) + '</strong></span><span>Goleiro <strong>' + Math.round(R.gk) + '</strong></span>' +
      '<span title="Média da condição física dos titulares. Abaixo de 85% o time cai de rendimento no 2º tempo (o overall não muda).">Físico <strong class="cond-' + UI.condLevel(cond) + '-text">' + cond + '%</strong></span>' +
      '<span class="legend"><i class="c-nat"></i>natural <i class="c-sec"></i>secundária <i class="c-adp"></i>adaptado <i class="c-imp"></i>improvisado</span></div></section>' +
      '<div class="col-side">' +
      '<section class="card"><h2>Esquema</h2><p class="muted small">Escolha como o time ocupa o campo.</p><div class="formations">' +
      D.FORMATION_ORDER.map(function (f) {
        return '<button class="fbtn' + (f === L.formation ? ' active' : '') + '" data-action="set-formation" data-f="' + f + '">' + f + '</button>';
      }).join('') + '</div>' +
      '<label class="toggle-row"><span>Mostrar reservas</span><input type="checkbox" data-action="toggle-reserves"' + (L.showReserves ? ' checked' : '') + '></label>' +
      '<button class="btn" data-action="auto-pick" title="Monta o melhor time poupando quem está muito cansado">Escalar automaticamente</button>' +
      (tired.length ? '<div class="tired-note small"><span class="bad-text">●</span> ' + tired.length + ' titular' + (tired.length > 1 ? 'es' : '') + ' abaixo de 70% de condição física: ' +
        tired.map(function (p) { return esc(p.short) + ' (' + Math.round(p.cond) + '%)'; }).join(', ') + '. Considere poupar.</div>' : '') + '</section>' +
      '<section class="card"><h2>Tactical Preset</h2><div class="eyebrow-sm">IDENTIDADE DE JOGO</div>' +
      '<select class="select" data-action="set-tactic">' + D.TACTIC_ORDER.map(function (t) {
        return '<option value="' + t + '"' + (t === L.tactic ? ' selected' : '') + '>' + D.TACTICS[t].name + '</option>';
      }).join('') + '</select>' +
      '<p class="muted">' + esc(tac.desc) + '</p>' +
      '<div class="small ' + (fav ? 'accent' : 'muted') + '">' + (fav ? '✓ Estilo favorável ao ' + L.formation : 'Estilo neutro para o ' + L.formation +
        ' · favoráveis: ' + D.FORMATION_STYLES[L.formation].map(function (x) { return D.TACTICS[x].name; }).join(', ')) + '</div>' +
      '<div class="diagram-box">' + diagram(L.tactic) + '</div>' +
      '<div class="tags">' + tac.tags.map(function (t, i) { return '<span class="' + (i === 0 ? 'accent' : 'muted') + '">' + esc(t.toUpperCase()) + '</span>'; }).join('') + '</div>' +
      '<button class="linkbtn" data-action="all-presets">View all Presets</button></section></div></div>';
  }

  // Escolha de jogador para uma posição, com os botões Titular e Reserva.
  function pickModal(app, slotIndex, mode) {
    const s = app.state, L = s.lineup;
    mode = mode || app.ui.pickMode || 'titular';
    app.ui.pickMode = mode;
    app.ui.pickSlot = slotIndex;
    const role = D.FORMATIONS[L.formation][slotIndex].role;
    const tit = s.players[L.slots[slotIndex]];
    const res = s.players[(L.reserves || [])[slotIndex]];
    // Seções: posição principal → posição secundária → vizinhas (na ordem de proximidade) → demais.
    const PLURAL = { GOL: 'Goleiros', LD: 'Laterais-direitos', LE: 'Laterais-esquerdos', ZAG: 'Zagueiros', VOL: 'Volantes',
      MEI: 'Meio-campistas', PE: 'Pontas-esquerdas', PD: 'Pontas-direitas', ATA: 'Atacantes' };
    const byEff = function (a, b) { return (C.isAvailable(b) - C.isAvailable(a)) || E.effective(b, role) - E.effective(a, role); };
    const pool = C.squad(s, s.clubId).slice();
    const taken = {};
    const take = function (fn) { const out = pool.filter(function (p) { return !taken[p.id] && fn(p); }).sort(byEff); out.forEach(function (p) { taken[p.id] = true; }); return out; };
    const sections = [{ title: PLURAL[role] + ' · posição principal', list: take(function (p) { return p.pos === role; }) },
      { title: 'Jogam como ' + role + ' · posição secundária', list: take(function (p) { return (p.alt || []).indexOf(role) >= 0; }) }];
    D.NEIGHBORS[role].forEach(function (n) { sections.push({ title: PLURAL[n] + ' · adaptados', list: take(function (p) { return p.pos === n; }) }); });
    sections.push({ title: 'Outras posições · improvisados', list: take(function () { return true; }) });
    const STATUS_CHIP = { sai: ['Sai', 'chip-bad'], empresta: ['Empresta', 'chip-warn'], emprestado: ['Emprestado', 'chip-warn'], chega: ['Chega', 'chip-ok'] };
    const toggle = function (m, label, p) {
      return '<button class="tr-btn' + (mode === m ? ' active' : '') + '" data-action="pick-mode" data-mode="' + m + '" data-slot="' + slotIndex + '">' +
        '<span class="tr-label">' + label + '</span>' + (p ? UI.avatar(p, 34) + '<span class="tr-name"><strong>' + esc(p.short) + '</strong><span class="muted tiny">' + p.pos + ' · ' + p.ovr +
        '</span></span>' : '<span class="muted small">Ninguém</span>') + '</button>';
    };
    const COLS = [['Atleta', 'Nome do atleta'], ['Pos.', 'Posição principal / secundárias'], ['Geral', 'Nível geral do atleta'],
      ['Na função', 'Nível do atleta nesta posição, considerando a compatibilidade e a fase'], ['Compat.', 'Compatibilidade com a posição'], ['Fase', 'Fase atual'],
      ['Físico', 'Condição física: abaixo de 85% o time cai de rendimento no 2º tempo'], ['Situação', 'Titular, reserva ou banco']];
    const rowFor = function (p) {
      const ok = C.isAvailable(p);
      const comp = D.compatibility(p, role), lbl = D.compatLabel(comp);
      const xi = L.slots.indexOf(p.id), rs = (L.reserves || []).indexOf(p.id);
      const where = xi >= 0 ? 'Titular (' + D.FORMATIONS[L.formation][xi].role + ')' : rs >= 0 ? 'Reserva (' + D.FORMATIONS[L.formation][rs].role + ')' : 'Banco';
      let btn;
      if (!ok) btn = '<span class="muted small">' + (p.status === 'emprestado' ? 'Emprestado' : 'Indisponível') + '</span>';
      else if (mode === 'titular') {
        btn = xi === slotIndex ? '<button class="btn small" disabled>Titular atual</button>' :
          '<button class="btn small primary" data-action="assign" data-slot="' + slotIndex + '" data-id="' + p.id + '">' + (xi >= 0 ? 'Trocar' : 'Escalar') + '</button>';
      } else {
        btn = rs === slotIndex ? '<button class="btn small" disabled>Reserva atual</button>' :
          xi >= 0 ? '<button class="btn small" disabled title="Titulares não podem ser reservas">Titular</button>' :
          '<button class="btn small primary" data-action="assign-res" data-slot="' + slotIndex + '" data-id="' + p.id + '">Definir reserva</button>';
      }
      return '<tr class="' + (ok ? '' : 'disabled-row') + '"><td class="mt-club">' + UI.avatar(p, 26) + '<span>' + esc(p.short) + '</span></td><td>' + p.pos +
        (p.alt.length ? ' <span class="muted">/' + p.alt.join('/') + '</span>' : '') + '</td><td>' + p.ovr + '</td><td><strong>' + Math.round(E.effective(p, role)) +
        '</strong></td><td><span class="chip ' + COMPAT_CLASS[lbl] + '">' + lbl + '</span></td><td title="' + UI.FORM_LABEL[p.form] + '">' + UI.formDot(p) +
        '</td><td>' + UI.condBar(p, 'mini') + ' <span class="tiny muted">' + Math.round(p.cond == null ? 100 : p.cond) + '%</span></td><td class="muted small">' + where + (STATUS_CHIP[p.status] ? ' <span class="chip ' + STATUS_CHIP[p.status][1] + '">' + STATUS_CHIP[p.status][0] + '</span>' : '') +
        '</td><td>' + btn + '</td></tr>';
    };
    const rows = sections.filter(function (sec) { return sec.list.length; }).map(function (sec) {
      return '<tr class="section-row"><td colspan="9">' + esc(sec.title) + ' <span class="muted">(' + sec.list.length + ')</span></td></tr>' + sec.list.map(rowFor).join('');
    }).join('');
    UI.modal('<div class="row-between"><h2>' + esc(D.POSITIONS[role].name) + ' (' + role + ')</h2><button class="btn small" data-action="close-modal">Concluir</button></div>' +
      '<div class="tr-toggle">' + toggle('titular', 'TITULAR', tit) + toggle('reserva', 'RESERVA', res) + '</div>' +
      '<p class="muted small">' + (mode === 'titular' ? 'Escolha quem começa jogando nesta posição.' : 'Escolha o reserva desta posição. Titulares não aparecem como opção.') + '</p>' +
      '<table class="data-table"><thead><tr>' + COLS.map(function (c) { return '<th title="' + esc(c[1]) + '">' + c[0] + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
      rows + '</tbody></table>', 'wide');
  }

  function presetsModal(app) {
    const L = app.state.lineup;
    UI.modal('<div class="row-between"><h2>Todos os estilos</h2><button class="iconbtn" data-action="close-modal">✕</button></div><div class="presets">' +
      D.TACTIC_ORDER.map(function (t) {
        const tac = D.TACTICS[t];
        const fav = D.FORMATION_STYLES[L.formation].indexOf(t) >= 0;
        return '<button class="preset' + (t === L.tactic ? ' active' : '') + '" data-action="choose-tactic" data-t="' + t + '"><strong>' + tac.name + '</strong>' +
          (fav ? '<span class="accent small">favorável ao ' + L.formation + '</span>' : '') + diagram(t) + '<span class="muted small">' + esc(tac.desc) + '</span></button>';
      }).join('') + '</div>', 'wide');
  }

  UI.screens.escalacao = { render: render, pickModal: pickModal, presetsModal: presetsModal };
})(window.AT);
