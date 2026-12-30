"""Conflitos ano a ano (UCDP, Organized Violence Country-Year 26.1, 1989 em diante).
Por país onde a violência aconteceu: mortes (estimativa 'best' do UCDP) em conflito com o Estado,
entre grupos armados e contra civis, e os nomes dos pares de cada tipo naquele ano.
Saída: d/confy.js  {y0, yN, c:{ISO:{d:[[sb,ns,os] por ano], n:{ano:[[tipo, nome, ...]]}}}}
Rotina: conflitos.yml (UCDP solta a versão nova em junho)."""
import csv, io, json, os, re, sys, urllib.request, zipfile
sys.path.insert(0, os.path.dirname(__file__))
from simples import iso
V = os.environ.get('UCDP_V', '261')
U = f'https://ucdp.uu.se/downloads/organizedviolencecy/organizedviolencecy-{V}-csv.zip'
def baixa():
    loc = os.environ.get('UCDP_CY')
    if loc: return open(loc, encoding='utf-8').read()
    z = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(urllib.request.Request(U, headers={'User-Agent': 'curl/8'}), timeout=120).read()))
    n = [x for x in z.namelist() if x.lower().endswith('.csv')][0]
    return z.read(n).decode('utf-8')
EXTRA = {'Yemen (North Yemen)': 'YEM', 'Russia (Soviet Union)': 'RUS', 'Serbia (Yugoslavia)': 'SRB', 'DR Congo (Zaire)': 'COD', 'Cambodia (Kampuchea)': 'KHM',
         'Myanmar (Burma)': 'MMR', 'Zimbabwe (Rhodesia)': 'ZWE', 'Madagascar (Malagasy)': 'MDG', 'Ivory Coast': 'CIV', 'Kingdom of eSwatini (Swaziland)': 'SWZ',
         'Bosnia-Herzegovina': 'BIH', 'Macedonia, FYR': 'MKD', 'North Macedonia': 'MKD', 'Kosovo': 'KOS', 'South Sudan': 'SDS', 'Palestine': 'PSX',
         'Turkey': 'TUR', 'Laos': 'LAO', 'Vietnam (North Vietnam)': 'VNM', 'Germany (Prussia)': 'DEU', 'Iran': 'IRN', 'Syria': 'SYR', 'Bolivia': 'BOL',
         'Venezuela': 'VEN', 'Tanzania': 'TZA', 'Moldova': 'MDA', 'Cape Verde': 'CPV', 'Gambia': 'GMB', 'East Timor': 'TLS', 'Brunei': 'BRN', 'Antigua & Barbuda': 'ATG', 'Vatican City State': 'VAT'}
def main():
    rows = list(csv.DictReader(io.StringIO(baixa())))
    out, y0, yN, miss = {}, 9999, 0, set()
    for r in rows:
        nm = r['country'].strip(); c = EXTRA.get(nm) or iso(re.sub(r'\s*\(.*\)$', '', nm))
        if not c: miss.add(nm); continue
        y = int(r['year']); y0 = min(y0, y); yN = max(yN, y)
        g = lambda k: int(float(r[k] or 0))
        d = [g('sb_total_deaths_best'), g('ns_total_deaths_best'), g('os_total_deaths_best')]
        o = out.setdefault(c, {'v': {}, 'n': {}}); p = o['v'].get(y, [0, 0, 0]); o['v'][y] = [a + b for a, b in zip(p, d)]
        L = o['n'].setdefault(y, [])
        for t, k, dk in (('s', 'sb_dyad_names', 'sb_total_deaths_best'), ('n', 'ns_dyad_names', 'ns_total_deaths_best'), ('o', 'os_dyad_names', 'os_total_deaths_best')):
            v = r.get(k) or ''
            if v and v != 'NO_DYAD':
                for x in v.split(';'):
                    x = re.sub(r'\s+', ' ', x).strip()
                    if x and [t, x] not in L: L.append([t, x])
    C = {}
    for c, o in out.items():
        d = [o['v'].get(y, [0, 0, 0]) for y in range(y0, yN + 1)]
        if not any(sum(x) for x in d): continue
        C[c] = {'d': d, 'n': {str(y): v for y, v in o['n'].items() if v}}
    J = {'y0': y0, 'yN': yN, 'v': 'UCDP ' + V[:2] + '.' + V[2:], 'c': C}
    open(os.path.join(os.path.dirname(__file__), '..', 'd', 'confy.js'), 'w', encoding='utf-8').write('ATLAS_CHUNK("confy",' + json.dumps(J, ensure_ascii=False, separators=(',', ':')) + ');')
    print(len(C), 'países', y0, yN, 'sem código:', sorted(miss))
main()
