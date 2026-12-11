#!/usr/bin/env python3
"""Atualiza d/exp.js com as pesquisas de expectativas mais recentes.
Brasil: Focus (BCB, API pública Olinda). México: Banxico SIE (segredo BANXICO_TOKEN).
Turquia: CBRT EVDS (segredo CBRT_KEY). Só troca valores que a fonte devolveu; o resto fica como está.
Sem segredo, o país é pulado. Comparações do FMI não são tocadas."""
import json, os, sys, urllib.request, urllib.parse, datetime
P = os.path.join(os.path.dirname(__file__), '..', 'd', 'exp.js')

def get(url, headers=None):
    r = urllib.request.Request(url, headers={'User-Agent': 'AtlasDoMundo/1.0', **(headers or {})})
    with urllib.request.urlopen(r, timeout=60) as f:
        return json.load(f)

def setrow(c, key, vals, note=None):
    vals = {str(k): round(v, 2) for k, v in vals.items() if v is not None}
    if not vals: return False
    for r in c['rows']:
        if r[0] == key:
            r[1] = dict(sorted(vals.items())); return True
    row = [key, dict(sorted(vals.items())), None] + ([note] if note else [])
    c['rows'].append(row); return True

def focus(X):
    q = ("https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais?"
         "$top=400&$orderby=Data%20desc&$format=json&$filter=baseCalculo%20eq%200"
         "&$select=Indicador,IndicadorDetalhe,Data,DataReferencia,Mediana,numeroRespondentes")
    rows = get(q)['value']
    last = max(r['Data'] for r in rows); rows = [r for r in rows if r['Data'] == last]
    y0 = int(last[:4]); yrs = range(y0, y0 + 4)
    pick = lambda ind, det=None: {int(r['DataReferencia']): r['Mediana'] for r in rows
                                  if r['Indicador'] == ind and (det is None or r['IndicadorDetalhe'] == det) and int(r['DataReferencia']) in yrs}
    c = X['c']['BRA']; ch = 0
    for key, ind in [('pib', 'PIB Total'), ('inf_e', 'IPCA'), ('juro_e', 'Selic'), ('cambio', 'Câmbio'),
                     ('desemp', 'Taxa de desocupação'), ('prim', 'Resultado primário'), ('nom', 'Resultado nominal'),
                     ('dbgg', 'Dívida bruta do governo geral')]:
        ch += setrow(c, key, pick(ind))
    n = [r['numeroRespondentes'] for r in rows if r['Indicador'] == 'IPCA' and int(r['DataReferencia']) == y0]
    if n: c['n'] = n[0]
    c['date'] = last
    print('BRA Focus', last, ch, 'linhas')

def banxico(X, tok):
    S = {'inf_e': ['SR14139', 'SR14146', 'SR14153'], 'pib': ['SR14448', 'SR14455', 'SR14462'],
         'desemp': ['SR14917', 'SR14924'], 'cambio': ['SR14770', 'SR14777', 'SR14784']}
    ids = ','.join(i for v in S.values() for i in v)
    d = get(f'https://www.banxico.org.mx/SieAPIRest/service/v1/series/{ids}/datos/oportuno', {'Bmx-Token': tok})
    val = {}; dt = None
    for s in d['bmx']['series']:
        o = (s.get('datos') or [{}])[-1]
        try: val[s['idSerie']] = (float(o['dato'].replace(',', '')), o['fecha'])
        except Exception: pass
    c = X['c']['MEX']; ch = 0
    for key, ids in S.items():
        got = [val.get(i) for i in ids]
        if not got[0]: continue
        dd, mm, yy = got[0][1].split('/'); y0 = int(yy); dt = dt or f'{yy}-{mm}'
        ch += setrow(c, key, {y0 + j: g[0] for j, g in enumerate(got) if g})
    if dt: c['date'] = dt
    print('MEX Banxico', dt, ch, 'linhas')

def cbrt(X, key):
    S = {'inf_e': ['TP.BEK.S01.D.M', 'TP.BEK.S01.I.M'], 'juro_e': ['TP.BEK.S04.K.M', 'TP.BEK.S04.L.M'],
         'cambio': ['TP.BEK.S05.B.M'], 'pib': ['TP.BEK.S07.A.M', 'TP.BEK.S07.B.M']}
    t = datetime.date.today(); a = (t - datetime.timedelta(days=150)).strftime('%d-%m-%Y'); b = t.strftime('%d-%m-%Y')
    ser = '-'.join(i for v in S.values() for i in v)
    d = get(f'https://evds3.tcmb.gov.tr/igmevdsms-dis/series={ser}&startDate={a}&endDate={b}&type=json', {'key': key})
    it = [i for i in d['items'] if any(i.get(k.replace('.', '_')) not in (None, '') for v in S.values() for k in v)]
    if not it: print('TUR sem dados'); return
    last = it[-1]; yy, mm = last['Tarih'].split('-'); y0 = int(yy)
    c = X['c']['TUR']; ch = 0
    for k, ids in S.items():
        vals = {}
        for j, i in enumerate(ids):
            v = last.get(i.replace('.', '_'))
            if v not in (None, ''): vals[y0 + j] = float(v)
        ch += setrow(c, k, vals)
    c['date'] = f'{yy}-{int(mm):02d}'
    print('TUR CBRT', c['date'], ch, 'linhas')

def main():
    s = open(P, encoding='utf-8').read(); X = json.loads(s[s.index(',') + 1:s.rindex(')')])
    old = json.dumps(X, sort_keys=True)
    for f, env in [(focus, None), (banxico, 'BANXICO_TOKEN'), (cbrt, 'CBRT_KEY')]:
        try:
            if env is None: f(X)
            elif os.environ.get(env): f(X, os.environ[env])
            else: print('pulado (sem segredo):', env)
        except Exception as e:
            print('ERRO', f.__name__, e, file=sys.stderr)
    if json.dumps(X, sort_keys=True) != old:
        open(P, 'w', encoding='utf-8').write('ATLAS_CHUNK("exp",' + json.dumps(X, ensure_ascii=False, separators=(',', ':')) + ');')
        print('d/exp.js atualizado')
    else:
        print('nada mudou')

if __name__ == '__main__':
    main()
