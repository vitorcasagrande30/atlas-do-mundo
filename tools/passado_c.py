"""Lote C: passado (série medida) nos mapas que só tinham a foto do último ano -> d/pc_*.js
Um pacote por mapa; se uma fonte falhar, o arquivo antigo fica como está.
  classes  d/pc_classes.js  Classes de renda: Banco Mundial, PIP, todas as pesquisas domiciliares de cada país (mesma escolha de pesquisa do mapa de pobreza)
  depen    d/pc_depen.js    Dependência de energia: Energy Institute e Shift Data Portal, via Our World in Data (a mesma conta da foto de hoje)
  gsoc     d/pc_gsoc.js     Gasto social público: saúde (OMS via Banco Mundial), educação (UNESCO via Banco Mundial), proteção social (OCDE SOCX; FMI COFOG 10)
  conc     d/pc_conc.js     Concentração das exportações: Banco Mundial, WITS TradeStats, parcela dos 16 grupos de produtos em cada ano
  imposto  d/pc_imposto.js  Imposto sobre o lucro das empresas: Tax Foundation, Corporate Tax Rates around the World (a mesma fonte da foto), 1980 em diante
Rodar: python3 tools/passado_c.py [pacote ...]"""
import csv, io, json, os, re, sys, time, traceback, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'AtlasDoMundo/1.0 (https://atlasoftheworld.org)'}
NOW = time.gmtime().tm_year
MAP = {'XKX': 'KOS', 'PSE': 'PSX', 'SSD': 'SDS', 'ESH': 'SAH'}   # códigos próprios do site
def raw(u, tries=8, timeout=300):
    for t in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=timeout).read()
        except Exception as e: print('  tentativa', t, u[:90], e, flush=True); time.sleep(min(90, 10 * (t + 1)))
    raise RuntimeError('sem resposta: ' + u)
def jget(u, kind=list, tries=15):
    """a API do PIP às vezes devolve erro em série: insiste"""
    for t in range(tries):
        try:
            j = json.loads(raw(u, tries=1))
            if isinstance(j, kind): return j
            print('  resposta inesperada', str(j)[:160], flush=True)
        except Exception as e: print('  tentativa', t, e, flush=True)
        time.sleep(min(90, 15 * (t + 1)))
    raise RuntimeError('sem resposta: ' + u)
def grava(nome, obj):
    s = 'ATLAS_CHUNK("%s",%s);' % (nome, json.dumps(obj, ensure_ascii=False, separators=(',', ':')))
    open(os.path.join(R, 'd', nome + '.js'), 'w', encoding='utf-8').write(s)
    print('gravado d/%s.js' % nome, len(s), 'bytes', flush=True)

# ---------------------------------------------------------------- classes de renda
LINHAS = (8.3, 25.0, 120.0)   # limites das classes do Atlas, em US$ por dia (PPC 2021): pobres < 8,30 < vulneráveis < 25 < média < 120 < alta
def classes():
    # série oficial na linha de US$ 8,30: decide entre renda e consumo quando o PIP tem as duas pesquisas no mesmo ano (igual a tools/pobreza.py)
    wdi = {}
    try:
        w = jget('https://api.worldbank.org/v2/country/all/indicator/SI.POV.UMIC?format=json&per_page=20000&date=1960:%d' % NOW)
        for o in (w[1] if len(w) > 1 else []):
            if o.get('value') is not None and len(o.get('countryiso3code') or '') == 3: wdi[(o['countryiso3code'], int(o['date']))] = o['value']
    except Exception as e: print('  WDI SI.POV.UMIC indisponível:', e)
    rawd = {}   # iso -> ano -> (nível, bem-estar) -> {linha: %, 'q': comparabilidade}
    for x in LINHAS:
        for o in jget('https://api.worldbank.org/pip/v1/pip?country=all&year=all&povline=%s&format=json' % x):
            if o.get('estimation_type') != 'survey' or o.get('headcount') is None: continue
            d = rawd.setdefault(o['country_code'], {}).setdefault(int(o['reporting_year']), {}).setdefault((o['reporting_level'], o['welfare_type']), {})
            d[x] = o['headcount'] * 100; d['q'] = o.get('survey_comparability')
        print('  linha', x, len(rawd), flush=True); time.sleep(3)
    nivel = lambda lv: {'national': 2, 'urban': 1}.get(lv, 0)
    out = {}
    for k, ys in rawd.items():
        c = MAP.get(k, k); S = []
        for y in sorted(ys):
            full = {kk: v for kk, v in ys[y].items() if all(x in v for x in LINHAS)}
            if not full: continue
            best = max(nivel(lv) for lv, _ in full)
            cand = [kk for kk in full if nivel(kk[0]) == best]
            ref = wdi.get((k, y))
            if len(cand) > 1 and ref is not None: cand.sort(key=lambda kk: abs(full[kk][8.3] - ref))
            else: cand.sort(key=lambda kk: kk[1] != 'consumption')
            lv, wt = cand[0]; v = full[(lv, wt)]; a, b, d = v[8.3], v[25.0], v[120.0]
            # [ano, pobres, vulneráveis, média, alta, renda(i) ou consumo(c), n(acional)/u(rbana)/outro, série comparável (número do PIP)]
            S.append([y, round(a, 1), round(b - a, 1), round(d - b, 1), round(100 - d, 1), wt[0], lv[0], v['q']])
        if S: out[c] = S
    if len(out) < 120: raise RuntimeError('PIP: poucos países')
    grava('pc_classes', {'c': out})
    for k in ('BRA', 'USA', 'IND', 'MEX'): print('  ', k, len(out.get(k, [])), out.get(k, [[]])[0][:5], out.get(k, [[]])[-1])

# ---------------------------------------------------------------- dependência de energia
def depen():
    """(consumo − produção) ÷ consumo de petróleo, gás e carvão, em energia. Consumo: Energy Institute. Produção: Energy Institute e, para os produtores
    pequenos que ele não lista, Shift Data Portal (até 2016); depois do último ano com dado, vale a última produção conhecida — a mesma conta da foto de hoje."""
    rows = csv.DictReader(io.StringIO(raw('https://raw.githubusercontent.com/owid/energy-data/master/owid-energy-data.csv').decode('utf-8')))
    F = ('oil', 'gas', 'coal'); P = {}; C = {}
    num = lambda x: float(x) if x not in ('', None) else None
    for r in rows:
        k = r['iso_code']
        if len(k) != 3: continue
        c = MAP.get(k, k); y = int(r['year'])
        for f in F:
            v = num(r[f + '_production'])
            if v is not None: P.setdefault(c, {}).setdefault(f, {})[y] = v
            v = num(r[f + '_consumption'])
            if v is not None: C.setdefault(c, {}).setdefault(f, {})[y] = v
    out = {}; y0 = 1965; yN = 0
    for c, cf in C.items():
        if not all(f in cf for f in F): continue
        a = {}
        for y in sorted(set(cf['oil']) & set(cf['gas']) & set(cf['coal'])):
            cons = sum(cf[f][y] for f in F)
            if cons <= 0 or y < y0: continue
            prod = 0.0; velho = 0
            for f in F:
                d = P.get(c, {}).get(f, {}); ys = [q for q in d if q <= y]
                if ys: prod += d[max(ys)]; velho = max(velho, y - max(ys)) if d[max(ys)] > 0 else velho
            pf = []
            for f in F:   # por combustível, como na ficha de hoje (piso de −999)
                d = P.get(c, {}).get(f, {}); ys = [q for q in d if q <= y]; pr = d[max(ys)] if ys else 0.0
                pf.append(round(max(-999, (cf[f][y] - pr) / cf[f][y] * 100)) if cf[f][y] > 0 else None)
            a[y] = [round(max(-400, (cons - prod) / cons * 100)), velho, pf]
            yN = max(yN, y)
        if a: out[c] = a
    if len(out) < 60: raise RuntimeError('energia: poucos países')
    # v: valor por ano desde y0; o: quantos anos tem a produção mais velha usada na conta (0 = do mesmo ano)
    # f: [petróleo, gás, carvão] por ano
    pk = {c: {'v': [a[y][0] if y in a else None for y in range(y0, yN + 1)], 'o': [a[y][1] if y in a else None for y in range(y0, yN + 1)],
              'f': [[a[y][2][i] if y in a else None for y in range(y0, yN + 1)] for i in range(3)]} for c, a in out.items()}
    for c in pk:
        if not any(pk[c]['o']): del pk[c]['o']
    grava('pc_depen', {'y0': y0, 'yN': yN, 'c': pk})
    for k in ('BRA', 'USA', 'DEU', 'AUT'): print('  ', k, pk[k]['v'][0], pk[k]['v'][-10:], pk[k].get('o', [0])[-3:])

# ---------------------------------------------------------------- gasto social público
def wb(ind, d0=1970):
    D = {}; pg = 1
    while True:
        j = json.loads(raw('https://api.worldbank.org/v2/country/all/indicator/%s?format=json&per_page=20000&date=%d:%d&page=%d' % (ind, d0, NOW, pg)))
        for r in j[1] or []:
            c = MAP.get(r['countryiso3code'], r['countryiso3code'])
            if len(c) == 3 and r['value'] is not None: D.setdefault(c, {})[int(r['date'])] = float(r['value'])
        if pg >= j[0]['pages']: break
        pg += 1
    if len(D) < 80: raise RuntimeError(ind + ': poucos países')
    return D
NAV = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36'
def rawh(u, accept, tries=6):
    for t in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': NAV, 'Accept': accept}), timeout=300).read()
        except Exception as e: print('  tentativa', t, u[:80], e, flush=True); time.sleep(min(90, 15 * (t + 1)))
    raise RuntimeError('sem resposta: ' + u)
def gsoc():
    """Três pilares, as mesmas fontes da foto de hoje (d/tax.js):
    saúde: OMS/GHED, gasto do governo, via Banco Mundial (SH.XPD.GHED.GD.ZS); educação: UNESCO via Banco Mundial (SE.XPD.TOTL.GD.ZS);
    proteção social: OCDE SOCX (público, total menos saúde) nos países da base; nos demais FMI, COFOG 10, governo geral (S13) ou, onde não há,
    governo central com previdência (S1321) ou governo central (S1311) — um setor só por país, para a série não mudar de critério no meio."""
    H = wb('SH.XPD.GHED.GD.ZS', 2000); E = wb('SE.XPD.TOTL.GD.ZS', 1980)
    O = {}
    for x in csv.DictReader(io.StringIO(rawh('https://sdmx.oecd.org/public/rest/data/OECD.ELS.SPD,DSD_SOCX_AGG@DF_SOCX_AGG,/.A.SOCX.PT_B1GQ.ES10._T._T+TP41.?dimensionAtObservation=AllDimensions&format=csvfilewithlabels', 'text/csv').decode('utf-8'))):
        try: O.setdefault(x['REF_AREA'], {}).setdefault(x['PROGRAMME_TYPE'], {})[int(x['TIME_PERIOD'])] = float(x['OBS_VALUE'])
        except (ValueError, KeyError): pass
    j = json.loads(rawh('https://api.imf.org/external/sdmx/2.1/data/IMF.STA,GFS_COFOG/.S13+S1321+S1311.G2MF.GF10_T.POGDP_PT.A', 'application/json'))
    S = j['structure']; dims = S['dimensions']['series']; T = [v['id'] for v in S['dimensions']['observation'][0]['values']]; I = {}
    for key, s in j['dataSets'][0]['series'].items():
        lab = [dims[i]['values'][int(k)]['id'] for i, k in enumerate(key.split(':'))]
        for t, v in s['observations'].items():
            if v[0] is not None: I.setdefault(lab[0], {}).setdefault(lab[1], {})[int(T[int(t)])] = float(v[0])
    P = {}; fonte = {}
    for k, o in O.items():
        if len(k) != 3 or k == 'OECD': continue
        d = {y: o['_T'][y] - o['TP41'][y] for y in o.get('_T', {}) if y in o.get('TP41', {}) and 1980 <= y <= NOW}
        if d: P[MAP.get(k, k)] = d; fonte[MAP.get(k, k)] = 'o'
    for k, secs in I.items():
        c = {'WBG': 'PSX'}.get(k, MAP.get(k, k))
        if c in P or len(c) != 3: continue
        for sec, tag in (('S13', 'g'), ('S1321', 'p'), ('S1311', 'c')):
            d = {y: v for y, v in secs.get(sec, {}).items() if 1980 <= y <= NOW and 0 <= v < 40}
            if d: P[c] = d; fonte[c] = tag; break
    if len(P) < 100 or len(H) < 150 or len(E) < 150: raise RuntimeError('gasto social: poucos países')
    y0 = 1980; yN = max(max(d) for d in list(P.values()) + list(H.values()) + list(E.values()))
    arr = lambda d: [round(d[y], 2) if d and y in d else None for y in range(y0, yN + 1)]
    out = {}
    for c in sorted(set(H) | set(E) | set(P)):
        o = {}
        if c in H: o['h'] = arr(H[c])
        if c in E: o['e'] = arr(E[c])
        if c in P: o['p'] = arr(P[c]); o['s'] = fonte[c]   # s: o = OCDE; g = FMI governo geral; p = FMI governo central com previdência; c = FMI governo central
        for k in ('h', 'e', 'p'):   # tira o rabo de nulos
            if k in o:
                while o[k] and o[k][-1] is None: o[k].pop()
        out[c] = o
    grava('pc_gsoc', {'y0': y0, 'yN': yN, 'c': out})
    for k in ('BRA', 'USA', 'DEU', 'ARG'): print('  ', k, {x: (len(out[k][x]) + y0 - 1, out[k][x][-1]) for x in ('h', 'e', 'p') if x in out[k]}, out[k].get('s'))

# ---------------------------------------------------------------- concentração das exportações
WITS = 'https://wits.worldbank.org/API/V1/'
GRUPOS = ['01-05_Animal', '06-15_Vegetable', '16-24_FoodProd', '25-26_Minerals', '27-27_Fuels', '28-38_Chemicals', '39-40_PlastiRub', '41-43_HidesSkin', '44-49_Wood',
          '50-63_TextCloth', '64-67_Footwear', '68-71_StoneGlas', '72-83_Metals', '84-85_MachElec', '86-89_Transport', '90-99_Miscellan']   # os 16 grupos do mapa, na ordem dos capítulos
WMAP = {'ROM': 'ROU', 'ZAR': 'COD', 'TMP': 'TLS', 'MNT': 'MNE', 'SER': 'SRB', 'SUD': 'SDN', 'PSE': 'PSX', 'XKX': 'KOS', 'SSD': 'SDS', 'ESH': 'SAH'}   # códigos antigos do WITS e códigos próprios do site
def conc():
    x = raw(WITS + 'wits/datasource/tradestats-trade/country/ALL').decode('utf-8', 'replace')
    rep = re.findall(r'<wits:country countrycode="[^"]*" isreporter="1" ispartner="[^"]*" isgroup="No"[^>]*>\s*<wits:iso3Code>([A-Z0-9]{3})</wits:iso3Code>', x)
    if len(rep) < 150: raise RuntimeError('lista de países do WITS veio curta: %d' % len(rep))
    def um(iso):
        u = WITS + 'SDMX/V21/datasource/tradestats-trade/reporter/%s/year/all/partner/wld/product/all/indicator/XPRT-PRDCT-SHR?format=JSON' % iso.lower()
        for t in range(6):
            try: return iso, json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120).read().decode('utf-8-sig'))
            except urllib.error.HTTPError as e:
                if e.code in (400, 404): return iso, None   # país sem dado por grupo de produto
            except Exception as e: pass
            time.sleep(8 * (t + 1))
        print('  sem resposta', iso, flush=True); return iso, 'falha'
    with ThreadPoolExecutor(max_workers=4) as ex: res = list(ex.map(um, rep))
    falhas = [i for i, d in res if d == 'falha']
    if len(falhas) > 15: raise RuntimeError('WITS falhou em %d países' % len(falhas))
    S = {}
    for iso, d in res:
        if not isinstance(d, dict): continue
        try:
            dim = d['structure']['dimensions']; P = [v['id'] for v in dim['series'][3]['values']]; Y = [int(v['id']) for v in dim['observation'][0]['values']]
            ser = d['dataSets'][0]['series']
        except Exception: continue
        byy = {}
        for k, o in ser.items():
            g = P[int(k.split(':')[3])]
            if g not in GRUPOS: continue
            for j, v in o['observations'].items():
                if v and v[0] is not None: byy.setdefault(Y[int(j)], {})[GRUPOS.index(g)] = float(v[0])
        rows = {}
        for y, sh in byy.items():
            tot = sum(sh.values())
            if not 97 <= tot <= 103: continue   # ano com grupo faltando: fica de fora
            top = max(sh, key=sh.get)
            rows[y] = (round(sum((v / tot) ** 2 for v in sh.values()) * 100, 1), top, round(sh[top] / tot * 100))
        if rows: S[WMAP.get(iso, iso)] = rows
    if len(S) < 120: raise RuntimeError('poucos países com série: %d' % len(S))
    y0 = min(min(r) for r in S.values()); yN = max(max(r) for r in S.values())
    out = {}
    for c, rows in sorted(S.items()):
        a = min(rows); ys = range(a, max(rows) + 1)
        out[c] = {'a': a, 'v': [rows[y][0] if y in rows else None for y in ys], 'g': ''.join('%x' % rows[y][1] if y in rows else '-' for y in ys), 's': [rows[y][2] if y in rows else None for y in ys]}
    grava('pc_conc', {'y0': y0, 'yN': yN, 'c': out})
    print('  países', len(out), 'anos', y0, yN, 'falhas', falhas)
    for k in ('BRA', 'USA', 'AGO', 'DEU'):
        if k in out: print('  ', k, out[k]['a'], out[k]['v'][-3:], out[k]['g'][-3:], out[k]['s'][-3:])

# ---------------------------------------------------------------- imposto sobre o lucro das empresas
def imposto():
    t = raw('https://raw.githubusercontent.com/TaxFoundation/worldwide-corporate-tax-rates/master/final_data/final_data_long.csv').decode('utf-8-sig')
    S = {}
    for r in csv.DictReader(io.StringIO(t)):
        if r.get('rate') in (None, '', 'NA') or len(r.get('iso_3') or '') != 3: continue
        try: y = int(r['year']); v = float(r['rate'])
        except ValueError: continue
        if 1980 <= y <= NOW and 0 <= v <= 100: S.setdefault(MAP.get(r['iso_3'], r['iso_3']), {})[y] = round(v, 1)
    n = {}
    for s in S.values():
        for y in s: n[y] = n.get(y, 0) + 1
    if len(S) < 150: raise RuntimeError('poucos países na Tax Foundation: %d' % len(S))
    yN = max(y for y in n if n[y] >= 150); y0 = 1980   # o último ano só entra quando a edição daquele ano saiu inteira
    out = {}
    for c, s in sorted(S.items()):
        a = [s.get(y) for y in range(y0, yN + 1)]
        while a and a[-1] is None: a.pop()
        if a: out[c] = a
    grava('pc_imposto', {'y0': y0, 'yN': yN, 'c': out})
    print('  países', len(out), 'anos', y0, yN, {y: n.get(y) for y in (1980, 1990, 2000, 2010, 2020, yN)})
    for k in ('BRA', 'USA', 'DEU', 'IRL'): print('  ', k, out[k][0], out[k][20], out[k][-3:])

PACOTES = {'classes': classes, 'depen': depen, 'gsoc': gsoc, 'conc': conc, 'imposto': imposto}
if __name__ == '__main__':
    falhas = 0
    for nome in (sys.argv[1:] or list(PACOTES)):
        try: print('==', nome, flush=True); PACOTES[nome]()
        except Exception: falhas += 1; print('FALHOU', nome); traceback.print_exc()
    sys.exit(1 if falhas == len(sys.argv[1:] or PACOTES) else 0)
