/* Imprensa: veículos (CazéTV, TNT Sports BR, BTB Sports), voz de cada um, colunas sobre o técnico
   e frases pós-jogo. Sem DOM. Tudo determinístico (mesma carreira → mesmas manchetes). */
(function (AT) {
  'use strict';
  const U = AT.util;
  function C() { return AT.career; }

  // Veículos. 'oficial' é usado para comunicados do clube (diretoria).
  const OUTLETS = {
    caze: { id: 'caze', name: 'CazéTV', handle: '@cazetv', voice: 'Resenha, linguagem de torcedor' },
    tnt: { id: 'tnt', name: 'TNT Sports BR', handle: '@tntsportsbr', voice: 'Análise, números e contexto' },
    btb: { id: 'btb', name: 'BTB Sports', handle: '@btbsportsbr', voice: 'Provocação e manchete de rede social' },
    oficial: { id: 'oficial', name: 'Nota oficial', handle: '', voice: 'Comunicado do clube' }
  };
  const MEDIA = ['caze', 'tnt', 'btb'];
  const OFFICIAL_TAGS = { DIRETORIA: 1 };

  function sourceFor(s, tag, title) {
    if (OFFICIAL_TAGS[tag]) return 'oficial';
    return MEDIA[U.hashString((s.seed || '') + '|' + tag + '|' + title) % MEDIA.length];
  }
  function outlet(id) { return OUTLETS[id] || null; }

  // ---------- Nome do técnico ----------
  function coachName(s) { return (s.coach || '').trim(); }
  // {c}: "Bassoto" / "o técnico" · {dc}: "de Bassoto" / "do técnico" · {prc}: "pro Bassoto" · {cv}: vocativo · {oc}: "o Bassoto" / "o técnico" (tom de resenha) · {C}/{OC}: com maiúscula
  function fill(s, tpl, ctx) {
    const n = coachName(s);
    const map = Object.assign({
      c: n || 'o técnico', dc: n ? 'de ' + n : 'do técnico', prc: n ? 'pro ' + n : 'pro técnico', cv: n || 'professor', oc: n ? 'o ' + n : 'o técnico', C: n || 'O técnico', OC: n ? 'O ' + n : 'O técnico',
      club: s.clubs[s.clubId].name
    }, ctx || {});
    return tpl.replace(/\{(\w+)\}/g, function (m, k) { return map[k] != null ? map[k] : m; });
  }
  function said(s) { const n = coachName(s); return n ? 'disse ' + n : 'disse o técnico'; }

  // ---------- Colunas (manchete + texto) por veículo ----------
  // Cada tipo tem, para cada veículo, pares [título, texto].
  const COLUMNS = {
    winStreak: {
      caze: [['Que fase! {club} engata {n} vitórias seguidas', 'Poxa, {oc} está fazendo um ótimo trabalho no {club}! Time leve, torcida cantando e {n} vitórias em sequência. Tá bonito de ver.'],
        ['{n} seguidas e a torcida já pede música {prc}', 'Não tem como não falar: {oc} colocou o {club} pra jogar. A resenha aqui na live é uma só, que trabalho!']],
      tnt: [['{club} chega a {n} vitórias seguidas sob o comando {dc}', 'Os números explicam a boa fase: {n} vitórias consecutivas, com time bem organizado sem a bola e eficiente no ataque. O trabalho {dc} começa a ganhar consistência.'],
        ['Sequência de {n} vitórias consolida o trabalho {dc}', 'Padrão de jogo definido e elenco confiante. A análise do momento do {club} passa pelas escolhas {dc} nas últimas semanas.']],
      btb: [['{C} entrou no modo máquina?', '{n} vitórias seguidas do {club}. Quem duvidou do trabalho {dc} já está apagando os posts.'],
        ['{n} seguidas: o {club} {dc} não para', 'Rival nenhum quer cruzar com esse {club} agora. {C} virou o assunto do dia.']]
    },
    unbeaten: {
      caze: [['{n} jogos sem perder! O {club} tá voando', 'Poxa, que sequência! {OC} achou o time e o {club} chega a {n} jogos de invencibilidade.']],
      tnt: [['{club} chega a {n} jogos de invencibilidade', 'Sob o comando {dc}, o time soma {n} partidas sem derrota. Regularidade é a marca do trabalho.']],
      btb: [['Invicto há {n} jogos: o {club} {dc} assusta', 'Ninguém derruba esse {club}. {n} jogos sem perder e a moral {dc} lá em cima.']]
    },
    pressure: {
      caze: [['Ih, complicou: {n} derrotas seguidas', 'A torcida do {club} tá na bronca e {oc} vai precisar de resposta rápida. Clima pesado nos bastidores.']],
      tnt: [['{n} derrotas seguidas colocam {c} sob pressão', 'O {club} perdeu {n} partidas consecutivas. Nos bastidores, a diretoria cobra reação imediata do trabalho {dc}.']],
      btb: [['{C} na corda bamba?', '{n} derrotas seguidas do {club}. Nas redes, a torcida já pede mudança. O próximo jogo vale o emprego?']]
    },
    winless: {
      caze: [['{n} jogos sem vencer e a paciência acabando', 'Poxa, o {club} não engrena. {OC} tem trabalho pela frente pra tirar o time dessa.']],
      tnt: [['{club} soma {n} jogos sem vitória', 'A sequência negativa acende o alerta. O desafio {dc} é recuperar a confiança do grupo.']],
      btb: [['Cadê a vitória, {cv}?', '{n} jogos sem vencer. A torcida do {club} já perdeu a paciência nas redes.']]
    },
    thrashing: {
      caze: [['Atropelo! {club} passa o carro no {opp}', 'Que jogo! {gf} a {ga} sem dó. {OC} armou o time e o {opp} não viu a cor da bola.']],
      tnt: [['Goleada do {club}: {gf} a {ga} sobre o {opp}', 'Atuação dominante do time {dc}, com volume ofensivo e eficiência nas finalizações.']],
      btb: [['{gf} a {ga}. Só isso.', 'O {club} {dc} humilhou o {opp}. Tem gente do outro lado que ainda está procurando a bola.']]
    },
    thrashed: {
      caze: [['Vexame: {club} leva {ga} do {opp}', 'Poxa, não dá pra passar pano. {OC} vai ter que dar explicação depois dessa derrota por {ga} a {gf}.']],
      tnt: [['Goleada sofrida expõe problemas do {club}', 'A derrota por {ga} a {gf} para o {opp} mostrou fragilidade defensiva. {C} terá de rever o sistema.']],
      btb: [['{ga} a {gf}?! O {club} passou vergonha', 'Noite pra esquecer. A conta da goleada para o {opp} chega na mesa {dc}.']]
    },
    classicWin: {
      caze: [['Clássico é nosso! {club} vence o {opp}', 'Poxa, que noite pra torcida! {OC} ganhou o clássico e a zoeira tá liberada.']],
      tnt: [['{club} vence o clássico contra o {opp}', 'Vitória com peso emocional: o time {dc} levou a melhor no duelo de rivais e ganha moral para a sequência.']],
      btb: [['O clássico tem dono: {club}', 'Venceu o {opp} e calou o rival. {C} ganhou a torcida de vez.']]
    },
    classicLoss: {
      caze: [['Doeu: {club} perde o clássico', 'Clássico perdido pesa demais. {OC} vai ouvir da torcida essa semana.']],
      tnt: [['{club} perde o clássico para o {opp}', 'Derrota no duelo de rivais aumenta a cobrança sobre o trabalho {dc}.']],
      btb: [['Clássico perdido e torcida revoltada', 'Perder pro {opp} não dá. A pressão sobre {c} só aumenta.']]
    },
    leader: {
      caze: [['{club} assume a ponta! Sonhar é de graça', 'Poxa, {oc} colocou o {club} no topo do Brasileirão. A torcida já faz as contas.']],
      tnt: [['{club} {dc} assume a liderança do Brasileirão', 'Após {j} rodadas, o time soma {pts} pontos e chega ao topo da tabela.']],
      btb: [['Líder! E agora, vão dizer o quê?', 'O {club} {dc} está no topo do Brasileirão com {pts} pontos.']]
    }
  };
  function column(s, kind, ctx) {
    const set = COLUMNS[kind];
    const src = MEDIA[U.hashString(s.seed + ':' + kind + ':' + s.date) % MEDIA.length];
    const opts = set[src];
    const pick = opts[U.hashString(s.date + kind + s.clubId) % opts.length];
    return { src: src, title: fill(s, pick[0], ctx), body: fill(s, pick[1], ctx) };
  }

  // ---------- Frases pós-jogo ----------
  const QUOTES = {
    bigWin: ['Quando o time joga desse jeito, fica difícil para qualquer adversário.', 'Foi a nossa melhor atuação. Mas o pé segue no chão.'],
    win: ['Foi uma vitória construída com muito trabalho. O grupo merece.', 'A gente sabia da dificuldade, mas o time foi maduro do início ao fim.',
      'Três pontos importantes. Agora é recuperar e pensar no próximo jogo.', 'O torcedor pode confiar: esse grupo não desiste.'],
    draw: ['Não foi o resultado que queríamos, mas o time competiu.', 'Faltou a última bola. Vamos ajustar e seguir.', 'Jogo equilibrado. O ponto tem seu valor.'],
    drawAway: ['Pontuar fora de casa nunca é ruim. O time mostrou personalidade.'],
    loss: ['A responsabilidade é minha. Vamos corrigir os erros e dar a resposta em campo.', 'Faltou capricho no último terço. Não tem desculpa.',
      'Dia ruim. Agora é cabeça erguida e trabalho.'],
    bigLoss: ['Não tem o que falar. Peço desculpas ao torcedor, vamos reagir.'],
    advance: ['Copa é isso: sofrimento e superação. Classificação muito merecida.'],
    out: ['Dói sair assim. O grupo deu tudo, mas copa não perdoa.']
  };
  function quoteFor(s, f, gf, ga, home, cupResult) {
    let pool;
    if (cupResult === 'advance') pool = QUOTES.advance;
    else if (cupResult === 'out') pool = QUOTES.out;
    else if (gf - ga >= 3) pool = QUOTES.bigWin;
    else if (gf > ga) pool = QUOTES.win;
    else if (ga - gf >= 3) pool = QUOTES.bigLoss;
    else if (gf < ga) pool = QUOTES.loss;
    else pool = !home && U.hashString(f.id) % 2 ? QUOTES.drawAway : QUOTES.draw;
    const q = pool[U.hashString(s.seed + ':q:' + f.id) % pool.length];
    return ' “' + q.replace(/\.$/, '') + '”, ' + said(s) + '.';
  }

  // Colunas depois de cada jogo do usuário. Marcos de sequência sempre saem; o resto respeita um intervalo.
  function afterMatch(s, f, gf, ga, home, form, classic, cupResult, firstLeg) {
    const P = s.press || (s.press = { last: null });
    afterPress(s, f, gf, ga);
    if (AT.events) resolvePost(s, f, gf, ga);
    // entrevista pós-jogo interativa substitui a coluna de jornal sobre o mesmo jogo
    if (checkPost(s, f, gf, ga, home, classic, cupResult, firstLeg)) return;
    const opp = s.clubs[home ? f.away : f.home];
    const streak = function (pred) { let n = 0; for (let i = form.length - 1; i >= 0 && pred(form[i]); i--) n++; return n; };
    const wins = streak(function (r) { return r === 'V'; });
    const unbeaten = streak(function (r) { return r !== 'D'; });
    const losses = streak(function (r) { return r === 'D'; });
    const winless = streak(function (r) { return r !== 'V'; });
    const ctx = { opp: opp.name, gf: gf, ga: ga };
    let item = null, milestone = false;
    if (wins === 3 || wins === 5 || wins === 8) { item = column(s, 'winStreak', Object.assign({ n: wins }, ctx)); milestone = true; }
    else if (unbeaten === 6 || unbeaten === 10 || unbeaten === 15) { item = column(s, 'unbeaten', Object.assign({ n: unbeaten }, ctx)); milestone = true; }
    else if (losses === 3 || losses === 5) { item = column(s, 'pressure', Object.assign({ n: losses }, ctx)); milestone = true; }
    else if (winless === 5 || winless === 8) { item = column(s, 'winless', Object.assign({ n: winless }, ctx)); milestone = true; }
    else if (classic && gf > ga) item = column(s, 'classicWin', ctx);
    else if (classic && gf < ga) item = column(s, 'classicLoss', ctx);
    else if (gf - ga >= 3) item = column(s, 'thrashing', ctx);
    else if (ga - gf >= 3) item = column(s, 'thrashed', ctx);
    if (!item) return;
    if (!milestone && P.last && U.daysBetween(P.last, s.date) < 6) return;
    P.last = s.date;
    C().addNews(s, 'COLUNA', item.title, item.body, { src: item.src });
  }
  function leaderColumn(s, row) {
    const item = column(s, 'leader', { pts: row.pts, j: row.j });
    C().addNews(s, 'COLUNA', item.title, item.body, { src: item.src });
  }

  // ---------- Outras frases com o técnico ----------
  function signingTake(s, p, from) {
    if (p.ovr < 74 && !from.foreign) return '';
    return from.foreign ? ' ' + fill(s, 'Pedido {dc}, o reforço chega para ganhar espaço no elenco.') :
      ' ' + fill(s, '{C} aprovou a contratação.');
  }
  function titleQuote(s, comp) {
    const lines = {
      brasileirao: 'Esse título é de cada torcedor que acreditou desde o primeiro dia.',
      lib: 'Glória eterna! Não tem palavras para descrever o que esse grupo fez.',
      sul: 'Título continental! Esse elenco entrou para a história do clube.',
      cdb: 'Copa do Brasil é nossa! Foi sofrido, do jeito que a gente gosta.'
    };
    return ' “' + (lines[comp] || lines.brasileirao).replace(/\.$/, '') + '”, comemorou ' + (coachName(s) || 'o técnico') + '.';
  }
  function presentation(s, clubName) {
    const n = coachName(s);
    return n ? 'A diretoria apresenta ' + n + ' como novo treinador do ' + clubName + '.' : 'A diretoria apresenta o novo treinador do ' + clubName + '.';
  }

  // ---------- Coletivas ----------
  // Antes de clássicos, semifinais, finais, jogos do Mundial/Intercontinental e do jogo que pode valer o título:
  // um veículo faz a pergunta e o técnico escolhe entre 3 respostas. A resposta mexe no rendimento do time
  // naquele jogo (moral) e na confiança da diretoria; o resultado depois pode cobrar a conta.
  const QUESTIONS = {
    classico: [
      ['caze', 'Professor, clássico contra o {opp} é outro patamar. O que dá pra prometer pra torcida?'],
      ['btb', 'Do lado de lá disseram que o {club} é freguês. Vai responder?'],
      ['tnt', 'O {opp} chega embalado. Qual é o plano para o clássico?']],
    final: [
      ['tnt', 'É final de {comp}. O peso da decisão mexe com o elenco?'],
      ['caze', 'Final, {cv}! A torcida já tá sonhando com a taça. E você?'],
      ['btb', 'Muita gente aposta no {opp} na final. Isso incomoda?']],
    semi: [
      ['tnt', 'Semifinal de {comp} contra o {opp}. O que separa o {club} da final?'],
      ['btb', 'O {opp} é favorito nas casas de aposta. Concorda?']],
    mundo: [
      ['tnt', 'Do outro lado está o {opp}, um dos melhores times do mundo. Dá para competir de igual para igual?'],
      ['caze', 'Mundial, {cv}! O Brasil inteiro tá de olho. Qual o recado?']],
    titulo: [
      ['caze', 'O título pode sair neste jogo, {cv}! Dá pra sentir o cheiro da taça?'],
      ['tnt', 'Uma vitória deixa o {club} muito perto do título. Como administrar a ansiedade?']]
  };
  // tom → [rótulo do botão, efeito resumido, frase do técnico]
  const ANSWERS = {
    confiante: ['Confiança total', 'Moral do elenco sobe; se perder, a diretoria cobra a promessa',
      { classico: 'Clássico a gente joga pra ganhar. Vamos pra cima do {opp}.', final: 'Viemos aqui para levantar a taça. O grupo está pronto.',
        semi: 'Esse grupo merece a final e vai buscar a vaga.', mundo: 'Respeito todo mundo, mas não viemos a passeio. Dá para ganhar.',
        titulo: 'Esse título é nosso. Vamos fazer a nossa parte.' }],
    cauteloso: ['Pé no chão', 'Efeito pequeno no time; a diretoria aprova a postura',
      { classico: 'O {opp} tem muita qualidade. Vamos respeitar e jogar com inteligência.', final: 'Final se joga, não se fala. Muito respeito ao {opp}.',
        semi: 'São 90 minutos difíceis. Quem errar menos vai à final.', mundo: 'É um adversário de outro patamar. Vamos competir com humildade.',
        titulo: 'Ainda não ganhamos nada. Um jogo de cada vez.' }],
    polemico: ['Polêmica', 'Pode inflamar o elenco ou rachar o vestiário; a diretoria não gosta',
      { classico: 'O {opp} fala demais. Em campo a gente resolve, e a torcida vai lembrar.',
        final: 'Tem jogador aqui que precisa provar que merece vestir essa camisa. A final é o momento.',
        semi: 'Favorito? Ótimo. A pressão é toda deles.', mundo: 'Eles têm o dinheiro, a gente tem a camisa. Vamos ver quem treme.',
        titulo: 'Quem não aguentar a pressão pode pedir para sair. Aqui é para ser campeão.' }]
  };
  function bigMatch(s, f) {
    if (!f || f.played) return null;
    if (f.comp === 'int' || (f.comp === 'mun' && f.stage !== 'groups')) return 'mundo';
    if (f.stage === 'final' && f.comp && f.comp !== 'brasileirao') return 'final';
    if (f.stage === 'sf' && f.comp && f.comp !== 'brasileirao') return 'semi';
    // clássico de fase de classificação do estadual não tem coletiva (eram quase toda semana)
    if (C().isClassic(s, f) && !(f.comp === 'est' && f.stage === 'league')) return 'classico';
    if (!f.comp || f.comp === 'brasileirao') {
      const t = C().table(s), me = t[0];
      const left = (C().leagueIds(s).length - 1) * 2 - (me ? me.j : 0);
      if (me && me.clubId === s.clubId && left <= 3 && t[1] && me.pts - t[1].pts >= 1) return 'titulo';
    }
    return null;
  }
  function compLabel(s, f) {
    const d = C().describeFixture ? C().describeFixture(s, f) : null;
    return d && d.short ? d.short : 'campeonato';
  }
  function checkPress(s) {
    if (!AT.events || s.events && s.events.pending.some(function (p) { return p.type === 'coletiva'; })) return;
    const P = s.press || (s.press = { last: null });
    if (P.lastPc && U.daysBetween(P.lastPc, s.date) < 3) return;
    const tomorrow = U.addDays(s.date, 1);
    const f = C().userFixtures(s).find(function (x) { return !x.played && (x.date === tomorrow || x.date === s.date); });
    const kind = bigMatch(s, f);
    if (!kind || (P.coletiva && P.coletiva.fid === f.id)) return;
    const opp = s.clubs[f.home === s.clubId ? f.away : f.home];
    const pool = QUESTIONS[kind];
    const q = pool[U.hashString(s.seed + ':pc:' + f.id) % pool.length];
    const ctx = { opp: opp.name, comp: compLabel(s, f) };
    P.lastPc = s.date;
    P.coletiva = { fid: f.id, kind: kind, src: q[0], tone: null };
    const E = AT.events.ensure(s);
    E.pending.push({ uid: ++E.seq, type: 'coletiva', tone: 'info', blocking: true, eyebrow: 'ENTREVISTA COLETIVA · ' + OUTLETS[q[0]].name.toUpperCase(),
      title: '“' + fill(s, q[1], ctx) + '”', crests: [f.home, f.away], params: { fid: f.id, kind: kind, src: q[0], opp: opp.id },
      body: 'Véspera de ' + (kind === 'classico' ? 'clássico' : kind === 'titulo' ? 'jogo que pode valer o título' : 'decisão') + ' contra o ' + opp.name +
        '. A resposta vira manchete e pesa no vestiário.',
      details: [],
      choices: ['confiante', 'cauteloso', 'polemico'].map(function (t) {
        return { label: ANSWERS[t][0], value: t, note: '“' + fill(s, ANSWERS[t][2][kind], ctx) + '” · ' + ANSWERS[t][1] };
      }) });
  }
  function answer(s, item, tone) {
    const P = s.press || (s.press = {});
    const pc = P.coletiva && P.coletiva.fid === item.params.fid ? P.coletiva : (P.coletiva = { fid: item.params.fid, kind: item.params.kind, src: item.params.src });
    const rng = U.createRng('pc:' + s.seed + ':' + pc.fid + ':' + tone);
    const opp = s.clubs[item.params.opp];
    let boost = 0, conf = 0;
    if (tone === 'confiante') { boost = 1.2; conf = 1; }
    else if (tone === 'cauteloso') { boost = 0.5; conf = 2; }
    else { boost = rng.next() < 0.55 ? 2.5 : -1.5; conf = -2; }
    pc.tone = tone; pc.boost = boost;
    if (conf && AT.events) AT.events.conf(s, conf);
    const quote = fill(s, ANSWERS[tone][2][pc.kind], { opp: opp.name });
    const n = coachName(s) || 'O técnico';
    const heads = {
      confiante: n + ' confia: “' + quote.split('.')[0] + '”',
      cauteloso: n + ' pede cautela antes do jogo com o ' + opp.name,
      polemico: n + ' solta o verbo: “' + quote.split('.')[0].split('?')[0] + '”'
    };
    const reaction = tone === 'polemico' ? (boost > 0 ? ' Nos bastidores, o elenco comprou a briga.' : ' A fala pegou mal no vestiário.') : '';
    C().addNews(s, 'COLETIVA', heads[tone], '“' + quote + '”' + reaction, { src: pc.src });
  }
  // Rendimento do time do usuário no jogo da coletiva (somado ao overall efetivo de quem está em campo).
  function matchBoost(s, f) {
    const pc = s.press && s.press.coletiva;
    return (pc && pc.fid === f.id && pc.tone ? pc.boost : 0) + postBoost(s, f);
  }
  function afterPress(s, f, gf, ga) {
    const pc = s.press && s.press.coletiva;
    if (!pc || pc.fid !== f.id || !pc.tone || pc.done) return;
    pc.done = true;
    const won = gf > ga, lost = gf < ga, n = coachName(s) || 'o técnico';
    let delta = 0, title = null, body = '';
    if (pc.tone === 'confiante' && lost) { delta = -2; title = 'Promessa não cumprida'; body = 'A confiança da coletiva não se confirmou em campo. A diretoria cobra ' + n + '.'; }
    if (pc.tone === 'polemico' && won) { delta = 3; title = n + ' bancou e entregou'; body = 'A declaração polêmica antes do jogo virou combustível. Vitória com a cara do técnico.'; }
    if (pc.tone === 'polemico' && lost) { delta = -3; title = 'Fala de ' + n + ' vira munição'; body = 'Depois da derrota, a declaração da coletiva voltou para assombrar.'; }
    if (delta && AT.events) AT.events.conf(s, delta);
    if (title) C().addNews(s, 'COLETIVA', title, body, { src: pc.src === 'caze' ? 'btb' : 'caze' });
  }


  // ---------- Entrevista pós-jogo ----------
  // Depois de jogos decisivos (final, eliminação, ida perdida no mata-mata) ou placares fora da curva
  // (goleada em clássico, vexame), um repórter pega o técnico na saída do campo. A resposta mexe na
  // confiança da diretoria e no rendimento do time no PRÓXIMO jogo.
  const POST_Q = {
    finalPerdida: [
      ['tnt', 'Bateu na trave, {cv}. O que faltou para o {club} ser campeão da {comp}?'],
      ['caze', 'A torcida veio em peso e sai sem a taça. Qual o recado para ela?'],
      ['btb', 'Muita gente vai dizer que o {club} tremeu na final. Concorda?']],
    campeao: [
      ['caze', 'É CAMPEÃO, {cv}! O que esse título da {comp} significa pra você?'],
      ['tnt', 'Título da {comp} no currículo. Esse grupo pode ir mais longe?']],
    eliminado: [
      ['tnt', 'Fim da linha na {comp}. Onde o {club} errou contra o {opp}?'],
      ['btb', 'Eliminação dói no bolso e na moral. O cargo fica ameaçado?']],
    agregadoContra: [
      ['tnt', 'O {club} perde a ida por {gf} a {ga} e vai precisar virar contra o {opp}. Dá pra reverter?'],
      ['caze', 'Saiu atrás no agregado, {cv}. A torcida pode acreditar na volta?']],
    goleadaClassico: [
      ['caze', '{gf} a {ga} no clássico, {cv}! Vai ter zoeira a semana inteira. Qual o sentimento?'],
      ['btb', 'Passeio em cima do {opp}. Dá pra dizer que hoje o clássico tem dono?']],
    derrotaClassico: [
      ['btb', 'Derrota pesada no clássico. A torcida protestou na saída. O que dizer?'],
      ['tnt', 'O {opp} foi superior do começo ao fim. O que não funcionou?']],
    goleada: [
      ['caze', '{gf} a {ga}, {cv}! Atropelo. É o melhor jogo do {club} na temporada?']],
    viceBR: [
      ['tnt', 'Vice-campeão brasileiro, {cv}. Ficou o gosto de que dava pra mais?'],
      ['btb', 'O {opp} levou a taça e o {club} ficou no quase. Faltou elenco ou faltou técnico?']],
    rebaixado: [
      ['btb', 'O {club} está rebaixado, {cv}. Qual o tamanho da sua culpa?'],
      ['tnt', 'Rebaixamento confirmado. Você fica para a reconstrução?']],
    vexame: [
      ['tnt', 'Levar {ga} gols do {opp} não é normal. Como explicar?'],
      ['btb', 'Vexame. A torcida pede mudanças. O time perdeu o rumo?']]
  };
  const POST_NEG = { finalPerdida: 1, eliminado: 1, agregadoContra: 1, derrotaClassico: 1, vexame: 1, viceBR: 1, rebaixado: 1 };
  // tom → [rótulo, efeito resumido] para jogos ruins / jogos bons
  const POST_TONES = {
    neg: {
      cauteloso: ['Assumir a responsabilidade', 'O vestiário fecha com você; a diretoria valoriza a postura'],
      confiante: ['Prometer reação', 'Moral sobe para o próximo jogo; se perder de novo, a diretoria cobra'],
      polemico: ['Cobrar elenco e arbitragem', 'Pode chacoalhar o time ou rachar o vestiário; a diretoria não gosta']
    },
    pos: {
      confiante: ['Exaltar o grupo', 'Elenco embalado para o próximo jogo'],
      cauteloso: ['Pé no chão', 'Efeito pequeno no time; a diretoria aprova a postura'],
      polemico: ['Provocar', 'Torcida vai à loucura, mas o adversário guarda a fala e a diretoria torce o nariz']
    }
  };
  const POST_QUOTES = {
    finalPerdida: { cauteloso: 'A responsabilidade é minha. O grupo deu tudo e vai voltar mais forte.', confiante: 'Dói, mas esse time vai voltar a uma final, e da próxima vez a taça fica com a gente.', polemico: 'Teve jogador que se escondeu e teve arbitragem que decidiu. Não vou fingir que não vi.' },
    campeao: { confiante: 'Esse título é do grupo. Trabalhamos demais e merecemos cada segundo disso.', cauteloso: 'Hoje é dia de festa. Amanhã a gente volta ao trabalho, tem temporada pela frente.', polemico: 'Disseram que a gente não chegava. Taí a resposta. Quem duvidou pode vir comemorar.' },
    eliminado: { cauteloso: 'Erramos e eu sou o primeiro responsável. Agora é focar no que resta.', confiante: 'Caímos aqui, mas esse grupo é forte e vai mostrar isso nos próximos jogos.', polemico: 'Faltou atitude de alguns e sobrou apito contra. Vou cobrar internamente.' },
    agregadoContra: { cauteloso: 'Ficou difícil, mas são 90 minutos ainda. Precisamos corrigir muita coisa.', confiante: 'Dá pra virar. Em casa, com a nossa torcida, a classificação é nossa.', polemico: 'O {opp} comemorou cedo demais. Na volta a conversa é outra.' },
    goleadaClassico: { confiante: 'O grupo foi perfeito. A torcida merecia uma noite assim.', cauteloso: 'Clássico é clássico. Valeu os três pontos, respeito ao {opp}.', polemico: 'O {opp} falou muito durante a semana. Em campo, não teve conversa.' },
    derrotaClassico: { cauteloso: 'Peço desculpas ao torcedor. A culpa é minha, vou corrigir.', confiante: 'Foi um jogo ruim, mas esse time vai dar a resposta já no próximo.', polemico: 'Tem gente aqui que não entendeu o tamanho do clássico. Vai ter conversa.' },
    goleada: { confiante: 'Quando o time joga assim, fica difícil para qualquer um.', cauteloso: 'Placar elástico engana. Temos muito a melhorar.', polemico: 'Agora quero ver quem vai continuar criticando esse time.' },
    viceBR: { cauteloso: 'O campeão foi mais regular. A responsabilidade é minha, e o grupo merece aplauso.', confiante: 'Esse vice é degrau. Ano que vem a taça vem pra cá.', polemico: 'Perdemos pontos em jogos que a arbitragem decidiu. Não vou fingir que não vi.' },
    rebaixado: { cauteloso: 'É o pior momento da minha carreira. Peço desculpas ao torcedor e assumo a culpa.', confiante: 'Vamos voltar no ano que vem. Esse clube é grande demais para ficar lá embaixo.', polemico: 'Herdei um elenco montado errado e ninguém me deu reforço. Não caio sozinho.' },
    vexame: { cauteloso: 'Não tem explicação. Sou o responsável e vou dar a cara a tapa.', confiante: 'Foi um acidente. Esse grupo vai responder em campo.', polemico: 'Alguns jogadores não honraram a camisa hoje. Vai ter mudança.' }
  };

  function postKind(s, f, gf, ga, classic, cupResult, firstLeg) {
    const finalStage = f.stage === 'final';
    if (cupResult === 'out' && finalStage) return 'finalPerdida';
    if (cupResult === 'advance' && finalStage) return 'campeao';
    if (cupResult === 'out') return 'eliminado';
    if (firstLeg && gf < ga) return 'agregadoContra';
    if (classic && gf - ga >= 3) return 'goleadaClassico';
    if (classic && ga - gf >= 2) return 'derrotaClassico';
    if (gf - ga >= 4) return 'goleada';
    if (ga - gf >= 3) return 'vexame';
    return null;
  }
  const DECISIVE = { finalPerdida: 1, campeao: 1, eliminado: 1, agregadoContra: 1, viceBR: 1, rebaixado: 1 };
  function checkPost(s, f, gf, ga, home, classic, cupResult, firstLeg) {
    if (!AT.events) return null;
    let kind = postKind(s, f, gf, ga, classic, cupResult, firstLeg);
    // estaduais têm clássico toda semana: na fase de classificação só jogos decisivos rendem entrevista
    if (kind && f.comp === 'est' && f.stage === 'league' && !DECISIVE[kind]) kind = null;
    if (!kind) return null;
    const P = s.press || (s.press = { last: null });
    if (!DECISIVE[kind] && P.lastPost && U.daysBetween(P.lastPost, s.date) < 6) return null;
    const opp = s.clubs[home ? f.away : f.home];
    return pushPost(s, kind, { fid: f.id, opp: opp.id, gf: gf, ga: ga, comp: compLabel(s, f), crests: [f.home, f.away],
      body: s.clubs[f.home].name + ' ' + f.hg + ' x ' + f.ag + ' ' + s.clubs[f.away].name + (f.pens ? ' (' + f.pens.home + ' x ' + f.pens.away + ' nos pênaltis)' : '') +
        ' · ' + compLabel(s, f) + '. A resposta vira manchete e pesa no próximo jogo.' });
  }
  // fim de Brasileirão: título, vice ou rebaixamento (fora de uma partida específica)
  function seasonPost(s, kind, oppId, body, comp, key) {
    if (!AT.events) return null;
    // fim de campeonato vale mais que a entrevista do jogo do dia: substitui a que estiver pendente
    const E = AT.events.ensure(s);
    E.pending = E.pending.filter(function (p) { return p.type !== 'posjogo'; });
    return pushPost(s, kind, { fid: key || 'br' + s.year + ':' + kind, opp: oppId, gf: 0, ga: 0, comp: comp || 'Brasileirão', crests: [s.clubId, oppId], body: body });
  }
  // eliminação sem mata-mata (fase de grupos da Libertadores/Sul-Americana/Mundial, 1ª fase do estadual):
  // o adversário citado é o do último jogo do usuário naquela competição
  function groupExit(s, compId, compName, body) {
    const fx = C().userFixtures(s).filter(function (f) { return f.comp === compId && f.played; });
    const last = fx[fx.length - 1];
    if (!last) return null;
    const opp = last.home === s.clubId ? last.away : last.home;
    return seasonPost(s, 'eliminado', opp, body + ' A resposta vira manchete e pesa no próximo jogo.', compName, 'out:' + compId + s.year);
  }
  function pushPost(s, kind, o) {
    const P = s.press || (s.press = { last: null });
    const E = AT.events.ensure(s);
    if (E.pending.some(function (p) { return p.type === 'posjogo'; })) return null;
    P.lastPost = s.date;
    const opp = s.clubs[o.opp];
    const pool = POST_Q[kind], q = pool[U.hashString(s.seed + ':post:' + o.fid) % pool.length];
    const ctx = { opp: opp.name, comp: o.comp, gf: o.gf, ga: o.ga };
    const T = POST_TONES[POST_NEG[kind] ? 'neg' : 'pos'];
    const order = POST_NEG[kind] ? ['cauteloso', 'confiante', 'polemico'] : ['confiante', 'cauteloso', 'polemico'];
    E.pending.push({ uid: ++E.seq, type: 'posjogo', tone: POST_NEG[kind] ? 'desafio' : 'positivo', blocking: true,
      eyebrow: 'ENTREVISTA PÓS-JOGO · ' + OUTLETS[q[0]].name.toUpperCase(),
      title: '“' + fill(s, q[1], ctx) + '”', crests: o.crests,
      params: { fid: o.fid, kind: kind, src: q[0], opp: opp.id, gf: o.gf, ga: o.ga, comp: o.comp },
      body: o.body, details: [],
      choices: order.map(function (t) { return { label: T[t][0], value: t, note: '“' + fill(s, POST_QUOTES[kind][t], ctx) + '” · ' + T[t][1] }; }) });
    return kind;
  }
  function answerPost(s, item, tone) {
    const P = s.press || (s.press = {});
    const kind = item.params.kind, neg = !!POST_NEG[kind];
    const rng = U.createRng('post:' + s.seed + ':' + item.params.fid + ':' + tone);
    const opp = s.clubs[item.params.opp];
    let boost = 0, conf = 0;
    if (tone === 'cauteloso') { boost = neg ? 0.8 : 0.4; conf = 2; }
    else if (tone === 'confiante') { boost = neg ? 1.3 : 1.0; conf = neg ? 0 : 1; }
    else { boost = rng.next() < 0.55 ? (neg ? 2.2 : 1.8) : -1.5; conf = -2; }
    P.post = { from: item.params.fid, kind: kind, tone: tone, boost: boost, src: item.params.src, promise: neg && tone === 'confiante' };
    if (conf) AT.events.conf(s, conf);
    const quote = fill(s, POST_QUOTES[kind][tone], { opp: opp.name, comp: item.params.comp || 'campeonato' });
    const n = coachName(s) || 'O técnico';
    const first = quote.split('.')[0];
    const heads = neg ? {
      cauteloso: n + ' assume a culpa: “' + first + '”',
      confiante: n + ' promete reação: “' + first + '”',
      polemico: n + ' dispara após o jogo: “' + first + '”'
    } : {
      confiante: n + ' exalta o grupo: “' + first + '”',
      cauteloso: n + ' mantém o pé no chão depois do jogo com o ' + opp.name,
      polemico: n + ' provoca: “' + first + '”'
    };
    const reaction = tone === 'polemico' ? (boost > 0 ? ' A fala mexeu com o elenco, que promete resposta em campo.' : ' A declaração caiu mal no vestiário.') : '';
    C().addNews(s, 'ENTREVISTA', heads[tone], '“' + quote + '”' + reaction, { src: item.params.src });
  }
  // efeito da entrevista pós-jogo no jogo seguinte (resolvido depois que ele acontece)
  function postBoost(s, f) {
    const pp = s.press && s.press.post;
    return pp && pp.tone && !pp.done && pp.from !== f.id ? pp.boost : 0;
  }
  function resolvePost(s, f, gf, ga) {
    const pp = s.press && s.press.post;
    if (!pp || !pp.tone || pp.done || pp.from === f.id) return;
    pp.done = true;
    const n = coachName(s) || 'o técnico';
    if (pp.promise && gf < ga) {
      AT.events.conf(s, -2);
      C().addNews(s, 'ENTREVISTA', 'A reação prometida não veio', 'Depois de prometer resposta, ' + n + ' vê o time perder de novo. A diretoria cobra.', { src: 'btb' });
    } else if (pp.promise && gf > ga) {
      AT.events.conf(s, 1);
    }
  }

  AT.press = { checkPress, answer, matchBoost, checkPost, seasonPost, groupExit, answerPost, postKind, postBoost, resolvePost, afterPress, bigMatch, OUTLETS, MEDIA, sourceFor, outlet, coachName, fill, said, column, quoteFor, afterMatch, leaderColumn, signingTake, titleQuote, presentation };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
