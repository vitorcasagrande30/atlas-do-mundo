#!/usr/bin/env python3
"""Atualiza os mapas de clima para a média 1996–2025 (últimos 30 anos) com o CRU TS 4.10.

Método (delta, padrão em climatologia): o detalhe fino dos mapas atuais é mantido e cada
mês recebe a diferença medida pelo CRU TS entre o período antigo e 1996–2025.
- Temperatura média, máxima e mínima (WorldClim 2.1, 1970–2000): soma a diferença de tmp/tmx/tmn.
- Chuva (WorldClim 2.1, 1970–2000): multiplica pela razão de pre (limitada de 1/3 a 3).
- Dias de chuva (CRU CL 2.0, 1961–1990): soma a diferença de wet.
- Horas de sol (CRU CL 2.0, 1961–1990): multiplica pela razão de céu aberto (100 − cld).
Atualiza d/clima/*.png (0,25°), d/clima/b*.gz (0,5°) e o clima das capitais em d/viagem.js.
Roda na rotina clima.yml (o servidor do CRU não é alcançável de onde o Atlas é editado)."""
import os, re, sys, gzip, json, io, urllib.request
import numpy as np
from PIL import Image
from scipy import ndimage

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(R, 'd', 'clima')
BASE = 'https://crudata.uea.ac.uk/cru/data/hrg/cru_ts_4.10/'
CACHE = os.environ.get('CRU_CACHE', '/tmp/cru')
NEW = (1996, 2025); OLD_WC = (1970, 2000); OLD_CL = (1961, 1990)
RAMP = {'t': ([-30, -15, -5, 0, 8, 15, 20, 25, 30, 35, 40], ['#2b1b5e', '#3a3f9a', '#4677c0', '#7fb3db', '#cfe6e9', '#f2edc8', '#f6d07a', '#f0a04a', '#e0652f', '#b8302a', '#6e1022']),
        'p': ([0, 10, 25, 50, 100, 150, 250, 400, 600], ['#f4ead2', '#e6dcae', '#c3d79c', '#8cc39a', '#4fa9a8', '#2f86b5', '#2d5ea8', '#2f3c8c', '#231c5c']),
        'w': ([0, 1, 3, 6, 10, 14, 18, 22, 26], ['#f4ead2', '#e6dcae', '#c3d79c', '#8cc39a', '#4fa9a8', '#2f86b5', '#2d5ea8', '#2f3c8c', '#231c5c']),
        's': ([0, 1.5, 3, 4, 5, 6, 7], ['#262b40', '#46506e', '#7d8590', '#c2b67c', '#f0c050', '#f59a2a', '#f0641c'])}
# variável do Atlas: (png, índice no bloco, rampa, regra do "Ano")
VARS = [('tavg', 0, 't', 'mean'), ('tmax', 1, 't', 'max'), ('tmin', 2, 't', 'min'), ('prec', 3, 'p', 'mean'), ('wet', 4, 'w', 'mean'), ('sun', 5, 's', 'mean')]
SC = [10, 10, 10, 1, 10, 10]

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'atlas-do-mundo (github actions)'})
    return urllib.request.urlopen(req, timeout=300).read()

def files(var):
    root = get(BASE).decode('latin-1')
    d = re.findall(r'href="(cruts\.\d+\.v4\.10)/?"', root)[0]
    url = f'{BASE}{d}/{var}/'
    lst = get(url).decode('latin-1')
    out = []
    for f in sorted(set(re.findall(r'href="(cru_ts4\.10\.(\d{4})\.(\d{4})\.' + var + r'\.dat\.nc\.gz)"', lst))):
        a, b = int(f[1]), int(f[2])
        if b - a < 20: out.append((url + f[0], a, b))
    return out

def load(var, y0, y1):
    """Média mensal (12, 360, 720), linha 0 = norte, coluna 0 = 180°O."""
    import netCDF4
    os.makedirs(CACHE, exist_ok=True)
    acc = np.zeros((12, 360, 720)); n = np.zeros((12, 360, 720))
    for url, a, b in files(var):
        if b < y0 or a > y1: continue
        fn = os.path.join(CACHE, os.path.basename(url)[:-3])
        if not os.path.exists(fn):
            print('baixando', url, flush=True)
            open(fn, 'wb').write(gzip.decompress(get(url)))
        ds = netCDF4.Dataset(fn)
        x = ds.variables[var][:]; x = np.ma.filled(x.astype('f8'), np.nan)
        lat = ds.variables['lat'][:]
        if lat[0] < lat[-1]: x = x[:, ::-1, :]
        for i in range(x.shape[0]):
            y = a + i // 12
            if y0 <= y <= y1:
                m = i % 12; ok = np.isfinite(x[i]); acc[m][ok] += x[i][ok]; n[m][ok] += 1
        ds.close()
    with np.errstate(invalid='ignore'):
        r = acc / n
    r[n < 0.8 * (y1 - y0 + 1)] = np.nan
    return r

def fill(a):
    """Preenche o mar com o valor de terra mais próximo (para a costa das imagens de 0,25°)."""
    out = a.copy()
    for m in range(a.shape[0]):
        bad = ~np.isfinite(a[m])
        if bad.all(): out[m] = 0; continue
        idx = ndimage.distance_transform_edt(bad, return_distances=False, return_indices=True)
        out[m] = a[m][tuple(idx)]
    return out

def deltas():
    dl = {}
    for v, cv in (('tavg', 'tmp'), ('tmax', 'tmx'), ('tmin', 'tmn')):
        dl[v] = ('add', fill(load(cv, *NEW) - load(cv, *OLD_WC)))
        print(v, 'diferença média', np.nanmean(dl[v][1]), flush=True)
    pn, po = load('pre', *NEW), load('pre', *OLD_WC)
    dl['prec'] = ('mul', fill(np.clip((pn + 5) / (po + 5), 1 / 3, 3)))
    dl['wet'] = ('add', fill(load('wet', *NEW) - load('wet', *OLD_CL)))
    dl['sun'] = ('set', sol())
    return dl

NASA = 'https://nasa-power.s3.us-west-2.amazonaws.com/{0}/temporal/power_{0}_monthly_temporal_lst.zarr'
def sol():
    """Sol que chega ao chão (kWh/m² por dia), média 1996–2025 por mês: NASA POWER (satélite GEWEX SRB até 2000, CERES SYN1deg depois)."""
    import xarray as xr
    parts = []
    for src in ('srb', 'syn1deg'):
        ds = xr.open_zarr(NASA.format(src), consolidated=True)
        da = ds['ALLSKY_SFC_SW_DWN']
        print(src, dict(da.sizes), da.attrs.get('units'), str(da.time.values[0])[:10], str(da.time.values[-1])[:10], flush=True)
        da = da.sel(time=(da.time.dt.year >= NEW[0]) & (da.time.dt.year <= NEW[1]))
        if src == 'srb': da = da.sel(time=da.time.dt.year <= 2000)
        parts.append(da)
    da = xr.concat(parts, 'time').load()
    u = (da.attrs.get('units') or parts[1].attrs.get('units') or '').lower()
    if 'kw' in u: pass
    elif 'mj' in u: da = da / 3.6
    elif 'w' in u: da = da * 0.024
    else: raise SystemExit('unidade desconhecida: ' + u)
    da = da.where(da >= 0)
    clim = da.groupby('time.month').mean('time')
    n = da.groupby('time.month').count('time')
    clim = clim.where(n >= 20)
    lat = clim['lat'] if 'lat' in clim.dims else clim['latitude']
    ln, lt = ('lon', 'lat') if 'lat' in clim.dims else ('longitude', 'latitude')
    clim = clim.sortby(lt, ascending=False).sortby(ln)
    lats = 89.75 - np.arange(360) * 0.5; lons = -179.75 + np.arange(720) * 0.5
    g = clim.interp({lt: lats, ln: lons}, method='linear')
    g2 = clim.interp({lt: lats, ln: lons}, method='nearest', kwargs={'fill_value': 'extrapolate'})
    out = np.where(np.isfinite(g.values), g.values, g2.values)
    print('sol média global', np.nanmean(out), 'máx', np.nanmax(out), flush=True)
    return fill(out)

def curve(r):
    s, c = RAMP[r]; C = np.array([[int(x[i:i + 2], 16) for i in (1, 3, 5)] for x in c], float)
    vs = np.concatenate([np.linspace(s[i], s[i + 1], 400, endpoint=False) for i in range(len(s) - 1)] + [[s[-1]]])
    return vs, np.stack([np.interp(vs, s, C[:, k]) for k in range(3)], 1), s, C

def invert(fn, r):
    im = Image.open(fn); a = np.array(im.convert('RGBA'))
    rgb = a[..., :3].reshape(-1, 3).astype(float); alpha = a[..., 3]
    vs, cs, _, _ = curve(r)
    u, inv = np.unique(rgb, axis=0, return_inverse=True)
    d = ((u[:, None, :] - cs[None]) ** 2).sum(2)
    return vs[d.argmin(1)][inv.ravel()].reshape(alpha.shape), alpha

def render(v, alpha, r):
    _, _, s, C = curve(r)
    rgb = np.stack([np.interp(v, s, C[:, k]) for k in range(3)], -1)
    rgb[alpha == 0] = 0
    out = np.dstack([np.round(rgb).astype('u1'), alpha])
    im = Image.fromarray(out, 'RGBA')
    q = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE)
    return q

def apply(x, op, d):
    return x + d if op == 'add' else d if op == 'set' else x * d

def up(d):  # 0,5° -> 0,25° com suavização leve
    return ndimage.gaussian_filter(np.repeat(np.repeat(d, 2, 0), 2, 1), 0.8)

ORIG = os.path.join(R, 'data', 'clima_orig')
def originals():
    """Guarda uma vez os mapas antigos; toda rodada parte deles (rodar de novo não acumula a diferença)."""
    import shutil
    if not os.path.isdir(ORIG):
        os.makedirs(ORIG)
        for f in os.listdir(D): shutil.copy(os.path.join(D, f), os.path.join(ORIG, f))
        shutil.copy(os.path.join(R, 'd', 'viagem.js'), os.path.join(ORIG, 'viagem.js'))
def main():
    originals()
    dl = deltas()
    # imagens
    for name, vi, r, rule in VARS:
        op, d = dl[name]; mon = []; a0 = None
        for m in range(12):
            v, a = invert(os.path.join(ORIG, f'{name}_{m}.png'), r); a0 = a if a0 is None else a0
            v = apply(v, op, up(d[m])) if op != 'set' else ndimage.zoom(d[m], 2, order=1)
            if name in ('wet',): v = np.clip(v, 0, 31)
            if name in ('prec', 'sun'): v = np.maximum(v, 0)
            mon.append(v); render(v, a, r).save(os.path.join(D, f'{name}_{m}.png'), optimize=False)
        M = np.array(mon); y = M.max(0) if rule == 'max' else M.min(0) if rule == 'min' else M.mean(0)
        _, a12 = invert(os.path.join(ORIG, f'{name}_12.png'), r)
        render(y, a12, r).save(os.path.join(D, f'{name}_12.png'))
        print('imagens', name, flush=True)
    # blocos de 0,5°
    for fn in sorted(os.listdir(ORIG)):
        mt = re.match(r'b(\d+)_(\d+)\.gz$', fn)
        if not mt: continue
        br, bc = int(mt.group(1)), int(mt.group(2))
        b = np.frombuffer(gzip.open(os.path.join(ORIG, fn)).read(), dtype='<i2').reshape(6, 12, 60, 60).copy()
        for name, vi, r, rule in VARS:
            op, d = dl[name]
            for m in range(12):
                x = b[vi, m]; ok = x != -32768
                dd = d[m][br * 60:(br + 1) * 60, bc * 60:(bc + 1) * 60]
                val = apply(x.astype('f8') / SC[vi], op, dd)
                if name == 'wet': val = np.clip(val, 0, 31)
                if name in ('prec', 'sun'): val = np.maximum(val, 0)
                x[ok] = np.clip(np.round(val[ok] * SC[vi]), -32767, 32767).astype('i2')
        open(os.path.join(D, fn), 'wb').write(gzip.compress(b.astype('<i2').tobytes(), 9))
    print('blocos ok', flush=True)
    # clima das capitais
    p = os.path.join(R, 'd', 'viagem.js'); s = open(p, encoding='utf-8').read()
    pre, js = s[:s.index(',') + 1], s[s.index(',') + 1:s.rindex(')')]
    J = json.loads(js)
    so = open(os.path.join(ORIG, 'viagem.js'), encoding='utf-8').read(); JO = json.loads(so[so.index(',') + 1:so.rindex(')')])
    for iso, o in J.items():
        if iso in JO and JO[iso].get('cl'): o['cl'] = JO[iso]['cl']
        if not o.get('cl') or not o.get('cap'): continue
        lng, lat = o['cap'][1], o['cap'][2]
        r = min(359, max(0, int((90 - lat) * 2))); c = min(719, max(0, int(((lng + 180) % 360) * 2)))
        for name, vi, _, _ in VARS:
            op, d = dl[name]; row = o['cl'][vi]
            for m in range(12):
                if row[m] is None: continue
                v = apply(row[m], op, d[m][r, c])
                if name == 'wet': v = min(31, max(0, v))
                if name in ('prec', 'sun'): v = max(0, v)
                row[m] = round(float(v), 1)
    open(p, 'w', encoding='utf-8').write(pre + json.dumps(J, ensure_ascii=False, separators=(',', ':')) + s[s.rindex(')'):])
    print('capitais ok')

if __name__ == '__main__':
    main()
