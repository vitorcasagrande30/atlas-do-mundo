"""Pobreza em três réguas -> d/pob.js
- PIP do Banco Mundial (pip.worldbank.org, dólar PPC de 2021): parcela da população abaixo de cada linha de uma grade
  de 0,60 a 150 US$/dia (inclui 3,00, 4,20 e 8,30), pela pesquisa domiciliar mais recente de cada país (e de cada ano,
  para casar com o ano do número nacional).
- Régua do país: Banco Mundial SI.POV.NAHC (linha nacional de pobreza), mais o dado oficial mais novo de alguns
  institutos (lista NAC abaixo, com fonte).
- Régua em dólar: a linha de US$/dia em que a distribuição do PIP dá o mesmo número que a régua nacional, no ano mais
  próximo (até 3 anos de diferença). É Cálculo do Atlas: mostra quão exigente é cada régua e permite aplicar a régua de
  um país a outro.
Rodar: python3 tools/pobreza.py (precisa de internet; roda na rotina do GitHub)."""
import json, math, os, time, urllib.request
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'AtlasDoMundo/1.0 (https://atlasoftheworld.org)'}
def get(u, tries=15, kind=list):
    # a API do Banco Mundial (PIP) às vezes devolve timeout em série; espera mais antes de desistir
    for t in range(tries):
        try:
            j = json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=180))
            if isinstance(j, kind): return j
            print('resposta inesperada', str(j)[:200], flush=True); time.sleep(min(90, 15 * (t + 1))); continue
        except Exception as e: print('tentativa', t, u[:90], e, flush=True); time.sleep(min(90, 15 * (t + 1)))
    raise SystemExit('sem resposta: ' + u)
L = sorted(set([round(0.6 * (150 / 0.6) ** (i / 49), 3) for i in range(50)] + [3.0, 4.2, 8.3, 25.0, 120.0]))   # 25 e 120: limites das classes do Atlas
# dado oficial mais novo que o Banco Mundial ainda não tem: [valor %, ano, fonte, nota]
NAC = {
 'BRA': [24.8, 2025, 'IBGE, Síntese de Indicadores Sociais 2026', 'renda abaixo de R$ 773 por mês por pessoa em 2025 (linha de US$ 8,30 por dia do Banco Mundial, que o IBGE adota; o Brasil não tem linha oficial própria)'],
 'ARG': [32.3, 2026, 'INDEC, EPH, 1º semestre de 2026', 'renda abaixo da cesta básica total (alimentos e serviços), por adulto equivalente; só 31 cidades'],
 'USA': [10.2, 2025, 'US Census Bureau, Poverty in the United States: 2025', 'renda abaixo da linha oficial do governo (Official Poverty Measure), por família'],
 'CAN': [11.0, 2024, 'Statistics Canada, Canadian Income Survey 2024', 'renda abaixo da cesta básica oficial (Market Basket Measure, base 2023), que varia por região'],
 'JPN': [15.0, 2024, 'Ministério da Saúde, Trabalho e Bem-estar, Pesquisa de Condições de Vida 2025', 'renda disponível abaixo da metade da mediana (pobreza relativa); linha de 1,38 milhão de ienes por ano'],
 'KOR': [15.2, 2025, 'Ministério de Dados e Estatística, Pesquisa de Finanças e Bem-estar das Famílias 2026', 'renda disponível abaixo da metade da mediana (pobreza relativa)'],
 'ISR': [20.7, 2024, 'Instituto Nacional de Seguro Social, relatório de pobreza 2024', 'renda disponível abaixo da metade da mediana (pobreza relativa)'],
 'GBR': [16.0, 2024, 'DWP, Households Below Average Income, ano fiscal 2024/25', 'renda abaixo de 60% da mediana, antes dos custos de moradia (pobreza relativa)'],
}
# Brasil: SIS 2026 recalculou a série na linha nova (2024: 23,1% -> 26,5%); ver claude/historico-revisoes-dados.md
# série nacional usada só para calibrar a régua em dólar (mesmo ano da pesquisa do PIP)
HIST = {'BRA': {2024: 26.5, 2025: 24.8}, 'USA': {2022: 11.5, 2023: 11.1, 2024: 10.6, 2025: 10.2},
        'CAN': {2020: 7.0, 2021: 8.1, 2022: 10.6, 2023: 11.1, 2024: 11.0}, 'JPN': {2021: 15.4, 2024: 15.0},
        'KOR': {2022: 14.9, 2023: 14.9, 2024: 15.3, 2025: 15.2}, 'ISR': {2022: 20.8, 2023: 20.6, 2024: 20.7}, 'GBR': {2024: 16.0}}
# série oficial do Banco Mundial na linha de US$ 8,30 (a mesma do mapa "pobreza" e da classe "pobres"):
# serve para escolher renda ou consumo quando o PIP tem as duas pesquisas no mesmo ano (ex.: Filipinas)
wdi83 = {}
try:
    w8 = get('https://api.worldbank.org/v2/country/all/indicator/SI.POV.UMIC?format=json&per_page=20000&date=1990:2026')
    for o in (w8[1] if len(w8) > 1 else []):
        if o.get('value') is not None and len(o.get('countryiso3code') or '') == 3: wdi83[(o['countryiso3code'], int(o['date']))] = o['value']
    print('WDI US$ 8,30:', len(wdi83), flush=True)
except SystemExit as e: print('WDI SI.POV.UMIC indisponível:', e)
raw = {}   # iso -> ano -> (nível, bem-estar) -> [h...]
for i, x in enumerate(L):
    rows = get(f'https://api.worldbank.org/pip/v1/pip?country=all&year=all&povline={x}&format=json')
    for o in rows:
        if o.get('estimation_type') != 'survey' or o.get('headcount') is None: continue
        key = (o['reporting_level'], o['welfare_type'])
        lst = raw.setdefault(o['country_code'], {}).setdefault(o['reporting_year'], {}).setdefault(key, [])
        if len(lst) == i: lst.append(round(o['headcount'] * 100, 2))
    print('linha', x, 'ok', len(raw), flush=True); time.sleep(4)
i83 = L.index(8.3); cdf = {}; trocas = []
for k, ys in raw.items():
    for y, opts in ys.items():
        full = {kk: v for kk, v in opts.items() if len(v) == len(L)}
        if not full: continue
        lvbest = max({'national': 2, 'urban': 1}.get(lv, 0) for lv, _ in full)
        cand = [(lv, wt) for (lv, wt) in full if {'national': 2, 'urban': 1}.get(lv, 0) == lvbest]
        ref = wdi83.get((k, y))
        if len(cand) > 1 and ref is not None:
            cand.sort(key=lambda c: abs(full[c][i83] - ref)); trocas.append((k, y, cand[0][1], ref))
        else: cand.sort(key=lambda c: c[1] != 'consumption')
        lv, wt = cand[0]
        cdf.setdefault(k, {})[y] = [lvbest, wt, full[(lv, wt)], lv]
print('renda x consumo decididos pela série oficial:', trocas[:20], flush=True)
w = get('https://api.worldbank.org/v2/country/all/indicator/SI.POV.NAHC?format=json&per_page=20000&date=2005:2026')
nat = {}; hist = {}
for o in (w[1] if len(w) > 1 else []):
    if o.get('value') is None or len(o.get('countryiso3code') or '') != 3: continue
    k, y = o['countryiso3code'], int(o['date'])
    hist.setdefault(k, {})[y] = o['value']
    if k not in nat or y > nat[k][1]: nat[k] = [round(o['value'], 1), y, 'Banco Mundial, linha nacional de pobreza (SI.POV.NAHC)', '']
for k, v in HIST.items(): hist.setdefault(k, {}).update(v)
for k, v in NAC.items():
    if k not in nat or v[1] >= nat[k][1]: nat[k] = list(v)
def inv(h, target):   # linha (US$/dia) em que a parcela abaixo = target, interpolando em log
    if target <= h[0] or target >= h[-1]: return None
    for j in range(1, len(L)):
        if h[j] >= target:
            a, b = h[j - 1], h[j]
            t = 0 if b == a else (target - a) / (b - a)
            return round(math.exp(math.log(L[j - 1]) + t * (math.log(L[j]) - math.log(L[j - 1]))), 2)
out = {'L': L, 'c': {}, 'n': {}}
for k, d in cdf.items():
    y = max(d); pr, wt, h, lv = d[y]
    hh = [round(v, 1) for v in h]
    a, b, c = h[L.index(8.3)], h[L.index(25.0)], h[L.index(120.0)]
    out['c'][k] = {'y': y, 'w': wt[0], 'cv': lv[0], 'h': hh, 'k': [round(a, 1), round(b - a, 1), round(c - b, 1), round(100 - c, 1)]}   # classes: pobres, vulneráveis, média, alta
for k, v in nat.items():
    row = {'v': v[0], 'y': v[1], 's': v[2], 'd': v[3]}
    if k in cdf:
        both = sorted(y for y in hist.get(k, {}) if y in cdf[k])[-4:]   # anos com número nacional e pesquisa do PIP
        xs = [x for x in (inv(cdf[k][y][2], hist[k][y]) for y in both) if x]
        if not xs:   # sem ano igual: par (ano nacional, pesquisa do PIP) mais próximo, até 3 anos de distância
            pares = [(abs(py - hy), hy, py) for hy in hist.get(k, {v[1]: v[0]}) for py in cdf[k]]
            pares = sorted(p for p in pares if p[0] <= 3)
            if pares:
                _, hy, py = pares[0]; val = hist.get(k, {}).get(hy, v[0])
                x = inv(cdf[k][py][2], val); xs = [x] if x else []; both = [py]
        if xs:
            xs.sort(); row['x'] = round(xs[len(xs) // 2] if len(xs) % 2 else (xs[len(xs) // 2 - 1] + xs[len(xs) // 2]) / 2, 2); row['cy'] = [both[0], both[-1]]
    out['n'][k] = row
s = 'ATLAS_CHUNK("pob",' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ');'
open(os.path.join(R, 'd', 'pob.js'), 'w', encoding='utf-8').write(s)
print('países PIP', len(out['c']), 'réguas nacionais', len(out['n']), 'com régua em dólar', sum(1 for v in out['n'].values() if 'x' in v), 'bytes', len(s))
for k in ('BRA', 'ARG', 'USA', 'MEX', 'IND', 'PHL'):
    print(k, out['n'].get(k), out['c'].get(k, {}).get('y'), out['c'].get(k, {}).get('w'), out['c'].get(k, {}).get('k'))
