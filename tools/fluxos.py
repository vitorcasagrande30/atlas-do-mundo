"""Atlas do Mundo: remessas (Banco Mundial), estudantes no exterior (UNESCO UIS) e ajuda ao desenvolvimento (OCDE, DAC2A).
Saídas (cada uma independente; se a fonte falhar, o arquivo antigo fica):
  d/remes.js = ATLAS_CHUNK("remes",{y0,yN,c:{ISO:{i:[...],o:[...],p:[...]}}})
     i = remessas recebidas, o = enviadas (US$ milhões correntes por ano); p = recebidas em % do PIB. null = sem dado.
  d/estud.js = ATLAS_CHUNK("estud",{y0,yN,s:{in:{ISO:[...]},out:{ISO:[...]}},c:{ISO:{it,iy,ot,oy,ir,or,in:[[iso,n]],out:[[iso,n]]}}})
     estudantes do ensino superior que cruzaram a fronteira para estudar. it/ot = total que o país recebe / que saiu dele (ano iy/oy);
     ir = % dos alunos do país que vêm de fora; or = % dos alunos do país que estudam fora; in/out = par a par, no ano mais novo de cada país que recebe.
  d/oda.js = ATLAS_CHUNK("oda",{y0,yN,s:{in:{ISO:[...]},out:{ISO:[...]}},c:{ISO:{it,ot,om,im,in:[[iso,v]],out:[[iso,v]]}}})
     ajuda oficial ao desenvolvimento, desembolso líquido, US$ milhões a preços constantes. it = recebida de todos os doadores;
     im = parte que veio de organismos multilaterais; ot = doada (bilateral + contribuição a multilaterais); om = contribuição a multilaterais."""
import csv, io, json, os, sys, time, collections, traceback, urllib.request
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'atlasoftheworld.org data routine'}
MAP = {'XKX': 'KOS', 'PSE': 'PSX', 'SSD': 'SDS', 'ESH': 'SAH'}
s = open(os.path.join(R, 'data.js'), encoding='utf-8').read(); i = s.index('"names":{'); NAMES = json.loads(s[i + 8:s.index('}', i) + 1])
m = lambda c: MAP.get(c, c)
def raw(u, tries=6, hdr=None, timeout=300):
    for t in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=dict(UA, **(hdr or {}))), timeout=timeout).read().decode('utf-8')
        except Exception as e:
            print('  tentativa', t, e, flush=True); time.sleep(10 * (t + 1))
    raise RuntimeError('sem resposta: ' + u)
def save(name, obj):
    txt = 'ATLAS_CHUNK("%s",' % name + json.dumps(obj, separators=(',', ':')) + ');'
    open(os.path.join(R, 'd', name + '.js'), 'w', encoding='utf-8').write(txt); print('ok', name, len(txt), 'bytes', flush=True)
def trim(a):   # tira os null do fim
    a = list(a)
    while a and a[-1] is None: a.pop()
    return a

def remes():
    y0 = 1970; out = {}; yN = y0
    def wb(ind):
        d = {}; p = 1
        while True:
            j = json.loads(raw('https://api.worldbank.org/v2/country/all/indicator/%s?format=json&per_page=20000&date=%d:2100&page=%d' % (ind, y0, p)))
            for r in j[1] or []:
                c = m(r['countryiso3code'])
                if c in NAMES and r['value'] is not None: d.setdefault(c, {})[int(r['date'])] = r['value']
            if p >= j[0]['pages']: return d
            p += 1
    I, O, P = wb('BX.TRF.PWKR.CD.DT'), wb('BM.TRF.PWKR.CD.DT'), wb('BX.TRF.PWKR.DT.GD.ZS')
    yN = max(y for d in (I, O) for c in d.values() for y in c)
    if len(I) < 120: raise RuntimeError('remessas: poucos países')
    for c in sorted(set(I) | set(O)):
        e = {}
        for k, d, f in (('i', I, lambda v: round(v / 1e6, 1)), ('o', O, lambda v: round(v / 1e6, 1)), ('p', P, lambda v: round(v, 2))):
            a = trim([f(d[c][y]) if c in d and y in d[c] else None for y in range(y0, yN + 1)])
            if a: e[k] = a
        if e: out[c] = e
    save('remes', {'y0': y0, 'yN': yN, 'c': out})

UIS_ORIG = json.loads(open(os.path.join(R, 'tools', 'uis_origens.json'), encoding='utf-8').read())   # código do indicador -> ISO do país de origem
def estud():
    API = 'https://api.uis.unesco.org/api/public/data/indicators?'
    y0 = 1998
    def q(inds, start=y0):
        return json.loads(raw(API + '&'.join('indicator=' + x for x in inds) + '&start=%d' % start))['records']
    tot = q(['26637', 'OE.5T8.40510', 'MSEP.5T8', 'MOR.5T8.40510'])
    S = {'in': collections.defaultdict(dict), 'out': collections.defaultdict(dict)}; RT = {'ir': {}, 'or': {}}
    for r in tot:
        c = m(r['geoUnit'])
        if c not in NAMES or r['value'] is None: continue
        k = r['indicatorId']
        if k == '26637': S['in'][c][r['year']] = int(r['value'])
        elif k == 'OE.5T8.40510': S['out'][c][r['year']] = int(r['value'])
        else:
            d = RT['ir' if k == 'MSEP.5T8' else 'or']
            if c not in d or r['year'] > d[c][0]: d[c] = (r['year'], round(r['value'], 1))
    yN = max(y for d in S.values() for c in d.values() for y in c)
    if len(S['in']) < 80: raise RuntimeError('estudantes: poucos países')
    # par a par: um indicador por país de origem; cada registro = país que recebe × ano
    B = collections.defaultdict(lambda: collections.defaultdict(dict))   # destino -> ano -> origem -> n
    codes = sorted(UIS_ORIG)
    for a in range(0, len(codes), 8):
        for r in q(codes[a:a + 8], yN - 6):
            d, o = m(r['geoUnit']), m(UIS_ORIG[r['indicatorId']])
            if d in NAMES and o in NAMES and d != o and r['value']: B[d][r['year']][o] = int(r['value'])
        print('  origens', a + 8, flush=True)
    C = collections.defaultdict(dict); OUT = collections.defaultdict(list)
    for d, ys in B.items():
        y = max(ys); lst = sorted(ys[y].items(), key=lambda x: -x[1])
        C[d]['in'] = [[o, v] for o, v in lst]; C[d]['by'] = y
        for o, v in lst: OUT[o].append([d, v])
    for o, lst in OUT.items(): C[o]['out'] = sorted(lst, key=lambda x: -x[1])
    for side, a, b in (('in', 'it', 'iy'), ('out', 'ot', 'oy')):
        for c, ys in S[side].items():
            y = max(ys); C[c][a] = ys[y]; C[c][b] = y
    for k in ('ir', 'or'):
        for c, (y, v) in RT[k].items(): C[c][k] = v
    ser = lambda d: {c: trim([ys.get(y) for y in range(y0, yN + 1)]) for c, ys in sorted(d.items())}
    save('estud', {'y0': y0, 'yN': yN, 's': {'in': ser(S['in']), 'out': ser(S['out'])}, 'c': dict(sorted(C.items()))})

def oda():
    u = 'https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC2@DF_DAC2A,/..206.USD.Q?startPeriod=1960&dimensionAtObservation=AllDimensions'
    txt = raw(u, hdr={'Accept': 'application/vnd.sdmx.data+csv; charset=utf-8'}, timeout=900)
    y0 = 1960; V = collections.defaultdict(dict); base = None
    for r in csv.DictReader(io.StringIO(txt)):
        if not r['OBS_VALUE']: continue
        V[(r['DONOR'], r['RECIPIENT'])][int(r['TIME_PERIOD'])] = float(r['OBS_VALUE']); base = r.get('BASE_PER') or base
    tw = V.get(('ALLD', 'DPGC'), {})
    if len(tw) < 40: raise RuntimeError('ajuda: sem total mundial')
    yN = max(tw); isc = lambda c: len(c) == 3 and c.isalpha() and m(c) in NAMES and c not in ('DAC',)
    rnd = lambda v: round(v, 1 if abs(v) < 100 else 0) if v is not None else None
    ser = lambda d: trim([rnd(d.get(y)) for y in range(y0, yN + 1)])
    S = {'in': {}, 'out': {}}; C = collections.defaultdict(dict)
    for (d, r), ys in V.items():
        if d == 'ALLD' and isc(r): S['in'][m(r)] = ser(ys)
        if isc(d) and r == 'ALLR': S['out'][m(d)] = ser(ys)
    for d in list({k[0] for k in V if isc(k[0])}):   # doador sem linha ALLR: usa o total a países em desenvolvimento
        if m(d) not in S['out'] and (d, 'DPGC') in V: S['out'][m(d)] = ser(V[(d, 'DPGC')])
    for (d, r), ys in V.items():
        v = ys.get(yN)
        if v is None: continue
        if d == 'ALLD' and isc(r): C[m(r)]['it'] = rnd(v)
        elif d == 'ALLM' and isc(r) and v > 0: C[m(r)]['im'] = rnd(v)
        elif isc(d) and r == 'ALLMR' and v > 0: C[m(d)]['om'] = rnd(v)
        elif isc(d) and isc(r) and v >= 0.05:
            C[m(r)].setdefault('in', []).append([m(d), rnd(v)]); C[m(d)].setdefault('out', []).append([m(r), rnd(v)])
    for c, a in S['out'].items():
        if len(a) == yN - y0 + 1 and a[-1] is not None: C[c]['ot'] = a[-1]
    for c in C.values():
        for k in ('in', 'out'):
            if k in c: c[k].sort(key=lambda x: -x[1])
    w = ser(tw)
    save('oda', {'y0': y0, 'yN': yN, 'base': base, 'w': w, 's': {k: dict(sorted(v.items())) for k, v in S.items()}, 'c': dict(sorted(C.items()))})

if __name__ == '__main__':
    for f in (remes, estud, oda):
        if len(sys.argv) > 1 and f.__name__ not in sys.argv[1:]: continue
        try: f()
        except Exception: print('FALHOU', f.__name__); traceback.print_exc()
