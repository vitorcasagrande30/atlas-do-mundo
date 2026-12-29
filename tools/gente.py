"""Atlas do Mundo: refugiados (ACNUR) e venda de armas (SIPRI via Banco Mundial).
Saídas:
  d/refug.js = ATLAS_CHUNK("refug",{y, uy, y0, c:{ISO:{it,ot,in:[[iso,n]],out:[[iso,n]],ia,oa,idp,un}}, s:{in:{ISO:[...]},out:{ISO:[...]}}, w:[...]})
     it/ot = refugiados + outras pessoas que precisam de proteção internacional, acolhidos no país / saídos do país, no ano mais novo com dado
     ia/oa = solicitantes de refúgio; idp = deslocados internos; un = refugiados palestinos na UNRWA (ano uy)
  d/armas.js = ATLAS_CHUNK("armas",{y0,yN,c:{ISO:{x:[...],m:[...]}}})  em milhões de TIV por ano
Se uma fonte falhar, o arquivo antigo dela fica como está."""
import json, os, sys, time, collections, urllib.request, traceback
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'atlasoftheworld.org data routine'}
MAP = {'XKX': 'KOS', 'PSE': 'PSX', 'SSD': 'SDS', 'ESH': 'SAH'}
s = open(os.path.join(R, 'data.js'), encoding='utf-8').read(); i = s.index('"names":{'); NAMES = json.loads(s[i + 8:s.index('}', i) + 1])
def get(u, tries=6):
    for t in range(tries):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=180).read().decode('utf-8'))
        except Exception as e:
            print('  tentativa', t, e, flush=True); time.sleep(10 * (t + 1))
    raise RuntimeError('sem resposta: ' + u)
n = lambda v: int(v) if str(v).lstrip('-').isdigit() else 0
m = lambda c: MAP.get(c, c) if c and c != '-' else 'XXX'
def save(name, obj):
    txt = 'ATLAS_CHUNK("%s",' % name + json.dumps(obj, separators=(',', ':')) + ');'
    open(os.path.join(R, 'd', name + '.js'), 'w', encoding='utf-8').write(txt); print('ok', name, len(txt), 'bytes')

def refug():
    API = 'https://api.unhcr.org/population/v1/'
    def pop(q):
        out = []; p = 1
        while True:
            j = get(API + 'population/?limit=10000&page=%d&%s' % (p, q)); out += j['items']
            if p >= j['maxPages']: return out
            p += 1
    now = time.gmtime().tm_year; Y = None
    for y in range(now, now - 4, -1):
        d = pop('yearFrom=%d&yearTo=%d&coo_all=true&coa_all=true' % (y, y))
        tot = sum(n(r['refugees']) + n(r['oip']) for r in d if r['coo_iso'] != r['coa_iso'])
        print('  ano', y, 'linhas', len(d), 'total', tot)
        if tot > 5e6: Y = y; break
    if not Y: raise RuntimeError('sem ano com dado')
    C = collections.defaultdict(lambda: {'in': collections.Counter(), 'out': collections.Counter(), 'ia': 0, 'oa': 0, 'idp': 0})
    for r in d:
        o, a = m(r['coo_iso']), m(r['coa_iso']); v = n(r['refugees']) + n(r['oip'])
        if o == a: C[a]['idp'] += n(r['idps']); continue
        if v: C[a]['in'][o] += v; C[o]['out'][a] += v
        C[a]['ia'] += n(r['asylum_seekers']); C[o]['oa'] += n(r['asylum_seekers'])
    U = get(API + 'unrwa/?limit=1000&yearFrom=%d&yearTo=%d&coa_all=true' % (Y - 3, Y))['items']
    uy = max(r['year'] for r in U) if U else None; UN = {m(r['coa_iso']): n(r['total']) for r in U if r['year'] == uy}
    out = {}
    for k, c in C.items():
        it, ot = sum(c['in'].values()), sum(c['out'].values())
        if not (it or ot or c['ia'] or c['oa'] or c['idp'] or UN.get(k)): continue
        e = {'it': it, 'ot': ot}
        if it: e['in'] = [[a, b] for a, b in c['in'].most_common() if b >= 20]
        if ot: e['out'] = [[a, b] for a, b in c['out'].most_common() if b >= 20]
        for f in ('ia', 'oa', 'idp'):
            if c[f]: e[f] = c[f]
        if UN.get(k): e['un'] = UN[k]
        out[k] = e
    y0 = 1975; S = {'in': {}, 'out': {}}; W = collections.Counter()
    for side, key in (('coa', 'in'), ('coo', 'out')):
        for r in pop('yearFrom=%d&yearTo=%d&%s_all=true' % (y0, Y, side)):
            k = m(r[side + '_iso']); v = n(r['refugees']) + n(r['oip'])
            if not v: continue
            S[key].setdefault(k, [0] * (Y - y0 + 1))[r['year'] - y0] += v
            if side == 'coa': W[r['year']] += v
    if abs(sum(e['it'] for e in out.values()) - W[Y]) > 0.02 * W[Y]: raise RuntimeError('bilateral e série não batem')
    print('  refugiados', Y, W[Y], 'países', len(out), 'UNRWA', uy, sum(UN.values()))
    save('refug', {'y': Y, 'uy': uy, 'y0': y0, 'c': out, 's': S, 'w': [W[y] for y in range(y0, Y + 1)]})

def armas():
    y0 = 1960; res = {}; ymax = 0
    for key, f in (('x', 'XPRT'), ('m', 'MPRT')):
        J = get('https://api.worldbank.org/v2/country/all/indicator/MS.MIL.%s.KD?format=json&per_page=20000&date=%d:%d' % (f, y0, time.gmtime().tm_year))
        print('  ', f, J[0]['total'], 'atualizado', J[0].get('lastupdated'))
        for r in J[1]:
            k = MAP.get(r['countryiso3code'], r['countryiso3code'])
            if (k not in NAMES and k != 'WLD') or r['value'] is None: continue
            y = int(r['date']); ymax = max(ymax, y); res.setdefault(k, {}).setdefault(key, {})[y] = round(r['value'] / 1e6, 1)
    if ymax < 2024 or len(res) < 100: raise RuntimeError('série curta')
    out = {k: {key: [c[key].get(y, 0) for y in range(y0, ymax + 1)] for key in ('x', 'm') if c.get(key)} for k, c in res.items()}
    print('  armas até', ymax, 'países', len(out)); save('armas', {'y0': y0, 'yN': ymax, 'c': out})

ok = 0
for f in (refug, armas):
    print('==', f.__name__, flush=True)
    try: f(); ok += 1
    except Exception as e: print('  FALHOU', e); traceback.print_exc()
if not ok: sys.exit('nenhuma fonte respondeu')
