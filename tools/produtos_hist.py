"""F2: histórico dos mapas de Produtos (Quem exporta, Quem importa, Quem produz) -> d/pxh_<produto>.js
  Comércio: CEPII BACI em HS92 (1995 até o ano anterior ao da foto), a mesma base da foto de hoje (BACI HS22, d/prodp.js), na classificação de 1992
  para a série ficar comparável. Os códigos de cada produto estão em tools/produtos_hs.json. Regra única: um produto (ou etapa) só ganha série se,
  no ano da foto, o total mundial em HS92 ficar a até 10% do total em HS22; senão a classificação mudou demais e o passado não é o mesmo produto.
  Produção: FAO, FAOSTAT (Production_Crops_Livestock), elemento Produção, o item da foto, todos os anos publicados.
  BACI_ZIP=caminho e FAO_ZIP=caminho usam arquivos já baixados; BACI_V=AAAAMM escolhe a versão.
Rodar: python3 tools/produtos_hist.py"""
import json, os, re, sys, time, urllib.request, zipfile, tempfile, io
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'AtlasDoMundo/1.0 (https://atlasoftheworld.org)'}
NOW = time.gmtime().tm_year
MAP = {'XKX': 'KOS', 'PSE': 'PSX', 'SSD': 'SDS', 'ESH': 'SAH', 'S19': 'TWN'}   # códigos próprios do site
BACI_URL = 'https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS92_V%s.zip'
FAO_URL = 'https://bulks-faostat.fao.org/production/Production_Crops_Livestock_E_All_Data_(Normalized).zip'
TOL = 0.10

def baixa(u, dest, minimo):
    if os.path.exists(dest) and os.path.getsize(dest) >= minimo: return dest
    for t in range(5):
        try:
            print('  baixando', u, flush=True)
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=900) as r, open(dest, 'wb') as f:
                while True:
                    b = r.read(1 << 22)
                    if not b: break
                    f.write(b)
            if os.path.getsize(dest) >= minimo: return dest
        except Exception as e: print('  tentativa', t, e, flush=True); time.sleep(30 * (t + 1))
    raise RuntimeError('sem download: ' + u)

def foto():
    s = open(os.path.join(R, 'd', 'prodp.js'), encoding='utf-8').read()
    return json.loads(s[s.index(',') + 1:s.rindex(')')])

def expande(codes, todos):
    """'52' -> todos os códigos de 6 dígitos que começam por 52; '-4707' tira"""
    sel = set()
    for c in codes:
        neg = c.startswith('-'); c = c.lstrip('-'); L = len(c); n = int(c)
        hit = {k for k in todos if k // 10 ** (6 - L) == n}
        sel = sel - hit if neg else sel | hit
    return sel

def comercio(P, F):
    import pandas as pd
    ver = os.environ.get('BACI_V'); zp = os.environ.get('BACI_ZIP')
    if not zp:
        if not ver:
            for v in ('%d01' % NOW, '%d01' % (NOW - 1)):
                try: urllib.request.urlopen(urllib.request.Request(BACI_URL % v, headers=UA, method='HEAD'), timeout=60); ver = v; break
                except Exception: pass
            ver = ver or '202601'
        zp = baixa(BACI_URL % ver, os.path.join(tempfile.gettempdir(), 'baci_hs92_%s.zip' % ver), 1e9)
    ver = ver or (re.search(r'V(\d{6})', os.path.basename(zp)) or re.search(r'(\d{6})', os.path.basename(zp)) or [None, None])[1]
    z = zipfile.ZipFile(zp)
    cc = pd.read_csv(z.open([n for n in z.namelist() if n.startswith('country_codes')][0]), dtype=str)
    iso = {int(a): MAP.get(b, b) for a, b in zip(cc.country_code, cc.country_iso3)}
    anos = sorted(int(re.search(r'_Y(\d{4})_', n).group(1)) for n in z.namelist() if re.search(r'_Y\d{4}_', n))
    yf = F['y']; anos = [y for y in anos if y <= yf]
    alvos = [(k, s, c) for k, p in P.items() for s, c in ((p['s'].items()) if 's' in p else [('', p.get('hs92', []))])]
    out = {}   # (k,s) -> {'x':{iso:{y:v}}, 'm':..., 'w':{y:v}}
    for y in anos:
        n = [x for x in z.namelist() if '_Y%d_' % y in x][0]
        d = pd.read_csv(z.open(n), usecols=['i', 'j', 'k', 'v'], dtype={'i': 'int32', 'j': 'int32', 'k': 'int32', 'v': 'float64'})
        d = d[d.i != d.j]; todos = set(d.k.unique())
        for k, s, codes in alvos:
            sel = expande(codes, todos)
            if not sel: continue
            x = d[d.k.isin(sel)]
            o = out.setdefault((k, s), {'x': {}, 'm': {}, 'w': {}})
            o['w'][y] = x.v.sum() / 1000
            for side, col in (('x', 'i'), ('m', 'j')):
                for c, v in (x.groupby(col).v.sum() / 1000).items():
                    if c in iso: o[side].setdefault(iso[c], {})[y] = v
        print('  ano', y, len(d), flush=True)
    return out, ver, anos

def producao(P):
    import pandas as pd, pycountry
    zp = os.environ.get('FAO_ZIP') or baixa(FAO_URL, os.path.join(tempfile.gettempdir(), 'fao_prod.zip'), 1e7)
    z = zipfile.ZipFile(zp); n = [x for x in z.namelist() if 'All_Data' in x][0]
    itens = {p['fao'] for p in P.values() if 'fao' in p}
    d = pd.read_csv(z.open(n), encoding='latin-1', usecols=['Area Code (M49)', 'Item Code', 'Element Code', 'Year', 'Value'])
    d = d[(d['Element Code'] == 5510) & d['Item Code'].isin(itens) & d.Value.notna()]
    m49 = {c.numeric: c.alpha_3 for c in pycountry.countries}
    d['iso'] = d['Area Code (M49)'].astype(str).str.strip("'").map(m49).map(lambda c: MAP.get(c, c) if isinstance(c, str) else None)
    d = d[d.iso.notna()]
    out = {}
    for r in d.itertuples(index=False):
        out.setdefault(int(r[1]), {}).setdefault(r.iso, {})[int(r.Year)] = r.Value / 1000
    return out

def serie(dd, y0, y1, zero=False):
    """um número por ano (milhões de US$ ou mil toneladas, inteiro, como a foto); ano sem registro ou abaixo de 0,5 fica vazio"""
    a = [None if dd.get(y) is None or (dd[y] < 0.5 and not (zero and dd[y] == 0)) else int(round(dd[y])) for y in range(y0, y1 + 1)]
    while a and a[-1] is None: a.pop()
    return a if any(v is not None for v in a) else None

if __name__ == '__main__':
    F = foto(); P = json.load(open(os.path.join(R, 'tools', 'produtos_hs.json'), encoding='utf-8')); P.pop('_', None)
    so = set(filter(None, os.environ.get('PXH_SO', '').split(',')))
    if so: P = {k: v for k, v in P.items() if k in so}
    C, ver, anos = comercio(P, F)
    Q = producao(P)
    yf = F['y']; y0 = anos[0]; y1 = yf - 1
    ruins = []
    for k, p in P.items():
        fp = F['p'].get(k)
        if not fp: print('  sem foto:', k); continue
        o = {'k': k, 'y0': y0, 'y1': y1, 'v': ver}
        def bloco(key, ref):
            c = C.get(key)
            if not c or not c['w'].get(yf) or not ref: return None, None
            r = c['w'][yf] / ref
            if abs(r - 1) > TOL: return None, r
            b = {'w': [round(c['w'].get(y, 0)) for y in range(y0, y1 + 1)]}
            for side in ('x', 'm'):
                b[side] = {i: s for i, dd in c[side].items() if (s := serie(dd, y0, y1))}
            return b, r
        if 's' in p:
            b, r = bloco(('__', ''), None)   # total = soma das etapas
            tot = {'x': {}, 'm': {}, 'w': {}}
            for s in p['s']:
                c = C.get((k, s))
                if not c: continue
                for y, v in c['w'].items(): tot['w'][y] = tot['w'].get(y, 0) + v
                for side in ('x', 'm'):
                    for i, dd in c[side].items():
                        for y, v in dd.items(): tot[side].setdefault(i, {})[y] = tot[side].setdefault(i, {}).get(y, 0) + v
            C[(k, '*')] = tot
            b, r = bloco((k, '*'), fp['w'])
            if b: o.update(b)
            o['r'] = round(r, 3) if r else None
            o['s'] = {}
            for s in p['s']:
                bs, rs = bloco((k, s), fp['s'][s].get('w'))
                if bs: o['s'][s] = bs
                elif rs is not None or fp['s'][s].get('w'): ruins.append((k + '.' + s, rs))
        else:
            b, r = bloco((k, ''), fp['w'])
            if b: o.update(b)
            o['r'] = round(r, 3) if r else None
        if 'x' not in o: ruins.append((k, o.get('r')))
        if 'fao' in p and fp.get('q'):
            q = Q.get(p['fao'], {}); qa = min((y for dd in q.values() for y in dd), default=None); qb = fp.get('qy') or yf
            if qa:
                o['q0'] = qa; o['q1'] = qb - 1
                o['q'] = {i: s for i, dd in q.items() if (s := serie({y: v for y, v in dd.items() if y < qb}, qa, qb - 1, zero=True))}
        txt = 'ATLAS_CHUNK("pxh_%s",%s);' % (k, json.dumps(o, ensure_ascii=False, separators=(',', ':')))
        open(os.path.join(R, 'd', 'pxh_%s.js' % k), 'w', encoding='utf-8').write(txt)
        print('  gravado pxh_%s' % k, len(txt), 'bytes', 'r=%s' % o.get('r'), flush=True)
    print('sem série (HS92 longe do HS22 no ano da foto):', ruins)
