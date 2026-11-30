/* Dados estáticos: posições, formações, estilos táticos, clubes e nomes.
   Tudo aqui é um "pacote de dados" trocável: nomes de jogadores são fictícios,
   e títulos/força dos clubes são placeholders a revisar. */
(function (AT) {
  'use strict';

  // ---------- Posições ----------
  const POSITIONS = {
    GOL: { name: 'Goleiro', group: 'goleiros' },
    LD: { name: 'Lateral-direito', group: 'laterais' },
    LE: { name: 'Lateral-esquerdo', group: 'laterais' },
    ZAG: { name: 'Zagueiro', group: 'zagueiros' },
    VOL: { name: 'Volante', group: 'volantes' },
    MEI: { name: 'Meio-campista', group: 'meias' },
    PE: { name: 'Ponta-esquerda', group: 'pontas' },
    PD: { name: 'Ponta-direita', group: 'pontas' },
    ATA: { name: 'Atacante', group: 'atacantes' }
  };

  const GROUPS = [
    { id: 'goleiros', name: 'Goleiros', positions: ['GOL'] },
    { id: 'laterais', name: 'Laterais', positions: ['LD', 'LE'] },
    { id: 'zagueiros', name: 'Zagueiros', positions: ['ZAG'] },
    { id: 'volantes', name: 'Volantes', positions: ['VOL'] },
    { id: 'meias', name: 'Meio-campistas', positions: ['MEI'] },
    { id: 'pontas', name: 'Pontas', positions: ['PE', 'PD'] },
    { id: 'atacantes', name: 'Atacantes', positions: ['ATA'] }
  ];

  // Posições "vizinhas": funcionam com compatibilidade moderada.
  const NEIGHBORS = {
    GOL: [],
    LD: ['LE', 'ZAG', 'PD'],
    LE: ['LD', 'ZAG', 'PE'],
    ZAG: ['VOL', 'LD', 'LE'],
    VOL: ['ZAG', 'MEI'],
    MEI: ['VOL', 'PE', 'PD', 'ATA'],
    PE: ['PD', 'MEI', 'ATA', 'LE'],
    PD: ['PE', 'MEI', 'ATA', 'LD'],
    ATA: ['MEI', 'PE', 'PD']
  };

  // Compatibilidade de um jogador com uma função: natural > secundária > vizinha > incompatível.
  function compatibility(player, role) {
    if (player.pos === role) return 1;
    if ((player.alt || []).indexOf(role) >= 0) return 0.92;
    if (role === 'GOL' || player.pos === 'GOL') return 0.25;
    if (NEIGHBORS[player.pos].indexOf(role) >= 0) return 0.8;
    return 0.6;
  }
  function compatLabel(c) {
    if (c >= 1) return 'natural';
    if (c >= 0.9) return 'secundária';
    if (c >= 0.8) return 'adaptado';
    return 'improvisado';
  }

  // ---------- Formações (x: 0 esquerda → 100 direita; y: 0 ataque → 100 gol próprio) ----------
  function S(role, x, y) { return { role: role, x: x, y: y }; }
  const BACK4 = [S('LE', 12, 64), S('ZAG', 37, 68), S('ZAG', 63, 68), S('LD', 88, 64)];
  const GK = S('GOL', 50, 89);
  const FORMATIONS = {
    '4-3-3': [S('PE', 16, 12), S('ATA', 50, 9), S('PD', 84, 12), S('MEI', 24, 37), S('VOL', 50, 42), S('MEI', 76, 37)].concat(BACK4, [GK]),
    '4-2-3-1': [S('ATA', 50, 8), S('PE', 14, 26), S('MEI', 50, 28), S('PD', 86, 26), S('VOL', 33, 46), S('VOL', 67, 46)].concat(BACK4, [GK]),
    '4-4-2': [S('ATA', 35, 10), S('ATA', 65, 10), S('PE', 12, 35), S('VOL', 37, 41), S('VOL', 63, 41), S('PD', 88, 35)].concat(BACK4, [GK]),
    '4-3-1-2': [S('ATA', 35, 9), S('ATA', 65, 9), S('MEI', 50, 25), S('MEI', 22, 42), S('VOL', 50, 46), S('MEI', 78, 42)].concat(BACK4, [GK]),
    '4-1-4-1': [S('ATA', 50, 9), S('PE', 12, 28), S('MEI', 37, 30), S('MEI', 63, 30), S('PD', 88, 28), S('VOL', 50, 48)].concat(BACK4, [GK]),
    '3-5-2': [S('ATA', 35, 9), S('ATA', 65, 9), S('LE', 10, 36), S('MEI', 32, 31), S('VOL', 50, 46), S('MEI', 68, 31), S('LD', 90, 36),
      S('ZAG', 25, 67), S('ZAG', 50, 70), S('ZAG', 75, 67), GK],
    '3-4-3': [S('PE', 16, 11), S('ATA', 50, 9), S('PD', 84, 11), S('LE', 12, 38), S('VOL', 37, 43), S('VOL', 63, 43), S('LD', 88, 38),
      S('ZAG', 25, 67), S('ZAG', 50, 70), S('ZAG', 75, 67), GK],
    '5-3-2': [S('ATA', 35, 10), S('ATA', 65, 10), S('MEI', 24, 34), S('VOL', 50, 40), S('MEI', 76, 34),
      S('LE', 8, 58), S('ZAG', 28, 67), S('ZAG', 50, 70), S('ZAG', 72, 67), S('LD', 92, 58), GK]
  };
  const FORMATION_ORDER = ['4-3-3', '4-2-3-1', '4-4-2', '4-3-1-2', '4-1-4-1', '3-5-2', '3-4-3', '5-3-2'];

  // ---------- Estilos táticos ----------
  // poss: pontos de posse; att/def: multiplicadores de xG a favor/contra; shots: volume; quality: xG por chute.
  const TACTICS = {
    posse: {
      name: 'Posse de bola', tags: ['Passes curtos', 'Aproximação', 'Paciência'],
      desc: 'Controle o ritmo com passes curtos e aproximações. Crie superioridade no meio e encontre espaços antes de acelerar no último terço.',
      mods: { poss: 7, att: 0.02, def: 0.04, shots: -0.05, quality: 0.06, fouls: -0.1 }
    },
    contra: {
      name: 'Contra-ataque', tags: ['Bloco compacto', 'Transição rápida', 'Profundidade'],
      desc: 'Defenda compacto, recupere a bola e explore o espaço deixado pelo adversário com transições rápidas.',
      mods: { poss: -7, att: 0.0, def: 0.05, shots: -0.08, quality: 0.1, fouls: 0 }
    },
    pressao: {
      name: 'Pressão alta', tags: ['Pressão na saída', 'Linha alta', 'Intensidade'],
      desc: 'Pressione a saída de bola rival para recuperar perto do gol. Exige intensidade e deixa espaço nas costas.',
      mods: { poss: 3, att: 0.08, def: -0.06, shots: 0.08, quality: 0, fouls: 0.2 }
    },
    retranca: {
      name: 'Retranca', tags: ['Linhas baixas', 'Proteção da área', 'Paciência defensiva'],
      desc: 'Linhas baixas e muita gente atrás da bola. A prioridade é não sofrer gols e sair com o resultado.',
      mods: { poss: -11, att: -0.15, def: 0.16, shots: -0.2, quality: 0, fouls: 0.05 }
    },
    pontas: {
      name: 'Jogo pelas pontas', tags: ['Amplitude', 'Um contra um', 'Cruzamentos'],
      desc: 'Amplitude máxima: pontas e laterais no um contra um, buscando cruzamentos e a segunda trave.',
      mods: { poss: 1, att: 0.05, def: -0.02, shots: 0.1, quality: -0.04, fouls: 0 }
    },
    meio: {
      name: 'Jogo pelo meio', tags: ['Tabelas', 'Entrelinhas', 'Infiltração'],
      desc: 'Combinações por dentro, tabelas e infiltrações entre as linhas adversárias.',
      mods: { poss: 4, att: 0.03, def: 0, shots: -0.02, quality: 0.05, fouls: 0 }
    },
    bola_longa: {
      name: 'Bola longa', tags: ['Ligação direta', 'Segunda bola', 'Verticalidade'],
      desc: 'Ligação direta para os atacantes, disputa da segunda bola e jogo vertical.',
      mods: { poss: -6, att: 0.02, def: 0.02, shots: 0.05, quality: -0.05, fouls: 0.05 }
    }
  };
  const TACTIC_ORDER = ['posse', 'contra', 'pressao', 'retranca', 'pontas', 'meio', 'bola_longa'];

  // Compatibilidade formação × estilo (GDD, seção 11). Ajustável nos testes.
  const FORMATION_STYLES = {
    '4-3-3': ['pontas', 'posse', 'pressao'],
    '4-2-3-1': ['posse', 'meio', 'pressao'],
    '4-4-2': ['contra', 'bola_longa'],
    '4-3-1-2': ['meio', 'posse', 'contra'],
    '4-1-4-1': ['posse', 'pressao', 'meio'],
    '3-5-2': ['posse', 'meio', 'contra'],
    '3-4-3': ['pressao', 'pontas', 'posse'],
    '5-3-2': ['retranca', 'contra', 'bola_longa']
  };

  // ---------- Objetivos de temporada ----------
  const SEASON_GOALS = {
    titulo: { name: 'Disputar o título', target: 1, label: 'meta: campeão' },
    libertadores: { name: 'Classificar para a Libertadores', target: 6, label: 'meta: G6' },
    continental: { name: 'Classificar para a Sul-Americana', target: 12, label: 'meta: top 12' },
    meio: { name: 'Terminar no meio da tabela', target: 14, label: 'meta: top 14' },
    rebaixamento: { name: 'Evitar o rebaixamento', target: 16, label: 'meta: fora do Z4' }
  };
  const SEASON_GOAL_ORDER = ['titulo', 'libertadores', 'continental', 'meio', 'rebaixamento'];

  // A diretoria define a meta a partir da posição da temporada anterior (pede um degrau acima).
  // 1º–3º → título · 4º–7º → Libertadores (G6) · 8º–14º → Sul-Americana (top 12) · 15º–17º → meio de tabela · 18º–20º → evitar o Z4.
  function goalFromPosition(pos) {
    if (!pos) return 'meio';
    if (pos <= 3) return 'titulo';
    if (pos <= 7) return 'libertadores';
    if (pos <= 14) return 'continental';
    if (pos <= 17) return 'meio';
    return 'rebaixamento';
  }

  // Classificação real do Brasileirão 2026 (36ª rodada, atualizada em 27/11/2026) usada como "temporada passada".
  const PREV_SEASON = {
    year: 2026, note: '36ª rodada, 27/11/2026',
    positions: {
      flamengo: 1, palmeiras: 2, cruzeiro: 3, fluminense: 4, 'athletico-pr': 5, bahia: 6, 'atletico-mg': 7, bragantino: 8,
      santos: 9, 'sao-paulo': 10, vasco: 11, coritiba: 12, vitoria: 13, botafogo: 14, corinthians: 15, gremio: 16,
      mirassol: 17, internacional: 18, remo: 19, chapecoense: 20
    }
  };

  // ---------- Clubes (placeholder: força, orçamento e títulos a revisar) ----------
  function C(id, name, fullName, short, colors, city, state, stadium, founded, strength, budgetMi, rivals, trophies) {
    return {
      id: id, name: name, fullName: fullName, short: short, colors: colors, city: city, state: state,
      stadium: stadium, founded: founded, strength: strength, budget: budgetMi * 1e6, rivals: rivals,
      trophies: trophies || { liga: 0, copa: 0, continental: 0, mundial: 0, estadual: 0 }
    };
  }
  const CLUBS = [
    C('botafogo', 'Botafogo', 'Botafogo de Futebol e Regatas', 'BOT', ['#111111', '#ffffff'], 'Rio de Janeiro', 'RJ', 'Nilton Santos', 1904, 78, 15,
      ['flamengo', 'fluminense', 'vasco'], { liga: 3, copa: 0, continental: 1, mundial: 0, estadual: 21 }),
    C('flamengo', 'Flamengo', 'Clube de Regatas do Flamengo', 'FLA', ['#c8102e', '#111111'], 'Rio de Janeiro', 'RJ', 'Maracanã', 1895, 81, 30, ['botafogo', 'fluminense', 'vasco']),
    C('palmeiras', 'Palmeiras', 'Sociedade Esportiva Palmeiras', 'PAL', ['#006437', '#ffffff'], 'São Paulo', 'SP', 'Allianz Parque', 1914, 81, 28, ['corinthians', 'sao-paulo', 'santos']),
    C('fluminense', 'Fluminense', 'Fluminense Football Club', 'FLU', ['#7a1e3c', '#00613c'], 'Rio de Janeiro', 'RJ', 'Maracanã', 1902, 76, 14, ['flamengo', 'botafogo', 'vasco']),
    C('corinthians', 'Corinthians', 'Sport Club Corinthians Paulista', 'COR', ['#111111', '#ffffff'], 'São Paulo', 'SP', 'Neo Química Arena', 1910, 75, 10, ['palmeiras', 'sao-paulo', 'santos']),
    C('sao-paulo', 'São Paulo', 'São Paulo Futebol Clube', 'SAO', ['#e30613', '#111111'], 'São Paulo', 'SP', 'Morumbis', 1930, 75, 12, ['palmeiras', 'corinthians', 'santos']),
    C('atletico-mg', 'Atlético-MG', 'Clube Atlético Mineiro', 'CAM', ['#111111', '#ffffff'], 'Belo Horizonte', 'MG', 'Arena MRV', 1908, 76, 15, ['cruzeiro']),
    C('cruzeiro', 'Cruzeiro', 'Cruzeiro Esporte Clube', 'CRU', ['#003da5', '#ffffff'], 'Belo Horizonte', 'MG', 'Mineirão', 1921, 77, 18, ['atletico-mg']),
    C('internacional', 'Internacional', 'Sport Club Internacional', 'INT', ['#d50000', '#ffffff'], 'Porto Alegre', 'RS', 'Beira-Rio', 1909, 75, 12, ['gremio']),
    C('gremio', 'Grêmio', 'Grêmio Foot-Ball Porto Alegrense', 'GRE', ['#0d80bf', '#111111'], 'Porto Alegre', 'RS', 'Arena do Grêmio', 1903, 74, 11, ['internacional']),
    C('vasco', 'Vasco', 'Club de Regatas Vasco da Gama', 'VAS', ['#111111', '#ffffff'], 'Rio de Janeiro', 'RJ', 'São Januário', 1898, 73, 9, ['flamengo', 'botafogo', 'fluminense']),
    C('bahia', 'Bahia', 'Esporte Clube Bahia', 'BAH', ['#004b93', '#e30613'], 'Salvador', 'BA', 'Arena Fonte Nova', 1931, 74, 14, ['vitoria']),
    C('santos', 'Santos', 'Santos Futebol Clube', 'SAN', ['#ffffff', '#111111'], 'Santos', 'SP', 'Vila Belmiro', 1912, 72, 8, ['palmeiras', 'corinthians', 'sao-paulo']),
    C('bragantino', 'Bragantino', 'Red Bull Bragantino', 'RBB', ['#ffffff', '#d40028'], 'Bragança Paulista', 'SP', 'Nabi Abi Chedid', 1928, 73, 12, []),
    C('athletico-pr', 'Athletico-PR', 'Club Athletico Paranaense', 'CAP', ['#c8102e', '#111111'], 'Curitiba', 'PR', 'Ligga Arena', 1924, 72, 9, ['coritiba']),
    C('coritiba', 'Coritiba', 'Coritiba Foot Ball Club', 'CFC', ['#00543c', '#ffffff'], 'Curitiba', 'PR', 'Couto Pereira', 1909, 70, 6, ['athletico-pr']),
    C('vitoria', 'Vitória', 'Esporte Clube Vitória', 'VIT', ['#e30613', '#111111'], 'Salvador', 'BA', 'Barradão', 1899, 70, 5, ['bahia']),
    C('mirassol', 'Mirassol', 'Mirassol Futebol Clube', 'MIR', ['#f5c400', '#00843d'], 'Mirassol', 'SP', 'Maião', 1925, 69, 4, []),
    C('remo', 'Remo', 'Clube do Remo', 'REM', ['#0b1f4b', '#ffffff'], 'Belém', 'PA', 'Baenão', 1905, 68, 3, []),
    C('chapecoense', 'Chapecoense', 'Associação Chapecoense de Futebol', 'CHA', ['#00843d', '#ffffff'], 'Chapecó', 'SC', 'Arena Condá', 1973, 67, 3, [])
  ];

  // ---------- Nomes fictícios ----------
  const FIRST_NAMES = ['Gabriel', 'Lucas', 'Matheus', 'Pedro', 'Rafael', 'Bruno', 'Thiago', 'Felipe', 'Gustavo', 'João',
    'Vinícius', 'Caio', 'Diego', 'Rodrigo', 'Leonardo', 'André', 'Marcelo', 'Henrique', 'Eduardo', 'Igor', 'Renan',
    'Wesley', 'Douglas', 'Alex', 'Davi', 'Enzo', 'Murilo', 'Kauã', 'Luan', 'Erick', 'Samuel', 'Ruan', 'Victor',
    'Daniel', 'Fábio', 'Hugo', 'Otávio', 'Paulo', 'Ramon', 'Yago', 'Jean', 'Arthur', 'Nicolas', 'Breno', 'Cauê'];
  const LAST_NAMES = ['Batista', 'Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Costa', 'Ferreira', 'Almeida',
    'Ribeiro', 'Carvalho', 'Gomes', 'Martins', 'Rocha', 'Barbosa', 'Moreira', 'Teixeira', 'Cardoso', 'Mendes', 'Freitas',
    'Nunes', 'Vieira', 'Moura', 'Correia', 'Dias', 'Campos', 'Pinto', 'Araújo', 'Monteiro', 'Duarte', 'Rezende', 'Lopes',
    'Medeiros', 'Fonseca', 'Tavares', 'Brandão', 'Siqueira', 'Pacheco', 'Queiroz', 'Andrade', 'Macedo', 'Prado', 'Sales'];
  const NICKNAMES = ['Vitinho', 'Juninho', 'Paulinho', 'Marquinhos', 'Dudu', 'Gabigol', 'Neném', 'Pedrinho', 'Tetê', 'Caju',
    'Biel', 'Kaká', 'Luizão', 'Rafinha', 'Zé Ricardo', 'Matheuzinho', 'Fernandinho', 'Robinho', 'Cuca', 'Danilinho'];
  const FOREIGN = [
    { nat: 'ARG', flag: '🇦🇷', first: ['Facundo', 'Matías', 'Agustín', 'Nicolás', 'Lautaro', 'Tomás'], last: ['Fernández', 'Gómez', 'Acosta', 'Medina', 'Romero', 'Ledesma'] },
    { nat: 'URU', flag: '🇺🇾', first: ['Diego', 'Federico', 'Martín', 'Joaquín', 'Santiago'], last: ['Rodríguez', 'Arrascaeta', 'Pereyra', 'Suárez', 'Olivera'] },
    { nat: 'COL', flag: '🇨🇴', first: ['Jhon', 'Juan', 'Andrés', 'Yerry', 'Luis'], last: ['Barrera', 'Cuadrado', 'Montoya', 'Mina', 'Arias'] },
    { nat: 'PAR', flag: '🇵🇾', first: ['Gustavo', 'Ramón', 'Ángel', 'Óscar'], last: ['Gómez', 'Sosa', 'Benítez', 'Villasanti'] },
    { nat: 'ECU', flag: '🇪🇨', first: ['Byron', 'Jeremy', 'Kendry', 'Moisés'], last: ['Castillo', 'Sarmiento', 'Hurtado', 'Plata'] },
    { nat: 'POR', flag: '🇵🇹', first: ['Rúben', 'Tiago', 'João', 'Nuno'], last: ['Neves', 'Carvalho', 'Moutinho', 'Ferraz'] }
  ];
  const BRA = { nat: 'BRA', flag: '🇧🇷' };

  // Estrutura de elenco gerado: 25 atletas.
  const SQUAD_TEMPLATE = [
    ['GOL', 3], ['LD', 2], ['LE', 2], ['ZAG', 4], ['VOL', 3], ['MEI', 3], ['PE', 2], ['PD', 2], ['ATA', 3]
  ];

  // ---------- Calendário (datas no ano da temporada) ----------
  const WINDOWS = [
    { id: 'janela1', name: '1ª janela', start: [1, 4], end: [3, 2] },
    { id: 'janela2', name: '2ª janela', start: [7, 19], end: [9, 10] }
  ];

  AT.data = {
    POSITIONS, GROUPS, NEIGHBORS, compatibility, compatLabel, FORMATIONS, FORMATION_ORDER,
    TACTICS, TACTIC_ORDER, FORMATION_STYLES, SEASON_GOALS, SEASON_GOAL_ORDER, goalFromPosition, PREV_SEASON, CLUBS,
    FIRST_NAMES, LAST_NAMES, NICKNAMES, FOREIGN, BRA, SQUAD_TEMPLATE, WINDOWS,
    FIRST_YEAR: 2027
  };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
