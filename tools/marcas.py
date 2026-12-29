"""Atlas do Mundo: participação das marcas de carros (e do país de cada marca) nas vendas de carros novos, ano a ano.
Só fontes oficiais e abertas, país a país. Cada coletor falha sozinho, sem derrubar os outros.
Saída: d/marcas.js = ATLAS_CHUNK("marcas",{c:{ISO:{y:{ano:{marca:n}},u:"AAAA-MM",s:fonte,n:nota}}, b:{marca:[origem,dono]}})"""
import csv, io, json, os, re, sys, time, urllib.request, urllib.parse, zipfile, collections, traceback
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'atlasoftheworld.org data routine (contato no site)'}
Y0 = 2015
NOW_Y = time.gmtime().tm_year

def get(u, data=None, tries=4, raw=False, hdr=None):
    h = dict(UA); h.update(hdr or {})
    for t in range(tries):
        try:
            rq = urllib.request.Request(u, data=data, headers=h)
            b = urllib.request.urlopen(rq, timeout=300).read()
            return b if raw else b.decode('utf-8-sig', 'replace')
        except Exception as e:
            print('  tentativa', t, u[:100], e, flush=True); time.sleep(10 * (t + 1))
    raise RuntimeError('sem resposta: ' + u)

# ---------- marca -> [país de origem da marca, país do grupo dono hoje] ----------
B = {
 # Alemanha
 'VOLKSWAGEN':['DE','DE'],'VW':['DE','DE'],'AUDI':['DE','DE'],'PORSCHE':['DE','DE'],'BMW':['DE','DE'],'BMW I':['DE','DE'],'MERCEDES-BENZ':['DE','DE'],'MERCEDES':['DE','DE'],
 'OPEL':['DE','NL'],'VAUXHALL':['GB','NL'],'SHINERAY':['CN','CN'],'EBRO':['ES','ES'],'SMART':['DE','CN'],'MINI':['GB','DE'],'ROLLS-ROYCE':['GB','DE'],'BENTLEY':['GB','DE'],'LAMBORGHINI':['IT','DE'],'MAYBACH':['DE','DE'],
 'SKODA':['CZ','DE'],'SEAT':['ES','DE'],'CUPRA':['ES','DE'],'BUGATTI':['FR','HR'],
 # França / Stellantis / Renault
 'PEUGEOT':['FR','NL'],'CITROEN':['FR','NL'],'DS':['FR','NL'],'RENAULT':['FR','FR'],'DACIA':['RO','FR'],'ALPINE':['FR','FR'],
 'FIAT':['IT','NL'],'ALFA ROMEO':['IT','NL'],'LANCIA':['IT','NL'],'ABARTH':['IT','NL'],'MASERATI':['IT','NL'],'JEEP':['US','NL'],'CHRYSLER':['US','NL'],'DODGE':['US','NL'],'RAM':['US','NL'],
 'FERRARI':['IT','IT'],
 # Reino Unido
 'JAGUAR':['GB','IN'],'LAND ROVER':['GB','IN'],'ASTON MARTIN':['GB','GB'],'MCLAREN':['GB','GB'],'LOTUS':['GB','CN'],'MG':['GB','CN'],
 # Suécia
 'VOLVO':['SE','CN'],'POLESTAR':['SE','CN'],'SAAB':['SE','SE'],'KOENIGSEGG':['SE','SE'],
 # EUA
 'FORD':['US','US'],'TESLA':['US','US'],'CHEVROLET':['US','US'],'CADILLAC':['US','US'],'GMC':['US','US'],'BUICK':['US','US'],'LINCOLN':['US','US'],'RIVIAN':['US','US'],'LUCID':['US','US'],'FISKER':['US','US'],
 # Japão
 'TOYOTA':['JP','JP'],'LEXUS':['JP','JP'],'HONDA':['JP','JP'],'ACURA':['JP','JP'],'NISSAN':['JP','JP'],'INFINITI':['JP','JP'],'MAZDA':['JP','JP'],'SUBARU':['JP','JP'],'MITSUBISHI':['JP','JP'],'SUZUKI':['JP','JP'],'DAIHATSU':['JP','JP'],
 # Coreia
 'HYUNDAI':['KR','KR'],'KIA':['KR','KR'],'GENESIS':['KR','KR'],'SSANGYONG':['KR','KR'],'KG MOBILITY':['KR','KR'],'KGM':['KR','KR'],
 # China
 'BYD':['CN','CN'],'DENZA':['CN','CN'],'GEELY':['CN','CN'],'LYNK & CO':['CN','CN'],'LYNK&CO':['CN','CN'],'LYNKCO':['CN','CN'],'ZEEKR':['CN','CN'],'CHERY':['CN','CN'],'OMODA':['CN','CN'],'JAECOO':['CN','CN'],'EXEED':['CN','CN'],'JETOUR':['CN','CN'],'CHIREY':['CN','CN'],
 'GREAT WALL':['CN','CN'],'GWM':['CN','CN'],'HAVAL':['CN','CN'],'ORA':['CN','CN'],'TANK':['CN','CN'],'WEY':['CN','CN'],'CHANGAN':['CN','CN'],'DEEPAL':['CN','CN'],'AVATR':['CN','CN'],
 'NIO':['CN','CN'],'XPENG':['CN','CN'],'LI AUTO':['CN','CN'],'LEAPMOTOR':['CN','CN'],'GAC':['CN','CN'],'AION':['CN','CN'],'HONGQI':['CN','CN'],'DONGFENG':['CN','CN'],'VOYAH':['CN','CN'],'SERES':['CN','CN'],'AITO':['CN','CN'],
 'JAC':['CN','CN'],'BAIC':['CN','CN'],'MAXUS':['CN','CN'],'SAIC':['CN','CN'],'WULING':['CN','CN'],'BAOJUN':['CN','CN'],'DFSK':['CN','CN'],'FORTHING':['CN','CN'],'SKYWELL':['CN','CN'],'AIWAYS':['CN','CN'],'XEV':['CN','CN'],
 'NETA':['CN','CN'],'ZHIDOU':['CN','CN'],'SOUEAST':['CN','CN'],'JETOUR SOUEAST':['CN','CN'],'KAIYI':['CN','CN'],'ICAR':['CN','CN'],'FIREFLY':['CN','CN'],'GEOMETRY':['CN','CN'],'RADAR':['CN','CN'],'SWM':['CN','CN'],'DR':['IT','IT'],'EVO':['IT','IT'],
 # Outros
 'CAOA CHERY':['CN','CN'],'CAOA CHANGAN':['CN','CN'],'OMODA JAECOO':['CN','CN'],
 'TATA':['IN','IN'],'MAHINDRA':['IN','IN'],'VINFAST':['VN','VN'],'PROTON':['MY','CN'],'PERODUA':['MY','MY'],'LADA':['RU','RU'],'TOGG':['TR','TR'],
}
NORM = {'MERCEDES BENZ':'MERCEDES-BENZ','MERCEDES-AMG':'MERCEDES-BENZ','MERCEDES AMG':'MERCEDES-BENZ','CITROËN':'CITROEN','ŠKODA':'SKODA','SKODA AUTO':'SKODA','LANDROVER':'LAND ROVER','LAND-ROVER':'LAND ROVER','ROLLS ROYCE':'ROLLS-ROYCE',
        'TESLA MOTORS':'TESLA','DS AUTOMOBILES':'DS','KG MOBILITY (SSANGYONG)':'KG MOBILITY','SSANG YONG':'SSANGYONG','GREAT WALL MOTOR':'GREAT WALL','LYNK & CO.':'LYNK & CO','LYNK':'LYNK & CO','BYD AUTO':'BYD','VOLKSWAGEN PKW':'VOLKSWAGEN','VW PKW':'VOLKSWAGEN',
        'ALFA':'ALFA ROMEO','MINI (BMW)':'MINI','MG ROEWE':'MG','MG MOTOR':'MG','MG MOTOR UK':'MG','SAIC MG':'MG','BMW ALPINA':'BMW','ALPINA':'BMW','JAGUAR LAND ROVER':'LAND ROVER','RANGE ROVER':'LAND ROVER','LEAP MOTOR':'LEAPMOTOR','X PENG':'XPENG',
        'DONGFENG MOTOR':'DONGFENG','CHEVROLET (GM)':'CHEVROLET','GENERAL MOTORS':'CHEVROLET','POLESTAR AUTOMOTIVE':'POLESTAR','VOLVO CAR':'VOLVO','HYUNDAI MOTOR':'HYUNDAI','TOYOTA MOTOR':'TOYOTA'}
def norm(m):
    m = re.sub(r'\s+', ' ', str(m or '').strip().upper().replace('Ë', 'E').replace('Š', 'S').replace('É', 'E'))
    m = NORM.get(m, m)
    if m in B: return m
    for k in sorted(B, key=len, reverse=True):          # "VOLKSWAGEN ID" -> VOLKSWAGEN
        if m.startswith(k + ' '): return k
    return m

OUT = {}
def put(iso, years, src, note, upto):
    """years: {ano:{marca_crua:n}} -> normaliza, guarda só anos com total > 0"""
    y2 = {}
    for y, d in years.items():
        if int(y) < Y0: continue
        acc = collections.Counter()
        for m, n in d.items():
            if n and n > 0: acc[norm(m)] += int(round(n))
        if sum(acc.values()) > 0: y2[str(y)] = dict(acc)
    if not y2: raise RuntimeError('sem anos')
    OUT[iso] = {'y': y2, 'u': upto, 's': src, 'n': note}
    last = max(y2); tot = sum(y2[last].values()); top = collections.Counter(y2[last]).most_common(5)
    print(f'  {iso}: anos {min(y2)}–{last} · {tot} carros em {last} · até {upto} · top {top}', flush=True)

# ---------- PxWeb genérico (Finlândia e outros) ----------
def pxweb(api, make_words, year_words, month_words=()):
    meta = json.loads(get(api))
    q = []; mk = yr = mo = None
    for v in meta['variables']:
        t = (v.get('text') or '').lower(); c = v['code']
        if any(w in t for w in make_words): mk = v; q.append({'code': c, 'selection': {'filter': 'all', 'values': ['*']}})
        elif any(w in t for w in year_words): yr = v; q.append({'code': c, 'selection': {'filter': 'all', 'values': ['*']}})
        else:
            if month_words and any(w in t for w in month_words): mo = v
            q.append({'code': c, 'selection': {'filter': 'item', 'values': [v['values'][0]]}})   # 1º valor = total
    body = json.dumps({'query': q, 'response': {'format': 'json-stat2'}}).encode()
    js = json.loads(get(api, data=body, hdr={'Content-Type': 'application/json'}))
    dims = js['id']; size = js['size']; val = js['value']
    lab = {d: js['dimension'][d]['category'] for d in dims}
    idx = {d: {i: k for k, i in lab[d]['index'].items()} for d in dims}
    out = collections.defaultdict(dict)
    import itertools
    for flat, pos in enumerate(itertools.product(*[range(s) for s in size])):
        v = val[flat] if isinstance(val, list) else val.get(str(flat))
        if not v: continue
        key = {d: idx[d][p] for d, p in zip(dims, pos)}
        m = lab[mk['code']]['label'][key[mk['code']]]; y = lab[yr['code']]['label'][key[yr['code']]]
        if re.search(r'total|yhteens|others|muut|campervan|asuntoauto', m, re.I): continue
        out[str(y)[:4]][m] = v
    return out, meta, mk, yr, mo

def fin():
    api = 'https://trafi2.stat.fi/PXWeb/api/v1/en/TraFi/Ensirekisteroinnit/010_ensirek_tau_101.px'
    years, meta, mk, yr, mo = pxweb(api, ('make',), ('year',), ('month',))
    # meses do último ano
    upto = max(years)
    try:
        q = []
        for v in meta['variables']:
            if v['code'] == yr['code']: q.append({'code': v['code'], 'selection': {'filter': 'item', 'values': [max(v['values'])]}})
            elif mo and v['code'] == mo['code']: q.append({'code': v['code'], 'selection': {'filter': 'all', 'values': ['*']}})
            else: q.append({'code': v['code'], 'selection': {'filter': 'item', 'values': [v['values'][0]]}})
        js = json.loads(get(api, data=json.dumps({'query': q, 'response': {'format': 'json-stat2'}}).encode(), hdr={'Content-Type': 'application/json'}))
        vals = js['value'][1:]; n = sum(1 for x in vals if x)
        if 0 < n < 12: upto = f'{max(years)}-{n:02d}'
    except Exception as e: print('  meses FIN:', e)
    put('FIN', years, 'Traficom (Finlândia), primeiros registros de carros de passeio', 'Carros novos registrados pela primeira vez; sem Åland.', upto)

# ---------- Países Baixos: RDW (CC0), carros novos = primeira admissão igual à primeira matrícula na Holanda ----------
def nld():
    base = 'https://opendata.rdw.nl/resource/m9d7-ebf2.json?'
    out = collections.defaultdict(dict); lastm = ''
    for y in range(Y0, time.gmtime().tm_year + 1):
        qs = {'$select': 'merk, count(*) as n', '$group': 'merk', '$limit': '5000',
              '$where': f"voertuigsoort='Personenauto' AND datum_eerste_toelating between '{y}0101' and '{y}1231' AND datum_eerste_toelating=datum_eerste_tenaamstelling_in_nederland"}
        rows = json.loads(get(base + urllib.parse.urlencode(qs)))
        for r in rows: out[str(y)][r['merk']] = int(r['n'])
    qs = {'$select': 'max(datum_eerste_toelating) as m', '$where': "voertuigsoort='Personenauto'"}
    try: lastm = json.loads(get(base + urllib.parse.urlencode(qs)))[0]['m']; lastm = f'{lastm[:4]}-{lastm[4:6]}'
    except Exception as e: print('  mês NLD:', e)
    put('NLD', out, 'RDW (Países Baixos), registro de veículos, dado aberto CC0', 'Carros cuja primeira matrícula foi na Holanda (exclui importados usados). Contagem a partir do registro atual: carros já exportados ou desmontados podem faltar nos anos mais antigos.', lastm)

# ---------- Reino Unido: DfT df_VEH0160_UK (Open Government Licence) ----------
def gbr():
    c = json.loads(get('https://www.gov.uk/api/content/government/statistical-data-sets/vehicle-licensing-statistics-data-files'))
    url = None
    def walk(o):
        nonlocal url
        if isinstance(o, dict):
            for v in o.values(): walk(v)
        elif isinstance(o, list):
            for v in o: walk(v)
        elif isinstance(o, str) and 'df_VEH0160_UK' in o and o.startswith('http') and o.endswith('.csv'): url = url or o
    walk(c)
    if not url:
        m = re.search(r'https://assets\.publishing\.service\.gov\.uk/[^"\']*df_VEH0160_UK\.csv', json.dumps(c)); url = m and m.group(0)
    if not url: raise RuntimeError('link do df_VEH0160_UK não encontrado')
    print('  ', url)
    rd = csv.reader(io.StringIO(get(url))); H = next(rd)
    qc = [(i, h) for i, h in enumerate(H) if re.match(r'^\d{4}\s*Q[1-4]$', h.strip())]
    ib = H.index('BodyType'); imk = H.index('Make')
    out = collections.defaultdict(lambda: collections.Counter()); lastq = max(h for _, h in qc)
    for r in rd:
        if r[ib].strip().lower() != 'cars': continue
        for i, h in qc:
            try: n = float(r[i] or 0)
            except: n = 0
            if n: out[h[:4]][r[imk]] += n
    yq = {h[:4] for _, h in qc if h[:4] == lastq[:4]}
    q = int(lastq.strip()[-1]); upto = f'{lastq[:4]}-{q*3:02d}'
    put('GBR', out, 'DfT/DVLA (Reino Unido), df_VEH0160_UK, Open Government Licence', 'Carros registrados pela primeira vez no Reino Unido (inclui uma pequena parte de importados usados).', upto)

# ---------- Dinamarca: Statistikbanken (Danmarks Statistik) ----------
def dnk():
    tabs = json.loads(get('https://api.statbank.dk/v1/tables?lang=en&format=JSON'))
    cand = [t for t in tabs if re.search(r'new', t['text'], re.I) and re.search(r'passenger car', t['text'], re.I) and any(re.search(r'make|brand', v, re.I) for v in t.get('variables', []))]
    print('  tabelas DK:', [(t['id'], t['text'], t.get('variables')) for t in cand][:6])
    if not cand: raise RuntimeError('tabela por marca não encontrada')
    tid = cand[0]['id']
    info = json.loads(get(f'https://api.statbank.dk/v1/tableinfo/{tid}?lang=en&format=JSON'))
    vs = []; mk = None
    for v in info['variables']:
        t = v['text'].lower()
        if re.search(r'make|brand', t): mk = v['id']; vs.append({'code': v['id'], 'values': ['*']})
        elif v.get('time') or v['id'].lower() in ('tid', 'time'): vs.append({'code': v['id'], 'values': ['*']})
        else: vs.append({'code': v['id'], 'values': [v['values'][0]['id']]})
    body = json.dumps({'table': tid, 'format': 'BULK', 'lang': 'en', 'variables': vs}).encode()
    txt = get('https://api.statbank.dk/v1/data', data=body, hdr={'Content-Type': 'application/json'})
    rd = csv.reader(io.StringIO(txt), delimiter=';'); H = next(rd)
    out = collections.defaultdict(collections.Counter); last = ''
    for r in rd:
        d = dict(zip(H, r)); per = d.get('TID') or d.get('TIME') or ''
        m = [d[k] for k in H if k.upper() not in ('TID', 'TIME', 'INDHOLD', 'CONTENT') and re.search(r'mærke|make|brand|maerke', k, re.I)]
        m = m[0] if m else [d[k] for k in H if k.upper() not in ('TID', 'TIME', 'INDHOLD', 'CONTENT')][-1]
        try: n = float((d.get('INDHOLD') or d.get('CONTENT') or '0').replace('..', '0'))
        except: n = 0
        if re.search(r'total|i alt|other|øvrige|andre', m, re.I) or not n: continue
        y = per[:4]; out[y][m] += n
        mm = re.match(r'(\d{4})M(\d\d)', per)
        if mm: last = max(last, f'{mm.group(1)}-{mm.group(2)}')
    put('DNK', out, f'Danmarks Statistik, Statistikbanken ({tid})', 'Carros de passeio novos registrados.', last or max(out))

# ---------- Alemanha: KBA FZ10 (Neuzulassungen nach Marken und Modellreihen) ----------
def deu():
    pg = get('https://www.kba.de/DE/Statistik/Produktkatalog/produkte/Fahrzeuge/fz10/fz10_gentab.html')
    links = sorted(set(re.findall(r'(/SharedDocs/Downloads/DE/Statistik/Fahrzeuge/FZ10/fz10_(\d{4})_(\d\d)\.xlsx[^"\']*)', pg)), key=lambda x: (x[1], x[2]))
    print('  KBA arquivos:', len(links), links[-1][1:] if links else '')
    if not links: raise RuntimeError('nenhum FZ10 encontrado')
    import openpyxl
    def brands(url):
        wb = openpyxl.load_workbook(io.BytesIO(get('https://www.kba.de' + url.replace('&amp;', '&'), raw=True)), read_only=True, data_only=True)
        best = None
        for ws in wb.worksheets:
            res = collections.Counter(); cur = None
            for row in ws.iter_rows(values_only=True):
                cells = [c for c in row if c is not None]
                txt = [str(c).strip() for c in cells if isinstance(c, str)]
                nums = [c for c in cells if isinstance(c, (int, float))]
                z = [t for t in txt if re.search(r'ZUSAMMEN', t, re.I)]
                if z and nums:
                    m = re.sub(r'\s*ZUSAMMEN.*', '', z[0], flags=re.I).strip() or cur
                    if m: res[m] = nums[0]
                elif txt and not nums: cur = txt[0]
            if res and (best is None or sum(res.values()) > sum(best.values())): best = res
        return best or {}
    out = {}; per_year = collections.defaultdict(list)
    for url, y, m in links: per_year[y].append((m, url))
    for y in sorted(per_year):
        if int(y) < Y0: continue
        ms = sorted(per_year[y]); acc = collections.Counter()
        for m, url in ms:
            try: acc.update(brands(url))
            except Exception as e: print('  KBA', y, m, e)
        out[y] = acc
    lasty = max(per_year); upto = f'{lasty}-{max(per_year[lasty])[0]}'
    put('DEU', out, 'Kraftfahrt-Bundesamt (Alemanha), FZ10 — Neuzulassungen nach Marken', 'Carros de passeio novos registrados (soma dos meses publicados).', upto)


# ---------- cache: anos fechados de rodadas anteriores (fontes pesadas não precisam baixar tudo de novo) ----------
OLD = {}
try:
    _p = os.path.join(R, 'd', 'marcas.js')
    if os.path.exists(_p): OLD = json.loads(open(_p, encoding='utf-8').read().split(',', 1)[1].rsplit(')', 1)[0]).get('c', {})
except Exception as e: print('cache ilegível:', e)
def cached(iso, y):
    o = OLD.get(iso); u = (o or {}).get('u', '')
    v = o['y'][str(y)] if o and str(y) in o['y'] and str(y) < u[:4] else None   # só anos já fechados
    if v and sum(k.isdigit() for k in v) > len(v) / 2: return None   # cache com códigos em vez de nomes: recalcula
    return v

# ---------- JSON-stat 2 genérico ----------
def jsonstat(js):
    import itertools
    dims = js['id']; size = js['size']; val = js['value']
    cat = {d: js['dimension'][d]['category'] for d in dims}
    inv = {d: ({i: k for k, i in cat[d]['index'].items()} if isinstance(cat[d]['index'], dict) else dict(enumerate(cat[d]['index']))) for d in dims}
    lab = {d: js['dimension'][d].get('label', d) for d in dims}
    for flat, pos in enumerate(itertools.product(*[range(n) for n in size])):
        v = val[flat] if isinstance(val, list) else val.get(str(flat))
        if v is None: continue
        yield {lab[d]: (cat[d].get('label') or {}).get(inv[d][p], inv[d][p]) for d, p in zip(dims, pos)}, v

# ---------- Irlanda: CSO (PxStat, CC BY 4.0) ----------
def irl():
    # CSO: TEA18 (2015–2019) e TEA29 (2017–ano passado) anuais com a estatística "New Private Cars";
    # TEM24 (mensal, só carros novos, 2022 em diante) para o ano corrente. Só o total das outras dimensões.
    MES = {m: i + 1 for i, m in enumerate(['january','february','march','april','may','june','july','august','september','october','november','december'])}
    def ler(code):
        js = json.loads(get(f'https://ws.cso.ie/public/api.restful/PxStat.Data.Cube_API.ReadDataset/{code}/JSON-stat/2.0/en', tries=4))
        labs = [js['dimension'][d].get('label', d) for d in js['id']]
        mk = next(l for l in labs if re.search(r'make', l, re.I))
        res = collections.defaultdict(collections.Counter); ult = ''
        for d, v in jsonstat(js):
            if not v: continue
            m = d[mk]
            if re.search(r'all makes|all other|total', m, re.I): continue
            st = next((str(x) for k, x in d.items() if re.search(r'statistic', k, re.I)), '')
            if st and not re.search(r'^new', st, re.I): continue
            if any(re.search(r'engine|emission|licens|authority', k, re.I) and not re.match(r'all\b', str(x), re.I) for k, x in d.items()): continue
            per = next((str(x) for k, x in d.items() if re.search(r'year|month', k, re.I)), '')
            y = per[:4]
            if not y.isdigit(): continue
            res[y][m.upper()] += v
            mm = re.match(r'(\d{4})\s*M?(\d\d)$', per) or re.match(r'(\d{4})\s+([A-Za-z]+)', per)
            if mm:
                mo = int(mm.group(2)) if mm.group(2).isdigit() else MES.get(mm.group(2).lower())
                if mo: ult = max(ult, f'{mm.group(1)}-{mo:02d}')
        print('  IRL', code, 'anos', sorted(res), 'até', ult)
        return res, ult
    out = {}; last = ''; fontes = []
    for code in ['TEA18', 'TEA29', 'TEM24']:
        try: r, u = ler(code)
        except Exception as e: print('  IRL', code, e); continue
        fontes.append(code)
        for y, c in r.items():
            if code == 'TEM24' and y in out: continue   # ano fechado: fica a tabela anual
            out[y] = c
        if code == 'TEM24': last = u
    if not out: raise RuntimeError('CSO sem dados')
    put('IRL', out, f'CSO (Irlanda), {", ".join(fontes)}, CC BY 4.0', 'Carros novos licenciados pela primeira vez (sem importados usados).', last or max(out))

# ---------- Suíça: ASTRA, registro de veículos (dado aberto), um arquivo por ano ----------
def che():
    base = 'https://opendata.astra.admin.ch/ivzod/1000-Fahrzeuge_IVZ/1200-Neuzulassungen/1210-Datensaetze_monatlich/'
    now = time.gmtime().tm_year
    files = [(y, base + f'1213-Vorjahresdaten/NEUZU-{y}.txt') for y in range(max(Y0, 2016), now)] + [(now, base + 'NEUZU.txt')]
    out = {}; last = ''
    for y, u in files:
        c = cached('CHE', y)
        if c: out[str(y)] = c; continue
        rq = urllib.request.Request(u, headers=UA); acc = collections.Counter(); H = None; seen = collections.Counter()
        with urllib.request.urlopen(rq, timeout=600) as fh:
            for raw in io.TextIOWrapper(fh, encoding='latin-1', errors='replace'):
                parts = raw.rstrip('\r\n').split('\t')
                if H is None:
                    H = [h.strip().lower() for h in parts]
                    im = H.index('marke') if 'marke' in H else next(i for i, h in enumerate(H) if 'marke' in h and 'code' not in h)
                    ia = next((i for i, h in enumerate(H) if 'fahrzeugart' in h and 'code' not in h), next((i for i, h in enumerate(H) if 'fahrzeugart' in h), None))
                    idt = H.index('neuzulassungen_bis') if 'neuzulassungen_bis' in H else None
                    print('  CHE', y, 'colunas:', H[:40]); continue
                if len(parts) <= im: continue
                fa = parts[ia].strip() if ia is not None and len(parts) > ia else ''
                seen[fa] += 1
                if ia is not None and not re.search(r'personenwagen|^10$|voiture', fa, re.I): continue
                acc[parts[im].strip()] += 1
                if y == now and idt is not None and len(parts) > idt:
                    d = parts[idt].strip(); mm = re.search(r'(\d{4})-(\d\d)|(\d\d)\.(\d\d)\.(\d{4})', d)
                    if mm: last = max(last, f'{mm.group(1)}-{mm.group(2)}' if mm.group(1) else f'{mm.group(5)}-{mm.group(4)}')
        print('  CHE', y, 'tipos:', seen.most_common(6), 'carros:', sum(acc.values()))
        out[str(y)] = acc
    put('CHE', out, 'ASTRA (Suíça), registro de veículos IVZ, dado aberto', 'Carros de passeio novos postos em circulação (inclui importação direta de carros novos).', last or str(now))

# ---------- Espanha: DGT, microdados mensais de matrículas ----------
def esp():
    L = [8,1,8,30,22,1,21,2,1,5,6,6,6,3,2,2,2,2,24,2,2,1,8,5,8,1]
    pos = [sum(L[:i]) for i in range(len(L) + 1)]
    P_FEC, P_MARCA, P_TIPO, P_NU = (pos[0], pos[1]), (pos[3], pos[4]), (pos[7], pos[8]), (pos[25], pos[26])
    now = time.gmtime(); out = collections.defaultdict(collections.Counter); last = ''
    for y in range(max(Y0, 2018), now.tm_year + 1):
        c = cached('ESP', y)
        if c: out[str(y)] = collections.Counter(c); continue
        for m in range(1, 13):
            if (y, m) >= (now.tm_year, now.tm_mon): break
            u = f'https://www.dgt.es/microdatos/salida/{y}/{m}/vehiculos/matriculaciones/export_mensual_mat_{y}{m:02d}.zip'
            try: z = zipfile.ZipFile(io.BytesIO(get(u, raw=True, tries=2)))
            except Exception as e: print('  ESP', y, m, 'sem arquivo'); continue
            n0 = sum(out[str(y)].values())
            for nm in z.namelist():
                for raw in io.TextIOWrapper(z.open(nm), encoding='latin-1', errors='replace'):
                    if len(raw) < P_NU[1] or raw.startswith('Veh'): continue
                    if raw[P_TIPO[0]:P_TIPO[1]] != '40' or raw[P_NU[0]:P_NU[1]] != 'N': continue
                    out[str(y)][raw[P_MARCA[0]:P_MARCA[1]].strip()] += 1
            if sum(out[str(y)].values()) > n0: last = f'{y}-{m:02d}'
            print('  ESP', y, m, sum(out[str(y)].values()) - n0, flush=True)
    put('ESP', out, 'DGT (Espanha), microdados mensais de matrículas', 'Carros de passeio (turismos) novos matriculados.', last)

# ---------- Brasil: Fenabrave, Informativo mensal de emplacamentos (PDF) ----------
def bra():
    """Ranking por marca acumulado no ano, segmento Automóveis (sem comerciais leves), do informativo de dezembro de cada ano
    (no ano corrente, o mais recente). O PDF traz só as 21 maiores marcas; o resto do total do segmento entra como OUTRAS.
    O site mantém os informativos desde 2024; anos fechados que já não estejam no site ficam da rodada anterior."""
    import subprocess, tempfile
    BASE = 'https://www.fenabrave.org.br/portal/files/'
    html = get('https://www.fenabrave.org.br/portal/conteudo/emplacamentos', hdr={'User-Agent': 'Mozilla/5.0'})
    fs = {}
    for f in re.findall(r'portal/files/((\d{4})_(\d{2})_02[^"\']*?\.pdf)', html):
        fs.setdefault(int(f[1]), {})[int(f[2])] = f[0]
    for y in range(2024, NOW_Y):
        if 12 not in fs.get(y, {}): fs.setdefault(y, {})[12] = '%d_12_02.pdf' % y
    NM = {'VW': 'VOLKSWAGEN', 'GM': 'CHEVROLET', 'M.BENZ': 'MERCEDES-BENZ', 'CAOA CHERY': 'CHERY', 'CAOA CHANGAN': 'CHANGAN', 'OMODA JAECOO': 'OMODA'}
    out, last = {}, ''
    for y in sorted(fs):
        if y < NOW_Y and cached('BRA', y): out[str(y)] = cached('BRA', y); continue
        for m in sorted(fs[y], reverse=True):
            try: b = get(BASE + urllib.parse.quote(fs[y][m]), raw=True, tries=2, hdr={'User-Agent': 'Mozilla/5.0'})
            except Exception as e: print('  BRA sem', fs[y][m], e); continue
            if b[:4] != b'%PDF': continue
            with tempfile.NamedTemporaryFile(suffix='.pdf', delete=False) as tf: tf.write(b)
            t = subprocess.run(['pdftotext', '-layout', tf.name, '-'], capture_output=True, text=True).stdout; os.unlink(tf.name)
            tot = re.search(r'A\) Autos\s+[\d.]+\s+[\d.]+\s+([\d.]+)', t)
            pg = next((p for p in t.split('\f') if re.search(r'Ranking por marca acumulado at[ée]', p)), None)
            if not tot or not pg: print('  BRA PDF sem tabela:', fs[y][m]); continue
            h = re.search(r'acumulado at[ée]\s+(\w+)/(\d{4})', pg)
            if not h or int(h.group(2)) != y: continue
            d = {}
            for ln in pg.split('AUTOMÓVEIS + COMERCIAIS')[0].splitlines():
                r = re.match(r'\s*\d+º\s+(.+?)\s+([\d.]+)\s+[\d,]+%', ln)
                if r: n = NM.get(r.group(1).strip(), r.group(1).strip()); d[n] = d.get(n, 0) + int(r.group(2).replace('.', ''))
            total = int(tot.group(1).replace('.', ''))
            if len(d) < 10 or sum(d.values()) > total: print('  BRA tabela estranha:', fs[y][m]); continue
            d['OUTRAS'] = total - sum(d.values())
            out[str(y)] = d; last = max(last, '%d-%02d' % (y, m)); print('  BRA', y, m, total, flush=True); break
    if not last: last = (OLD.get('BRA') or {}).get('u', '')
    put('BRA', out, 'Fenabrave (Brasil), Informativo mensal de emplacamentos', 'Automóveis novos emplacados (sem comerciais leves, como picapes e furgões). A Fenabrave publica só as 21 maiores marcas; o resto aparece como “outras”.', last)

COLETORES = [('FIN', fin), ('NLD', nld), ('GBR', gbr), ('DEU', deu), ('IRL', irl), ('CHE', che), ('ESP', esp), ('BRA', bra)]   # Dinamarca: a Statistikbanken não divide por marca
for iso, f in COLETORES:
    print('==', iso, flush=True)
    try: f()
    except Exception as e: print('  FALHOU', iso, e); traceback.print_exc()

if not OUT: sys.exit('nenhum país coletado')
# preserva países que falharam desta vez, com os dados da rodada anterior
p = os.path.join(R, 'd', 'marcas.js')
if os.path.exists(p):
    try:
        old = json.loads(open(p, encoding='utf-8').read().split(',', 1)[1].rsplit(')', 1)[0])
        for k, v in old.get('c', {}).items():
            if k not in OUT: OUT[k] = v; print('  mantido da rodada anterior:', k)
    except Exception as e: print('arquivo anterior ilegível:', e)
used = {m for c in OUT.values() for y in c['y'].values() for m in y}
unk = collections.Counter()
for c in OUT.values():
    for y in c['y'].values():
        for m, n in y.items():
            if m not in B: unk[m] += n
print('marcas sem país (maiores):', unk.most_common(25))
s = 'ATLAS_CHUNK("marcas",' + json.dumps({'c': OUT, 'b': {m: B[m] for m in used if m in B}}, ensure_ascii=False, separators=(',', ':')) + ');'
open(p, 'w', encoding='utf-8').write(s)
print('ok', sorted(OUT), len(s), 'bytes')
