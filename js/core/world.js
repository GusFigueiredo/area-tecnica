/* Clubes de outros continentes, campeões continentais simulados, Copa Intercontinental (todo dezembro)
   e Mundial de Clubes de 32 (a cada 4 anos: 2029, 2033...). Plugins do motor de copas. Sem DOM. */
(function (AT) {
  'use strict';
  const U = AT.util, K = AT.continental;
  function CU() { return AT.cups; }
  function C() { return AT.career; }
  function EV() { return AT.events; }

  // ---------- Países e clubes ----------
  // adj: ajuste do overall estimado dos elencos reais (só a Inglaterra tem elencos reais por enquanto).
  const WORLD_COUNTRIES = {
    ENG: { name: 'Inglaterra', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', confed: 'UEFA', adj: 0 },
    ESP: { name: 'Espanha', flag: '🇪🇸', confed: 'UEFA' }, GER: { name: 'Alemanha', flag: '🇩🇪', confed: 'UEFA' },
    FRA: { name: 'França', flag: '🇫🇷', confed: 'UEFA' }, ITA: { name: 'Itália', flag: '🇮🇹', confed: 'UEFA' },
    POR: { name: 'Portugal', flag: '🇵🇹', confed: 'UEFA' }, NED: { name: 'Holanda', flag: '🇳🇱', confed: 'UEFA' },
    KSA: { name: 'Arábia Saudita', flag: '🇸🇦', confed: 'AFC' }, JPN: { name: 'Japão', flag: '🇯🇵', confed: 'AFC' },
    KOR: { name: 'Coreia do Sul', flag: '🇰🇷', confed: 'AFC' }, UAE: { name: 'Emirados Árabes', flag: '🇦🇪', confed: 'AFC' },
    EGY: { name: 'Egito', flag: '🇪🇬', confed: 'CAF' }, RSA: { name: 'África do Sul', flag: '🇿🇦', confed: 'CAF' },
    MAR: { name: 'Marrocos', flag: '🇲🇦', confed: 'CAF' }, TUN: { name: 'Tunísia', flag: '🇹🇳', confed: 'CAF' },
    MEX: { name: 'México', flag: '🇲🇽', confed: 'CONCACAF' }, USA: { name: 'Estados Unidos', flag: '🇺🇸', confed: 'CONCACAF' },
    NZL: { name: 'Nova Zelândia', flag: '🇳🇿', confed: 'OFC' },
    // países só com brasileiros no mercado (clubes de fora das grandes ligas)
    BEL: { name: 'Bélgica', flag: '🇧🇪', confed: 'UEFA' }, GRE: { name: 'Grécia', flag: '🇬🇷', confed: 'UEFA' },
    RUS: { name: 'Rússia', flag: '🇷🇺', confed: 'UEFA' }, TUR: { name: 'Turquia', flag: '🇹🇷', confed: 'UEFA' },
    UKR: { name: 'Ucrânia', flag: '🇺🇦', confed: 'UEFA' }, BUL: { name: 'Bulgária', flag: '🇧🇬', confed: 'UEFA' },
    AZE: { name: 'Azerbaijão', flag: '🇦🇿', confed: 'UEFA' }, CYP: { name: 'Chipre', flag: '🇨🇾', confed: 'UEFA' },
    SRB: { name: 'Sérvia', flag: '🇷🇸', confed: 'UEFA' }, POL: { name: 'Polônia', flag: '🇵🇱', confed: 'UEFA' },
    QAT: { name: 'Catar', flag: '🇶🇦', confed: 'AFC' }, CHN: { name: 'China', flag: '🇨🇳', confed: 'AFC' }
  };
  const WORLD_ORDER = Object.keys(WORLD_COUNTRIES);
  const CONFEDS = {
    UEFA: { comp: 'Liga dos Campeões da UEFA', short: 'Champions League' },
    AFC: { comp: 'Liga dos Campeões da AFC Elite', short: 'Champions da Ásia' },
    CAF: { comp: 'Liga dos Campeões da CAF', short: 'Champions da África' },
    CONCACAF: { comp: 'Copa dos Campeões da Concacaf', short: 'Champions da Concacaf' },
    OFC: { comp: 'Liga dos Campeões da OFC', short: 'Champions da Oceania' }
  };
  // Nomes para elencos gerados (só quando o clube entra num Mundial/Intercontinental).
  const NAMES = {
    ESP: [['Pablo', 'Álvaro', 'Iker', 'Dani', 'Marcos', 'Rodrigo', 'Hugo', 'Sergio', 'Raúl', 'Javier'], ['García', 'Martín', 'Ruiz', 'Navarro', 'Moreno', 'Ortega', 'Castillo', 'Romero', 'Molina', 'Vidal']],
    GER: [['Leon', 'Jonas', 'Felix', 'Lukas', 'Niklas', 'Florian', 'Tim', 'Jan', 'Maximilian', 'Kai'], ['Müller', 'Schmidt', 'Wagner', 'Becker', 'Hoffmann', 'Koch', 'Richter', 'Wolf', 'Neumann', 'Krüger']],
    FRA: [['Lucas', 'Théo', 'Hugo', 'Antoine', 'Kylian', 'Jules', 'Adrien', 'Maxime', 'Bradley', 'Warren'], ['Martin', 'Bernard', 'Dubois', 'Laurent', 'Lefebvre', 'Mendy', 'Camara', 'Diallo', 'Fofana', 'Girard']],
    ITA: [['Lorenzo', 'Federico', 'Alessandro', 'Davide', 'Nicolò', 'Matteo', 'Giacomo', 'Andrea', 'Riccardo', 'Gianluca'], ['Rossi', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Esposito', 'Barella', 'Conti', 'De Luca', 'Bastoni']],
    POR: [['João', 'Rúben', 'Diogo', 'Gonçalo', 'Tiago', 'Rafael', 'Nuno', 'Pedro', 'Francisco', 'Bruno'], ['Silva', 'Santos', 'Ferreira', 'Pereira', 'Costa', 'Rodrigues', 'Neves', 'Mendes', 'Carvalho', 'Moutinho']],
    NED: [['Daan', 'Sem', 'Jurriën', 'Ryan', 'Cody', 'Tijjani', 'Joey', 'Xavi', 'Micky', 'Teun'], ['de Jong', 'van Dijk', 'Bakker', 'Janssen', 'de Vries', 'Visser', 'Smit', 'Meijer', 'Koopmeiners', 'Timber']],
    KSA: [['Salem', 'Saud', 'Abdullah', 'Mohammed', 'Fahad', 'Nasser', 'Sultan', 'Yasser', 'Hassan', 'Firas'], ['Al-Dawsari', 'Al-Shehri', 'Al-Faraj', 'Al-Owais', 'Al-Buraikan', 'Kanno', 'Al-Ghannam', 'Al-Bulaihi', 'Tambakti', 'Al-Malki']],
    JPN: [['Kaoru', 'Takumi', 'Daichi', 'Ritsu', 'Yuki', 'Kento', 'Shuto', 'Hiroki', 'Sota', 'Ao'], ['Tanaka', 'Suzuki', 'Sato', 'Watanabe', 'Ito', 'Nakamura', 'Kobayashi', 'Yamamoto', 'Kato', 'Endo']],
    KOR: [['Min-jae', 'Heung-min', 'Kang-in', 'Hee-chan', 'Jae-sung', 'Woo-young', 'Seung-ho', 'Gue-sung', 'Young-gwon', 'Hyun-woo'], ['Kim', 'Lee', 'Park', 'Choi', 'Jung', 'Kang', 'Cho', 'Yoon', 'Jang', 'Lim']],
    UAE: [['Khalifa', 'Ali', 'Omar', 'Hamad', 'Majed', 'Yahya', 'Harib', 'Abdulla', 'Saeed', 'Khalid'], ['Mabkhout', 'Hassan', 'Al-Hammadi', 'Abdulrahman', 'Al-Ghassani', 'Suhail', 'Juma', 'Salmeen', 'Al-Menhali', 'Rashid']],
    EGY: [['Mohamed', 'Mahmoud', 'Ahmed', 'Emam', 'Hamdi', 'Karim', 'Omar', 'Ali', 'Akram', 'Mostafa'], ['El Shenawy', 'Hany', 'Abdelmonem', 'Fathy', 'Trezeguet', 'Ashour', 'Zizo', 'Kahraba', 'Taher', 'Attia']],
    RSA: [['Ronwen', 'Teboho', 'Themba', 'Aubrey', 'Lucas', 'Khuliso', 'Mothobi', 'Thapelo', 'Grant', 'Iqraam'], ['Williams', 'Mokoena', 'Zwane', 'Modiba', 'Ribeiro', 'Mudau', 'Mvala', 'Maseko', 'Kekana', 'Rayners']],
    MAR: [['Achraf', 'Yassine', 'Hakim', 'Sofyan', 'Azzedine', 'Youssef', 'Ayoub', 'Bilal', 'Zakaria', 'Ismael'], ['Hakimi', 'Bounou', 'Amrabat', 'Ounahi', 'En-Nesyri', 'Saiss', 'El Kaabi', 'Aguerd', 'Attiat-Allah', 'Benoun']],
    TUN: [['Ellyes', 'Hannibal', 'Aïssa', 'Youssef', 'Montassar', 'Ferjani', 'Seifeddine', 'Anis', 'Ali', 'Naïm'], ['Skhiri', 'Mejbri', 'Laïdouni', 'Msakni', 'Talbi', 'Sassi', 'Jaziri', 'Ben Slimane', 'Abdi', 'Sliti']],
    MEX: [['Santiago', 'Luis', 'Edson', 'Hirving', 'Raúl', 'César', 'Orbelín', 'Johan', 'Érick', 'Guillermo'], ['Giménez', 'Chávez', 'Álvarez', 'Lozano', 'Jiménez', 'Montes', 'Pineda', 'Vásquez', 'Gutiérrez', 'Ochoa']],
    USA: [['Christian', 'Weston', 'Tyler', 'Brenden', 'Gio', 'Sergiño', 'Folarin', 'Ricardo', 'Tim', 'Zack'], ['Pulisic', 'McKennie', 'Adams', 'Aaronson', 'Reyna', 'Dest', 'Balogun', 'Pepi', 'Weah', 'Steffen']],
    NZL: [['Chris', 'Liberato', 'Matt', 'Ryan', 'Tim', 'Michael', 'Joe', 'Bill', 'Marko', 'Elijah'], ['Wood', 'Cacace', 'Garbett', 'Thomas', 'Payne', 'Boxall', 'Bell', 'Tuiloma', 'Stamenic', 'Just']]
  };

  function W(id, name, short, country, colors, city, stadium, strength) {
    return { id: id, name: name, fullName: name, short: short, country: country, confed: WORLD_COUNTRIES[country].confed, colors: colors,
      city: city, stadium: stadium, strength: strength, foreign: true, world: true, rivals: [],
      trophies: { liga: 0, copa: 0, continental: 0, sula: 0, mundial: 0, estadual: 0 } };
  }
  // strength 0 = elenco real (pacote realdata_cont); o nível sai do elenco.
  const CLUBS = [
    // Premier League 2026/27 (elencos reais)
    W('arsenal', 'Arsenal', 'ARS', 'ENG', ['#ef0107', '#ffffff'], 'Londres', 'Emirates Stadium', 0),
    W('aston-villa', 'Aston Villa', 'AVL', 'ENG', ['#670e36', '#95bfe5'], 'Birmingham', 'Villa Park', 0),
    W('bournemouth', 'Bournemouth', 'BOU', 'ENG', ['#da291c', '#111111'], 'Bournemouth', 'Vitality Stadium', 0),
    W('brentford', 'Brentford', 'BRE', 'ENG', ['#e30613', '#ffffff'], 'Londres', 'Gtech Community Stadium', 0),
    W('brighton', 'Brighton', 'BHA', 'ENG', ['#0057b8', '#ffffff'], 'Brighton', 'Amex Stadium', 0),
    W('chelsea', 'Chelsea', 'CHE', 'ENG', ['#034694', '#ffffff'], 'Londres', 'Stamford Bridge', 0),
    W('coventry', 'Coventry City', 'COV', 'ENG', ['#59cbe8', '#ffffff'], 'Coventry', 'Coventry Building Society Arena', 0),
    W('crystal-palace', 'Crystal Palace', 'CRY', 'ENG', ['#1b458f', '#c4122e'], 'Londres', 'Selhurst Park', 0),
    W('everton', 'Everton', 'EVE', 'ENG', ['#003399', '#ffffff'], 'Liverpool', 'Hill Dickinson Stadium', 0),
    W('fulham', 'Fulham', 'FUL', 'ENG', ['#ffffff', '#111111'], 'Londres', 'Craven Cottage', 0),
    W('hull', 'Hull City', 'HUL', 'ENG', ['#f5a12d', '#111111'], 'Hull', 'MKM Stadium', 0),
    W('ipswich', 'Ipswich Town', 'IPS', 'ENG', ['#0044a9', '#ffffff'], 'Ipswich', 'Portman Road', 0),
    W('leeds', 'Leeds United', 'LEE', 'ENG', ['#ffffff', '#1d428a'], 'Leeds', 'Elland Road', 0),
    W('liverpool', 'Liverpool', 'LIV', 'ENG', ['#c8102e', '#ffffff'], 'Liverpool', 'Anfield', 0),
    W('man-city', 'Manchester City', 'MCI', 'ENG', ['#6cabdd', '#ffffff'], 'Manchester', 'Etihad Stadium', 0),
    W('man-united', 'Manchester United', 'MUN', 'ENG', ['#da291c', '#111111'], 'Manchester', 'Old Trafford', 0),
    W('newcastle', 'Newcastle', 'NEW', 'ENG', ['#241f20', '#ffffff'], 'Newcastle', "St James' Park", 0),
    W('nottingham-forest', 'Nottingham Forest', 'NFO', 'ENG', ['#dd0000', '#ffffff'], 'Nottingham', 'City Ground', 0),
    W('sunderland', 'Sunderland', 'SUN', 'ENG', ['#eb172b', '#ffffff'], 'Sunderland', 'Stadium of Light', 0),
    W('tottenham', 'Tottenham', 'TOT', 'ENG', ['#ffffff', '#132257'], 'Londres', 'Tottenham Hotspur Stadium', 0),
    // Outros gigantes europeus (elenco gerado)
    W('real-madrid', 'Real Madrid', 'RMA', 'ESP', ['#ffffff', '#febe10'], 'Madri', 'Santiago Bernabéu', 0),
    W('barcelona', 'Barcelona', 'BAR', 'ESP', ['#a50044', '#004d98'], 'Barcelona', 'Spotify Camp Nou', 0),
    W('atletico-madrid', 'Atlético de Madrid', 'ATM', 'ESP', ['#cb3524', '#ffffff'], 'Madri', 'Metropolitano', 0),
    W('bayern', 'Bayern de Munique', 'BAY', 'GER', ['#dc052d', '#ffffff'], 'Munique', 'Allianz Arena', 0),
    W('dortmund', 'Borussia Dortmund', 'BVB', 'GER', ['#fde100', '#111111'], 'Dortmund', 'Signal Iduna Park', 0),
    W('leverkusen', 'Bayer Leverkusen', 'B04', 'GER', ['#e32221', '#111111'], 'Leverkusen', 'BayArena', 0),
    W('psg', 'Paris Saint-Germain', 'PSG', 'FRA', ['#004170', '#da291c'], 'Paris', 'Parc des Princes', 0),
    W('inter', 'Inter de Milão', 'INT', 'ITA', ['#0068a8', '#111111'], 'Milão', 'San Siro', 0),
    W('milan', 'Milan', 'MIL', 'ITA', ['#fb090b', '#111111'], 'Milão', 'San Siro', 0),
    W('juventus', 'Juventus', 'JUV', 'ITA', ['#ffffff', '#111111'], 'Turim', 'Allianz Stadium', 0),
    W('napoli', 'Napoli', 'NAP', 'ITA', ['#12a0d7', '#ffffff'], 'Nápoles', 'Diego Armando Maradona', 0),
    W('benfica', 'Benfica', 'BEN', 'POR', ['#e83030', '#ffffff'], 'Lisboa', 'Estádio da Luz', 0),
    W('porto', 'Porto', 'POR', 'POR', ['#003893', '#ffffff'], 'Porto', 'Estádio do Dragão', 0),
    W('sporting', 'Sporting', 'SCP', 'POR', ['#008057', '#ffffff'], 'Lisboa', 'José Alvalade', 0),
    W('ajax', 'Ajax', 'AJA', 'NED', ['#d2122e', '#ffffff'], 'Amsterdã', 'Johan Cruijff ArenA', 73),
    W('psv', 'PSV', 'PSV', 'NED', ['#ed1c24', '#ffffff'], 'Eindhoven', 'Philips Stadion', 74),
    // Ásia
    W('al-hilal', 'Al-Hilal', 'HIL', 'KSA', ['#0d47a1', '#ffffff'], 'Riad', 'Kingdom Arena', 75),
    W('al-nassr', 'Al-Nassr', 'NAS', 'KSA', ['#fdd835', '#0d47a1'], 'Riad', 'Al-Awwal Park', 75),
    W('al-ahli', 'Al-Ahli', 'AHL', 'KSA', ['#006a4e', '#ffffff'], 'Jidá', 'King Abdullah Sports City', 74),
    W('al-ittihad', 'Al-Ittihad', 'ITT', 'KSA', ['#fdd835', '#111111'], 'Jidá', 'King Abdullah Sports City', 74),
    W('urawa', 'Urawa Reds', 'URA', 'JPN', ['#e60012', '#111111'], 'Saitama', 'Saitama Stadium', 68),
    W('vissel-kobe', 'Vissel Kobe', 'VIS', 'JPN', ['#8b0029', '#111111'], 'Kobe', 'Noevir Stadium', 69),
    W('ulsan', 'Ulsan HD', 'ULS', 'KOR', ['#0054a6', '#f5c400'], 'Ulsan', 'Munsu Football Stadium', 67),
    W('al-ain', 'Al-Ain', 'AIN', 'UAE', ['#6a1b9a', '#ffffff'], 'Al Ain', 'Hazza bin Zayed', 68),
    // África
    W('al-ahly', 'Al Ahly', 'AHY', 'EGY', ['#c8102e', '#ffffff'], 'Cairo', 'Estádio Internacional do Cairo', 71),
    W('pyramids', 'Pyramids', 'PYR', 'EGY', ['#0b1f4b', '#5bc2e7'], 'Cairo', '30 de Junho', 70),
    W('mamelodi', 'Mamelodi Sundowns', 'MSU', 'RSA', ['#f5c400', '#00843d'], 'Pretória', 'Loftus Versfeld', 70),
    W('wydad', 'Wydad', 'WAC', 'MAR', ['#d50000', '#ffffff'], 'Casablanca', 'Mohammed V', 68),
    W('esperance', 'Espérance', 'EST', 'TUN', ['#d50000', '#f5c400'], 'Túnis', 'Hammadi Agrebi', 68),
    // Concacaf
    W('monterrey', 'Monterrey', 'MTY', 'MEX', ['#0b1f4b', '#ffffff'], 'Monterrey', 'Estádio BBVA', 72),
    W('tigres', 'Tigres', 'TIG', 'MEX', ['#f5a800', '#0b3d91'], 'Monterrey', 'Estádio Universitário', 72),
    W('club-america', 'América', 'AME', 'MEX', ['#fdd835', '#0b3d91'], 'Cidade do México', 'Estádio Banorte', 72),
    W('cruz-azul', 'Cruz Azul', 'CAZ', 'MEX', ['#0047ab', '#ffffff'], 'Cidade do México', 'Olímpico Universitário', 71),
    W('pachuca', 'Pachuca', 'PAC', 'MEX', ['#0b3d91', '#ffffff'], 'Pachuca', 'Estádio Hidalgo', 70),
    W('inter-miami', 'Inter Miami', 'MIA', 'USA', ['#f7b5cd', '#111111'], 'Fort Lauderdale', 'Chase Stadium', 71),
    W('lafc', 'Los Angeles FC', 'LAF', 'USA', ['#111111', '#c39e6d'], 'Los Angeles', 'BMO Stadium', 70),
    W('seattle', 'Seattle Sounders', 'SEA', 'USA', ['#5d9741', '#005595'], 'Seattle', 'Lumen Field', 69),
    // Oceania
    W('auckland-city', 'Auckland City', 'AKL', 'NZL', ['#0b3d91', '#ffffff'], 'Auckland', 'Kiwitea Street', 58)
  ];
  // Clubes das grandes ligas e os que só têm brasileiros no mercado (gerados por tools/build_world_data.py).
  ((AT.realData && AT.realData.worldClubs) || []).forEach(function (m) {
    if (CLUBS.some(function (c) { return c.id === m.id; })) return;
    const c = W(m.id, m.name, m.short, m.country, m.colors, m.city || WORLD_COUNTRIES[m.country].name, m.stadium || '—', 0);
    c.league = m.league;
    if (m.marketOnly) c.marketOnly = true; // só para o mercado: não joga competições
    CLUBS.push(c);
  });
  // Registra no pacote continental: os clubes entram no mundo do save em setupForeign (generated ou real).
  Object.keys(WORLD_COUNTRIES).forEach(function (cc) {
    if (!K.COUNTRIES[cc]) K.COUNTRIES[cc] = Object.assign({ lib: 0, pre: 0, sul: 0, p1: 0, boost: 0, world: true }, WORLD_COUNTRIES[cc]);
    const n = NAMES[cc];
    if (n && !K.LOCAL[cc]) K.LOCAL[cc] = { first: n[0], last: n[1], only: true };
  });
  CLUBS.forEach(function (c) { if (!K.CLUBS.some(function (x) { return x.id === c.id; })) K.CLUBS.push(c); });
  K.MARKET_ORDER = K.COUNTRY_ORDER.concat(WORLD_ORDER);

  // Campeões continentais já conhecidos antes do início do jogo (2025 e 2026). O resto é simulado ano a ano.
  // 2026: a final da Libertadores (Estudiantes x Palmeiras) é depois do recorte dos dados; o jogo sorteia.
  const KNOWN = {
    2025: { UEFA: 'psg', CONMEBOL: 'flamengo', AFC: 'al-ahli', CAF: 'pyramids', CONCACAF: 'cruz-azul', OFC: 'auckland-city' },
    2026: { UEFA: 'psg', CONMEBOL: ['estudiantes', 'palmeiras'] }
  };

  function confedClubs(s, confed) {
    return Object.keys(s.clubs).filter(function (id) {
      const c = s.clubs[id];
      if (confed === 'CONMEBOL') return !c.world && !c.lower;
      return c.world && c.confed === confed && !c.marketOnly;
    });
  }
  function weightedPick(s, rng, ids, temp) {
    const max = Math.max.apply(null, ids.map(function (id) { return s.clubs[id].strength; }));
    const w = ids.map(function (id) { return Math.exp((s.clubs[id].strength - max) / (temp || 1.6)); });
    let r = rng.next() * w.reduce(function (a, b) { return a + b; }, 0);
    for (let i = 0; i < ids.length; i++) { r -= w[i]; if (r <= 0) return ids[i]; }
    return ids[ids.length - 1];
  }
  function ensureWorld(s) {
    if (!s.world) s.world = { champs: {} };
    [2025, 2026].forEach(function (y) {
      if (s.world.champs[y]) return;
      const rng = U.createRng('known:' + s.seed + ':' + y);
      const out = {};
      Object.keys(CONFEDS).concat(['CONMEBOL']).forEach(function (cf) {
        const k = KNOWN[y] && KNOWN[y][cf];
        if (Array.isArray(k)) out[cf] = weightedPick(s, rng, k.filter(function (id) { return s.clubs[id]; }), 3);
        else if (k && s.clubs[k]) out[cf] = k;
        else out[cf] = weightedPick(s, rng, confedClubs(s, cf).filter(function (id) { return s.clubs[id].world || cf === 'CONMEBOL'; }));
      });
      s.world.champs[y] = out;
    });
    return s.world;
  }
  // 1º de junho: campeões das Champions de cada continente (a Libertadores sai da simulação, em novembro).
  function crownContinents(s, year) {
    const Wd = ensureWorld(s);
    const ch = Wd.champs[year] = Wd.champs[year] || {};
    if (ch.UEFA) return;
    const rng = U.createRng('cont:' + s.seed + ':' + year);
    const others = [];
    Object.keys(CONFEDS).forEach(function (cf) {
      ch[cf] = weightedPick(s, rng, confedClubs(s, cf));
      s.clubs[ch[cf]].trophies.continental = (s.clubs[ch[cf]].trophies.continental || 0) + 1;
      if (cf !== 'UEFA') others.push(s.clubs[ch[cf]].name + ' (' + CONFEDS[cf].short + ')');
    });
    const ucl = s.clubs[ch.UEFA];
    C().addNews(s, 'EUROPA', ucl.name + ' é campeão da Champions League ' + (year - 1) + '/' + String(year).slice(2),
      'O título europeu vale vaga na final da Copa Intercontinental, em dezembro.');
    C().addNews(s, 'MUNDO', 'Definidos os campeões continentais de ' + year, CU().listText(others) + '. Todos disputam a Intercontinental no fim do ano.');
  }

  // ---------- Copa Intercontinental ----------
  const INT_VENUES = [['Lusail', 'Lusail'], ['Ahmad bin Ali', 'Al Rayyan'], ['Estádio 974', 'Doha']];
  function singleTie(s, cup, stage, a, b, date, time, venue) {
    const id = cup.id + cup.year + '-' + stage + '-' + ((cup.ties[stage] || []).length);
    [a, b].forEach(function (x) { CU().ensureSquad(s, x); });
    const f = CU().addFixture(cup, { id: id + '-1', stage: stage, tie: id, leg: 0, single: true, neutral: true, date: date, time: time,
      home: a, away: b, venue: venue[0] + ', ' + venue[1] });
    const tie = { id: id, stage: stage, idx: (cup.ties[stage] || []).length, a: a, b: b, legs: [f.id], winner: null, aggA: 0, aggB: 0, pens: null };
    cup.ties[stage] = (cup.ties[stage] || []).concat([tie]);
    cup.progress[a] = cup.progress[a] && CU().STAGE_RANK[cup.progress[a]] > CU().STAGE_RANK[stage] ? cup.progress[a] : stage;
    cup.progress[b] = cup.progress[b] && CU().STAGE_RANK[cup.progress[b]] > CU().STAGE_RANK[stage] ? cup.progress[b] : stage;
    return tie;
  }
  function intStart(s, year) { s.cups.int = CU().newCup('int', year, {}); s.cups.int.stage = 'wait'; }
  function intStep(s, cup) {
    const d = K.dates(cup.year).int, ch = s.world && s.world.champs[cup.year];
    const v = function (i) { return INT_VENUES[(cup.year + i) % INT_VENUES.length]; };
    const done = function (st) { return CU().stageDone(cup, st); };
    const res = function (st) { const t = CU().resolveTie(cup, cup.ties[st][0]); cup.out[t.loser] = st; return t; };
    if (cup.stage === 'wait') {
      if (!ch || !ch.CAF || s.date < U.addDays(d.r1, -10)) return false;
      singleTie(s, cup, 'r1', ch.CAF, ch.OFC, d.r1, '14h', v(0));
      cup.entrants = { UEFA: ch.UEFA, AFC: ch.AFC, CAF: ch.CAF, CONCACAF: ch.CONCACAF, OFC: ch.OFC };
      cup.stage = 'r1';
      return true;
    }
    if (cup.stage === 'r1' && done('r1')) {
      const t = res('r1');
      singleTie(s, cup, 'aap', t.winner, cup.entrants.AFC, d.aap, '14h', v(1));
      cup.stage = 'aap';
      return true;
    }
    if (cup.stage === 'aap' && done('aap')) {
      res('aap');
      cup.stage = 'derbyWait';
      return true;
    }
    if (cup.stage === 'derbyWait') {
      const lib = s.cups.lib && s.cups.lib.champion;
      if (!lib) return false;
      cup.entrants.CONMEBOL = lib;
      singleTie(s, cup, 'derby', lib, cup.entrants.CONCACAF, d.derby, '14h', v(0));
      cup.stage = 'derby';
      if (lib === s.clubId) userIntInvite(s, cup);
      return true;
    }
    if (cup.stage === 'derby' && done('derby')) {
      const t = res('derby');
      userIntStage(s, cup, 'derby', t);
      singleTie(s, cup, 'chal', cup.ties.aap[0].winner, t.winner, d.chal, '14h', v(1));
      cup.stage = 'chal';
      return true;
    }
    if (cup.stage === 'chal' && done('chal')) {
      const t = res('chal');
      userIntStage(s, cup, 'chal', t);
      singleTie(s, cup, 'final', t.winner, cup.entrants.UEFA, d.final, '14h', v(0));
      cup.stage = 'final';
      return true;
    }
    if (cup.stage === 'final' && done('final')) {
      const t = res('final');
      cup.champion = t.winner; cup.runnerUp = t.loser; cup.progress[t.winner] = 'champion'; cup.stage = 'done';
      const c = s.clubs[t.winner];
      c.trophies.intercontinental = (c.trophies.intercontinental || 0) + 1;
      crownNews(s, cup, t, 'int');
      return true;
    }
    return false;
  }
  function userIntInvite(s, cup) {
    const d = K.dates(cup.year).int, t = cup.ties.derby[0];
    const opp = s.clubs[t.a === s.clubId ? t.b : t.a];
    C().addNews(s, 'INTERCONTINENTAL', s.clubs[s.clubId].name + ' vai à Copa Intercontinental', 'Estreia no Dérbi das Américas contra o ' + opp.name + ', no Catar.');
    CU().pending(s, { type: 'copa_fase', tone: 'positivo', eyebrow: 'COPA INTERCONTINENTAL DA FIFA ' + cup.year, comp: 'int', crests: [s.clubId, opp.id],
      title: 'Rumo ao Catar!', body: 'Como campeão da Libertadores, o clube estreia no Dérbi das Américas contra o ' + opp.name + ' (' + U.fmtDateShort(d.derby) + ').',
      details: ['Depois: Copa Challenger (' + U.fmtDateShort(d.chal) + ') e final contra o ' + s.clubs[cup.entrants.UEFA].name + ' (' + U.fmtDateShort(d.final) + ')',
        'Jogos únicos em campo neutro, com prorrogação e pênaltis', 'Premiação: até +' + U.fmtMoney(K.COMPS.int.prize.champion)] });
  }
  function userIntStage(s, cup, stage, t) {
    if (t.a !== s.clubId && t.b !== s.clubId) return;
    const P = K.COMPS.int.prize;
    if (t.winner === s.clubId) {
      s.budget += P[stage] || 0;
      const nextOpp = stage === 'derby' ? cup.ties.aap[0].winner : cup.entrants.UEFA;
      CU().pending(s, { type: 'copa_fase', tone: 'positivo', eyebrow: 'INTERCONTINENTAL · ' + K.STAGE_NAMES[stage].toUpperCase(), comp: 'int', crests: [s.clubId, nextOpp],
        title: stage === 'chal' ? 'Na final do mundo!' : 'Classificado para a Copa Challenger',
        body: 'Próximo adversário: ' + s.clubs[nextOpp].name + '.', details: ['Premiação: +' + U.fmtMoney(P[stage] || 0)] });
    } else {
      CU().pending(s, { type: 'copa_eliminado', tone: 'desafio', eyebrow: 'COPA INTERCONTINENTAL · ' + K.STAGE_NAMES[stage].toUpperCase(), comp: 'int',
        title: 'Fim da caminhada no Catar', body: 'O ' + s.clubs[t.winner].name + ' venceu (' + AT.domestic.scoreText(t) + ').', details: [] });
    }
  }
  function crownNews(s, cup, t, comp) {
    const champ = s.clubs[t.winner], vice = s.clubs[t.loser], meta = K.COMPS[comp];
    const mine = t.winner === s.clubId, coach = AT.press ? AT.press.coachName(s) : '';
    C().addNews(s, 'TÍTULO', champ.name + (mine && coach ? ' de ' + coach : '') + ' é campeão ' + (comp === 'mun' ? 'do Mundial de Clubes ' : 'da Copa Intercontinental ') + cup.year,
      'Final contra o ' + vice.name + ': ' + AT.domestic.scoreText(t) + (t.aet && !t.pens ? ' na prorrogação' : '') + '.' +
      (mine ? ' “Campeão do mundo! Esse grupo vai ficar para sempre na história do clube”, comemorou ' + (coach || 'o técnico') + '.' : ''));
    const P = meta.prize;
    if (mine) {
      s.budget += P.champion;
      s.titles.push({ year: cup.year, comp: meta.short, clubId: s.clubId });
      if (EV()) EV().conf(s, 15);
      CU().pending(s, { type: 'copa_campeao', tone: 'trofeu', eyebrow: meta.name.toUpperCase() + ' ' + cup.year, comp: comp, trophy: true,
        title: 'CAMPEÃO DO MUNDO!', body: champ.name + ' vence o ' + vice.name + ' (' + AT.domestic.scoreText(t) + ') e conquista ' + (comp === 'mun' ? 'o Mundial de Clubes.' : 'a Copa Intercontinental.'),
        details: ['Premiação: +' + U.fmtMoney(P.champion) + ' no orçamento', 'Confiança da diretoria +15', 'Troféu adicionado à sala de troféus'] });
    } else if (t.loser === s.clubId) {
      s.budget += P.runnerUp;
      CU().pending(s, { type: 'copa_vice', tone: 'info', eyebrow: meta.name.toUpperCase() + ' · FINAL', comp: comp, title: 'Vice-campeão do mundo',
        body: 'O ' + champ.name + ' venceu a final (' + AT.domestic.scoreText(t) + ').', details: ['Premiação de vice: +' + U.fmtMoney(P.runnerUp)] });
    }
  }

  // ---------- Mundial de Clubes (32) ----------
  const MUN_VENUES = [['MetLife Stadium', 'Nova Jersey'], ['Rose Bowl', 'Pasadena'], ['Hard Rock Stadium', 'Miami'], ['Mercedes-Benz Stadium', 'Atlanta'],
    ['Lincoln Financial Field', 'Filadélfia'], ['Lumen Field', 'Seattle'], ['Bank of America Stadium', 'Charlotte'], ['GEODIS Park', 'Nashville']];
  const MUN_SLOTS = { UEFA: 12, CONMEBOL: 6, AFC: 4, CAF: 4, CONCACAF: 5, OFC: 1 };
  const GROUPS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const ROUNDS3 = [[[0, 3], [1, 2]], [[2, 0], [3, 1]], [[0, 1], [2, 3]]];

  function countryOfAny(s, id) { const c = s.clubs[id]; return c.foreign ? c.country : 'BRA'; }
  function confedOf(s, id) { const c = s.clubs[id]; return c.world ? c.confed : 'CONMEBOL'; }
  // Campeões dos 4 anos anteriores + ranking (força), no máximo 2 por país (campeões furam o limite).
  function munQualify(s, year) {
    const Wd = ensureWorld(s);
    const out = [], used = {}, perCountry = {};
    Object.keys(MUN_SLOTS).forEach(function (cf) {
      const champs = [];
      for (let y = year - 4; y <= year - 1; y++) {
        const id = Wd.champs[y] && Wd.champs[y][cf];
        if (id && s.clubs[id] && !used[id] && champs.indexOf(id) < 0) champs.push(id);
      }
      const list = champs.slice(0, MUN_SLOTS[cf]);
      list.forEach(function (id) { used[id] = true; perCountry[countryOfAny(s, id)] = (perCountry[countryOfAny(s, id)] || 0) + 1; });
      const rest = confedClubs(s, cf).filter(function (id) { return !used[id]; })
        .sort(function (a, b) { return CU().rankScore(s, b) - CU().rankScore(s, a); });
      for (let i = 0; i < rest.length && list.length < MUN_SLOTS[cf]; i++) {
        const cc = countryOfAny(s, rest[i]);
        if ((perCountry[cc] || 0) >= 2) continue;
        list.push(rest[i]); used[rest[i]] = true; perCountry[cc] = (perCountry[cc] || 0) + 1;
      }
      // sem clubes suficientes respeitando o limite por país: completa com os melhores restantes
      rest.forEach(function (id) { if (list.length < MUN_SLOTS[cf] && !used[id]) { list.push(id); used[id] = true; } });
      list.forEach(function (id) { out.push(id); });
    });
    return out;
  }
  function munDraw(s, cup, ids, rng) {
    const sorted = ids.slice().sort(function (a, b) { return s.clubs[b].strength - s.clubs[a].strength; });
    const pots = [0, 1, 2, 3].map(function (p) { return sorted.slice(p * 8, p * 8 + 8); });
    let groups = null;
    for (let attempt = 0; attempt < 500 && !groups; attempt++) {
      const gs = GROUPS.map(function () { return []; });
      let ok = true;
      for (let p = 0; p < 4 && ok; p++) {
        const sh = rng.shuffle(pots[p]);
        for (let k = 0; k < sh.length && ok; k++) {
          const id = sh[k], cf = confedOf(s, id);
          const cand = gs.map(function (g, gi) { return gi; }).filter(function (gi) {
            if (gs[gi].length !== p) return false;
            if (attempt > 400) return true;
            const same = gs[gi].filter(function (o) { return confedOf(s, o) === cf; }).length;
            return cf === 'UEFA' ? same < 2 : same === 0;
          });
          if (!cand.length) { ok = false; break; }
          gs[rng.pick(cand)].push(id);
        }
      }
      if (ok) groups = gs;
    }
    cup.groups = groups.map(function (g, gi) { return { name: GROUPS[gi], clubs: g }; });
    const d = K.dates(cup.year).mun;
    cup.groups.forEach(function (g, gi) {
      ROUNDS3.forEach(function (round, md) {
        round.forEach(function (pair, k) {
          const v = MUN_VENUES[(gi * 3 + md + k) % MUN_VENUES.length];
          CU().addFixture(cup, { id: 'mun' + cup.year + '-g' + gi + '-' + (md + 1) + '-' + k, stage: 'groups', group: gi, md: md + 1,
            date: U.addDays(d.groups[md], gi % 2), time: k ? '22h' : '16h', home: g.clubs[pair[0]], away: g.clubs[pair[1]], neutral: true, venue: v[0] + ', ' + v[1] });
        });
      });
    });
  }
  function munStart(s, year) {
    if (!K.isMundialYear(year)) return;
    const cup = CU().newCup('mun', year, {});
    cup.stage = 'wait';
    s.cups.mun = cup;
  }
  function munTable(s, cup, gi) { return CU().groupTable(s, cup, gi); }
  function munStep(s, cup) {
    const d = K.dates(cup.year).mun;
    const rng = U.createRng('mun:' + s.seed + ':' + cup.year + ':' + cup.stage);
    if (cup.stage === 'wait') {
      if (s.date < d.draw) return false;
      const ids = munQualify(s, cup.year);
      ids.forEach(function (id) { CU().ensureSquad(s, id); cup.progress[id] = 'groups'; });
      cup.entrants = { ids: ids };
      munDraw(s, cup, ids, rng);
      cup.stage = 'groups';
      const br = ids.filter(function (id) { return !s.clubs[id].foreign; }).map(function (id) { return s.clubs[id].name; });
      C().addNews(s, 'MUNDIAL', 'Sorteados os grupos do Mundial de Clubes ' + cup.year, '32 clubes, de junho a julho. Brasileiros: ' + CU().listText(br) + '.');
      if (ids.indexOf(s.clubId) >= 0) userMunDraw(s, cup);
      return true;
    }
    if (cup.stage === 'groups' && CU().stageDone(cup, 'groups')) {
      const first = [], second = [];
      cup.groups.forEach(function (g, gi) {
        const t = munTable(s, cup, gi).map(function (r) { return r.clubId; });
        first.push(t[0]); second.push(t[1]);
        t.slice(2).forEach(function (id) { cup.out[id] = 'groups'; });
      });
      // 1A x 2B, 1B x 2A, 1C x 2D, 1D x 2C...
      for (let i = 0; i < 8; i++) {
        const opp = second[i % 2 ? i - 1 : i + 1];
        singleTie(s, cup, 'r16', first[i], opp, U.addDays(d.r16, i % 2), i % 4 < 2 ? '16h' : '22h', MUN_VENUES[i % MUN_VENUES.length]);
      }
      cup.stage = 'r16';
      userMunKo(s, cup, 'groups');
      return true;
    }
    const order = { r16: 'qf', qf: 'sf', sf: 'final' };
    if (order[cup.stage] && CU().stageDone(cup, cup.stage)) {
      const st = cup.stage, next = order[st];
      const ties = cup.ties[st].map(function (t) { return CU().resolveTie(cup, t); });
      ties.forEach(function (t) { cup.out[t.loser] = st; });
      for (let i = 0; i < ties.length; i += 2) {
        singleTie(s, cup, next, ties[i].winner, ties[i + 1].winner, U.addDays(d[next], (i / 2) % 2), next === 'final' ? '16h' : (i % 4 ? '22h' : '16h'),
          next === 'final' ? MUN_VENUES[0] : MUN_VENUES[(i + 2) % MUN_VENUES.length]);
      }
      cup.stage = next;
      userMunKo(s, cup, st);
      return true;
    }
    if (cup.stage === 'final' && CU().stageDone(cup, 'final')) {
      const t = CU().resolveTie(cup, cup.ties.final[0]);
      cup.out[t.loser] = 'final';
      cup.champion = t.winner; cup.runnerUp = t.loser; cup.progress[t.winner] = 'champion'; cup.stage = 'done';
      const c = s.clubs[t.winner];
      c.trophies.mundial = (c.trophies.mundial || 0) + 1;
      crownNews(s, cup, t, 'mun');
      return true;
    }
    return false;
  }
  function userMunDraw(s, cup) {
    const g = cup.groups.find(function (x) { return x.clubs.indexOf(s.clubId) >= 0; });
    const P = K.COMPS.mun.prize;
    s.budget += P.groups;
    CU().pending(s, { type: 'copa_fase', tone: 'positivo', eyebrow: 'MUNDIAL DE CLUBES DA FIFA ' + cup.year, comp: 'mun', crests: g.clubs,
      title: 'Estamos no Mundial de Clubes!', body: 'Grupo ' + g.name + ': ' + CU().listText(g.clubs.map(function (id) { return s.clubs[id].name; })) +
        '. Estreia em ' + U.fmtDateShort(K.dates(cup.year).mun.groups[0]) + '; o Brasileirão para durante o torneio.',
      details: ['Premiação pela participação: +' + U.fmtMoney(P.groups), 'Os 2 primeiros de cada grupo vão às oitavas (jogo único)'] });
  }
  function userMunKo(s, cup, st) {
    if (!cup.progress[s.clubId]) return;
    const P = K.COMPS.mun.prize, next = { groups: 'r16', r16: 'qf', qf: 'sf', sf: 'final' }[st];
    if (cup.out[s.clubId] === st) {
      CU().pending(s, { type: 'copa_eliminado', tone: 'desafio', eyebrow: 'MUNDIAL DE CLUBES · ' + K.STAGE_NAMES[st].toUpperCase(), comp: 'mun',
        title: 'Fim do sonho mundial', body: s.clubs[s.clubId].name + ' se despede ' + (st === 'groups' ? 'na fase de grupos.' : 'nas ' + K.STAGE_NAMES[st].toLowerCase() + '.'), details: [] });
      if (st === 'groups' && AT.press) AT.press.groupExit(s, 'mun', 'Mundial de Clubes', s.clubs[s.clubId].name + ' se despede do Mundial na fase de grupos.');
      return;
    }
    const t = (cup.ties[next] || []).find(function (x) { return x.a === s.clubId || x.b === s.clubId; });
    if (!t) return;
    s.budget += P[next] || 0;
    const opp = s.clubs[t.a === s.clubId ? t.b : t.a];
    CU().pending(s, { type: 'copa_fase', tone: 'positivo', eyebrow: 'MUNDIAL DE CLUBES · ' + K.STAGE_NAMES[next].toUpperCase(), comp: 'mun', crests: [s.clubId, opp.id],
      title: next === 'final' ? 'Na final do Mundial!' : K.STAGE_NAMES[next] + ' contra o ' + opp.name,
      body: 'Jogo único em ' + cup.fixtures.find(function (f) { return f.id === t.legs[0]; }).venue + '. Empate vai para a prorrogação e os pênaltis.',
      details: P[next] ? ['Premiação: +' + U.fmtMoney(P[next])] : [] });
  }

  function genericDescribe(comp) {
    return function (s, f, cup, meta) {
      let detail = K.STAGE_NAMES[f.stage] + ' · jogo único';
      if (f.stage === 'groups') detail = 'Fase de grupos · Grupo ' + GROUPS[f.group] + ' · ' + f.md + 'ª rodada';
      return { comp: comp, name: meta.name, short: meta.short, tag: meta.tag, color: meta.color, stage: K.STAGE_NAMES[f.stage], detail: detail,
        leg: f.stage === 'groups' ? '' : 'Jogo único', group: f.stage === 'groups' ? GROUPS[f.group] : null, first: null, stadium: f.venue };
    };
  }
  function worldDaily(s) {
    if (U.isoMonth(s.date) === 6 && U.isoDay(s.date) === 1) crownContinents(s, s.year);
    const ch = ensureWorld(s).champs[s.year];
    if (ch && !ch.CONMEBOL && s.cups.lib && s.cups.lib.champion) ch.CONMEBOL = s.cups.lib.champion;
  }
  // garante os elencos dos clubes que vão jogar (os gerados são descartados na virada do ano)
  CU().register('int', { start: intStart, step: intStep, daily: worldDaily, describe: genericDescribe('int') });
  CU().register('mun', { start: munStart, step: munStep, describe: genericDescribe('mun') });

  AT.world = { WORLD_COUNTRIES, WORLD_ORDER, CONFEDS, CLUBS, GROUPS, ensureWorld, crownContinents, munQualify, confedOf };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
