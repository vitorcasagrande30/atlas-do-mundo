"""H6: estações oficiais de clima da NOAA para os mapas de clima.
Uso: python3 tools/ghcn.py   -> d/ghcn_t.js (temperatura) e d/ghcn_p.js (chuva): pontos do mapa, por quadrado
de 10° (lng e lat × 100); d/ghcn/t_<quadrado>.js e p_<quadrado>.js: código, altitude, nome, primeiro e último
ano de cada estação, na mesma ordem dos pontos (só carregam quando se toca numa estação).

Fonte: Global Summary of the Month (GSOM) da NOAA NCEI, o resumo mensal oficial do GHCN-Daily (arquivo
completo, gsom-latest.tar.gz, ~1,5 GB). Entra a estação que tem pelo menos um mês resumido de 1996 em diante,
o período dos mapas de clima: na temperatura, mês com máxima e mínima; na chuva, mês com chuva.
A série mensal não fica no site: a ficha busca na hora a mesma série no serviço oficial de dados da NCEI.
Rotina: .github/workflows/ghcn.yml, todo dia 6.
"""
import json, os, sys, urllib.request, datetime, glob, tarfile, csv, io

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
U = 'https://www.ncei.noaa.gov/data/global-summary-of-the-month/archive/gsom-latest.tar.gz'
DESDE = 1996


def arquivo():
    loc = os.environ.get('GHCN_DIR')
    if loc and os.path.exists(os.path.join(loc, 'gsom.tar.gz')):
        return open(os.path.join(loc, 'gsom.tar.gz'), 'rb')
    for t in range(5):
        try:
            return urllib.request.urlopen(U, timeout=600)
        except Exception as e:
            print('tentativa', t + 1, e, flush=True)
    sys.exit('não consegui baixar o GSOM')


def main():
    t, p, n = [], [], 0
    with tarfile.open(fileobj=arquivo(), mode='r|gz') as tf:
        for m in tf:
            if not m.isfile() or not m.name.endswith('.csv'):
                continue
            n += 1
            f = io.StringIO(tf.extractfile(m).read().decode('utf-8', 'replace'))
            r = csv.reader(f)
            try:
                h = next(r)
            except StopIteration:
                continue
            ix = {k: h.index(k) if k in h else None for k in ('STATION', 'DATE', 'LATITUDE', 'LONGITUDE', 'ELEVATION', 'NAME', 'TMAX', 'TMIN', 'PRCP')}
            if ix['DATE'] is None or ix['LATITUDE'] is None:
                continue
            ta = tb = pa = pb = None
            meta = None
            for row in r:
                try:
                    y = int(row[ix['DATE']][:4])
                except (ValueError, IndexError):
                    continue
                g = lambda k: ix[k] is not None and ix[k] < len(row) and row[ix[k]] != ''
                if g('TMAX') and g('TMIN'):
                    ta = y if ta is None else min(ta, y); tb = y if tb is None else max(tb, y)
                if g('PRCP'):
                    pa = y if pa is None else min(pa, y); pb = y if pb is None else max(pb, y)
                meta = row
            if not meta:
                continue
            try:
                lat, lon = float(meta[ix['LATITUDE']]), float(meta[ix['LONGITUDE']])
            except ValueError:
                continue
            try:
                el = round(float(meta[ix['ELEVATION']]))
                el = None if el <= -999 else el
            except (ValueError, TypeError):
                el = None
            nome = ' '.join((meta[ix['NAME']] if ix['NAME'] is not None else '').split())
            i = meta[ix['STATION']] if ix['STATION'] is not None else m.name[:-4]
            lin = lambda a, b: [i, round(lon, 3), round(lat, 3), el, nome, a, b]
            if tb is not None and tb >= DESDE:
                t.append(lin(ta, tb))
            if pb is not None and pb >= DESDE:
                p.append(lin(pa, pb))
            if n % 20000 == 0:
                print(n, 'arquivos', len(t), len(p), flush=True)
    print(n, 'estações no GSOM', flush=True)
    if len(t) < 15000 or len(p) < 50000:
        sys.exit(f'poucas estações ({len(t)} temperatura, {len(p)} chuva): mantém os arquivos anteriores')
    hoje = datetime.date.today().isoformat()
    js = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    pasta = os.path.join(R, 'd', 'ghcn')
    os.makedirs(pasta, exist_ok=True)
    for f in glob.glob(os.path.join(pasta, '*.js')):
        os.remove(f)
    for nome, lst in (('t', t), ('p', p)):
        cel = {}
        for s in sorted(lst, key=lambda x: x[0]):
            cel.setdefault(f'{int((s[1] + 180) // 10)}_{int((s[2] + 90) // 10)}', []).append(s)
        pts = {c: [v for s in L for v in (round(s[1] * 100), round(s[2] * 100))] for c, L in cel.items()}
        with open(os.path.join(R, 'd', 'ghcn_' + nome + '.js'), 'w', encoding='utf-8') as f:
            f.write('ATLAS_GHCN(' + js('ghcn_' + nome) + ',' + js({'d': hoje, 'n': len(lst), 'c': pts}) + ');\n')
        for c, L in cel.items():
            with open(os.path.join(pasta, nome + '_' + c + '.js'), 'w', encoding='utf-8') as f:
                f.write('ATLAS_GHCN(' + js(nome + '_' + c) + ',' + js([[s[0], s[3], s[4], s[5], s[6]] for s in L]) + ');\n')
        print('ghcn_' + nome, len(lst), 'estações em', len(cel), 'quadrados')

if __name__ == '__main__':
    main()
