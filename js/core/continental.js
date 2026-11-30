/* Pacote de dados das copas continentais: países, clubes estrangeiros, vagas, datas e premiação. Sem DOM.
   Os 8 grandes (River, Boca, Racing, Peñarol, Nacional, LDU, Independiente del Valle e Olimpia) usam elenco real
   (realdata_cont.js); os demais clubes têm elenco gerado com nomes do país. Força e cores são placeholders a revisar. */
(function (AT) {
  'use strict';

  // ---------- Países e vagas (formato de referência: Libertadores e Sul-Americana 2026) ----------
  // lib: vagas diretas na fase de grupos · pre: vagas na pré-Libertadores · sul: vagas na fase de grupos da Sul-Americana
  // p1: quantas das vagas da pré começam na 1ª fase (as demais entram na 2ª).
  const COUNTRIES = {
    ARG: { name: 'Argentina', flag: '🇦🇷', lib: 5, pre: 1, sul: 6, p1: 0, adj: 2.5, boost: 1 },
    URU: { name: 'Uruguai', flag: '🇺🇾', lib: 2, pre: 2, sul: 2, p1: 1, adj: 4.5 },
    CHI: { name: 'Chile', flag: '🇨🇱', lib: 2, pre: 2, sul: 2, p1: 0, adj: 4.5 },
    COL: { name: 'Colômbia', flag: '🇨🇴', lib: 2, pre: 2, sul: 2, p1: 0, adj: 4.5 },
    PAR: { name: 'Paraguai', flag: '🇵🇾', lib: 2, pre: 2, sul: 2, p1: 1, adj: 4.5 },
    PER: { name: 'Peru', flag: '🇵🇪', lib: 2, pre: 2, sul: 2, p1: 1, adj: 4.5 },
    ECU: { name: 'Equador', flag: '🇪🇨', lib: 2, pre: 2, sul: 2, p1: 1, adj: 4.5 },
    BOL: { name: 'Bolívia', flag: '🇧🇴', lib: 2, pre: 2, sul: 2, p1: 1, adj: 4.5 },
    VEN: { name: 'Venezuela', flag: '🇻🇪', lib: 2, pre: 2, sul: 2, p1: 1, adj: 4.5 }
  };
  // adj: correção do overall estimado pelo valor de mercado (o mercado brasileiro paga mais pelo mesmo nível).
  // FOREIGN_BOOST: ajuste geral dos clubes gerados (calibrado no teste de equilíbrio das copas).
  const FOREIGN_BOOST = 2;
  const COUNTRY_ORDER = ['ARG', 'URU', 'CHI', 'COL', 'PAR', 'PER', 'ECU', 'BOL', 'VEN'];

  // Brasil: G5 direto, 6º e 7º na pré (a vaga da Copa do Brasil desce para a tabela), 8º ao 13º na Sul-Americana.
  // Campeões continentais brasileiros entram direto e abrem vaga extra na tabela (G8, G9...).
  const BRAZIL = { lib: 5, pre: 2, sul: 6 };

  // ---------- Clubes estrangeiros ----------
  // [id, nome, sigla, país, [cor1, cor2], cidade, estádio, força, títulos {lib, sul}]
  function F(id, name, short, country, colors, city, stadium, strength, lib, sul) {
    return { id: id, name: name, fullName: name, short: short, country: country, colors: colors, city: city, stadium: stadium,
      strength: strength, foreign: true, rivals: [], trophies: { liga: 0, copa: 0, continental: lib || 0, sula: sul || 0, mundial: 0, estadual: 0 } };
  }
  const CLUBS = [
    // Argentina
    F('river-plate', 'River Plate', 'RIV', 'ARG', ['#ffffff', '#d50000'], 'Buenos Aires', 'Monumental', 0, 4, 1),
    F('boca-juniors', 'Boca Juniors', 'BOC', 'ARG', ['#0b2a6b', '#f5c400'], 'Buenos Aires', 'La Bombonera', 0, 6, 2),
    F('racing', 'Racing Club', 'RAC', 'ARG', ['#5bc2e7', '#ffffff'], 'Avellaneda', 'Presidente Perón', 0, 1, 1),
    F('estudiantes', 'Estudiantes', 'EST', 'ARG', ['#e30613', '#ffffff'], 'La Plata', 'Jorge Luis Hirschi', 75, 4, 0),
    F('velez', 'Vélez Sarsfield', 'VEL', 'ARG', ['#ffffff', '#0b3d91'], 'Buenos Aires', 'José Amalfitani', 74, 1, 0),
    F('talleres', 'Talleres', 'TAL', 'ARG', ['#0b2a6b', '#ffffff'], 'Córdoba', 'Mario Alberto Kempes', 74, 0, 0),
    F('lanus', 'Lanús', 'LAN', 'ARG', ['#7a1f3d', '#ffffff'], 'Lanús', 'Ciudad de Lanús', 74, 0, 2),
    F('independiente', 'Independiente', 'IND', 'ARG', ['#d50000', '#ffffff'], 'Avellaneda', 'Libertadores de América', 73, 7, 2),
    F('rosario-central', 'Rosario Central', 'RCE', 'ARG', ['#0b3d91', '#f5c400'], 'Rosario', 'Gigante de Arroyito', 73, 0, 0),
    F('san-lorenzo', 'San Lorenzo', 'SLO', 'ARG', ['#0b2a6b', '#d50000'], 'Buenos Aires', 'Pedro Bidegain', 72, 1, 1),
    F('argentinos', 'Argentinos Juniors', 'ARJ', 'ARG', ['#d50000', '#ffffff'], 'Buenos Aires', 'Diego Armando Maradona', 72, 1, 0),
    F('huracan', 'Huracán', 'HUR', 'ARG', ['#ffffff', '#d50000'], 'Buenos Aires', 'Tomás Adolfo Ducó', 71, 0, 0),
    F('defensa', 'Defensa y Justicia', 'DYJ', 'ARG', ['#f5c400', '#00843d'], 'Florencio Varela', 'Norberto Tomaghello', 71, 0, 1),
    F('newells', "Newell's Old Boys", 'NOB', 'ARG', ['#d50000', '#111111'], 'Rosario', 'Marcelo Bielsa', 71, 0, 0),
    F('belgrano', 'Belgrano', 'BEL', 'ARG', ['#5bc2e7', '#ffffff'], 'Córdoba', 'Julio César Villagra', 70, 0, 0),
    F('godoy-cruz', 'Godoy Cruz', 'GOD', 'ARG', ['#0b3d91', '#ffffff'], 'Mendoza', 'Malvinas Argentinas', 70, 0, 0),
    F('tigre', 'Tigre', 'TIG', 'ARG', ['#0b2a6b', '#d50000'], 'Victoria', 'José Dellagiovanna', 70, 0, 0),
    // Uruguai
    F('penarol', 'Peñarol', 'PEÑ', 'URU', ['#111111', '#f5c400'], 'Montevidéu', 'Campeón del Siglo', 0, 5, 0),
    F('nacional', 'Nacional', 'NAC', 'URU', ['#ffffff', '#0b2a6b'], 'Montevidéu', 'Gran Parque Central', 0, 3, 0),
    F('liverpool-uy', 'Liverpool', 'LIV', 'URU', ['#111111', '#0b3d91'], 'Montevidéu', 'Belvedere', 69, 0, 0),
    F('defensor', 'Defensor Sporting', 'DEF', 'URU', ['#5b2c83', '#ffffff'], 'Montevidéu', 'Luis Franzini', 69, 0, 0),
    F('city-torque', 'Montevideo City Torque', 'MCT', 'URU', ['#6cace4', '#ffffff'], 'Montevidéu', 'Centenario', 69, 0, 0),
    F('wanderers', 'Montevideo Wanderers', 'MWA', 'URU', ['#111111', '#ffffff'], 'Montevidéu', 'Alfredo Víctor Viera', 68, 0, 0),
    F('boston-river', 'Boston River', 'BRI', 'URU', ['#00843d', '#ffffff'], 'Montevidéu', 'Centenario', 68, 0, 0),
    F('danubio', 'Danubio', 'DAN', 'URU', ['#ffffff', '#111111'], 'Montevidéu', 'Jardines del Hipódromo', 67, 0, 0),
    // Chile
    F('colo-colo', 'Colo-Colo', 'CCO', 'CHI', ['#ffffff', '#111111'], 'Santiago', 'Monumental David Arellano', 72, 1, 0),
    F('u-chile', 'Universidad de Chile', 'UCH', 'CHI', ['#0b2a6b', '#d50000'], 'Santiago', 'Nacional de Chile', 71, 0, 1),
    F('u-catolica', 'Universidad Católica', 'UCA', 'CHI', ['#ffffff', '#0b3d91'], 'Santiago', 'Claro Arena', 71, 0, 0),
    F('huachipato', 'Huachipato', 'HUA', 'CHI', ['#0b3d91', '#111111'], 'Talcahuano', 'Huachipato-CAP Acero', 68, 0, 0),
    F('coquimbo', 'Coquimbo Unido', 'COQ', 'CHI', ['#f5c400', '#111111'], 'Coquimbo', 'Francisco Sánchez Rumoroso', 68, 0, 0),
    F('palestino', 'Palestino', 'PST', 'CHI', ['#00843d', '#d50000'], 'Santiago', 'Municipal de La Cisterna', 68, 0, 0),
    F('ohiggins', "O'Higgins", 'OHI', 'CHI', ['#5bc2e7', '#ffffff'], 'Rancagua', 'El Teniente', 68, 0, 0),
    F('audax', 'Audax Italiano', 'AUD', 'CHI', ['#00843d', '#ffffff'], 'Santiago', 'Bicentenario de La Florida', 67, 0, 0),
    // Colômbia
    F('atletico-nacional', 'Atlético Nacional', 'ANA', 'COL', ['#00843d', '#ffffff'], 'Medellín', 'Atanasio Girardot', 72, 2, 0),
    F('millonarios', 'Millonarios', 'MIL', 'COL', ['#0b3d91', '#ffffff'], 'Bogotá', 'El Campín', 71, 0, 0),
    F('junior', 'Junior', 'JUN', 'COL', ['#d50000', '#ffffff'], 'Barranquilla', 'Metropolitano Roberto Meléndez', 71, 0, 0),
    F('america-cali', 'América de Cali', 'AME', 'COL', ['#d50000', '#ffffff'], 'Cali', 'Pascual Guerrero', 70, 0, 0),
    F('santa-fe', 'Independiente Santa Fe', 'ISF', 'COL', ['#d50000', '#ffffff'], 'Bogotá', 'El Campín', 69, 0, 0),
    F('medellin', 'Independiente Medellín', 'DIM', 'COL', ['#d50000', '#0b3d91'], 'Medellín', 'Atanasio Girardot', 69, 0, 0),
    F('tolima', 'Deportes Tolima', 'TOL', 'COL', ['#7a1f3d', '#f5c400'], 'Ibagué', 'Manuel Murillo Toro', 69, 0, 0),
    F('once-caldas', 'Once Caldas', 'ONC', 'COL', ['#ffffff', '#111111'], 'Manizales', 'Palogrande', 68, 1, 0),
    // Paraguai
    F('olimpia', 'Olimpia', 'OLI', 'PAR', ['#ffffff', '#111111'], 'Assunção', 'Defensores del Chaco', 0, 3, 0),
    F('cerro-porteno', 'Cerro Porteño', 'CCP', 'PAR', ['#0b2a6b', '#d50000'], 'Assunção', 'La Nueva Olla', 71, 0, 0),
    F('libertad', 'Libertad', 'LIB', 'PAR', ['#111111', '#ffffff'], 'Assunção', 'La Huerta', 70, 0, 0),
    F('guarani', 'Guaraní', 'GRN', 'PAR', ['#f5c400', '#111111'], 'Assunção', 'Rogelio Livieres', 68, 0, 0),
    F('nacional-py', 'Nacional', 'NAP', 'PAR', ['#ffffff', '#0b3d91'], 'Assunção', 'Arsenio Erico', 67, 0, 0),
    F('luqueno', 'Sportivo Luqueño', 'LUQ', 'PAR', ['#0b3d91', '#f5c400'], 'Luque', 'Feliciano Cáceres', 66, 0, 0),
    F('trinidense', 'Sportivo Trinidense', 'TRI', 'PAR', ['#ffffff', '#0b3d91'], 'Assunção', 'Martín Torres', 65, 0, 0),
    F('2-de-mayo', '2 de Mayo', 'DMA', 'PAR', ['#d50000', '#111111'], 'Pedro Juan Caballero', 'Río Parapití', 65, 0, 0),
    // Peru
    F('universitario', 'Universitario', 'UNI', 'PER', ['#f5e6c8', '#7a1f3d'], 'Lima', 'Monumental', 70, 0, 0),
    F('alianza-lima', 'Alianza Lima', 'ALI', 'PER', ['#0b2a6b', '#ffffff'], 'Lima', 'Alejandro Villanueva', 70, 0, 0),
    F('sporting-cristal', 'Sporting Cristal', 'SCR', 'PER', ['#5bc2e7', '#ffffff'], 'Lima', 'Alberto Gallardo', 69, 0, 0),
    F('melgar', 'Melgar', 'MEL', 'PER', ['#d50000', '#111111'], 'Arequipa', 'Monumental de la UNSA', 67, 0, 0),
    F('cienciano', 'Cienciano', 'CIE', 'PER', ['#d50000', '#ffffff'], 'Cusco', 'Inca Garcilaso de la Vega', 66, 0, 1),
    F('cusco', 'Cusco FC', 'CUS', 'PER', ['#f5c400', '#111111'], 'Cusco', 'Inca Garcilaso de la Vega', 65, 0, 0),
    F('garcilaso', 'Deportivo Garcilaso', 'GAR', 'PER', ['#5bc2e7', '#ffffff'], 'Cusco', 'Inca Garcilaso de la Vega', 65, 0, 0),
    F('sport-huancayo', 'Sport Huancayo', 'SHU', 'PER', ['#d50000', '#ffffff'], 'Huancayo', 'Huancayo', 64, 0, 0),
    // Equador
    F('ldu-quito', 'LDU Quito', 'LDU', 'ECU', ['#ffffff', '#0b2a6b'], 'Quito', 'Rodrigo Paz Delgado', 0, 1, 1),
    F('independiente-del-valle', 'Independiente del Valle', 'IDV', 'ECU', ['#0b2a6b', '#111111'], 'Sangolquí', 'Banco Guayaquil', 0, 0, 2),
    F('barcelona-sc', 'Barcelona SC', 'BSC', 'ECU', ['#f5c400', '#111111'], 'Guayaquil', 'Monumental Banco Pichincha', 70, 0, 0),
    F('emelec', 'Emelec', 'EME', 'ECU', ['#0b3d91', '#ffffff'], 'Guayaquil', 'George Capwell', 68, 0, 0),
    F('aucas', 'Aucas', 'AUC', 'ECU', ['#f5c400', '#d50000'], 'Quito', 'Gonzalo Pozo Ripalda', 66, 0, 0),
    F('u-catolica-ec', 'Universidad Católica', 'UCE', 'ECU', ['#0b3d91', '#ffffff'], 'Quito', 'Olímpico Atahualpa', 66, 0, 0),
    F('cuenca', 'Deportivo Cuenca', 'CUE', 'ECU', ['#d50000', '#111111'], 'Cuenca', 'Alejandro Serrano Aguilar', 65, 0, 0),
    F('orense', 'Orense', 'ORE', 'ECU', ['#00843d', '#ffffff'], 'Machala', '9 de Mayo', 65, 0, 0),
    // Bolívia
    F('bolivar', 'Bolívar', 'BOL', 'BOL', ['#5bc2e7', '#ffffff'], 'La Paz', 'Hernando Siles', 68, 0, 0),
    F('the-strongest', 'The Strongest', 'STR', 'BOL', ['#f5c400', '#111111'], 'La Paz', 'Hernando Siles', 67, 0, 0),
    F('always-ready', 'Always Ready', 'ARE', 'BOL', ['#ffffff', '#d50000'], 'El Alto', 'Municipal de El Alto', 66, 0, 0),
    F('blooming', 'Blooming', 'BLO', 'BOL', ['#5bc2e7', '#0b2a6b'], 'Santa Cruz de la Sierra', 'Ramón Tahuichi Aguilera', 65, 0, 0),
    F('oriente', 'Oriente Petrolero', 'ORI', 'BOL', ['#00843d', '#ffffff'], 'Santa Cruz de la Sierra', 'Ramón Tahuichi Aguilera', 64, 0, 0),
    F('wilstermann', 'Jorge Wilstermann', 'WIL', 'BOL', ['#d50000', '#0b3d91'], 'Cochabamba', 'Félix Capriles', 64, 0, 0),
    F('nacional-potosi', 'Nacional Potosí', 'NPO', 'BOL', ['#d50000', '#ffffff'], 'Potosí', 'Víctor Agustín Ugarte', 63, 0, 0),
    F('ind-petrolero', 'Independiente Petrolero', 'IPE', 'BOL', ['#d50000', '#ffffff'], 'Sucre', 'Olímpico Patria', 63, 0, 0),
    // Venezuela
    F('caracas', 'Caracas FC', 'CAR', 'VEN', ['#d50000', '#ffffff'], 'Caracas', 'Olímpico de la UCV', 65, 0, 0),
    F('tachira', 'Deportivo Táchira', 'TAC', 'VEN', ['#f5c400', '#111111'], 'San Cristóbal', 'Pueblo Nuevo', 65, 0, 0),
    F('monagas', 'Monagas', 'MON', 'VEN', ['#0b3d91', '#ffffff'], 'Maturín', 'Monumental de Maturín', 64, 0, 0),
    F('carabobo', 'Carabobo', 'CAB', 'VEN', ['#7a1f3d', '#ffffff'], 'Valencia', 'Misael Delgado', 64, 0, 0),
    F('puerto-cabello', 'Academia Puerto Cabello', 'APC', 'VEN', ['#0b3d91', '#f5c400'], 'Puerto Cabello', 'La Bombonerita', 63, 0, 0),
    F('metropolitanos', 'Metropolitanos', 'MET', 'VEN', ['#5b2c83', '#ffffff'], 'Caracas', 'Olímpico de la UCV', 63, 0, 0),
    F('ucv', 'Universidad Central', 'UCV', 'VEN', ['#5bc2e7', '#ffffff'], 'Caracas', 'Olímpico de la UCV', 62, 0, 0),
    F('zamora', 'Zamora', 'ZAM', 'VEN', ['#111111', '#ffffff'], 'Barinas', 'Agustín Tovar', 62, 0, 0)
  ];

  // ---------- Clubes das Séries B, C e D (só aparecem na Copa do Brasil) ----------
  // As fases 1 a 4 da Copa do Brasil não são jogadas: 12 destes clubes "sobrevivem" e enfrentam a Série A na 5ª fase.
  function L(id, name, short, state, division, colors, city, stadium, strength, cdb) {
    return { id: id, name: name, fullName: name, short: short, state: state, division: division, colors: colors, city: city, stadium: stadium,
      strength: strength, lower: true, rivals: [], trophies: { liga: 0, copa: cdb || 0, continental: 0, sula: 0, mundial: 0, estadual: 0 } };
  }
  const LOWER = [
    L('fortaleza', 'Fortaleza', 'FOR', 'CE', 'Série B', ['#0b3d91', '#d50000'], 'Fortaleza', 'Castelão', 71),
    L('sport', 'Sport', 'SPT', 'PE', 'Série B', ['#d50000', '#111111'], 'Recife', 'Ilha do Retiro', 70, 1),
    L('ceara', 'Ceará', 'CEA', 'CE', 'Série B', ['#111111', '#ffffff'], 'Fortaleza', 'Castelão', 70),
    L('juventude', 'Juventude', 'JUV', 'RS', 'Série B', ['#00843d', '#ffffff'], 'Caxias do Sul', 'Alfredo Jaconi', 69, 1),
    L('cuiaba', 'Cuiabá', 'CUI', 'MT', 'Série B', ['#00843d', '#f5c400'], 'Cuiabá', 'Arena Pantanal', 68),
    L('atletico-go', 'Atlético-GO', 'ACG', 'GO', 'Série B', ['#d50000', '#111111'], 'Goiânia', 'Antônio Accioly', 68),
    L('goias', 'Goiás', 'GOI', 'GO', 'Série B', ['#00843d', '#ffffff'], 'Goiânia', 'Hailé Pinheiro', 68),
    L('america-mg', 'América-MG', 'AMG', 'MG', 'Série B', ['#00843d', '#111111'], 'Belo Horizonte', 'Independência', 68),
    L('criciuma', 'Criciúma', 'CRI', 'SC', 'Série B', ['#f5c400', '#111111'], 'Criciúma', 'Heriberto Hülse', 67, 1),
    L('novorizontino', 'Novorizontino', 'NOV', 'SP', 'Série B', ['#f5c400', '#111111'], 'Novo Horizonte', 'Jorge Ismael de Biasi', 67),
    L('avai', 'Avaí', 'AVA', 'SC', 'Série B', ['#0b3d91', '#ffffff'], 'Florianópolis', 'Ressacada', 66),
    L('vila-nova', 'Vila Nova', 'VIL', 'GO', 'Série B', ['#d50000', '#ffffff'], 'Goiânia', 'Onésio Brasileiro Alvarenga', 66),
    L('crb', 'CRB', 'CRB', 'AL', 'Série B', ['#d50000', '#ffffff'], 'Maceió', 'Rei Pelé', 66),
    L('operario', 'Operário-PR', 'OPE', 'PR', 'Série B', ['#111111', '#ffffff'], 'Ponta Grossa', 'Germano Krüger', 65),
    L('athletic', 'Athletic', 'ATH', 'MG', 'Série B', ['#111111', '#d50000'], 'São João del-Rei', 'Joaquim Portugal', 64),
    L('ponte-preta', 'Ponte Preta', 'PON', 'SP', 'Série B', ['#111111', '#ffffff'], 'Campinas', 'Moisés Lucarelli', 65),
    L('paysandu', 'Paysandu', 'PAY', 'PA', 'Série B', ['#5bc2e7', '#ffffff'], 'Belém', 'Curuzu', 65),
    L('amazonas', 'Amazonas', 'AMZ', 'AM', 'Série B', ['#f5c400', '#111111'], 'Manaus', 'Arena da Amazônia', 64),
    L('botafogo-sp', 'Botafogo-SP', 'BSP', 'SP', 'Série B', ['#d50000', '#ffffff'], 'Ribeirão Preto', 'Santa Cruz', 64),
    L('ferroviaria', 'Ferroviária', 'FER', 'SP', 'Série C', ['#7a1f3d', '#ffffff'], 'Araraquara', 'Fonte Luminosa', 63),
    L('guarani-sp', 'Guarani', 'GUA', 'SP', 'Série C', ['#00843d', '#ffffff'], 'Campinas', 'Brinco de Ouro', 63),
    L('nautico', 'Náutico', 'NAU', 'PE', 'Série C', ['#d50000', '#ffffff'], 'Recife', 'Aflitos', 63),
    L('santa-cruz', 'Santa Cruz', 'STC', 'PE', 'Série C', ['#d50000', '#111111'], 'Recife', 'Arruda', 62),
    L('figueirense', 'Figueirense', 'FIG', 'SC', 'Série C', ['#111111', '#ffffff'], 'Florianópolis', 'Orlando Scarpelli', 62),
    L('londrina', 'Londrina', 'LON', 'PR', 'Série C', ['#5bc2e7', '#ffffff'], 'Londrina', 'Estádio do Café', 62),
    L('ituano', 'Ituano', 'ITU', 'SP', 'Série C', ['#d50000', '#111111'], 'Itu', 'Novelli Júnior', 62),
    L('volta-redonda', 'Volta Redonda', 'VRE', 'RJ', 'Série C', ['#f5c400', '#111111'], 'Volta Redonda', 'Raulino de Oliveira', 62),
    L('abc', 'ABC', 'ABC', 'RN', 'Série C', ['#111111', '#ffffff'], 'Natal', 'Frasqueirão', 62),
    L('csa', 'CSA', 'CSA', 'AL', 'Série C', ['#0b3d91', '#ffffff'], 'Maceió', 'Rei Pelé', 61),
    L('brusque', 'Brusque', 'BRU', 'SC', 'Série C', ['#d50000', '#f5c400'], 'Brusque', 'Augusto Bauer', 61),
    L('confianca', 'Confiança', 'CON', 'SE', 'Série C', ['#0b3d91', '#ffffff'], 'Aracaju', 'Batistão', 61),
    L('portuguesa', 'Portuguesa', 'POR', 'SP', 'Série D', ['#d50000', '#00843d'], 'São Paulo', 'Canindé', 61),
    // Só estaduais (e eventualmente as fases iniciais da Copa do Brasil)
    L('bangu', 'Bangu', 'BAN', 'RJ', 'Série D', ['#d50000', '#ffffff'], 'Rio de Janeiro', 'Moça Bonita', 58),
    L('madureira', 'Madureira', 'MAD', 'RJ', 'Série D', ['#f5c400', '#0b3d91'], 'Rio de Janeiro', 'Conselheiro Galvão', 58),
    L('nova-iguacu', 'Nova Iguaçu', 'NIG', 'RJ', 'Série D', ['#f08c3a', '#111111'], 'Nova Iguaçu', 'Laranjão', 59),
    L('tombense', 'Tombense', 'TOM', 'MG', 'Série C', ['#d50000', '#ffffff'], 'Tombos', 'Almeidão', 61),
    L('pouso-alegre', 'Pouso Alegre', 'PAL', 'MG', 'Série D', ['#d50000', '#111111'], 'Pouso Alegre', 'Manduzão', 57),
    L('uberlandia', 'Uberlândia', 'UBE', 'MG', 'Série D', ['#00843d', '#ffffff'], 'Uberlândia', 'Parque do Sabiá', 57),
    L('urt', 'URT', 'URT', 'MG', 'Série D', ['#0b3d91', '#ffffff'], 'Patos de Minas', 'Zama Maciel', 56),
    L('caxias', 'Caxias', 'CAX', 'RS', 'Série C', ['#7a1f3d', '#ffffff'], 'Caxias do Sul', 'Centenário', 60),
    L('ypiranga-rs', 'Ypiranga', 'YPI', 'RS', 'Série C', ['#00843d', '#f5c400'], 'Erechim', 'Colosso da Lagoa', 59),
    L('sao-jose-rs', 'São José', 'SJO', 'RS', 'Série C', ['#0b3d91', '#ffffff'], 'Porto Alegre', 'Passo D\'Areia', 58),
    L('brasil-pelotas', 'Brasil de Pelotas', 'BRP', 'RS', 'Série D', ['#d50000', '#111111'], 'Pelotas', 'Bento Freitas', 57),
    L('novo-hamburgo', 'Novo Hamburgo', 'NHA', 'RS', 'Série D', ['#0b3d91', '#ffffff'], 'Novo Hamburgo', 'Estádio do Vale', 56),
    L('maringa', 'Maringá', 'MAR', 'PR', 'Série C', ['#111111', '#ffffff'], 'Maringá', 'Willie Davids', 59),
    L('cianorte', 'Cianorte', 'CIA', 'PR', 'Série D', ['#0b3d91', '#ffffff'], 'Cianorte', 'Albino Turbay', 56),
    L('cascavel', 'Cascavel', 'CAS', 'PR', 'Série D', ['#f5c400', '#111111'], 'Cascavel', 'Olímpico Regional', 56),
    L('azuriz', 'Azuriz', 'AZU', 'PR', 'Série D', ['#0b3d91', '#f5c400'], 'Pato Branco', 'Os Pioneiros', 56),
    L('jacuipense', 'Jacuipense', 'JAC', 'BA', 'Série D', ['#d50000', '#00843d'], 'Riachão do Jacuípe', 'Eliel Martins', 56),
    L('atletico-ba', 'Atlético de Alagoinhas', 'ATB', 'BA', 'Série D', ['#d50000', '#ffffff'], 'Alagoinhas', 'Carneirão', 56),
    L('juazeirense', 'Juazeirense', 'JUA', 'BA', 'Série D', ['#0b3d91', '#ffffff'], 'Juazeiro', 'Adauto Moraes', 55),
    L('barcelona-ba', 'Barcelona de Ilhéus', 'BIL', 'BA', 'Série D', ['#0b3d91', '#d50000'], 'Ilhéus', 'Mário Pessoa', 55),
    L('bahia-de-feira', 'Bahia de Feira', 'BFE', 'BA', 'Série D', ['#0b3d91', '#d50000'], 'Feira de Santana', 'Joia da Princesa', 55),
    L('jequie', 'Jequié', 'JEQ', 'BA', 'Série D', ['#0b3d91', '#ffffff'], 'Jequié', 'Waldomiro Borges', 54),
    L('joinville', 'Joinville', 'JEC', 'SC', 'Série D', ['#d50000', '#111111'], 'Joinville', 'Arena Joinville', 58),
    L('barra-sc', 'Barra', 'BAR', 'SC', 'Série D', ['#0b3d91', '#ffffff'], 'Balneário Camboriú', 'Arena Barra', 56),
    L('marcilio-dias', 'Marcílio Dias', 'MDI', 'SC', 'Série D', ['#d50000', '#0b3d91'], 'Itajaí', 'Gigantão das Avenidas', 55),
    L('tuna-luso', 'Tuna Luso', 'TUN', 'PA', 'Série D', ['#d50000', '#00843d'], 'Belém', 'Francisco Vasques', 55),
    L('aguia-maraba', 'Águia de Marabá', 'AGU', 'PA', 'Série D', ['#0b3d91', '#ffffff'], 'Marabá', 'Zinho Oliveira', 56),
    L('cameta', 'Cametá', 'CAM', 'PA', 'Série D', ['#d50000', '#111111'], 'Cametá', 'Parque do Bacurau', 54),
    L('castanhal', 'Castanhal', 'CTL', 'PA', 'Série D', ['#d50000', '#111111'], 'Castanhal', 'Modelão', 54),
    L('bragantino-pa', 'Bragantino-PA', 'BPA', 'PA', 'Série D', ['#111111', '#ffffff'], 'Bragança', 'Diogão', 53),
    L('sao-raimundo-pa', 'São Raimundo', 'SRA', 'PA', 'Série D', ['#111111', '#ffffff'], 'Santarém', 'Colosso do Tapajós', 53)
  ];

  // Copa do Brasil: títulos reais dos clubes da Série A até 2025.
  const BR_CDB = { cruzeiro: 6, gremio: 5, flamengo: 5, palmeiras: 4, corinthians: 4, 'atletico-mg': 2, 'athletico-pr': 1, internacional: 1,
    fluminense: 1, santos: 1, 'sao-paulo': 1, vasco: 1 };

  // Títulos continentais reais dos clubes brasileiros (Libertadores, Sul-Americana) até 2025.
  const BR_TITLES = {
    flamengo: [4, 0], palmeiras: [3, 0], santos: [3, 0], 'sao-paulo': [3, 1], gremio: [3, 0], cruzeiro: [2, 0],
    internacional: [2, 1], vasco: [1, 0], 'atletico-mg': [1, 0], corinthians: [1, 0], fluminense: [1, 0], botafogo: [1, 0],
    'athletico-pr': [0, 2], chapecoense: [0, 1]
  };

  // ---------- Nomes para elencos gerados ----------
  const FIRST = ['Matías', 'Nicolás', 'Agustín', 'Facundo', 'Lautaro', 'Tomás', 'Santiago', 'Joaquín', 'Franco', 'Gonzalo', 'Ignacio',
    'Rodrigo', 'Sebastián', 'Diego', 'Martín', 'Federico', 'Lucas', 'Juan', 'José', 'Carlos', 'Luis', 'Andrés', 'Cristian', 'Ángel',
    'Emiliano', 'Bruno', 'Mateo', 'Bautista', 'Valentín', 'Thiago', 'Alexis', 'Fernando', 'Pablo', 'Jorge', 'Iván', 'Maximiliano',
    'Leandro', 'Gastón', 'Rubén', 'Esteban', 'Mauricio', 'Héctor', 'Javier', 'Óscar', 'Ramón', 'Hugo', 'Kevin', 'Brayan'];
  const LAST = ['González', 'Rodríguez', 'Fernández', 'López', 'Martínez', 'Gómez', 'Pérez', 'Sánchez', 'Romero', 'Díaz', 'Torres',
    'Álvarez', 'Ruiz', 'Ramírez', 'Flores', 'Acosta', 'Benítez', 'Medina', 'Herrera', 'Suárez', 'Aguirre', 'Giménez', 'Molina',
    'Castro', 'Ortiz', 'Núñez', 'Rojas', 'Vargas', 'Castillo', 'Ledesma', 'Sosa', 'Vera', 'Ríos', 'Paredes', 'Mendoza', 'Delgado',
    'Guzmán', 'Salazar', 'Espinoza', 'Rivas', 'Peña', 'Bustos', 'Ojeda', 'Correa', 'Montero', 'Fuentes', 'Muñoz', 'Cabrera'];
  const LOCAL = {
    ARG: { first: ['Enzo', 'Lisandro', 'Nahuel', 'Exequiel', 'Gerónimo'], last: ['Rossi', 'Bianchi', 'Lombardi', 'Ferrari', 'Coronel'] },
    URU: { first: ['Washington', 'Brian', 'Nahitan', 'Guzmán'], last: ['Olivera', 'Pereira', 'De los Santos', 'Laxalt', 'Viña'] },
    CHI: { first: ['Arturo', 'Alexis', 'Marcelo', 'Eduardo'], last: ['Aravena', 'Vidal', 'Valdivia', 'Contreras', 'Isla'] },
    COL: { first: ['Jhon', 'Yerson', 'Duván', 'Wilmar', 'Jéfferson'], last: ['Mosquera', 'Cuesta', 'Palacios', 'Valencia', 'Arboleda'] },
    PAR: { first: ['Derlis', 'Óscar', 'Ramón', 'Blas'], last: ['Cáceres', 'Villalba', 'Bobadilla', 'Riveros', 'Alderete'] },
    PER: { first: ['Renato', 'Yoshimar', 'Christofer', 'Piero'], last: ['Farfán', 'Cueva', 'Yotún', 'Quispe', 'Guerrero'] },
    ECU: { first: ['Byron', 'Jeremy', 'Kendry', 'Moisés', 'Anderson'], last: ['Caicedo', 'Quiñónez', 'Cuero', 'Plata', 'Hurtado'] },
    BOL: { first: ['Marcelo', 'Henry', 'Ramiro', 'Diego'], last: ['Mamani', 'Justiniano', 'Arce', 'Vaca', 'Saucedo'] },
    VEN: { first: ['Yeferson', 'Darwin', 'Wuilker', 'Yangel'], last: ['Soteldo', 'Rondón', 'Machís', 'Herrera', 'Savarino'] }
  };

  // Elenco gerado dos estrangeiros: 20 atletas.
  const SQUAD_TEMPLATE = [['GOL', 2], ['LD', 2], ['LE', 2], ['ZAG', 4], ['VOL', 2], ['MEI', 3], ['PE', 1], ['PD', 1], ['ATA', 3]];

  // ---------- Competições ----------
  const COMPS = {
    lib: {
      id: 'lib', name: 'CONMEBOL Libertadores', short: 'Libertadores', tag: 'LIB', color: '#d4af37',
      // Premiação escalada ao orçamento do jogo (não são os valores reais).
      prize: { pre: 0.2e6, groups: 1e6, groupWin: 0.15e6, r16: 0.5e6, qf: 0.75e6, sf: 1e6, runnerUp: 1.75e6, champion: 4e6 }
    },
    sul: {
      id: 'sul', name: 'CONMEBOL Sul-Americana', short: 'Sul-Americana', tag: 'SUL', color: '#4aa3df',
      prize: { groups: 0.4e6, groupWin: 0.075e6, po: 0.15e6, r16: 0.25e6, qf: 0.35e6, sf: 0.5e6, runnerUp: 0.8e6, champion: 2e6 }
    },
    est: {
      id: 'est', name: 'Campeonato Estadual', short: 'Estadual', tag: 'EST', color: '#b07cff', news: 'ESTADUAL',
      prize: { sf: 0.1e6, runnerUp: 0.2e6, champion: 0.5e6 }
    },
    sup: {
      id: 'sup', name: 'Supercopa do Brasil', short: 'Supercopa', tag: 'SUP', color: '#e6c34a', news: 'SUPERCOPA',
      prize: { runnerUp: 0.25e6, champion: 0.75e6 }
    },
    int: {
      id: 'int', name: 'Copa Intercontinental da FIFA', short: 'Intercontinental', tag: 'INT', color: '#2fc6b4', news: 'INTERCONTINENTAL',
      prize: { derby: 0.5e6, chal: 0.75e6, runnerUp: 1.5e6, champion: 3e6 }
    },
    mun: {
      id: 'mun', name: 'Copa do Mundo de Clubes da FIFA', short: 'Mundial de Clubes', tag: 'MUN', color: '#5e8bff', news: 'MUNDIAL',
      prize: { groups: 2e6, groupWin: 0.25e6, r16: 0.75e6, qf: 1.25e6, sf: 1.75e6, runnerUp: 3e6, champion: 6e6 }
    },
    cdb: {
      id: 'cdb', name: 'Copa do Brasil', short: 'Copa do Brasil', tag: 'CDB', color: '#f08c3a', news: 'COPA DO BRASIL',
      prize: { f5: 0.25e6, r16: 0.4e6, qf: 0.6e6, sf: 1e6, runnerUp: 1.5e6, champion: 3e6 }
    }
  };

  const STAGE_NAMES = {
    p1: '1ª fase preliminar', p2: '2ª fase preliminar', p3: '3ª fase preliminar', groups: 'Fase de grupos', po: 'Playoffs', f5: '5ª fase',
    r16: 'Oitavas de final', qf: 'Quartas de final', sf: 'Semifinal', final: 'Final',
    league: 'Fase de classificação', r1: '1ª fase', aap: 'Copa África-Ásia-Pacífico', derby: 'Dérbi das Américas', chal: 'Copa Challenger'
  };

  // Estádios neutros para a final única (um por ano, em rodízio).
  const NEUTRAL_VENUES = [
    ['Monumental', 'Lima'], ['Centenario', 'Montevidéu'], ['Defensores del Chaco', 'Assunção'], ['Mario Alberto Kempes', 'Córdoba'],
    ['Metropolitano Roberto Meléndez', 'Barranquilla'], ['Nacional de Chile', 'Santiago'], ['Olímpico Atahualpa', 'Quito'], ['Monumental', 'Buenos Aires']
  ];

  // Final única da Copa do Brasil (estádio definido antes; em rodízio).
  const CDB_VENUES = [['Mané Garrincha', 'Brasília'], ['Arena Pernambuco', 'Recife'], ['Arena da Amazônia', 'Manaus'], ['Arena Pantanal', 'Cuiabá'], ['Castelão', 'Fortaleza']];

  // ---------- Datas (meio de semana; finais no sábado, com pausa no Brasileirão) ----------
  function U() { return AT.util; }
  function wedOnOrAfter(y, m, d) { let iso = U().makeIso(y, m, d); while (U().weekday(iso) !== 3) iso = U().addDays(iso, 1); return iso; }
  function satOnOrAfter(y, m, d) { let iso = U().makeIso(y, m, d); while (U().weekday(iso) !== 6) iso = U().addDays(iso, 1); return iso; }
  function wk(iso, n) { return U().addDays(iso, 7 * n); }
  function tueOnOrAfter(y, m, d) { let iso = U().makeIso(y, m, d); while (U().weekday(iso) !== 2) iso = U().addDays(iso, 1); return iso; }
  function dates(year) {
    const g = wedOnOrAfter(year, 4, 7);
    const sulFinal = satOnOrAfter(year, 11, 15);
    return {
      // pré-Libertadores às terças (as quartas de jan–mar são dos estaduais)
      p1: [tueOnOrAfter(year, 2, 2), wk(tueOnOrAfter(year, 2, 2), 1)],
      p2: [tueOnOrAfter(year, 2, 16), wk(tueOnOrAfter(year, 2, 16), 1)],
      p3: [tueOnOrAfter(year, 3, 2), wk(tueOnOrAfter(year, 3, 2), 1)],
      groups: [g, wk(g, 1), wk(g, 2), wk(g, 3), wk(g, 5), wk(g, 6)],
      po: [wedOnOrAfter(year, 7, 14), wk(wedOnOrAfter(year, 7, 14), 1)],
      r16: [wedOnOrAfter(year, 8, 11), wk(wedOnOrAfter(year, 8, 11), 1)],
      qf: [wedOnOrAfter(year, 9, 15), wk(wedOnOrAfter(year, 9, 15), 1)],
      sf: [wedOnOrAfter(year, 10, 20), wk(wedOnOrAfter(year, 10, 20), 1)],
      finalSul: sulFinal, finalLib: U().addDays(sulFinal, 7),
      drawPre: U().makeIso(year, 1, 2), drawGroups: U().makeIso(year, 3, 18), drawKo: U().makeIso(year, 6, 1),
      cdb: cdbDates(year, g),
      est: estDates(year), sup: supDate(year), int: intDates(year), mun: isMundialYear(year) ? munDates(year) : null
    };
  }
  // Estaduais: 7 rodadas (turno único), semifinal em jogo único e final em ida e volta, sempre às quartas de jan a mar.
  function estDates(year) {
    const w = wedOnOrAfter(year, 1, 4);
    return { league: [0, 1, 2, 3, 4, 5, 6].map(function (i) { return wk(w, i); }), sf: wk(w, 7), final: [wk(w, 8), wk(w, 9)] };
  }
  // Supercopa: domingo antes da 1ª rodada do Brasileirão.
  function supDate(year) { return U().addDays(satOnOrAfter(year, 1, 20), -6); }
  // Intercontinental (dezembro, depois do Brasileirão): 1ª fase e Copa África-Ásia-Pacífico antes; o campeão da Libertadores
  // estreia no Dérbi das Américas, depois Challenger e final contra o campeão europeu.
  function intDates(year) {
    const last = lastLeagueSaturday(year);
    return { r1: U().addDays(last, -18), aap: U().addDays(last, -11), derby: U().addDays(last, 4), chal: U().addDays(last, 7), final: U().addDays(last, 11) };
  }
  // Mundial de 32 clubes a cada 4 anos (2029, 2033...), de meados de junho a meados de julho.
  function isMundialYear(year) { return year >= 2029 && (year - 2025) % 4 === 0; }
  function munDates(year) {
    const g = U().addDays(satOnOrAfter(year, 6, 5), 3); // terça
    return { draw: U().makeIso(year, 3, 25), groups: [g, U().addDays(g, 4), U().addDays(g, 8)], r16: U().addDays(g, 13), qf: U().addDays(g, 18),
      sf: U().addDays(g, 22), final: U().addDays(g, 27) };
  }
  function lastLeagueSaturday(year) {
    const r = AT.season ? AT.season.roundDates(year, 38) : null;
    return r ? r[r.length - 1] : satOnOrAfter(year, 12, 10);
  }
  // Copa do Brasil nas quartas-feiras livres das copas continentais (nunca dois jogos do mesmo clube no mesmo dia).
  function cdbDates(year, g) {
    const po2 = wk(wedOnOrAfter(year, 7, 14), 1), r162 = wk(wedOnOrAfter(year, 8, 11), 1), qf2 = wk(wedOnOrAfter(year, 9, 15), 1);
    return {
      draw: g,
      f5: [wk(g, 4), wk(g, 7)],
      r16: [wk(po2, 1), wk(po2, 2)],
      qf: [wk(r162, 1), wk(r162, 2)],
      sf: [wk(qf2, 1), wk(qf2, 2)],
      final: U().addDays(satOnOrAfter(year, 11, 15), 14)
    };
  }
  // Sábados sem rodada do Brasileirão (finais das copas).
  function leaguePauses(year) {
    const g = wedOnOrAfter(year, 4, 7), sulFinal = satOnOrAfter(year, 11, 15);
    const out = [sulFinal, U().addDays(sulFinal, 7), U().addDays(sulFinal, 14)];
    if (isMundialYear(year)) { // um mês sem Brasileirão durante o Mundial
      const m = munDates(year);
      for (let d = satOnOrAfter(year, 6, 5); d <= U().addDays(m.final, 3); d = U().addDays(d, 7)) out.push(d);
    }
    void g;
    return out;
  }

  AT.continental = { LOWER, BR_CDB, CDB_VENUES, COUNTRIES, COUNTRY_ORDER, FOREIGN_BOOST, BRAZIL, CLUBS, BR_TITLES, FIRST, LAST, LOCAL, SQUAD_TEMPLATE, COMPS, STAGE_NAMES,
    NEUTRAL_VENUES, dates, leaguePauses, isMundialYear };
})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));
