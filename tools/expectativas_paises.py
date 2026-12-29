#!/usr/bin/env python3
"""B8: expectativas de mais países em d/exp.js, pela pesquisa oficial de cada banco central,
no mesmo molde de México, Turquia e Peru (valor por ano-calendário, mediana quando a fonte dá).
Só entra pesquisa que responde por ano-calendário; o país que a fonte não devolver fica como está.
  ARG  BCRA, Relevamiento de Expectativas de Mercado (REM), planilha mensal
  CHL  Banco Central de Chile, Encuesta de Expectativas Económicas (BDE, quadros EXE_BCCH)
  IND  Reserve Bank of India, Survey of Professional Forecasters (ano fiscal abr–mar)
  ZAF  SARB, pesquisa de expectativas feita pelo BER (analistas; PDF trimestral)
Linha de baixo: FMI (DataMapper/WEO), com a série casada (fim de período × média)."""
import json, os, re, sys, io, html, subprocess, tempfile, datetime, urllib.request
P = os.path.join(os.path.dirname(__file__), '..', 'd', 'exp.js')
UA = {'User-Agent': 'Mozilla/5.0 (AtlasDoMundo/1.0)'}
MES = {'ene': 1, 'feb': 2, 'mar': 3, 'abr': 4, 'may': 5, 'jun': 6, 'jul': 7, 'ago': 8, 'sep': 9, 'oct': 10, 'nov': 11, 'dic': 12}

def raw(url, t=90, ua=None):
    with urllib.request.urlopen(urllib.request.Request(url, headers=ua or UA), timeout=t) as f:
        return f.read()
def txt(url): return raw(url).decode('utf-8', 'ignore')
def num(s):
    s = str(s).strip().replace('\u2212', '-')
    if re.match(r'^-?\d{1,3}(\.\d{3})+(,\d+)?$', s): s = s.replace('.', '').replace(',', '.')
    else: s = s.replace(',', '.')
    return float(s)

# ---------- Argentina ----------
def arg():
    import openpyxl
    pg = txt('https://www.bcra.gob.ar/PublicacionesEstadisticas/Relevamiento_Expectativas_de_Mercado.asp')
    u = re.search(r'href="([^"]*relevamiento-expectativas-mercado-tablas-(\d{4})-(\d\d)\.xlsx)"', pg)
    url = 'https://www.bcra.gob.ar' + u.group(1) if u.group(1).startswith('/') else u.group(1)
    ws = openpyxl.load_workbook(io.BytesIO(raw(url)), data_only=True).worksheets[0]
    rows = [[c for c in r] for r in ws.iter_rows(values_only=True)]
    sec = None; out = {}
    for r in rows:
        v = [c for c in r if c is not None]
        if not v: continue
        if len(v) == 1 and isinstance(v[0], str): sec = v[0]; continue
        if isinstance(v[0], str) and re.match(r'^20\d\d$', v[0].strip()) and len(v) >= 3 and isinstance(v[2], (int, float)):
            out.setdefault(sec, {})[int(v[0])] = (v[1], float(v[2]))   # mediana
    def pick(pref, test=lambda ref: True):
        for s, d in out.items():
            if s and s.startswith(pref): return {y: m for y, (ref, m) in d.items() if test(str(ref))}
        return {}
    R = [('pib', pick('PIB a precios constantes'), None),
         ('inf_e', pick('Precios minoristas (IPC nivel general', lambda r: 'dic' in r), 'IPC'),
         ('juro_e', pick('Tasa de interés', lambda r: 'dic' in r), 'TAMAR'),
         ('desemp', pick('Desocupación', lambda r: 'IV' in r), '4º tri'),
         ('cambio', pick('Tipo de cambio', lambda r: 'dic' in r), 'ARS/US$')]
    return dict(k='m', inst='Banco Central de la República Argentina', name='@sv_ar',
                date=f'{u.group(2)}-{u.group(3)}', rows=R)

# ---------- Chile ----------
BDE = 'https://si3.bcentral.cl/Siete/ES/Siete/Cuadro/CAP_EXP_ECO/MN_EXP_EC11/{0}/{0}'
def bde(q):
    s = txt(BDE.format(q)); t = s[s.find('<table'):s.find('</table>')]
    trs = re.findall(r'<tr.*?</tr>', t, re.S)
    cel = lambda r: [html.unescape(re.sub('<[^>]+>', '', c)).strip() for c in re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', r, re.S)]
    head = cel(trs[0]); last = len(head) - 1; out = {}
    for r in trs[1:]:
        sid = re.search(r'idSerie=([^&"]+)', r); c = cel(r)
        if sid and len(c) > last: out[sid.group(1)] = c[last]
    return head[last], out
def chl():
    yr = datetime.date.today().year; R = []; dt = None
    for key, q, pat, note in [('pib', 'EXE_BCCH_05', 'F089.PIB.V12.{}.M', None),
                              ('inf_e', 'EXE_BCCH_01', 'F089.IPC.V12.{}.M', 'IPC'),
                              ('juro_e', 'EXE_BCCH_02', 'F089.TPM.TAS.{}.M', 'TPM')]:
        col, d = bde(q); dt = dt or col; vals = {}
        for y in range(yr - 1, yr + 4):
            v = d.get(pat.format(y), '')
            if re.match(r'^-?[\d.,]+$', v): vals[y] = num(v)
        R.append((key, vals, note))
    m = re.match(r'(\w{3})\.(\d{4})', dt)
    return dict(k='m', inst='Banco Central de Chile', name='@sv_cl', date=f'{m.group(2)}-{MES[m.group(1).lower()]:02d}', rows=R)

# ---------- Índia ----------
def ind():
    pg = txt('https://www.rbi.org.in/Scripts/BimonthlyPublications.aspx?head=Survey%20of%20Professional%20Forecasters%20-%20Bi-monthly')
    m = re.search(r'<b>(\w{3}) (\d\d), (\d{4})<b></td></tr><tr><td[^>]*><a class=\'link2\' href=PublicationsView\.aspx\?id=(\d+)>Survey of Professional Forecasters', pg)
    s = txt('https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=' + m.group(4))
    t = re.sub(r'<(br|/tr|/p)[^>]*>', '\n', s); t = html.unescape(re.sub('<[^>]+>', '|', t))
    R = {'pib': {}, 'inf_m': {}}
    for a in re.finditer(r'Annual Forecasts for (\d{4})-(\d\d)', t):
        y = int(a.group(1)); blk = t[a.end():a.end() + 6000]
        def get(lbl):
            mm = re.search(re.escape(lbl) + r'[^\n]*?\|\s*(-?[\d.]+)\s*\|[\s|]*(-?[\d.]+)', blk)
            return float(mm.group(2)) if mm else None   # 1º número = média, 2º = mediana
        g = get('GDP at constant prices: Annual Growth'); c = get('Inflation based on CPI Combined: Headline')
        if g is not None and y not in R['pib']: R['pib'][y] = g
        if c is not None and y not in R['inf_m']: R['inf_m'][y] = c
    mo = datetime.datetime.strptime(m.group(1), '%b').month
    return dict(k='m', inst='Reserve Bank of India', name='@sv_in', date=f'{m.group(3)}-{mo:02d}',
                rows=[('pib', R['pib'], 'ano fiscal (abr–mar)'), ('inf_m', R['inf_m'], 'CPI, ano fiscal (abr–mar)')])

# ---------- África do Sul ----------
def zaf():
    pg = txt('https://www.ber.ac.za/Documents/Index/Inflation-Expectations')
    ids = re.findall(r'Inflation expectations report, (\d{4})-Q(\d).*?/Documents/Download/([0-9a-f-]{36})', pg, re.S)
    if not ids:
        ids = [(None, None, i) for i in re.findall(r'/Documents/Download/([0-9a-f-]{36})', pg)]
    for yy, qq, did in ids[:4]:
        b = raw('https://www.ber.ac.za/Documents/Download/' + did)
        if b[:4] != b'%PDF': continue
        with tempfile.NamedTemporaryFile(suffix='.pdf') as f:
            f.write(b); f.flush()
            t = subprocess.run(['pdftotext', '-layout', f.name, '-'], capture_output=True, text=True).stdout
        if 'Survey of Inflation Expectations' not in t: continue
        q = re.search(r'FOURTH|THIRD|SECOND|FIRST', t[:600]); qn = {'FIRST': 1, 'SECOND': 2, 'THIRD': 3, 'FOURTH': 4}[q.group(0)]
        yr = int(re.search(r'QUARTER (\d{4})', t[:600]).group(1))
        n = re.search(r'In \d{4}Q\d, (\d+) analysts', t)
        def sec(title, dec=False):
            i = t.find(title); out = {}
            if i < 0: return out
            for ln in t[i + len(title):i + 900].split('\n')[1:6]:
                mm = re.match(r'\s*(20\d\d)\s+(.*)', ln)
                if not mm: 
                    if out: break
                    continue
                nums = re.findall(r'-?\d+\.\d+', mm.group(2))
                # colunas: trimestre anterior (analistas, empresas, sindicatos, média), trimestre atual (idem)
                if len(nums) >= 8: out[int(mm.group(1))] = float(nums[4])
                elif len(nums) == 4: out[int(mm.group(1))] = float(nums[2])   # só analistas + média
            return out
        tb = t[t.find('Table 1'):] if 'Table 1' in t else t
        t0 = t; t = tb
        R = [('pib', sec('Economic growth (% change in real GDP) during the year'), None),
             ('inf_m', sec('Headline CPI inflation during the year'), 'CPI'),
             ('juro_e', sec('Prime overdraft rate at the end of'), 'prime'),
             ('cambio', sec('Rand/US dollar at the end of'), 'ZAR/US$')]
        t = t0
        e = dict(k='m', inst='South African Reserve Bank · BER', name='@sv_za', date=f'{yr}-T{qn}', rows=R)
        if n: e['n'] = int(n.group(1))
        return e
    raise RuntimeError('relatório do BER não encontrado')

# ---------- FMI, para comparar ----------
IMF = {'pib': 'NGDP_RPCH', 'inf_e': 'PCPIEPCH', 'inf_m': 'PCPIPCH', 'desemp': 'LUR'}
_imf = {}
def imf(key, iso, ys):
    c = IMF.get(key)
    if not c: return None
    if c not in _imf: _imf[c] = json.loads(raw(f'https://www.imf.org/external/datamapper/api/v1/{c}', ua={'User-Agent': 'curl/8.5.0', 'Accept': '*/*'}))['values'][c]
    d = _imf[c].get(iso, {}); o = {str(y): d[str(y)] for y in ys if str(y) in d}
    return o or None

def build(iso, e, X):
    old = X['c'].get(iso) if isinstance(X['c'].get(iso), dict) else None
    y0 = int(e['date'][:4]); ys = range(y0, y0 + 4); rows = []
    for key, vals, note in e['rows']:
        vals = {str(y): round(v, 2) for y, v in vals.items() if v is not None and y0 - 1 <= y <= y0 + 3}
        if not vals and old:   # fonte não devolveu: mantém a linha anterior
            rows += [r for r in old['rows'] if r[0] == key]; continue
        if not vals: continue
        try: f = imf(key, iso, ys)
        except Exception: f = next((r[2] for r in (old or {}).get('rows', []) if r[0] == key), None)
        rows.append([key, dict(sorted(vals.items())), f] + ([note] if note else []))
    out = {k: v for k, v in e.items() if k != 'rows'}; out['rows'] = rows
    return out

def main():
    s = open(P, encoding='utf-8').read(); X = json.loads(s[s.index(',') + 1:s.rindex(')')]); old = json.dumps(X, sort_keys=True)
    so = sys.argv[1:] or ['ARG', 'CHL', 'IND', 'ZAF']
    for iso, f in [('ARG', arg), ('CHL', chl), ('IND', ind), ('ZAF', zaf)]:
        if iso not in so: continue
        try:
            e = build(iso, f(), X)
            if not e['rows']: raise RuntimeError('sem linhas')
            X['c'][iso] = e; print(iso, e['date'], [(r[0], r[1]) for r in e['rows']])
        except Exception as ex:
            print('ERRO', iso, repr(ex), '(mantido como estava)', file=sys.stderr)
    if json.dumps(X, sort_keys=True) != old:
        X['gen'] = datetime.date.today().isoformat()
        open(P, 'w', encoding='utf-8').write('ATLAS_CHUNK("exp",' + json.dumps(X, ensure_ascii=False, separators=(',', ':')) + ');')
        print('d/exp.js atualizado')
    else: print('nada mudou')

if __name__ == '__main__': main()
