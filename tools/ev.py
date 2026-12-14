"""Atlas do Mundo: carros elétricos (participação nas vendas de carros novos).
Fonte principal: Ember, Monthly EV sales (CC BY 4.0), últimos 12 meses por país.
Complemento: IEA Global EV Outlook via Our World in Data (CC BY 4.0), ano fechado, só para países fora da Ember.
Saída: d/ev.js = ATLAS_CHUNK("ev",{c:{ISO:{s,b,p,n,m,src,h:{ano:share}}}})"""
import csv, io, json, os, sys, urllib.request, collections
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'atlasoftheworld.org data routine'}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=180).read().decode('utf-8-sig')
EMBER = 'https://files.ember-energy.org/public-downloads/transport/outputs/monthly_ev_sales.csv'
rows = list(csv.DictReader(io.StringIO(get(EMBER))))
H = list(rows[0].keys()); low = {h: h.lower() for h in H}
print('colunas:', H)
def col(*need, no=()):
    c = [h for h in H if all(n in low[h] for n in need) and not any(x in low[h] for x in no)]
    return c[0] if c else None
C_ISO = col('iso'); C_TYPE = col('area type'); C_DATE = col('date'); C_DT = col('drivetrain', no=('aggregate',))
C_AGG = col('aggregate'); C_S12 = col('share', 'rolling', no=('change',)) or col('share', '12', no=('change', 'ytd'))
C_R12 = col('registrations', 'rolling', no=('share', 'change')) or col('registrations', '12', no=('share', 'change', 'ytd'))
C_SM = col('share', no=('rolling', '12', 'ytd', 'year', 'change'))
print('usadas:', C_ISO, C_TYPE, C_DATE, C_DT, C_AGG, C_S12, C_R12, C_SM)
print('tipos de área:', sorted({r[C_TYPE] for r in rows}) if C_TYPE else '-')
for h in H:
    vals = {r[h] for r in rows[:200000]}
    if len(vals) <= 25: print('  coluna', repr(h), sorted(vals)[:25])
aus = [r for r in rows if (r[C_ISO] or '').upper() == 'AUS']
lastd = max(r[C_DATE] for r in aus) if aus else ''
for r in [r for r in aus if r[C_DATE] == lastd][:12]: print('  AUS', {k: v for k, v in r.items() if v not in ('', None)})
if not (C_ISO and C_DATE and C_DT and C_S12): sys.exit('colunas não reconhecidas')
def kind(r):
    d = r[C_DT].strip().lower()
    if d in ('bev', 'battery electric') or 'battery' in d: return 'b'
    if 'phev' in d or 'plug-in' in d: return 'p'
    if d in ('ev', 'evs', 'electric', 'bev+phev', 'bev + phev', 'electric vehicles') or ('electric' in d and 'battery' not in d and 'hybrid' not in d): return 'e'
    return None
def num(x):
    try: return float(str(x).replace(',', ''))
    except: return None
by = collections.defaultdict(dict)   # iso -> date -> {e,b,p,r}
for r in rows:
    iso = (r[C_ISO] or '').strip().upper()
    if len(iso) != 3 or (C_TYPE and 'country' not in r[C_TYPE].lower()): continue
    k = kind(r)
    if not k: continue
    d = r[C_DATE][:7]; v = num(r[C_S12])
    if v is None: continue
    x = by[iso].setdefault(d, {}); x[k] = v
    if k == 'e' and C_R12: x['r'] = num(r[C_R12])
out = {}
for iso, ds in by.items():
    for d in sorted(ds, reverse=True):
        x = ds[d]
        e = x.get('e')
        if e is None and 'b' in x and 'p' in x: e = x['b'] + x['p']
        if e is None: continue
        h = {}
        for dd in sorted(ds):
            y = ds[dd]; ee = y.get('e', (y['b'] + y['p']) if 'b' in y and 'p' in y else None)
            if ee is not None and dd.endswith('-12'): h[dd[:4]] = round(ee, 1)
        out[iso] = {'s': round(e, 1), 'b': round(x['b'], 1) if 'b' in x else None, 'p': round(x['p'], 1) if 'p' in x else None,
                    'n': round(x['r']) if x.get('r') else None, 'm': d, 'src': 'ember', 'h': h}
        break
print('países Ember:', len(out))
if len(out) < 40: sys.exit('poucos países na Ember: %d' % len(out))
# complemento IEA (via Our World in Data) para quem não está na Ember
try:
    t = get('https://ourworldindata.org/grapher/electric-car-sales-share.csv?v=1&csvType=full&useColumnShortNames=true')
    rr = list(csv.DictReader(io.StringIO(t))); vc = [h for h in rr[0] if h not in ('entity', 'code', 'year', 'Entity', 'Code', 'Year')][0]
    last = {}
    for r in rr:
        iso = (r.get('code') or r.get('Code') or '').upper(); y = int(r.get('year') or r.get('Year')); v = num(r[vc])
        if len(iso) != 3 or v is None: continue
        last.setdefault(iso, {})[y] = v
    add = 0
    for iso, ys in last.items():
        if iso in out: 
            for y, v in ys.items(): out[iso]['h'].setdefault(str(y), round(v, 1))
            continue
        y = max(ys); out[iso] = {'s': round(ys[y], 1), 'b': None, 'p': None, 'n': None, 'm': str(y), 'src': 'iea', 'h': {str(k): round(v, 1) for k, v in sorted(ys.items())}}; add += 1
    print('países IEA (complemento):', add)
except Exception as e:
    print('IEA/OWID indisponível:', e)
s = 'ATLAS_CHUNK("ev",' + json.dumps({'c': out}, ensure_ascii=False, separators=(',', ':')) + ');'
open(os.path.join(R, 'd', 'ev.js'), 'w', encoding='utf-8').write(s)
print('ok', len(out), 'países', len(s), 'bytes'); print({k: out[k] for k in ['NOR', 'CHN', 'BRA', 'USA'] if k in out})
