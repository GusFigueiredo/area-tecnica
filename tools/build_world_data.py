"""Converte o arquivo exportado do planejadordeelencos.com.br (tools/planejador/elencos-area-tecnica.json)
em js/core/realdata_world.js: elencos reais das 6 grandes ligas europeias (Premier, La Liga, Serie A, Bundesliga,
Ligue 1, Liga Portugal), de 14 clubes de Arábia/México/MLS/Holanda e os brasileiros que jogam em outras ligas.

Overall estimado do valor de mercado + idade (mesma fórmula dos outros elencos), com um "deflator" por liga
calibrado para o melhor clube de cada liga ficar perto de um alvo (os valores da Europa são inflados em
relação aos do Brasil).

Uso: python3 tools/build_world_data.py tools/planejador/elencos-area-tecnica.json js/core/realdata_world.js
"""
import sys, json, math, re, unicodedata, hashlib

src, out = sys.argv[1], sys.argv[2]
D = json.load(open(src, encoding='utf-8'))

POS = {'GOL': 'GOL', 'LD': 'LD', 'ALA-D': 'LD', 'LE': 'LE', 'ALA-E': 'LE', 'ZAG': 'ZAG', 'ZAG-D': 'ZAG', 'ZAG-E': 'ZAG',
       'DEF': 'ZAG', 'VOL': 'VOL', 'MC': 'MEI', 'MEI': 'MEI', 'MEIO': 'MEI', 'PD': 'PD', 'PE': 'PE', 'CA': 'ATA', 'ATA': 'ATA', 'SA': 'ATA'}
ALT = {'ZAG-D': ['LD'], 'ZAG-E': ['LE'], 'ALA-D': ['PD'], 'ALA-E': ['PE'], 'MC': ['VOL'], 'MEIO': ['VOL'], 'SA': ['MEI'], 'DEF': []}

LEAGUE_COUNTRY = {'premier': 'ENG', 'laliga': 'ESP', 'seriea': 'ITA', 'bundes': 'GER', 'ligue1': 'FRA', 'portugal': 'POR',
                  'holanda': 'NED', 'belgica': 'BEL', 'grecia': 'GRE', 'mexico': 'MEX', 'mls': 'USA', 'saudita': 'KSA',
                  'russia': 'RUS', 'catar': 'QAT', 'turquia': 'TUR', 'ucrania': 'UKR'}
FORA_COUNTRY = {'GD Chaves': 'POR', 'West Ham United': 'ENG', 'Ludogorets Razgrad': 'BUL', 'Sabah FK': 'AZE', 'Shabab Al-Ahli Club': 'UAE',
                'Liaoning Tieren': 'CHN', 'Shenzhen Peng City': 'CHN', 'Pafos': 'CYP', 'Kalba': 'UAE', 'FK Partizan Belgrade': 'SRB', 'Radomiak Radom': 'POL'}
BIG = ['premier', 'laliga', 'seriea', 'bundes', 'ligue1', 'portugal']
# alvo de overall (média dos 16 melhores) do clube mais forte de cada liga
TARGET = {'premier': 84.0, 'laliga': 84.0, 'seriea': 82.0, 'bundes': 83.0, 'ligue1': 84.5, 'portugal': 79.0}
# clubes que já existem no jogo (mesmo id)
KNOWN = {
    'Brentford': 'brentford', 'Aston Villa': 'aston-villa', 'Ipswich Town': 'ipswich', 'Man. City': 'man-city', 'Bournemouth': 'bournemouth',
    'Crystal Palace': 'crystal-palace', 'Everton': 'everton', 'Newcastle': 'newcastle', 'Fulham': 'fulham', 'Liverpool': 'liverpool',
    'Man. United': 'man-united', 'Tottenham': 'tottenham', 'Leeds United': 'leeds', 'Nottingham Forest': 'nottingham-forest',
    'Coventry City': 'coventry', 'Arsenal': 'arsenal', 'Sunderland': 'sunderland', 'Hull City': 'hull', 'Brighton': 'brighton', 'Chelsea': 'chelsea',
    'Atlético de Madrid': 'atletico-madrid', 'Barcelona': 'barcelona', 'Real Madrid': 'real-madrid',
    'Milan': 'milan', 'Inter': 'inter', 'SSC Napoli': 'napoli', 'Juventus': 'juventus',
    'Leverkusen': 'leverkusen', 'Bayern': 'bayern', 'Borussia Dortmund': 'dortmund', 'PSG': 'psg',
    'Porto': 'porto', 'Benfica': 'benfica', 'Sporting CP': 'sporting', 'Ajax': 'ajax', 'PSV': 'psv',
    'Pachuca': 'pachuca', 'Cruz Azul': 'cruz-azul', 'América': 'club-america', 'Tigres UANL': 'tigres', 'Monterrey': 'monterrey',
    'LAFC': 'lafc', 'Seattle Sounders': 'seattle', 'Inter Miami': 'inter-miami',
    'Al-Hilal': 'al-hilal', 'Al-Ahli': 'al-ahli', 'Al-Ittihad': 'al-ittihad', 'Al-Nassr': 'al-nassr'}
# fora das 6 ligas, estes clubes já existem no jogo com nível calibrado e ganham o elenco inteiro
FULL_EXTRA = {'ajax', 'psv', 'pachuca', 'cruz-azul', 'club-america', 'tigres', 'monterrey', 'lafc', 'seattle', 'inter-miami',
              'al-hilal', 'al-ahli', 'al-ittihad', 'al-nassr'}
SKIP_LEAGUES = {'brasil', 'argentina', 'uruguai', 'chile', 'paraguai'}  # já cobertos por outros pacotes

ISO3 = {'br': 'BRA', 'es': 'ESP', 'fr': 'FRA', 'de': 'GER', 'it': 'ITA', 'pt': 'POR', 'gb-eng': 'ENG', 'ar': 'ARG', 'nl': 'NED', 'mx': 'MEX',
        'us': 'USA', 'be': 'BEL', 'sa': 'KSA', 'uy': 'URU', 'co': 'COL', 'dk': 'DEN', 'sn': 'SEN', 'ci': 'CIV', 'ch': 'SUI', 'ma': 'MAR',
        'hr': 'CRO', 'se': 'SWE', 'at': 'AUT', 'ng': 'NGA', 'jp': 'JPN', 'rs': 'SRB', 'pl': 'POL', 'no': 'NOR', 'ec': 'ECU', 'dz': 'ALG',
        'gh': 'GHA', 'gr': 'GRE', 'gb-sct': 'SCO', 'tr': 'TUR', 'py': 'PAR', 'ml': 'MLI', 'ca': 'CAN', 'cm': 'CMR', 'ba': 'BIH', 'ua': 'UKR',
        'ie': 'IRL', 'cz': 'CZE', 'gb-wls': 'WAL', 'kr': 'KOR', 'ge': 'GEO', 've': 'VEN', 'cd': 'COD', 'al': 'ALB', 'si': 'SVN', 'sk': 'SVK',
        'hu': 'HUN', 'ao': 'ANG', 'gn': 'GUI', 'is': 'ISL', 'au': 'AUS', 'ro': 'ROU', 'me': 'MNE', 'xk': 'KOS', 'cl': 'CHI', 'gb-nir': 'NIR',
        'bg': 'BUL', 'cv': 'CPV', 'gm': 'GAM', 'fi': 'FIN', 'bf': 'BFA', 'tn': 'TUN', 'cr': 'CRC', 'il': 'ISR', 'eg': 'EGY', 'ht': 'HAI',
        'ga': 'GAB', 'ru': 'RUS', 'gw': 'GNB', 'lu': 'LUX', 'gb': 'GBR', 'do': 'DOM', 'tg': 'TOG', 'zm': 'ZAM', 'sr': 'SUR', 'cf': 'CTA',
        'bo': 'BOL', 'pe': 'PER', 'mz': 'MOZ', 'mk': 'MKD', 'lt': 'LTU', 'am': 'ARM', 'bj': 'BEN', 'cg': 'CGO', 'cy': 'CYP', 'lb': 'LBN',
        'pa': 'PAN', 'uz': 'UZB', 'nz': 'NZL', 'jm': 'JAM', 'mr': 'MTN', 'gp': 'GLP', 'my': 'MAS', 'ke': 'KEN', 'lv': 'LVA', 'gq': 'EQG',
        'ne': 'NIG', 'sl': 'SLE', 'ee': 'EST', 'bd': 'BAN', 'jo': 'JOR', 'bi': 'BDI', 'tz': 'TAN', 'cn': 'CHN', 'pr': 'PUR', 'mq': 'MTQ',
        'hn': 'HON', 'cw': 'CUW', 'sv': 'SLV', 'iq': 'IRQ'}
SUBFLAG = {'gb-eng': '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'gb-sct': '🏴󠁧󠁢󠁳󠁣󠁴󠁿', 'gb-wls': '🏴󠁧󠁢󠁷󠁬󠁳󠁿', 'gb-nir': '🇬🇧'}


def flag(iso2):
    if iso2 in SUBFLAG:
        return SUBFLAG[iso2]
    if len(iso2) != 2:
        return ''
    return ''.join(chr(0x1F1E6 + ord(ch) - 97) for ch in iso2.lower())


def age_factor(age):
    if age <= 19: return 3.0
    if age <= 21: return 2.2
    if age <= 23: return 1.5
    if age <= 28: return 1.0
    if age <= 30: return 1 / 1.3
    if age <= 32: return 1 / 1.8
    if age <= 34: return 1 / 2.5
    return 1 / 3.2


def est_raw(value, age, pos):
    if not value:
        return 60.0 if age <= 21 else 64.0
    adj = value / age_factor(age)
    if pos == 'GOL':
        adj *= 1.6
    return 64 + 3.3 * math.log2(max(adj, 0.05e6) / 0.5e6)


def short_name(name):
    parts = name.split()
    return name if len(parts) == 1 else parts[0][0] + '. ' + parts[-1]


def slug(t):
    t = unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def short_code(name, used):
    words = [w for w in re.split(r'[\s\-.]+', unicodedata.normalize('NFD', name).encode('ascii', 'ignore').decode())
             if w and w.upper() not in ('FC', 'SC', 'CF', 'AC', 'SV', 'FK', 'CD', 'UD', 'RC', 'SSC', 'AS', 'OGC', 'RB', 'VFB', 'VFL', 'TSG', 'AL', 'CLUB', 'DE', 'CALCIO')
             and not w[0].isdigit()]
    base = (words[0] if words else name)[:3].upper()
    code, i = base, 0
    while code in used:
        i += 1
        code = (base[:2] + (words[1][0] if len(words) > 1 else str(i))).upper() if i == 1 else base[:2] + str(i)
    used.add(code)
    return code


def colors(cid):
    h = hashlib.md5(cid.encode()).hexdigest()
    pal = ['#c8102e', '#0b3d91', '#006437', '#111111', '#f5c400', '#6a1b9a', '#e35205', '#00843d', '#1d428a', '#7a1f3d', '#5bc2e7']
    return [pal[int(h[:2], 16) % len(pal)], '#ffffff' if int(h[2:4], 16) % 3 else '#111111']


clubs = {c['i']: c for c in D['clubes']}
players_by = {}
for n, ci, p, age, nat, v, mins, ep in D['jogadores']:
    players_by.setdefault(ci, []).append((n, p, age or 25, nat, v, mins))

used_codes, used_ids = set(), set()
foreign, meta, stats = {}, [], []
# 1) overall bruto por clube para calibrar as ligas
raw_top = {}
for ci, c in clubs.items():
    rows = players_by.get(ci, [])
    top = sorted((est_raw(v, a, POS[p]) for (n, p, a, nat, v, m) in rows), reverse=True)[:16]
    raw_top[ci] = sum(top) / len(top) if top else 0
deflate_pts = {}
for lg in BIG:
    best = max(raw_top[ci] for ci, c in clubs.items() if c['lg'] == lg)
    deflate_pts[lg] = best - TARGET[lg]  # pontos a descontar de todos os atletas da liga

for ci, c in sorted(clubs.items(), key=lambda kv: (kv[1]['lg'], kv[1]['n'])):
    lg = c['lg']
    if lg in SKIP_LEAGUES:
        continue
    cid = KNOWN.get(c['n']) or slug(c['n'])
    if cid in used_ids:
        cid = cid + '-' + lg
    used_ids.add(cid)
    full = lg in BIG or cid in FULL_EXTRA
    country = LEAGUE_COUNTRY.get(lg) or FORA_COUNTRY.get(c['n'], 'ENG')
    shift = deflate_pts.get(lg, 0.0)
    rows = []
    for n, p, a, nat, v, m in players_by.get(ci, []):
        if not full and nat != 'br':
            continue
        pos = POS[p]
        o = est_raw(v, a, pos) - shift
        o = int(round(max(52, min(90, o))))
        code = ISO3.get(nat, (nat or 'XX').upper()[:3])
        rows.append([n, short_name(n), pos, ALT.get(p, []), a, int(v or 0), o, code, flag(nat)])
    if not rows:
        continue
    rows.sort(key=lambda r: ['GOL', 'LD', 'ZAG', 'LE', 'VOL', 'MEI', 'PD', 'PE', 'ATA'].index(r[2]))
    foreign[cid] = rows
    if cid not in KNOWN.values():
        meta.append({'id': cid, 'name': c['n'].replace('Man. City', 'Manchester City'), 'short': short_code(c['n'], used_codes),
                     'country': country, 'colors': colors(cid), 'city': '', 'stadium': '', 'marketOnly': not full, 'league': lg})
    top = sorted((r[6] for r in rows), reverse=True)[:16]
    stats.append((lg, cid, round(sum(top) / len(top), 1), len(rows), max(top)))

js = ('/* Gerado por tools/build_world_data.py a partir do planejadordeelencos.com.br (dados de ' + D['atualizado'] + ';\n'
      '   fontes do site: SportsBase, Transfermarkt e 365Scores). Não edite à mão. */\n'
      '(function (AT) {\n  AT.realData = AT.realData || {};\n  AT.realData.foreign = AT.realData.foreign || {};\n'
      '  Object.assign(AT.realData.foreign, ' + json.dumps(foreign, ensure_ascii=False, separators=(',', ':')) + ');\n'
      '  AT.realData.worldClubs = ' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ';\n'
      '  AT.realData.worldUpdated = ' + json.dumps(D['atualizado']) + ';\n'
      "})(typeof window !== 'undefined' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));\n")
open(out, 'w', encoding='utf-8').write(js)
print('clubes', len(foreign), 'novos', len(meta), 'jogadores', sum(len(r) for r in foreign.values()), 'KB', len(js) // 1024)
print('desconto por liga', {k: round(v, 1) for k, v in deflate_pts.items()})
for lg in BIG + ['holanda', 'mexico', 'mls', 'saudita']:
    top = sorted([s for s in stats if s[0] == lg], key=lambda s: -s[2])
    print(lg, ' '.join('%s=%.1f' % (s[1], s[2]) for s in top[:5]), '... último', top[-1][1], top[-1][2])
