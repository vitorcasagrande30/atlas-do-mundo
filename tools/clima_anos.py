#!/usr/bin/env python3
"""Clima mês a mês, ano a ano (1996 em diante): diferença de cada mês de cada ano para a média 1996–2025 do próprio mês.
O site soma essa diferença ao mapa fino da média de 30 anos, para mostrar um mês/ano específico ou a média de um período.
Fontes (grade final de 1°):
  chuva (prec) e temperatura média (tavg): NASA POWER, MERRA-2 (PRECTOTCORR e T2M), até o último mês publicado;
  sol (sun): NASA POWER, CERES SYN1deg / GEWEX SRB;
  temperatura máxima e mínima média (tmax, tmin) e dias de chuva (wet): CRU TS 4.10, até 2025.
Saída: d/clima/an_<var>_<mês>.gz = int8 [anos a partir de 1996][180 linhas][360 colunas], linha 0 = norte, coluna 0 = 180°O.
  tavg/tmax/tmin: (valor − média) × 4 [°C]      wet: (valor − média) × 4 [dias]      sun: (valor − média) × 25 [kWh/m²/dia]
  prec: 16 × log2((valor + 5) / (média + 5))
d/clima/an.json = último ano com dado, por variável e mês. Uso: python3 tools/clima_anos.py [var ...]"""
import os, re, sys, gzip, json, time, urllib.request, warnings
import numpy as np
from scipy import ndimage
warnings.filterwarnings('ignore')
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(R, 'd', 'clima')
BASE = 'https://crudata.uea.ac.uk/cru/data/hrg/cru_ts_4.10/'
CACHE = os.environ.get('CRU_CACHE', '/tmp/cru')
Y0, Y1 = 1996, 2025; NY = Y1 - Y0 + 1
YN = time.gmtime().tm_year      # a NASA publica até poucos meses atrás; o ano corrente entra nos meses que já têm dado
MASKF = os.path.join(D, 'an_mask.gz'); MAN = os.path.join(D, 'an.json')

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'atlas-do-mundo (github actions)'}), timeout=600).read()
def files(var):
    root = get(BASE).decode('latin-1'); d = re.findall(r'href="(cruts\.\d+\.v4\.10)/?"', root)[0]
    url = f'{BASE}{d}/{var}/'; lst = get(url).decode('latin-1'); out = []
    for f in sorted(set(re.findall(r'href="(cru_ts4\.10\.(\d{4})\.(\d{4})\.' + var + r'\.dat\.nc\.gz)"', lst))):
        a, b = int(f[1]), int(f[2])
        if b - a < 20: out.append((url + f[0], a, b))
    return out
def cru(var):
    """(NY, 12, 180, 360) com NaN fora da terra (0,5° reduzido a 1°)."""
    import netCDF4
    os.makedirs(CACHE, exist_ok=True); out = np.full((NY, 12, 360, 720), np.nan, 'f4')
    for url, a, b in files(var):
        if b < Y0 or a > Y1: continue
        fn = os.path.join(CACHE, os.path.basename(url)[:-3])
        if not os.path.exists(fn):
            print('baixando', url, flush=True); open(fn, 'wb').write(gzip.decompress(get(url)))
        ds = netCDF4.Dataset(fn); x = np.ma.filled(ds.variables[var][:].astype('f4'), np.nan); lat = ds.variables['lat'][:]
        if lat[0] < lat[-1]: x = x[:, ::-1, :]
        for i in range(x.shape[0]):
            y = a + i // 12
            if Y0 <= y <= Y1: out[y - Y0, i % 12] = x[i]
        ds.close(); os.remove(fn)
    return np.nanmean(out.reshape(NY, 12, 180, 2, 360, 2), axis=(3, 5))

POWER = 'https://nasa-power.s3.us-west-2.amazonaws.com/{0}/temporal/power_{0}_monthly_temporal_lst.zarr'
def grid1(da):
    lt, ln = ('lat', 'lon') if 'lat' in da.dims else ('latitude', 'longitude')
    da = da.sortby(lt, ascending=False).sortby(ln)
    g = da.interp({lt: 89.5 - np.arange(180), ln: -179.5 + np.arange(360)}, method='linear', kwargs={'fill_value': 'extrapolate'})
    out = np.full((YN - Y0 + 1, 12, 180, 360), np.nan, 'f4'); yy = g.time.dt.year.values; mm = g.time.dt.month.values
    for i in range(len(yy)): out[yy[i] - Y0, mm[i] - 1] = g.values[i]
    return out
def power(name):
    """NASA POWER (MERRA-2), mensal: T2M em °C; PRECTOTCORR em mm/dia (vira mm no mês)."""
    import xarray as xr
    da = xr.open_zarr(POWER.format('merra2'), consolidated=True)[name]
    da = da.sel(time=(da.time.dt.year >= Y0) & (da.time.dt.year <= YN)).load()
    print('  ', name, da.attrs.get('units'), str(da.time.values[0])[:7], str(da.time.values[-1])[:7], flush=True)
    da = da.where(da > -900)
    if name.startswith('PREC'): da = da.where(da >= 0) * da.time.dt.days_in_month
    return grid1(da)
def sol():
    import xarray as xr
    parts = []
    for src in ('srb', 'syn1deg'):
        da = xr.open_zarr(POWER.format(src), consolidated=True)['ALLSKY_SFC_SW_DWN']
        da = da.sel(time=(da.time.dt.year >= Y0) & (da.time.dt.year <= YN))
        if src == 'srb': da = da.sel(time=da.time.dt.year <= 2000)
        parts.append(da)
    u = (parts[1].attrs.get('units') or '').lower()
    da = xr.concat(parts, 'time').load()
    da = da if 'kw' in u else da / 3.6 if 'mj' in u else da * 0.024
    return grid1(da.where(da >= 0))

def pack(a, mask):
    """a: (anos, 180, 360) com NaN. Com máscara (fontes globais): fica só terra e costa. Sem máscara (CRU): preenche o mar perto da costa e zera o resto."""
    out = np.zeros(a.shape, 'i1')
    if mask is not None:
        for y in range(a.shape[0]): out[y] = np.where(mask, np.clip(np.round(np.nan_to_num(a[y])), -127, 127), 0)
        return out
    land = np.isfinite(a).any(0); dist, idx = ndimage.distance_transform_edt(~land, return_indices=True)
    for y in range(a.shape[0]):
        b = a[y]; ok = np.isfinite(b)
        if not ok.any(): continue
        b = np.where(ok, b, 0)[tuple(idx)]; b[dist > 4] = 0
        out[y] = np.clip(np.round(b), -127, 127)
    return out

# variável do Atlas: (fonte, nome na fonte, regra, escala). As do CRU vêm primeiro: a máscara de terra sai delas.
VARS = {'wet': ('cru', 'wet', 'add', 4), 'tmax': ('cru', 'tmx', 'add', 4), 'tmin': ('cru', 'tmn', 'add', 4),
        'tavg': ('power', 'T2M', 'add', 4), 'prec': ('power', 'PRECTOTCORR', 'log', 16), 'sun': ('sol', None, 'add', 25)}
man = json.load(open(MAN)) if os.path.exists(MAN) else {}; ok = 0
for v in (sys.argv[1:] or list(VARS)):
    src, cv, kind, k = VARS[v]; print('==', v, flush=True)
    try:
        x = cru(cv) if src == 'cru' else power(cv) if src == 'power' else sol()
        base = x[:NY]; n = np.isfinite(base).sum(0); clim = np.nanmean(base, 0); clim[n < 0.8 * NY] = np.nan
        an = k * np.log2((x + 5) / (clim + 5)) if kind == 'log' else k * (x - clim)
        mask = None
        if src == 'cru':
            if v == 'wet' or not os.path.exists(MASKF):
                m4 = ndimage.distance_transform_edt(~np.isfinite(clim).any(0)) <= 4; m4[150:] = True   # a Antártida não está no CRU, mas está nas fontes globais
                open(MASKF, 'wb').write(gzip.compress(m4.astype('u1').tobytes(), 9, mtime=0))
        else:
            mask = np.frombuffer(gzip.open(MASKF).read(), 'u1').reshape(180, 360).astype(bool)
        tot = 0; last = []; outs = []
        for m in range(12):
            ny = NY
            while ny < x.shape[0] and np.isfinite(x[ny, m]).mean() > 0.5: ny += 1      # anos depois de 2025 com esse mês já publicado
            falta = [Y0 + y for y in range(NY) if not np.isfinite(x[y, m]).any()]
            if falta: raise RuntimeError('faltam anos: %s' % falta)
            outs.append(gzip.compress(pack(an[:ny, m], mask).tobytes(), 9, mtime=0)); last.append(Y0 + ny - 1)
        for m in range(12): open(os.path.join(D, f'an_{v}_{m}.gz'), 'wb').write(outs[m]); tot += len(outs[m])
        man[v] = last; ok += 1
        f = np.isfinite(an)
        print('  ok', v, tot // 1024, 'KB; último ano por mês', last, '| estouro', float((np.abs(an[f]) > 127).mean()), flush=True)
    except Exception as e:
        import traceback; traceback.print_exc(); print('  FALHOU', v, e)
json.dump(man, open(MAN, 'w'), separators=(',', ':'))
if not ok: sys.exit('nenhuma variável saiu')
