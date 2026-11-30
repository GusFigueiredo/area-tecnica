"""Converte os elencos salvos (FotMob) em js/core/realdata.js.
Overall estimado a partir de valor de mercado + idade (+ ajuste de goleiro)."""
import sys, os, re, math, json

src, out = sys.argv[1], sys.argv[2]

POS = {'GK': 'GOL', 'RB': 'LD', 'RWB': 'LD', 'LB': 'LE', 'LWB': 'LE', 'CB': 'ZAG', 'DM': 'VOL',
       'CM': 'MEI', 'AM': 'MEI', 'CAM': 'MEI', 'LM': 'PE', 'LW': 'PE', 'RM': 'PD', 'RW': 'PD', 'ST': 'ATA',
       'DEFENDER': 'ZAG', 'DF': 'ZAG', 'MIDFIELDER': 'MEI', 'MF': 'MEI', 'ATTACKER': 'ATA', 'FW': 'ATA'}

# Nacionalidades conferidas manualmente (o resto fica como Brasil).
NAT = {
  'ARG': ['Cristian Medina', 'Álvaro Montoro', 'Agustín Rossi', 'Agustín Giay', 'Alexander Barboza', 'José López',
          'Fabrizio Angileri', 'Rodrigo Garro', 'Juan Freytes', 'Germán Cano', 'Rodrigo Castillo', 'Luciano Acosta',
          'Tomás Pérez', 'Tomás Cuello', 'Lucas Villalba@cruzeiro', 'Gabriel Rojas', 'Lucas Romero', 'Enzo Díaz',
          'Jonathan Calleri', 'Braian Aguirre', 'Gabriel Mercado', 'Alexandro Bernabéi', 'Rodrigo Villagra',
          'Cristian Pavón', 'Walter Kannemann', 'Juan Nardoni', 'Santiago Sosa', 'Alan Lescano', 'Facundo Colidio',
          'Claudio Spinelli', 'Gonzalo Escobar', 'Benjamín Rollheiser', 'Álvaro Barreal', 'Guido Herrera',
          'Román Gómez', 'Mateo Sanabria', 'Alejo Véliz', 'Gastón Benavídez', 'Juan Portilla', 'Bruno Zapelli',
          'Fabricio Bustos', 'Leonel Picco', 'Emanuel Brítez', 'Tomás Pochettino', 'Emmanuel Martínez', 'Diego Tarzia'],
  'URU': ['Mateo Ponte', 'Lucas Monzón', 'Guillermo Varela', 'Nicolás de la Cruz', 'Giorgian De Arrascaeta',
          'Joaquín Piquerez', 'Emiliano Martínez', 'Pedro Milans', 'Agustín Canobbio', 'Thiago Borbas', 'Matías Viña',
          'Luciano Rodríguez', 'Sergio Rochet', 'Alan Saldivia', 'Christian Oliva', 'Nicolás Acevedo', 'Michel Araújo',
          'Cristian Olivera', "Agustín Sant'Anna", 'Guzmán Rodríguez', 'Ignacio Sosa', 'Nicolás Fonseca',
          'Brian Ocampo', 'Joaquín Lavega', 'Ignacio Laquintana'],
  'COL': ['Jhoan Hernández', 'Jordan Barrera', 'Jorge Carrascal', 'Jhon Arias', 'Kevin Serna', 'Stiven Jimenez',
          'Kevin Castaño', 'Mateo Cassierra', 'Luis Sinisterra', 'Néiser Villarreal', 'Johan Carbonero',
          'José Enamorado', 'Carlos Cuesta', 'Johan Rojas', 'Marino Hinestroza', 'Andrés Gómez', 'Carlos Terán',
          'Stiven Mendoza', 'Kerwin Vargas', 'Kevin Viveros', 'Henry Mosquera', 'Dylan Borrero', 'Sebastián Gómez'],
  'ECU': ['Cristhian Loor', 'Anthony Valencia', 'Gonzalo Plata', 'Ángelo Preciado', 'Alan Franco', 'Alan Minda',
          'Keny Arroyo', 'Robert Arboleda', 'Félix Torres', 'José Hurtado'],
  'PAR': ['Gustavo Gómez', 'Ramón Sosa', 'Carlos Coronel', 'Damián Bobadilla', 'Antonio Sanabria',
          'Fabián Balbuena', 'Mathías Villasanti', 'Gustavo Caballero', 'Isidro Pitta', 'Antonio Galeano'],
  'VEN': ['Nahuel Ferraresi', 'Jefferson Savarino', 'Yeferson Soteldo'],
  'CHI': ['Erick Pulgar', 'Guillermo Maripán'],
  'PER': ['André Carrillo', 'Erick Noriega'],
  'BOL': ['Marcelo Tórrez'],
  'POR': ['Cédric Soares', 'Domingos Duarte', 'Nuno Moreira'],
  'ESP': ['Saúl'],
  'MAR': ['Hakim Ziyech', 'Zakaria Labyad'],
  'ENG': ['Jesse Lingard'], 'NED': ['Memphis Depay'], 'SWE': ['Niclas Eliasson'], 'DEN': ['Martin Braithwaite'],
  'CRO': ['Filip Krovinović'], 'CPV': ['Jovane Cabral'], 'COD': ['Yannick Bolasie'],
}
FLAG = {'BRA': '🇧🇷', 'ARG': '🇦🇷', 'URU': '🇺🇾', 'COL': '🇨🇴', 'ECU': '🇪🇨', 'PAR': '🇵🇾', 'VEN': '🇻🇪', 'CHI': '🇨🇱',
        'PER': '🇵🇪', 'BOL': '🇧🇴', 'POR': '🇵🇹', 'ESP': '🇪🇸', 'MAR': '🇲🇦', 'ENG': '🏴', 'NED': '🇳🇱',
        'SWE': '🇸🇪', 'DEN': '🇩🇰', 'CRO': '🇭🇷', 'CPV': '🇨🇻', 'COD': '🇨🇩'}
nat_of = {}
for code, names in NAT.items():
    for n in names:
        nat_of[n] = code


def parse_value(s):
    s = s.strip().replace('€', '').replace(' ', '').lower()
    if not s or s in ('-', 'n/a', 'notlisted', '—'):
        return None
    m = re.match(r'([\d.,]+)(m|k)?', s)
    num = float(m.group(1).replace(',', '.'))
    return num * (1e6 if m.group(2) == 'm' else 1e3 if m.group(2) == 'k' else 1)


def age_factor(age):  # quanto o valor de mercado "infla" (jovem) ou "desinfla" (veterano)
    if age <= 19: return 3.0
    if age <= 21: return 2.2
    if age <= 23: return 1.5
    if age <= 28: return 1.0
    if age <= 30: return 1 / 1.3
    if age <= 32: return 1 / 1.8
    if age <= 34: return 1 / 2.5
    return 1 / 3.2


def est_ovr(value, age, pos):
    if value is None:
        return 60 if age <= 21 else 64
    adj = value / age_factor(age)
    if pos == 'GOL':
        adj *= 1.6
    o = 64 + 3.3 * math.log2(max(adj, 0.05e6) / 0.5e6)
    return int(round(max(52, min(86, o))))


def short_name(name):
    parts = name.split()
    if len(parts) == 1:
        return name
    if len(parts) == 2 and parts[0] in ('Júnior', 'Junior'):
        return name
    last = parts[-1]
    return parts[0][0] + '. ' + last


clubs = {}
stats = []
for fn in sorted(os.listdir(src)):
    cid = fn[:-4]
    rows = []
    for line in open(os.path.join(src, fn), encoding='utf-8'):
        if '|' not in line:
            continue
        name, poss, age, val = [x.strip() for x in line.split('|')]
        codes = [POS[c.strip().upper()] for c in poss.split(',') if c.strip().upper() in POS]
        pos = codes[0]
        alt = []
        for c in codes[1:]:
            if c != pos and c not in alt:
                alt.append(c)
        alt = alt[:3]
        age = int(age) if age.isdigit() else 24
        value = parse_value(val)
        ovr = est_ovr(value, age, pos)
        nat = nat_of.get(name + '@' + cid) or nat_of.get(name) or 'BRA'
        if name == 'Lucas Villalba' and cid == 'botafogo':
            nat = 'BRA'
        if value is None:
            value = round(0.5e6 * 2 ** ((ovr - 64) / 3.3) * age_factor(age) / 1e5) * 1e5
        rows.append([name, short_name(name), pos, alt, age, int(round(value / 1e5) * 1e5) or 100000, ovr, nat, FLAG[nat]])
    clubs[cid] = rows
    top = sorted((r[6] for r in rows), reverse=True)[:16]
    stats.append((cid, len(rows), round(sum(top) / len(top), 1), max(r[6] for r in rows)))

with open(out, 'w', encoding='utf-8') as f:
    f.write('/* Pacote de dados reais — Brasileirão Série A 2026.\n'
            '   Elencos, posições, idades e valores de mercado: FotMob (consultado em 26/11/2026).\n'
            '   Overall: ESTIMADO a partir do valor de mercado e da idade (não há tabela pública do FCM26).\n'
            '   Formato: [nome, nome curto, posição, posições secundárias, idade, valor €, overall, nacionalidade, bandeira] */\n')
    f.write('(function (AT) {\n  AT.realData = ')
    f.write(json.dumps({'season': 2026, 'source': 'FotMob', 'clubs': clubs}, ensure_ascii=False))
    f.write(';\n})(typeof window !== \'undefined\' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));\n')

for s in sorted(stats, key=lambda x: -x[2]):
    print('%-14s jogadores=%2d  média top16=%5.1f  maior=%d' % s)
