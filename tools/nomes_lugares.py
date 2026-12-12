"""E1b: completa os nomes que faltam nos lugares turísticos (d/lug*.js) com o rótulo do Wikidata
ou, sem rótulo, com o título do artigo da Wikipédia na língua (sem o trecho entre parênteses do fim).
Ordem das línguas em cada lugar: en, pt, es, fr, de, it (campos 6 a 11). Só preenche o que está vazio."""
import glob, json, os, re, time, urllib.request, urllib.parse
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L = ['en', 'pt', 'es', 'fr', 'de', 'it']
files = {}
miss = {}
for f in sorted(glob.glob(os.path.join(R, 'd', 'lug*.js'))):
    s = open(f, encoding='utf-8').read(); n = s[s.index('"') + 1:s.index('",')]
    d = json.loads(s[s.index(',') + 1:s.rindex(')')]); files[f] = (n, d)
    for r in d:
        for i in range(6):
            if not r[6 + i]: miss.setdefault(r[2], set()).add(i)
print('lugares com nome faltando:', len(miss), 'lacunas:', sum(len(v) for v in miss.values()))
got = {}
ids = sorted(miss)
for k in range(0, len(ids), 50):
    q = '|'.join('Q%d' % i for i in ids[k:k + 50])
    u = ('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|sitelinks&languages=' + '|'.join(L)
         + '&sitefilter=' + '|'.join(l + 'wiki' for l in L) + '&ids=' + urllib.parse.quote(q, safe='|'))
    for t in range(4):
        try:
            req = urllib.request.Request(u, headers={'User-Agent': 'AtlasDoMundo/1.0 (https://atlasoftheworld.org)'})
            j = json.load(urllib.request.urlopen(req, timeout=60)); break
        except Exception as e:
            print('tentativa', t, e); time.sleep(5 * (t + 1))
    else:
        continue
    for qid, e in (j.get('entities') or {}).items():
        out = []
        for l in L:
            lb = ((e.get('labels') or {}).get(l) or {}).get('value') or ''
            sl = ((e.get('sitelinks') or {}).get(l + 'wiki') or {}).get('title') or ''
            sl = re.sub(r'\s*\([^)]*\)$', '', sl)
            out.append(lb or sl)
        got[int(qid[1:])] = out
    time.sleep(0.5)
fill = 0
for f, (n, d) in files.items():
    ch = False
    for r in d:
        g = got.get(r[2])
        if not g: continue
        for i in range(6):
            if not r[6 + i] and g[i]:
                r[6 + i] = g[i]; fill += 1; ch = True
    if ch:
        open(f, 'w', encoding='utf-8').write(f'ATLAS_CHUNK("{n}",' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ');')
print('nomes preenchidos:', fill)
