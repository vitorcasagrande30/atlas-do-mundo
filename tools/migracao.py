"""Atlas do Mundo: migração com lista completa de origens e destinos.
Fonte: ONU DESA, International Migrant Stock (edição mais nova; hoje 2024), CC BY 3.0 IGO.
Os arquivos da ONU (un.org) não baixam por robô, então a rotina lê a republicação fiel em CSV
do datahub.io (core/international-migrant-stock), que cita as mesmas planilhas da ONU.
Saída: d/migd.js = ATLAS_CHUNK("migd",{ISO:{h, imi, imi_pct, emi, de:[[iso,n]...], para:[[iso,n]...]}})
  imi = estrangeiros no país (nascidos fora) · imi_pct = % da população · emi = nascidos no país vivendo fora
  de / para = TODAS as origens / todos os destinos com pessoa > 0 (antes eram só os 8 maiores)
  h = saldo migratório anual (ONU, WPP): não vem desta fonte e é mantido como está no arquivo.
Migrantes que a ONU não atribui a um país (origem "Other") ficam de fora das listas: o site mostra
a diferença como "sem detalhe por país". Se a fonte falhar, o arquivo antigo fica como está."""
import csv, io, json, os, sys, time, urllib.request
import pycountry
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://datahub.io/core/international-migrant-stock/_r/-/data/'
UA = {'User-Agent': 'atlasoftheworld.org data routine'}
# códigos próprios do site e casos sem ISO na tabela da ONU
FIX = {'275': 'PSX', '728': 'SDS', '732': 'SAH', '412': 'KOS', '158': 'TWN', '830': None}
s = open(os.path.join(R, 'data.js'), encoding='utf-8').read(); i = s.index('"names":{'); NAMES = json.loads(s[i + 8:s.index('}', i) + 1])

def get(name, tries=6):
    for t in range(tries):
        try:
            txt = urllib.request.urlopen(urllib.request.Request(BASE + name, headers=UA), timeout=300).read().decode('utf-8')
            return list(csv.DictReader(io.StringIO(txt)))
        except Exception as e:
            print('  tentativa', t, name, e, flush=True); time.sleep(10 * (t + 1))
    raise RuntimeError('sem resposta: ' + name)

def iso(code):
    code = str(int(code))
    if code in FIX: return FIX[code]
    c = pycountry.countries.get(numeric=code.zfill(3))
    return c.alpha_3 if c else None

def main():
    path = os.path.join(R, 'd', 'migd.js'); old = open(path, encoding='utf-8').read()
    OLD = json.loads(old[old.index(',') + 1:old.rindex(')')])
    D, DE, OR = get('destination-origin.csv'), get('by-destination.csv'), get('by-origin.csv')
    Y = max(int(r['year']) for r in D); print('ano mais novo', Y, 'linhas', len(D))
    n = lambda v: int(float(v)) if v not in ('', None) else 0
    de, para, skip = {}, {}, set()
    for r in D:
        if int(r['year']) != Y or r['destination_is_aggregate'] != 'false' or r['origin_is_aggregate'] != 'false': continue
        a, o, v = iso(r['destination_code']), iso(r['origin_code']), n(r['migrants'])
        if v <= 0: continue
        for c, nm in ((a, r['destination']), (o, r['origin'])):
            if c is None or c not in NAMES: skip.add(nm)
        if a in NAMES and o in NAMES and a != o:
            de.setdefault(a, {})[o] = de.get(a, {}).get(o, 0) + v
            para.setdefault(o, {})[a] = para.get(o, {}).get(a, 0) + v
    imi, pct, emi = {}, {}, {}
    for r in DE:
        if int(r['year']) == Y and r['is_aggregate'] == 'false':
            c = iso(r['location_code'])
            if c in NAMES:
                imi[c] = n(r['migrants'])
                if r['migrants_pct_population']: pct[c] = round(float(r['migrants_pct_population']), 1)
    for r in OR:
        if int(r['year']) == Y and r['is_aggregate'] == 'false':
            c = iso(r['location_code'])
            if c in NAMES: emi[c] = n(r['migrants'])
    if len(imi) < 150 or sum(imi.values()) < 1e8: raise RuntimeError('dado incompleto')
    out = {}
    for k in sorted(set(OLD) | set(imi) | set(emi)):
        e = {}
        if OLD.get(k, {}).get('h'): e['h'] = OLD[k]['h']
        if k in imi: e['imi'] = imi[k]
        if k in pct: e['imi_pct'] = pct[k]
        if k in emi: e['emi'] = emi[k]
        if de.get(k): e['de'] = [[a, b] for a, b in sorted(de[k].items(), key=lambda x: -x[1])]
        if para.get(k): e['para'] = [[a, b] for a, b in sorted(para[k].items(), key=lambda x: -x[1])]
        if e: out[k] = e
    txt = 'ATLAS_CHUNK("migd",' + json.dumps(out, separators=(',', ':')) + ');'
    open(path, 'w', encoding='utf-8').write(txt)
    print('ok migd', len(out), 'países', len(txt), 'bytes; pares', sum(len(v) for v in de.values()))
    print('fora (sem código do site):', sorted(x for x in skip if x != 'Other'))

if __name__ == '__main__':
    try: main()
    except Exception as e: print('ERRO, arquivo antigo mantido:', e); sys.exit(0)
