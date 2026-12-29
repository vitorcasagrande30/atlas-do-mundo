"""Atlas do Mundo: mapas simples (um número por país e por ano), todos no mesmo molde.
Cada pacote vira um arquivo d/sx_<pacote>.js = ATLAS_CHUNK("sx_<pacote>",{<mapa>:{y0,yN,c:{ISO:[...]}}}); null = sem dado no ano.
O site (sx.js) mostra o dado do ano escolhido ou, se faltar, o mais recente até 5 anos antes.
Fontes: OMS (Global Health Observatory), OIT (ILOSTAT), World Happiness Report (via Our World in Data), Banco Mundial (Women, Business and the Law), NCD-RisC,
ONU (World Marriage Data e Anuário Demográfico), WID, tabela de medalhas olímpicas, IEA (Global EV Data Explorer), Microsoft (AI Diffusion Report),
European Payments Council (registro do SCT Inst) e a tabela à mão tools/pagamento_instantaneo.json. Se uma fonte falhar, o mapa antigo fica como está.
Precisa de: pip install pycountry openpyxl xlrd msoffcrypto-tool"""
import csv, io, json, os, re, sys, time, traceback, urllib.request, urllib.parse, zipfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'atlasoftheworld.org data routine'}
MAP = {'XKX': 'KOS', 'PSE': 'PSX', 'SSD': 'SDS', 'ESH': 'SAH'}
s = open(os.path.join(R, 'data.js'), encoding='utf-8').read(); i = s.index('"names":{'); NAMES = json.loads(s[i + 8:s.index('}', i) + 1])
NOW = time.gmtime().tm_year
def raw(u, tries=6, timeout=300):
    for t in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=timeout).read().decode('utf-8')
        except Exception as e:
            print('  tentativa', t, e, flush=True); time.sleep(10 * (t + 1))
    raise RuntimeError('sem resposta: ' + u)
def rawb(u, tries=6, timeout=600, ua=None):
    """bytes de um endereço; se a ligação cair no meio, retoma de onde parou"""
    buf = b''
    for t in range(tries):
        h = {'User-Agent': ua} if ua else dict(UA)
        if buf: h['Range'] = 'bytes=%d-' % len(buf)
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=timeout)
            if buf and r.status != 206: buf = b''
            tot = len(buf) + int(r.headers.get('Content-Length') or 0)
            while True:
                k = r.read(1 << 16)
                if not k: break
                buf += k
            if not tot or len(buf) >= tot: return buf
            raise IOError('veio só parte do arquivo')
        except Exception as e:
            if getattr(e, 'code', 0) == 404: raise
            print('  tentativa', t, type(e).__name__, len(buf), flush=True); time.sleep(min(30, 2 * (t + 1)))
    raise RuntimeError('sem resposta: ' + u)
NAV = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36'
# nomes que as fontes usam e o pycountry não acha sozinho
APELIDO = {'bolivia (plurinational state of)': 'BOL', 'bolivia': 'BOL', 'brunei darussalam': 'BRN', 'cabo verde': 'CPV', 'cape verde': 'CPV', 'china (hong kong sar)': 'HKG', 'china, hong kong sar': 'HKG', 'china, macao sar': 'MAC', 'china, hong kong special administrative region': 'HKG', 'china, macao special administrative region': 'MAC',
  'congo': 'COG', 'dr congo': 'COD', 'democratic republic of the congo': 'COD', "cote d'ivoire": 'CIV', "côte d'ivoire": 'CIV', 'czech republic': 'CZE', 'czechia': 'CZE', "dem. people's rep. of korea": 'PRK', "democratic people's republic of korea": 'PRK', 'north korea': 'PRK', 'republic of korea': 'KOR', 'south korea': 'KOR',
  'iran (islamic republic of)': 'IRN', 'iran': 'IRN', "lao people's democratic republic": 'LAO', 'lao pdr': 'LAO', 'laos': 'LAO', 'macedonia (tfyr)': 'MKD', 'north macedonia': 'MKD', 'tfyr of macedonia': 'MKD', 'the former yugoslav republic of macedonia': 'MKD', 'micronesia (federated states of)': 'FSM', 'micronesia (fed. states of)': 'FSM',
  'republic of moldova': 'MDA', 'moldova': 'MDA', 'occupied palestinian territory': 'PSX', 'state of palestine': 'PSX', 'palestine': 'PSX', 'russian federation': 'RUS', 'russia': 'RUS', 'swaziland': 'SWZ', 'eswatini': 'SWZ', 'syrian arab republic': 'SYR', 'syria': 'SYR', 'taiwan': 'TWN', 'united republic of tanzania': 'TZA', 'tanzania': 'TZA',
  'turkey': 'TUR', 'türkiye': 'TUR', 'turkiye': 'TUR', 'united kingdom of great britain and northern ireland': 'GBR', 'united kingdom': 'GBR', 'united states of america': 'USA', 'venezuela (bolivarian republic of)': 'VEN', 'venezuela': 'VEN', 'viet nam': 'VNM', 'vietnam': 'VNM', 'kosovo': 'KOS', 'south sudan': 'SDS', 'western sahara': 'SAH',
  'guinea bissau': 'GNB', 'timor-leste': 'TLS', 'saint vincent and the grenadines': 'VCT', 'st. vincent and the grenadines': 'VCT', 'saint kitts and nevis': 'KNA', 'saint lucia': 'LCA', 'bahamas': 'BHS', 'gambia': 'GMB', 'netherlands (kingdom of the)': 'NLD', 'curaçao': 'CUW', 'réunion': 'REU', 'sint maarten (dutch part)': 'SXM',
  'wallis and futuna islands': 'WLF', 'faeroe islands': 'FRO', 'faroe islands': 'FRO', 'united states virgin islands': 'VIR', 'british virgin islands': 'VGB', 'turks and caicos islands': 'TCA', 'falkland islands (malvinas)': 'FLK', 'holy see': 'VAT', 'china': 'CHN', 'niger': 'NER', 'dominica': 'DMA', 'guinea': 'GIN', 'ireland': 'IRL', 'georgia': 'GEO', 'sudan': 'SDN', 'samoa': 'WSM', 'netherlands': 'NLD', 'korea': 'KOR', 'congo (drc)': 'COD', 'hong kong sar': 'HKG', 'macao sar': 'MAC', 'the netherlands': 'NLD', 'slovak republic': 'SVK'}
def iso(nome=None, num=None, a2=None):
    """qualquer nome ou código de país -> código do site, ou None"""
    import pycountry
    c = None
    if num is not None: c = pycountry.countries.get(numeric=str(int(float(num))).zfill(3)); c = c and c.alpha_3
    elif a2 is not None: c = pycountry.countries.get(alpha_2=a2); c = c and c.alpha_3
    else:
        n = re.sub(r'\s+', ' ', nome).strip().lower()
        c = APELIDO.get(n)
        if not c:
            try: c = pycountry.countries.lookup(n).alpha_3
            except LookupError: c = None
    c = MAP.get(c, c)
    return c if c in NAMES else None
def pack(D, dec, ymax=None):
    """D = {ISO:{ano:valor}} -> {y0,yN,c}"""
    D = {c: {y: v for y, v in ys.items() if ymax is None or y <= ymax} for c, ys in D.items()}; D = {c: ys for c, ys in D.items() if ys}
    y0 = min(min(ys) for ys in D.values()); yN = max(max(ys) for ys in D.values()); out = {}
    for c in sorted(D):
        a = [round(D[c][y], dec) if y in D[c] else None for y in range(y0, yN + 1)]
        while a and a[-1] is None: a.pop()
        out[c] = a
    return {'y0': y0, 'yN': yN, 'c': out}
def who(code, sex=True):
    """OMS GHO: países, ambos os sexos."""
    u = "https://ghoapi.azureedge.net/api/%s?$filter=" % code + urllib.parse.quote("SpatialDimType eq 'COUNTRY'" + (" and Dim1 eq 'SEX_BTSX'" if sex else ''))
    D = {}
    for r in json.loads(raw(u))['value']:
        c = MAP.get(r['SpatialDim'], r['SpatialDim'])
        if c in NAMES and r.get('NumericValue') is not None: D.setdefault(c, {})[int(r['TimeDim'])] = float(r['NumericValue'])
    if len(D) < 100: raise RuntimeError(code + ': poucos países')
    return D
def ilo(q):
    D = {}
    for r in csv.DictReader(io.StringIO(raw('https://rplumber.ilo.org/data/indicator/?' + q + '&format=.csv'))):
        c = MAP.get(r['ref_area'], r['ref_area'])
        if c in NAMES and r['obs_value'] not in ('', None): D.setdefault(c, {})[int(r['time'])] = float(r['obs_value'])
    if len(D) < 80: raise RuntimeError('OIT: poucos países')
    return D
def owid(slug, col=None):
    D = {}
    for r in csv.DictReader(io.StringIO(raw('https://ourworldindata.org/grapher/%s.csv?v=1&csvType=full&useColumnShortNames=true' % slug))):
        c = MAP.get(r.get('code') or r.get('Code'), r.get('code') or r.get('Code')); k = col or [x for x in r if x.lower() not in ('entity', 'code', 'year')][0]
        if c in NAMES and r[k] not in ('', None): D.setdefault(c, {})[int(r.get('year') or r.get('Year'))] = float(r[k])
    if len(D) < 30: raise RuntimeError(slug + ': poucos países')
    return D
_C = {}
def memo(k, f):
    if k not in _C: _C[k] = f()
    return _C[k]
def wbl_pens():
    """Banco Mundial, Women, Business and the Law: idade legal para aposentadoria integral. Acha a planilha mais nova na página de dados. O ano do relatório retrata a lei em 1º de outubro do ano anterior."""
    import openpyxl
    pg = rawb('https://wbl.worldbank.org/en/wbl-data', ua=NAV).decode('utf-8', 'replace'); L = sorted(set(re.findall(r'''[^"']*Pension-Data\.xlsx''', pg)))
    if not L: raise RuntimeError('WBL: planilha de pensão não encontrada')
    u = L[-1]; u = u if u.startswith('http') else 'https://wbl.worldbank.org' + u
    ws = [w for w in openpyxl.load_workbook(io.BytesIO(rawb(u, ua=NAV)), read_only=True, data_only=True) if 'Pension' in w.title][0]
    M = {}; W = {}; ci = None
    for r in ws.iter_rows(values_only=True):
        if ci is None:
            t = [str(x or '') for x in r]
            if 'ISO Code' in t: ci = (t.index('ISO Code'), t.index('Report Year'), [i for i, x in enumerate(t) if 'Ages men (full' in x][0], [i for i, x in enumerate(t) if 'Ages women (full' in x][0])
            continue
        c = MAP.get(r[ci[0]], r[ci[0]])
        if c not in NAMES: continue
        y = int(float(r[ci[1]])) - 1
        for D, j in ((M, ci[2]), (W, ci[3])):
            try: v = float(r[j])
            except (TypeError, ValueError): continue
            if 40 <= v <= 80: D.setdefault(c, {})[y] = v
    if len(M) < 120: raise RuntimeError('WBL: poucos países')
    return M, W
def ncd_altura():
    """NCD-RisC (Lancet 2020): altura média aos 19 anos, por ano, 1985–2019."""
    z = zipfile.ZipFile(io.BytesIO(rawb('https://www.ncdrisc.org/downloads/bmi-height-2020/height/all_countries/NCD_RisC_Lancet_2020_height_child_adolescent_country.zip', ua=NAV, tries=40)))
    M = {}; W = {}; fora = set()
    for r in csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]), encoding='latin-1')):
        if r['Age group'] != '19': continue
        c = iso(r['Country'])
        if not c: fora.add(r['Country']); continue
        (M if r['Sex'] == 'Boys' else W).setdefault(c, {})[int(r['Year'])] = float(r['Mean height'])
    print('  altura, fora:', sorted(fora))
    if len(M) < 150: raise RuntimeError('NCD-RisC: poucos países')
    return M, W
def onu_casar():
    """ONU, World Marriage Data: idade média ao primeiro casamento (SMAM). Com mais de uma fonte no mesmo ano, vale o censo; senão a média das que houver."""
    import openpyxl
    pg = rawb('https://www.un.org/development/desa/pd/data/world-marriage-data', ua=NAV).decode('utf-8', 'replace'); L = re.findall(r'href="([^"]*wmd_marital_status\.xlsx)"', pg)
    u = L[0] if L else 'https://www.un.org/development/desa/pd/sites/www.un.org.development.desa.pd/files/undesa_pd_2019_wmd_marital_status.xlsx'
    ws = openpyxl.load_workbook(io.BytesIO(rawb(u, ua=NAV)), read_only=True, data_only=True)['SMAM']
    T = {}; hd = None
    for r in ws.iter_rows(values_only=True):
        if hd is None:
            if r and r[0] == 'Country or area': hd = list(r)
            continue
        if not r or r[1] is None: continue
        c = iso(num=r[1])
        if not c: continue
        try: v = float(r[hd.index('DataValue')]); y = int(float(r[hd.index('YearEnd')]))
        except (TypeError, ValueError): continue
        if not 12 <= v <= 45: continue
        T.setdefault((r[hd.index('Sex')], c, y), []).append((0 if 'ensus' in str(r[hd.index('DataProcess')]) else 1, v))
    M = {}; W = {}
    for (sx, c, y), L in T.items():
        p = min(x[0] for x in L); vs = [x[1] for x in L if x[0] == p]
        (M if sx == 'Men' else W).setdefault(c, {})[y] = sum(vs) / len(vs)
    # salto de mais de 6 anos em relação ao dado anterior do mesmo país (em até 15 anos) não acontece na vida real: é pesquisa com outra cobertura. Fica fora.
    for D in (M, W):
        for c, ys in D.items():
            ant = None
            for y in sorted(ys):
                if ant and y - ant[0] <= 15 and abs(ys[y] - ant[1]) > 6: print('  casar, descartado:', c, y, round(ys[y], 1), 'depois de', ant); del ys[y]; continue
                ant = (y, ys[y])
    if len(W) < 150: raise RuntimeError('WMD: poucos países')
    return M, W
def _planilha(b):
    """tabelas do Anuário Demográfico: ora .xls binário (às vezes com a proteção padrão do Excel), ora XML de planilha"""
    if b[:4] == b'\xd0\xcf\x11\xe0':
        import xlrd
        try: sh = xlrd.open_workbook(file_contents=b).sheet_by_index(0)
        except xlrd.XLRDError:
            import msoffcrypto
            f = msoffcrypto.OfficeFile(io.BytesIO(b)); f.load_key(password='VelvetSweatshop'); o = io.BytesIO(); f.decrypt(o); sh = xlrd.open_workbook(file_contents=o.getvalue()).sheet_by_index(0)
        return [[str(x).strip() for x in sh.row_values(i)] for i in range(sh.nrows)]
    out = []
    for r in re.findall(r'<(?:ss:)?Row[^>]*>(.*?)</(?:ss:)?Row>', b.decode('utf-8-sig'), re.S):
        cells = []
        for a, d in re.findall(r'<(?:ss:)?Cell([^>]*?)(?:/>|>(.*?)</(?:ss:)?Cell>)', r, re.S):
            m = re.search(r'ss:Index="(\d+)"', a)
            if m:
                while len(cells) < int(m.group(1)) - 1: cells.append('')
            v = re.search(r'<(?:ss:)?Data[^>]*>(.*?)</(?:ss:)?Data>', d or '', re.S)
            cells.append(re.sub(r'<[^>]+>', '', v.group(1)).strip() if v else '')
            m = re.search(r'ss:MergeAcross="(\d+)"', a)
            if m: cells += [''] * int(m.group(1))
        out.append(cells)
    return out
ANO = r'(19|20)\d\d(\.0)?'
def onu_divorcio():
    """ONU, Anuário Demográfico: taxa bruta de divórcios (por mil habitantes). Cada edição traz cinco anos; a edição mais nova vale sobre a antiga. O número da tabela muda de edição para edição."""
    D = {}; eds = 0; fora = set()
    for y in range(NOW, 2015, -1):
        for t in (24, 25, 23, 26, 22):
            try: b = rawb('https://unstats.un.org/unsd/demographic-social/products/dyb/documents/DYB%d/table%02d.xls' % (y, t), tries=2, timeout=120, ua=NAV)
            except Exception: continue
            if b[:5] == b'<!DOC': continue
            try: R = _planilha(b)
            except Exception as e: print('  DYB', y, t, e); continue
            if not re.search(r'crude divorce rates', ' '.join(' '.join(r) for r in R[:5]), re.I): continue
            hi = next(i for i, r in enumerate(R) if sum(1 for x in r if re.fullmatch(ANO, x)) >= 6)
            cols = [(j, int(float(x))) for j, x in enumerate(R[hi]) if re.fullmatch(ANO, x)]; rate = cols[len(cols) // 2:]
            nome = None
            for r in R[hi + 1:]:
                r = r + [''] * 40; a = r[0]
                if a and not any(r[1:30]): nome = a; continue
                if a.startswith('Total') and nome:
                    n = re.sub(r'[\d, ]+$', '', nome.split(' - ')[0]).strip(); c = iso(n)
                    if not c: fora.add(n); continue
                    for j, yy in rate:
                        try: v = float(r[j])
                        except ValueError: continue
                        if 0 < v < 12: D.setdefault(c, {}).setdefault(yy, v)
            eds += 1; print('  DYB', y, 'tabela', t, len(D), flush=True); break
    print('  divórcio, fora:', sorted(fora))
    if eds < 3 or len(D) < 80: raise RuntimeError('DYB: poucas edições ou países')
    return D
def wid_riqueza():
    """WID: fatia da riqueza do 1% e dos 10% mais ricos. Só entra país em que a WID tem estimativa própria da distribuição da riqueza (nota de qualidade acima de zero); nos demais o número da WID é a média da região, e fica fora."""
    import pycountry
    A = {}; B = {}; fora = 0
    for pc in pycountry.countries:
        c = MAP.get(pc.alpha_3, pc.alpha_3)
        if c not in NAMES: continue
        a2 = 'KS' if c == 'KOS' else pc.alpha_2
        try: meta = rawb('https://wid.world/bulk_download/WID_metadata_%s.csv' % a2, tries=2, timeout=120).decode('utf-8', 'replace')
        except Exception: continue
        q = 0.0
        for r in csv.DictReader(io.StringIO(meta), delimiter=';'):
            if r['variable'] == 'shweal992j':
                try: q = float(r.get('avg_quality') or r.get('data_quality') or 0)
                except ValueError: q = 0.0
        if q <= 0: fora += 1; continue
        try: txt = rawb('https://wid.world/bulk_download/WID_data_%s.csv' % a2, tries=3, timeout=600).decode('utf-8', 'replace')
        except Exception as e: print('  WID', a2, e); continue
        for ln in txt.split('\n'):
            if not ln.startswith(a2 + ';shweal992j;'): continue
            f = ln.split(';')
            if f[2] not in ('p99p100', 'p90p100'): continue
            y = int(f[3])
            if 1900 <= y <= NOW: (A if f[2] == 'p99p100' else B).setdefault(c, {})[y] = float(f[4]) * 100
        print('  WID', a2, q, len(A.get(c, {})), flush=True)
    print('  WID: sem estimativa própria (fora):', fora)
    if len(A) < 15: raise RuntimeError('WID: poucos países')
    return A, B
COI = {'ALG': 'DZA', 'ANG': 'AGO', 'ANT': 'ATG', 'ARU': 'ABW', 'BAH': 'BHS', 'BAN': 'BGD', 'BAR': 'BRB', 'BER': 'BMU', 'BHU': 'BTN', 'BIZ': 'BLZ', 'BOT': 'BWA', 'BRU': 'BRN', 'BUL': 'BGR', 'BUR': 'BFA', 'CAM': 'KHM', 'CAY': 'CYM', 'CGO': 'COG', 'CHA': 'TCD', 'CHI': 'CHL', 'CRC': 'CRI', 'CRO': 'HRV', 'DEN': 'DNK', 'ESA': 'SLV', 'FIJ': 'FJI', 'GAM': 'GMB',
  'GBS': 'GNB', 'GEQ': 'GNQ', 'GER': 'DEU', 'GRE': 'GRC', 'GRN': 'GRD', 'GUA': 'GTM', 'GUI': 'GIN', 'HAI': 'HTI', 'HON': 'HND', 'INA': 'IDN', 'IRI': 'IRN', 'ISV': 'VIR', 'IVB': 'VGB', 'KSA': 'SAU', 'KUW': 'KWT', 'LAT': 'LVA', 'LBA': 'LBY', 'LES': 'LSO', 'MAD': 'MDG', 'MAS': 'MYS', 'MAW': 'MWI', 'MGL': 'MNG', 'MON': 'MCO', 'MRI': 'MUS',
  'MTN': 'MRT', 'MYA': 'MMR', 'NCA': 'NIC', 'NED': 'NLD', 'NEP': 'NPL', 'NGR': 'NGA', 'NIG': 'NER', 'OMA': 'OMN', 'PAR': 'PRY', 'PHI': 'PHL', 'PLE': 'PSX', 'POR': 'PRT', 'PUR': 'PRI', 'RSA': 'ZAF', 'SAM': 'WSM', 'SEY': 'SYC', 'SIN': 'SGP', 'SKN': 'KNA', 'SLO': 'SVN', 'SOL': 'SLB', 'SRI': 'LKA', 'SSD': 'SDS', 'SUD': 'SDN', 'SUI': 'CHE', 'TAN': 'TZA',
  'TGA': 'TON', 'TOG': 'TGO', 'TPE': 'TWN', 'UAE': 'ARE', 'URU': 'URY', 'VAN': 'VUT', 'VIE': 'VNM', 'VIN': 'VCT', 'ZAM': 'ZMB', 'ZIM': 'ZWE', 'ASA': 'ASM', 'CUR': 'CUW', 'LIB': 'LBN', 'TRI': 'TTO'}
def coi_medalhas():
    """Medalhas em todos os Jogos Olímpicos (verão e inverno), pela tabela da Wikipédia em inglês, que soma os resultados oficiais do COI já com as medalhas cassadas e redistribuídas.
    Países que não existem mais (União Soviética, Alemanha Oriental, Iugoslávia…) e equipes mistas não são somados a nenhum país de hoje, como faz o COI."""
    t = rawb('https://en.wikipedia.org/w/index.php?title=All-time_Olympic_Games_medal_table&action=raw', ua='AtlasDoMundo/1.0 (https://atlasoftheworld.org; rotina de dados)').decode('utf-8')
    L = t.split('\n'); T = {}
    for i, ln in enumerate(L):
        m = re.search(r'<span id="([A-Z]{3})">(\'\')?\{\{flag ?IOC\|', ln)
        if not m or m.group(2): continue          # em itálico = país que não existe mais
        cel = [re.sub(r"'''", '', x.split('|')[-1]).strip().replace(',', '') for x in L[i + 3].split('||')] if i + 3 < len(L) else []
        if len(cel) != 5 or not all(x.isdigit() for x in cel): continue
        a = m.group(1); c = COI.get(a, a)
        if c in NAMES and c not in T: T[c] = int(cel[4])
    if len(T) < 100: raise RuntimeError('medalhas: poucos países (%d)' % len(T))
    return T
def wb_pop():
    D = {}
    for r in json.loads(raw('https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&per_page=400&mrnev=1'))[1]:
        c = MAP.get(r['countryiso3code'], r['countryiso3code'])
        if c in NAMES and r['value']: D[c] = r['value']
    return D
def medalhas(porhab):
    T = memo('med', coi_medalhas); y = NOW
    if not porhab: return {c: {y: T.get(c, 0)} for c in NAMES}
    P = memo('pop', wb_pop)
    return {c: {y: T.get(c, 0) / P[c] * 1e6} for c in NAMES if c in P}
# Copa do Mundo masculina da FIFA: campeã de cada edição. Acrescentar uma linha a cada quatro anos. Inglaterra conta para o Reino Unido; Alemanha Ocidental, para a Alemanha.
COPAS = {1930: 'URY', 1934: 'ITA', 1938: 'ITA', 1950: 'URY', 1954: 'DEU', 1958: 'BRA', 1962: 'BRA', 1966: 'GBR', 1970: 'BRA', 1974: 'DEU', 1978: 'ARG', 1982: 'ITA', 1986: 'ARG', 1990: 'DEU', 1994: 'BRA', 1998: 'FRA', 2002: 'BRA', 2006: 'ITA', 2010: 'ESP', 2014: 'DEU', 2018: 'FRA', 2022: 'ARG', 2026: 'ESP'}
def copas():
    return {c: {y: sum(1 for a, w in COPAS.items() if a <= y and w == c) for y in range(1930, max(max(COPAS), NOW) + 1)} for c in NAMES}
def wb(ind, fonte=None, d0=1990):
    """Banco Mundial, qualquer indicador: {ISO:{ano:valor}}. fonte=28 é o Global Findex."""
    D = {}; pg = 1
    while True:
        j = json.loads(raw('https://api.worldbank.org/v2/country/all/indicator/%s?format=json&per_page=20000&page=%d' % (ind, pg) + ('&source=%d' % fonte if fonte else '&date=%d:%d' % (d0, NOW))))
        for r in j[1] or []:
            c = r['countryiso3code'] or r['country']['id']; c = MAP.get(c, c)
            if c in NAMES and r['value'] is not None: D.setdefault(c, {})[int(r['date'])] = float(r['value'])
        if pg >= j[0]['pages']: break
        pg += 1
    if len(D) < 40: raise RuntimeError(ind + ': poucos países')
    return D
def por_hab(D, mult=1e6):
    P = memo('popserie', lambda: wb('SP.POP.TOTL'))
    return {c: {y: v / P[c][y] * mult for y, v in ys.items() if y in P.get(c, {})} for c, ys in D.items()}
# catálogo GCAT (Jonathan McDowell, CC BY): códigos de país próprios
GCAT = {'UK': 'GBR', 'J': 'JPN', 'F': 'FRA', 'D': 'DEU', 'I': 'ITA', 'E': 'ESP', 'L': 'LUX', 'S': 'SWE', 'N': 'NOR', 'B': 'BEL', 'P': 'PRT', 'T': 'THA', 'DK': 'DNK', 'NL': 'NLD', 'CH': 'CHE', 'A': 'AUT', 'SF': 'FIN', 'H': 'HUN', 'PL': 'POL', 'CZ': 'CZE', 'GR': 'GRC', 'TR': 'TUR', 'IL': 'ISR', 'IR': 'IRN', 'KR': 'KOR', 'KP': 'PRK', 'TW': 'TWN', 'HK': 'HKG', 'UAE': 'ARE', 'SU': 'RUS'}   # União Soviética conta como Rússia, como nas armas
def gcat_iso(s):
    s = s.strip()
    if s in GCAT: return GCAT[s] if GCAT[s] in NAMES else None
    return iso(a2=s) if len(s) == 2 else None
def gcat_tsv(u):
    L = [l.rstrip('\n').split('\t') for l in rawb('https://planet4589.org/space/gcat/tsv/' + u, ua=NAV, tries=30).decode('utf-8', 'replace').split('\n') if l and not l.startswith('# ')]
    h = [x.strip().lstrip('#') for x in L[0]]
    return h, [r for r in L[1:] if len(r) >= len(h) - 2]
def lancamentos():
    """Lançamentos orbitais bem-sucedidos por ano, pelo país da organização que lançou (os da Arianespace contam para a França; os da Rocket Lab na Nova Zelândia, para a Nova Zelândia; os soviéticos, para a Rússia)."""
    ho, O = gcat_tsv('tables/orgs.tsv'); org = {r[0].strip(): r[2].strip() for r in O}
    h, R = gcat_tsv('launch/launch.tsv'); iA = h.index('Agency'); iC = h.index('LaunchCode'); iD = h.index('Launch_Date')
    D = {}; fora = {}
    for r in R:
        if not r[iC].strip().startswith('OS'): continue
        y = int(r[iD].strip()[:4]); st = org.get(r[iA].strip().split('/')[0], '?'); c = gcat_iso(st)
        if c: D.setdefault(c, {}); D[c][y] = D[c].get(y, 0) + 1
        else: fora[st] = fora.get(st, 0) + 1
    print('  lançamentos sem país de hoje:', sorted(fora.items(), key=lambda x: -x[1])[:8])
    y0 = min(min(v) for v in D.values())
    return {c: {y: D.get(c, {}).get(y, 0) for y in range(y0, NOW + 1)} for c in NAMES}
def satelites(sem_starlink):
    """Satélites ativos hoje, pelo país do dono (GCAT). Organizações internacionais (ESA, Eutelsat, Intelsat…) não entram em nenhum país."""
    h, R = memo('gcatsat', lambda: gcat_tsv('derived/currentcat.tsv')); iA = h.index('Active'); iS = h.index('State'); iN = h.index('Name')
    D = {}; fora = {}
    for r in R:
        if r[iA].strip() != 'A' or (sem_starlink and r[iN].strip().startswith('Starlink')): continue
        c = gcat_iso(r[iS])
        if c: D[c] = D.get(c, 0) + 1
        else: fora[r[iS].strip()] = fora.get(r[iS].strip(), 0) + 1
    if not sem_starlink: print('  satélites sem país de hoje:', sorted(fora.items(), key=lambda x: -x[1])[:10])
    if len(D) < 50: raise RuntimeError('GCAT: poucos países')
    return {c: {NOW: D.get(c, 0)} for c in NAMES}
def iea_ev(param):
    """IEA, Global EV Data Explorer (api.iea.org/electric-vehicles): todas as linhas históricas de um parâmetro, ano a ano."""
    out = []
    for y in range(2010, NOW + 1):
        out += json.loads(raw('https://api.iea.org/electric-vehicles?parameter=%s&category=Historical&year=%d' % (urllib.parse.quote(param), y)) or '[]')
    return out
def recarga():
    """Pontos públicos de recarga de carros elétricos, por país e ano (IEA, Global EV Outlook). A IEA separa lentos, rápidos e ultrarrápidos, que se somam.
    Devolve (todos, só rápidos e ultrarrápidos). Os números da IEA vêm arredondados a dois algarismos."""
    T = {}; F = {}
    for r in iea_ev('EV charging points'):
        c = iso(r['region']) if r.get('region') else None
        if not c or r.get('value') is None: continue
        y = int(r['year']); v = float(r['value'])
        T.setdefault(c, {}); T[c][y] = T[c].get(y, 0) + v
        if 'slow' not in r['powertrain'].lower(): F.setdefault(c, {}); F[c][y] = F[c].get(y, 0) + v
    if len(T) < 25: raise RuntimeError('IEA recarga: poucos países')
    return T, F
def recarga_ev():
    """Veículos elétricos leves por ponto público de recarga: o número é o da própria IEA, não conta nossa."""
    D = {}
    for r in iea_ev('Electric LDVs per charging point'):
        c = iso(r['region']) if r.get('region') else None
        if c and r.get('value') is not None: D.setdefault(c, {})[int(r['year'])] = float(r['value'])
    if len(D) < 25: raise RuntimeError('IEA carros por ponto: poucos países')
    return D
ONDA = {'H1': 6, 'H2': 12, 'Q1': 3, 'Q2': 6, 'Q3': 9, 'Q4': 12}      # mês em que cada período termina
def ms_ia():
    """Microsoft, AI Diffusion Report (github.com/microsoft/ai-diffusion-report, licença MIT): parcela das pessoas de 15 a 64 anos que usaram
    alguma ferramenta de IA generativa no período, estimada pela Microsoft a partir do uso observado em aparelhos com Windows e ajustada à população.
    Cada relatório traz todos os períodos; aqui cada ano fica com o último período publicado dele (2025 = 2º semestre; 2026 = o trimestre mais novo).
    Fica fora quem tem a série idêntica à de outro país em todos os períodos: é a média da região repetida, não estimativa própria.
    Devolve ({ISO:{ano:%}}, {ano:'Q2'})."""
    base = 'https://raw.githubusercontent.com/microsoft/ai-diffusion-report/main/data/'; txt = None
    for y in (NOW, NOW - 1):
        for w in ('Q4', 'H2', 'Q3', 'Q2', 'H1', 'Q1'):
            try: b = rawb(base + 'AI_Diffusion_%s%d_Update.csv' % (w, y), tries=2, timeout=60)
            except Exception: continue
            txt = b; break
        if txt: break
    if not txt:      # nome fora do padrão: pergunta à API do GitHub qual é o CSV mais novo da pasta
        L = [f for f in json.loads(raw('https://api.github.com/repos/microsoft/ai-diffusion-report/contents/data')) if f['name'].lower().endswith('.csv')]
        txt = rawb(sorted(L, key=lambda f: f['name'])[-1]['download_url'])
    try: txt = txt.decode('utf-8-sig')
    except UnicodeDecodeError: txt = txt.decode('mac_roman')
    rows = list(csv.reader(io.StringIO(txt))); hd = rows[0]; cols = []
    for j, h in enumerate(hd):
        m = re.match(r'\s*([HQ]\d)\s+(\d{4})', h)
        if m: cols.append((j, m.group(1), int(m.group(2))))
    if not cols: raise RuntimeError('AI Diffusion: cabeçalho inesperado ' + str(hd))
    serie = lambda r: tuple(r[j].strip() for j, w, y in cols); rep = {}
    for r in rows[1:]:
        if len(r) > cols[-1][0]: rep[serie(r)] = rep.get(serie(r), 0) + 1
    usa = {}
    for j, w, y in cols:
        if y not in usa or ONDA[w] > ONDA[usa[y][1]]: usa[y] = (j, w)
    D = {}; fora = []; rg = 0
    for r in rows[1:]:
        if len(r) <= cols[-1][0]: continue
        if rep[serie(r)] > 1: rg += 1; continue
        c = iso(r[0])
        if not c: fora.append(r[0]); continue
        for y, (j, w) in usa.items():
            try: D.setdefault(c, {})[y] = float(r[j].replace('%', '').strip())
            except ValueError: pass
    print('  IA: %d com a média da região (fora); sem código no site: %s' % (rg, sorted(fora)))
    if len(D) < 80: raise RuntimeError('AI Diffusion: poucos países')
    return D, {str(y): w for y, (j, w) in usa.items()}
# moeda do país é o euro (área do euro e microestados que usam o euro por acordo, mais Montenegro e Kosovo): para eles a transferência instantânea é a do esquema europeu SCT Inst
EURO = ['AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'EST', 'FIN', 'FRA', 'DEU', 'GRC', 'IRL', 'ITA', 'LVA', 'LTU', 'LUX', 'MLT', 'NLD', 'PRT', 'SVK', 'SVN', 'ESP', 'AND', 'MCO', 'SMR', 'VAT', 'MNE', 'KOS']
EURO_DESDE = {'HRV': 2023, 'BGR': 2026}     # adotaram o euro depois de 2017: antes disso o SCT Inst não era o pagamento na moeda do país
def pag_inst():
    """Pagamento instantâneo (tipo Pix): ano em que o país passou a ter um sistema de varejo aberto ao público, entre instituições diferentes, que funciona 24 horas, todos os dias, com crédito ao recebedor em segundos.
    1) tools/pagamento_instantaneo.json, mantido à mão: só sistemas confirmados em fonte oficial (banco central, operador, BIS/CPMI), cada um com o endereço da fonte; o critério e o que ficou fora por dúvida estão no próprio arquivo.
    2) Países cuja moeda é o euro: esquema SCT Inst (European Payments Council), pelo registro oficial de participantes; o ano é o da adesão mais antiga de uma instituição do país que está no registro
       (nunca antes de 2017, início do esquema, nem antes de o país adotar o euro). O registro só traz quem participa hoje: se a primeira a aderir saiu, o ano pode ficar um pouco depois do real.
       Onde a tabela à mão traz um sistema nacional anterior, vale o mais antigo no mapa e a ficha lista os dois.
    Devolve ({ISO:{ano:ano de lançamento}} do lançamento até hoje, {ISO:[[nome, ano, operador], ...]})."""
    S = {}
    for e in json.load(open(os.path.join(R, 'tools', 'pagamento_instantaneo.json'), encoding='utf-8'))['sistemas']:
        c = e['iso']
        if c not in NAMES: print('  pagamento instantâneo: código fora do site', c); continue
        S.setdefault(c, []).append([e['sistema'], int(e['ano']), e['operador']])
    try:
        b = rawb('https://www.europeanpaymentscouncil.eu/sites/default/files/participants_export/sct_inst/sct_inst.csv', ua=NAV, tries=3, timeout=120)
        try: t = b.decode('utf-8-sig')
        except UnicodeDecodeError: t = b.decode('cp1252')
        first = {}
        for r in csv.DictReader(io.StringIO(t)):
            c = iso(r['Country'].title()); d = (r.get('Readiness Date') or '')[:4]
            if c in EURO and d.isdigit() and int(d) <= NOW: first[c] = min(first.get(c, 9999), int(d))     # a data de saída do registro é sempre futura (saída anunciada): quem está na lista participa
        if len(first) < 15: raise RuntimeError('registro do EPC: poucos países (%d)' % len(first))
        for c, y in first.items():
            y = max(2017, y, EURO_DESDE.get(c, 0))
            if y <= NOW: S.setdefault(c, []).append(['SCT Inst', y, 'European Payments Council'])
    except Exception as e:
        raise RuntimeError('registro de participantes do EPC indisponível: %s' % e)
    D = {}
    for c, L in S.items():
        L.sort(key=lambda x: x[1]); y0 = L[0][1]
        D[c] = {y: y0 for y in range(y0, NOW + 1)}
    if len(D) < 60: raise RuntimeError('pagamento instantâneo: poucos países (%d)' % len(D))
    return D, S
def cofog(setor):
    """FMI, GFS COFOG: gasto do governo por função, % do PIB. setor S13 = governo geral, S1311 = governo central (nunca misturados).
    Devolve {função: {país: {ano: valor}}} para as dez funções (GF01 a GF10)."""
    F = ['GF%02d_T' % i for i in range(1, 11)]
    u = ('https://api.imf.org/external/sdmx/2.1/data/IMF.STA,GFS_COFOG/*.%s.G2MF.%s.POGDP_PT.A?startPeriod=1990' % (setor, '+'.join(F)))
    rq = urllib.request.Request(u, headers=dict(UA, Accept='application/vnd.sdmx.data+csv;version=1.0.0'))
    t = urllib.request.urlopen(rq, timeout=900).read().decode('utf-8')
    O = {f[:4]: {} for f in F}
    for r in csv.DictReader(io.StringIO(t)):
        if not r.get('OBS_VALUE') or r.get('SECTOR') != setor: continue
        c = MAP.get(r['COUNTRY'], r['COUNTRY'])
        if c in NAMES: O[r['INDICATOR'][:4]].setdefault(c, {})[int(r['TIME_PERIOD'][:4])] = float(r['OBS_VALUE'])
    if len(O['GF07']) < 40: raise RuntimeError('FMI COFOG: poucos países')
    return O
PACOTES = {
  'estado': {
    'cofog_01': lambda f='GF01', s='S13': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofog_02': lambda f='GF02', s='S13': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofog_03': lambda f='GF03', s='S13': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofog_04': lambda f='GF04', s='S13': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofog_05': lambda f='GF05', s='S13': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofog_06': lambda f='GF06', s='S13': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofog_07': lambda f='GF07', s='S13': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofog_08': lambda f='GF08', s='S13': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofog_09': lambda f='GF09', s='S13': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofog_10': lambda f='GF10', s='S13': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofogc_01': lambda f='GF01', s='S1311': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofogc_02': lambda f='GF02', s='S1311': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofogc_03': lambda f='GF03', s='S1311': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofogc_04': lambda f='GF04', s='S1311': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofogc_05': lambda f='GF05', s='S1311': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofogc_06': lambda f='GF06', s='S1311': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofogc_07': lambda f='GF07', s='S1311': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofogc_08': lambda f='GF08', s='S1311': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofogc_09': lambda f='GF09', s='S1311': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'cofogc_10': lambda f='GF10', s='S1311': pack(memo('cof'+s, lambda: cofog(s))[f], 2),
    'sprot': lambda: pack(ilo('id=SDG_0131_SEX_SOC_RT_A&sex=SEX_T&classif1=SOC_CONTIG_TOTAL'), 1),   # OIT, ODS 1.3.1: % da população coberta por ao menos um benefício
    'sprot_ido': lambda: pack(ilo('id=SDG_0131_SEX_SOC_RT_A&sex=SEX_T&classif1=SOC_CONTIG_PENSION'), 1),
    'sprot_cri': lambda: pack(ilo('id=SDG_0131_SEX_SOC_RT_A&sex=SEX_T&classif1=SOC_CONTIG_CHILD'), 1),
    'sprot_des': lambda: pack(ilo('id=SDG_0131_SEX_SOC_RT_A&sex=SEX_T&classif1=SOC_CONTIG_UNE'), 1),
    'sprot_def': lambda: pack(ilo('id=SDG_0131_SEX_SOC_RT_A&sex=SEX_T&classif1=SOC_CONTIG_DISAB'), 1),
  },
  'saude': {
    'obes':  lambda: pack(who('NCD_BMI_30A'), 1),                                # adultos com obesidade, %, padronizado por idade
    'alcool': lambda: pack(who('SA_0000001688'), 1),                             # litros de álcool puro por pessoa de 15+ por ano
    'fumo':  lambda: pack(who('M_Est_tob_curr_std'), 1, ymax=NOW - 2),           # usa tabaco, % de 15+; a OMS publica projeção: fica só o estimado
    'transito': lambda: pack(who('RS_198'), 1),                                  # mortes no trânsito por 100 mil habitantes
  },
  'trabalho': {
    'salmin': lambda: pack({c: {y: v for y, v in ys.items() if v >= 1} for c, ys in ilo('id=EAR_INEE_CUR_NB_A&classif1=CUR_TYPE_PPP').items()}, 0, ymax=NOW),   # salário mínimo mensal em dólares de paridade
    'salmin_u': lambda: pack({c: {y: v for y, v in ys.items() if v >= 1} for c, ys in ilo('id=EAR_INEE_CUR_NB_A&classif1=CUR_TYPE_USD').items()}, 0, ymax=NOW), # o mesmo em dólares correntes
    'apos': lambda: pack(memo('wbl', wbl_pens)[0], 1),                            # idade legal para aposentadoria integral, homens
    'apos_m': lambda: pack(memo('wbl', wbl_pens)[1], 1),                          # mulheres
    'horas': lambda: pack({c: {y: v for y, v in ys.items() if 15 <= v <= 80} for c, ys in ilo('id=HOW_TEMP_SEX_ECO_NB_A&sex=SEX_T&classif1=ECO_SECTOR_TOTAL').items()}, 1, ymax=NOW),   # fora de 15 a 80 h é erro de digitação da fonte   # horas trabalhadas por semana, por pessoa ocupada
  },
  'vida': {
    'feliz': lambda: pack(owid('happiness-cantril-ladder'), 2),                  # nota de 0 a 10 que a pessoa dá à própria vida, média de 3 anos (World Happiness Report)
    'altura': lambda: pack(memo('alt', ncd_altura)[0], 1),                       # altura média aos 19 anos, homens, cm
    'altura_m': lambda: pack(memo('alt', ncd_altura)[1], 1),
    # idade ao casar (onu_casar) ficou fora: a base da ONU mistura, sem marcar, casamento no papel e união de fato (França 2005: 31,0; 2010: 22,7)
    'divorcio': lambda: pack(onu_divorcio(), 2),                                 # divórcios por mil habitantes por ano
    'riq1': lambda: pack(memo('wid', wid_riqueza)[0], 1),                        # fatia da riqueza do 1% mais rico
    'riq10': lambda: pack(memo('wid', wid_riqueza)[1], 1),
  },
  'esporte': {
    'medal': lambda: pack(medalhas(True), 2),                                    # medalhas olímpicas por milhão de habitantes
    'medal_t': lambda: pack(medalhas(False), 0),
    'copas': lambda: pack(copas(), 0),                                           # títulos da Copa do Mundo, acumulados
  },
  'tec': {
    'ped': lambda: pack({c: {y: v for y, v in ys.items() if 0 < v < 10} for c, ys in wb('GB.XPD.RSDV.GD.ZS').items()}, 2),                             # gasto com pesquisa e desenvolvimento, % do PIB (UNESCO)
    'ped_p': lambda: pack(wb('SP.POP.SCIE.RD.P6'), 0),                           # pesquisadores por milhão de habitantes
    'pat': lambda: pack(por_hab(memo('pat', lambda: wb('IP.PAT.RESD', d0=1980))), 1),   # pedidos de patente de residentes por milhão de habitantes (OMPI)
    'pat_t': lambda: pack(memo('pat', lambda: wb('IP.PAT.RESD', d0=1980)), 0),
    'hitec': lambda: pack(wb('TX.VAL.TECH.MF.ZS', d0=2007), 1),                  # alta tecnologia, % das exportações de manufaturados
    'hitec_u': lambda: pack({c: {y: v / 1e9 for y, v in ys.items()} for c, ys in wb('TX.VAL.TECH.CD', d0=2007).items()}, 2),   # em US$ bilhões
    'conta': lambda: pack(wb('account.t.d', 28, 2011), 1),                       # Findex: adultos com conta
    'conta_pg': lambda: pack(wb('g20.any', 28, 2011), 1),                        # fizeram ou receberam pagamento digital
    'conta_lj': lambda: pack(wb('merchant.pay', 28, 2011), 1),                   # pagaram comerciante de forma digital
    'conta_mm': lambda: pack(wb('mobileaccount.t.d', 28, 2011), 1),              # conta de dinheiro pelo celular
    'conta_cel': lambda: pack(wb('con1', 28, 2011), 1),                          # têm celular próprio
    'frota': lambda: pack(owid('share-car-stocks-electric'), 2),                 # elétricos (puros e plug-in), % dos carros em circulação (IEA)
    'frota_t': lambda: pack({c: {y: v / 1e3 for y, v in ys.items()} for c, ys in owid('electric-car-stocks').items()}, 1),   # milhares de carros
    'recarga': lambda: pack(por_hab(memo('chg', recarga)[0], 1e5), 1),          # pontos públicos de recarga por 100 mil habitantes (IEA)
    'recarga_t': lambda: pack(memo('chg', recarga)[0], 0),                      # total de pontos públicos
    'recarga_r': lambda: pack(memo('chg', recarga)[1], 0),                      # só rápidos e ultrarrápidos
    'recarga_ev': lambda: pack(recarga_ev(), 1),                                # veículos elétricos leves por ponto público (número da IEA)
    'pagi': lambda: dict(pack(memo('pagi', pag_inst)[0], 0), x={'s': memo('pagi', pag_inst)[1]}),   # pagamento instantâneo: ano do primeiro sistema; x.s = sistemas de cada país
    'lanc': lambda: pack(lancamentos(), 0),
    'sat': lambda: pack(satelites(False), 0),
    'sat_s': lambda: pack(satelites(True), 0),
  },
}
if __name__ == '__main__':
    for p, maps in PACOTES.items():
        if len(sys.argv) > 1 and p not in sys.argv[1:]: continue
        path = os.path.join(R, 'd', 'sx_%s.js' % p); old = {}
        if os.path.exists(path):
            t = open(path, encoding='utf-8').read(); old = json.loads(t[t.index(',') + 1:t.rindex(')')])
        out = {}
        so = [x for x in os.environ.get('SX_SO', '').split(',') if x]     # SX_SO=altura,altura_m refaz só esses mapas e mantém os outros
        for k, f in maps.items():
            if so and k not in so:
                if k in old: out[k] = old[k]
                continue
            try: out[k] = f(); print('ok', p, k, out[k]['y0'], out[k]['yN'], len(out[k]['c']), flush=True)
            except Exception:
                print('FALHOU', p, k); traceback.print_exc()
                if k in old: out[k] = old[k]
        if out:
            txt = 'ATLAS_CHUNK("sx_%s",' % p + json.dumps(out, separators=(',', ':')) + ');'
            open(path, 'w', encoding='utf-8').write(txt); print('gravado', path, len(txt), 'bytes')
