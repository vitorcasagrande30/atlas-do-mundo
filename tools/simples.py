"""Atlas do Mundo: mapas simples (um número por país e por ano), todos no mesmo molde.
Cada pacote vira um arquivo d/sx_<pacote>.js = ATLAS_CHUNK("sx_<pacote>",{<mapa>:{y0,yN,c:{ISO:[...]}}}); null = sem dado no ano.
O site (sx.js) mostra o dado do ano escolhido ou, se faltar, o mais recente até 5 anos antes.
Fontes: OMS (Global Health Observatory, API OData) e OIT (ILOSTAT). Se uma fonte falhar, o mapa antigo fica como está."""
import csv, io, json, os, sys, time, traceback, urllib.request, urllib.parse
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
PACOTES = {
  'saude': {
    'obes':  lambda: pack(who('NCD_BMI_30A'), 1),                                # adultos com obesidade, %, padronizado por idade
    'alcool': lambda: pack(who('SA_0000001688'), 1),                             # litros de álcool puro por pessoa de 15+ por ano
    'fumo':  lambda: pack(who('M_Est_tob_curr_std'), 1, ymax=NOW - 2),           # usa tabaco, % de 15+; a OMS publica projeção: fica só o estimado
    'transito': lambda: pack(who('RS_198'), 1),                                  # mortes no trânsito por 100 mil habitantes
  },
  'trabalho': {
    'horas': lambda: pack({c: {y: v for y, v in ys.items() if 15 <= v <= 80} for c, ys in ilo('id=HOW_TEMP_SEX_ECO_NB_A&sex=SEX_T&classif1=ECO_SECTOR_TOTAL').items()}, 1, ymax=NOW),   # fora de 15 a 80 h é erro de digitação da fonte   # horas trabalhadas por semana, por pessoa ocupada
  },
}
if __name__ == '__main__':
    for p, maps in PACOTES.items():
        if len(sys.argv) > 1 and p not in sys.argv[1:]: continue
        path = os.path.join(R, 'd', 'sx_%s.js' % p); old = {}
        if os.path.exists(path):
            t = open(path, encoding='utf-8').read(); old = json.loads(t[t.index(',') + 1:t.rindex(')')])
        out = {}
        for k, f in maps.items():
            try: out[k] = f(); print('ok', p, k, out[k]['y0'], out[k]['yN'], len(out[k]['c']), flush=True)
            except Exception:
                print('FALHOU', p, k); traceback.print_exc()
                if k in old: out[k] = old[k]
        if out:
            txt = 'ATLAS_CHUNK("sx_%s",' % p + json.dumps(out, separators=(',', ':')) + ');'
            open(path, 'w', encoding='utf-8').write(txt); print('gravado', path, len(txt), 'bytes')
