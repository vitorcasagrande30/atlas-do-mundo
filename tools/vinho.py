"""E1b: tipo «Vinho» nos lugares turísticos (tipo 9, já previsto em p.js).
Wikidata: regiões vinícolas (Q2140699), vinícolas (Q156362) e vinhedos (Q22715) com coordenada, foto,
país e artigo na Wikipédia em pelo menos 5 línguas. Entra nos blocos regionais d/lug_*.js (mesma regra de p.js).
Rodar de novo não duplica (pula o que já existe pelo código do Wikidata)."""
import glob, json, os, re, time, math, urllib.request, urllib.parse
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L = ['en', 'pt', 'es', 'fr', 'de', 'it']
UA = {'User-Agent': 'AtlasDoMundo/1.0 (https://atlasoftheworld.org)'}
def get(u, tries=4):
    for t in range(tries):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120))
        except Exception as e: print('tentativa', t, e); time.sleep(10 * (t + 1))
    raise SystemExit('sem resposta do Wikidata')
Q = """SELECT ?i ?co ?img ?iso ?sl WHERE { VALUES ?cls {wd:Q2140699 wd:Q156362 wd:Q22715} ?i wdt:P31 ?cls. ?i wikibase:sitelinks ?sl. FILTER(?sl>=5) ?i wdt:P625 ?co. OPTIONAL{?i wdt:P18 ?img} OPTIONAL{?i wdt:P17 ?c. ?c wdt:P298 ?iso} }"""
rows = [b for b in get('https://query.wikidata.org/sparql?format=json&query=' + urllib.parse.quote(Q))['results']['bindings'] if 'img' in b and 'iso' in b]
files = {}
have = set()
for f in sorted(glob.glob(os.path.join(R, 'd', 'lug*.js'))):
    s = open(f, encoding='utf-8').read(); n = s[s.index('"') + 1:s.index('",')]
    d = json.loads(s[s.index(',') + 1:s.rindex(')')]); files[n] = d
    have.update(r[2] for r in d)
cand = {}
for b in rows:
    q = int(b['i']['value'].rsplit('Q', 1)[1])
    if q in have or q in cand: continue
    m = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', b['co']['value'])
    if not m: continue
    lng, lat = float(m.group(1)), float(m.group(2))
    if not (-180 <= lng <= 180 and -90 <= lat <= 90): continue
    img = urllib.parse.unquote(b['img']['value'].rsplit('/', 1)[1]).replace('_', ' ')
    cand[q] = [round(lng, 3), round(lat, 3), q, 9, b['iso']['value'], img]
print('candidatos novos:', len(cand), flush=True)
ids = sorted(cand)
for k in range(0, len(ids), 50):
    qs = '|'.join('Q%d' % i for i in ids[k:k + 50])
    j = get('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|sitelinks&languages=' + '|'.join(L)
            + '&sitefilter=' + '|'.join(l + 'wiki' for l in L) + '&ids=' + urllib.parse.quote(qs, safe='|'))
    for qid, e in (j.get('entities') or {}).items():
        names = []
        for l in L:
            lb = ((e.get('labels') or {}).get(l) or {}).get('value') or ''
            sl = re.sub(r'\s*\([^)]*\)$', '', ((e.get('sitelinks') or {}).get(l + 'wiki') or {}).get('title') or '')
            names.append(lb or sl)
        cand[int(qid[1:])] += names
    time.sleep(0.5)
pjs = os.path.join(R, 'p.js'); P = open(pjs, encoding='utf-8').read()
m = re.search(r'const KEYS=new Set\((\[[^\]]*\])\), FINE=new Set\((\[[^\]]*\])\);', P)
KEYS, FINE = set(json.loads(m.group(1))), set(json.loads(m.group(2)))
def key(lng, lat):
    b = 's' if lat < 0 else ('m' if lat < 40 else 'n'); k = '%d%s' % (math.floor((lng + 180) / 30), b)
    return 'f%d%s' % (math.floor((lng + 180) / 15), b) if k in FINE else k
add = 0
for q, r in cand.items():
    if len(r) < 12 or not (r[6] or r[7]): continue
    k = key(r[0], r[1]); n = 'lug_' + k
    files.setdefault(n, []).append(r); KEYS.add(k); add += 1
for n, d in files.items():
    open(os.path.join(R, 'd', n + '.js'), 'w', encoding='utf-8').write(f'ATLAS_CHUNK("{n}",' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ');')
P = P[:m.start(1)] + json.dumps(sorted(KEYS)) + P[m.end(1):]
open(pjs, 'w', encoding='utf-8').write(P)
print('lugares de vinho incluídos:', add)
