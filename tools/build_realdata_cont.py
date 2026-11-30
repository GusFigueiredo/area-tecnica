"""Converte os elencos dos clubes estrangeiros (tools/elencos_cont) em js/core/realdata_cont.js.
Mesmo método do build_realdata.py: overall estimado a partir do valor de mercado + idade.
Formato das linhas: Nome | posições | idade | valor | nacionalidade"""
import sys, os, re, math, json

src, out = sys.argv[1], sys.argv[2]
POS = {'GK': 'GOL', 'RB': 'LD', 'RWB': 'LD', 'LB': 'LE', 'LWB': 'LE', 'CB': 'ZAG', 'DM': 'VOL',
       'CM': 'MEI', 'AM': 'MEI', 'LM': 'PE', 'LW': 'PE', 'RM': 'PD', 'RW': 'PD', 'ST': 'ATA',
       'DEFENDER': 'ZAG', 'MIDFIELDER': 'MEI', 'ATTACKER': 'ATA'}
FLAG = {'ARG': '🇦🇷', 'URU': '🇺🇾', 'COL': '🇨🇴', 'ECU': '🇪🇨', 'PAR': '🇵🇾', 'CHI': '🇨🇱', 'PER': '🇵🇪', 'BOL': '🇧🇴',
        'VEN': '🇻🇪', 'BRA': '🇧🇷', 'USA': '🇺🇸', 'NZL': '🇳🇿', 'HAI': '🇭🇹', 'PAN': '🇵🇦', 'CRC': '🇨🇷',
        'SYR': '🇸🇾', 'MAS': '🇲🇾', 'HUN': '🇭🇺', 'CPV': '🇨🇻', 'GER': '🇩🇪'}
# nacionalidades extras (Premier League etc.), mesmo arquivo usado na conversão do FotMob em francês
import json as _json, os as _os
for _v in _json.load(open(_os.path.join(_os.path.dirname(__file__), 'nats.json'), encoding='utf-8')).values():
    FLAG.setdefault(_v['code'], _v['flag'])



def parse_value(s):
    s = s.strip().replace('€', '').replace(' ', '').lower()
    if not s or s in ('-', 'n/a'):
        return None
    m = re.match(r'([\d.,]+)(m|k)?', s)
    num = float(m.group(1).replace(',', '.'))
    return num * (1e6 if m.group(2) == 'm' else 1e3 if m.group(2) == 'k' else 1)


def age_factor(age):
    if age <= 19: return 3.0
    if age <= 21: return 2.2
    if age <= 23: return 1.5
    if age <= 28: return 1.0
    if age <= 30: return 1 / 1.3
    if age <= 32: return 1 / 1.8
    if age <= 34: return 1 / 2.5
    return 1 / 3.2


def est_ovr(value, age, pos, deflate=1.0, cap=86):
    if value is None:
        return 60 if age <= 21 else 64
    adj = value / age_factor(age) / deflate
    if pos == 'GOL':
        adj *= 1.6
    o = 64 + 3.3 * math.log2(max(adj, 0.05e6) / 0.5e6)
    return int(round(max(52, min(cap, o))))


def short_name(name):
    parts = name.split()
    if len(parts) == 1:
        return name
    return parts[0][0] + '. ' + parts[-1]


clubs, stats = {}, []
for fn in sorted(os.listdir(src)):
    cid = fn[:-4]
    rows = []
    # Premier League: valores de mercado inflados pelo dinheiro da liga (divididos por 3) e teto de overall maior
    head = open(os.path.join(src, fn), encoding='utf-8').readline()
    deflate, cap = (3.0, 90) if '(ENG)' in head else (1.0, 86)
    for line in open(os.path.join(src, fn), encoding='utf-8'):
        if '|' not in line or line.startswith('#'):
            continue
        name, poss, age, val, nat = [x.strip() for x in line.split('|')]
        codes = [POS[c.strip().upper()] for c in poss.split(',') if c.strip().upper() in POS]
        pos, alt = codes[0], []
        for c in codes[1:]:
            if c != pos and c not in alt:
                alt.append(c)
        age = int(age)
        value = parse_value(val)
        ovr = est_ovr(value, age, pos, deflate, cap)
        if value is None:
            value = round(0.5e6 * 2 ** ((ovr - 64) / 3.3) * age_factor(age) / 1e5) * 1e5
        rows.append([name, short_name(name), pos, alt[:3], age, int(round(value / 1e5) * 1e5) or 100000, ovr, nat, FLAG[nat]])
    clubs[cid] = rows
    top = sorted((r[6] for r in rows), reverse=True)[:16]
    stats.append((cid, len(rows), round(sum(top) / len(top), 1), max(r[6] for r in rows)))

with open(out, 'w', encoding='utf-8') as f:
    f.write('/* Pacote de dados reais — clubes estrangeiros das copas (16 clubes com elenco real).\n'
            '   Elencos, posições, idades e valores: FotMob (River, Boca, Racing, Estudiantes, Vélez, Talleres, Lanús, Independiente,\n'
            '   Colo-Colo, Atlético Nacional, Cerro Porteño, LDU, Independiente del Valle, Olimpia)\n'
            '   e FootballTransfers (Peñarol, Nacional), consultados em 27/11/2026.\n'
            '   Overall: ESTIMADO pelo valor de mercado e idade, na mesma escala dos clubes brasileiros.\n'
            '   Formato: [nome, nome curto, posição, posições secundárias, idade, valor €, overall, nacionalidade, bandeira] */\n')
    f.write('(function (AT) {\n  AT.realData = AT.realData || { clubs: {} };\n  AT.realData.foreign = ')
    f.write(json.dumps(clubs, ensure_ascii=False))
    f.write(';\n})(typeof window !== \'undefined\' ? (window.AT = window.AT || {}) : (globalThis.AT = globalThis.AT || {}));\n')

for s in sorted(stats, key=lambda x: -x[2]):
    print('%-26s jogadores=%2d  média top16=%5.1f  maior=%d' % s)
