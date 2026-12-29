#!/usr/bin/env python3
"""C4b: frete e seguro por par de países, OCDE ITIC (International Transport and Insurance Costs of merchandise trade).
Só entra o dado medido: margem CIF/FOB que o próprio país importador declara (OBS_STATUS 'A'), por produto SH4.
Os valores que a OCDE estima por modelo (status 'I', a maior parte da base) e os totais por par (agregação que mistura
os dois) ficam de fora. Grava d/fr_<importador>.js ({ano, p: {exportador: {sh4: % do valor importado CIF}}}) só para
quem declara, e d/fr.js com a lista {importador: ano}. Ano: o mais recente que cada importador tem."""
import csv, io, json, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
R = os.path.join(os.path.dirname(__file__), '..')
UA = {'User-Agent': 'Mozilla/5.0 (AtlasDoMundo/1.0)'}
API = 'https://sdmx.oecd.org/sti-public/rest/'
MAP = {'XKX': 'KOS', 'KSV': 'KOS', 'PSE': 'PSX', 'SSD': 'SDS', 'ESH': 'SAH'}

def get(u, hdr=None, tries=5):
    for t in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers=dict(UA, **(hdr or {}))), timeout=600).read()
        except urllib.error.HTTPError as e:
            if e.code == 404: return b''
            time.sleep(10 * (t + 1))
        except Exception:
            time.sleep(10 * (t + 1))
    raise RuntimeError('falhou ' + u)

def importador(c, y0):
    t = get(API + 'data/OECD.SDD.TPS,DSD_ITIC@DF_ITIC,1.1/%s.......?startPeriod=%d&dimensionAtObservation=AllDimensions' % (c, y0),
            {'Accept': 'application/vnd.sdmx.data+csv;version=1.0.0'}).decode('utf-8', 'ignore')
    o = {}
    for r in csv.DictReader(io.StringIO(t)):
        if r.get('OBS_STATUS') != 'A' or r.get('UNIT_MEASURE') != 'PT_IM_CIF': continue
        h = r['COMM_HS2017']
        if not (h.startswith('HS17_') and len(h) == 9): continue
        try: v = float(r['OBS_VALUE'])
        except ValueError: continue
        if v > 0: o.setdefault(int(r['TIME_PERIOD']), {}).setdefault(MAP.get(r['COUNTERPART_AREA'], r['COUNTERPART_AREA']), {})[h[5:]] = round(v, 1)
    if not o: return c, None
    y = max(o); return c, (y, o[y])

def main():
    y0 = int(time.strftime('%Y')) - 5
    cl = get(API + 'codelist/OECD/CL_AREA').decode('utf-8')
    areas = sorted(set(re.findall(r'<structure:Code id="([A-Z]{3})"', cl)))
    idx = {}
    with ThreadPoolExecutor(6) as ex:
        for c, r in ex.map(lambda c: importador(c, y0), areas):
            if not r: continue
            cc = MAP.get(c, c); y, p = r; idx[cc] = y
            open(os.path.join(R, 'd', 'fr_%s.js' % cc), 'w', encoding='utf-8').write(
                'ATLAS_CHUNK("fr_%s",' % cc + json.dumps({'y': y, 'p': p}, separators=(',', ':')) + ');')
            print(cc, y, sum(len(v) for v in p.values()), flush=True)
    if len(idx) < 15: raise SystemExit('ITIC: poucos importadores (%d); nada gravado no índice' % len(idx))
    open(os.path.join(R, 'd', 'fr.js'), 'w', encoding='utf-8').write('ATLAS_CHUNK("fr",' + json.dumps(dict(sorted(idx.items())), separators=(',', ':')) + ');')
    print('importadores com dado declarado:', len(idx))

if __name__ == '__main__': main()
