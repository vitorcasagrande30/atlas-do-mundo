"""Atlas do Mundo: armas, quem vende a quem (SIPRI Arms Transfers Database, registo de transferências).
Entrada: CSV do registo com entregas por ano (armstransfers.sipri.org > Trade register > 'deliveries broken down by year').
Saída: d/armasb.js = ATLAS_CHUNK("armasb",{y0,yN,p:{VENDEDOR:{COMPRADOR:"i:v,i:v"}},t:{y0,yN,c:{ISO:{x:[...],m:[...]},WLD:{x:[...]}}}}), i = ano - y0, v = milhões de TIV entregues nesse ano.
t = totais por país e ano (vendido x, comprado m), contando também as entregas a quem não é país (OTAN, ONU, grupos armados); é o que colore o mapa.
Uso: python3 tools/armas_bilateral.py registo.csv d/armasb.js"""
import csv, io, sys, json, collections, pycountry
src, dst = sys.argv[1], sys.argv[2]
FIX = {'Turkiye':'TUR','Russia':'RUS','South Korea':'KOR','North Korea':'PRK','Viet Nam':'VNM','Iran':'IRN','Syria':'SYR','Venezuela':'VEN','Bolivia':'BOL','Tanzania':'TZA',
 'DR Congo':'COD','Congo':'COG',"Cote d'Ivoire":'CIV','Laos':'LAO','Brunei':'BRN','Moldova':'MDA','Czechia':'CZE','Bosnia-Herzegovina':'BIH','North Macedonia':'MKD','Kosovo':'XKX',
 'Taiwan':'TWN','United States':'USA','United Kingdom':'GBR','UAE':'ARE','Cabo Verde':'CPV','Eswatini':'SWZ','Timor-Leste':'TLS','Gambia':'GMB','Micronesia':'FSM','Palestine':'PSE',
 'Soviet Union':'RUS','Czechoslovakia':'CZE','Yugoslavia':'SRB','East Germany (GDR)':'DEU','Germany':'DEU','South Vietnam':'VNM','North Yemen':'YEM','South Yemen':'YEM','Yemen':'YEM',
 'Serbia and Montenegro':'SRB','Zaire':'COD','Burma':'MMR','Swaziland':'SWZ','Macedonia':'MKD','Cape Verde':'CPV','Bahamas':'BHS','Saint Kitts and Nevis':'KNA','Saint Vincent':'VCT','Libya':'LBY'}
SITE = {'XKX': 'KOS', 'PSE': 'PSX', 'SSD': 'SDS', 'ESH': 'SAH'}   # códigos próprios do site
def iso(n):
    k = iso0(n); return SITE.get(k, k)
def iso0(n):
    n = n.strip()
    if n in FIX: return FIX[n]
    if '*' in n or n.lower().startswith('unknown'): return None
    try: return pycountry.countries.lookup(n).alpha_3
    except LookupError: return None
t = open(src, encoding='latin1').read().splitlines()
hi = next(i for i, l in enumerate(t) if l.startswith('SIPRI AT Database ID'))
TX = collections.defaultdict(collections.Counter); TM = collections.defaultdict(collections.Counter); TW = collections.Counter()
P = collections.defaultdict(lambda: collections.defaultdict(lambda: collections.Counter())); miss = collections.Counter(); tot = 0; ok = 0; ys = []
for r in csv.DictReader(io.StringIO('\n'.join(t[hi:]))):
    try: y = int(r['Delivery year']); v = float(r['TIV delivery values'] or 0)
    except ValueError: continue
    if v <= 0: continue
    tot += v; a, b = iso(r['Supplier']), iso(r['Recipient']); TW[y] += v
    if a: TX[a][y] += v
    if b: TM[b][y] += v
    if not a: miss[r['Supplier']] += v
    if not b: miss[r['Recipient']] += v
    if not a or not b or a == b: continue
    P[a][b][y] += v; ok += v; ys.append(y)
y0, yN = min(ys), max(ys)
out = {a: {b: ','.join(f"{y-y0}:{round(v,1):g}" for y, v in sorted(c.items()) if round(v,1) > 0) for b, c in sorted(d.items())} for a, d in sorted(P.items())}
out = {a: {b: s for b, s in d.items() if s} for a, d in out.items()}
yy = range(y0, yN + 1); tc = {k: {} for k in sorted(set(TX) | set(TM))}
for k in tc:
    if TX.get(k): tc[k]['x'] = [round(TX[k].get(y, 0), 1) for y in yy]
    if TM.get(k): tc[k]['m'] = [round(TM[k].get(y, 0), 1) for y in yy]
tc['WLD'] = {'x': [round(TW.get(y, 0), 1) for y in yy]}
s = 'ATLAS_CHUNK("armasb",' + json.dumps({'y0': y0, 'yN': yN, 'p': out, 't': {'y0': y0, 'yN': yN, 'c': tc}}, separators=(',', ':')) + ');\n'
open(dst, 'w').write(s)
print('anos', y0, yN, 'vendedores', len(out), 'pares', sum(len(d) for d in out.values()), 'bytes', len(s), 'TIV com país dos dois lados: %.1f%%' % (100*ok/tot))
print('sem país:', [(k, round(v)) for k, v in miss.most_common(25)])
