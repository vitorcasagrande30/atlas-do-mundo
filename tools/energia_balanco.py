"""Atlas do Mundo: balanço energético por país, para o diagrama "de onde vem e para onde vai a energia" da ficha (ske.js).

Fonte: ONU, Divisão de Estatística (UNSD), Energy Balances, pela API SDMX do UNdata (fluxo DF_UNData_EnergyBalance), em terajoules,
1990 até o último ano publicado. A eletricidade primária do balanço (hidrelétrica + eólica + solar fotovoltaica + marés) é separada
com a Energy Statistics Database da mesma UNSD (fluxo DF_UNDATA_ENERGY, em GWh × 3,6): eólica, solar fotovoltaica e marés vêm de lá,
e a hidrelétrica é o que sobra (a conta fecha em todos os países; a hidrelétrica da base de estatísticas inclui bombeamento, a do balanço não).

Saídas:
  d/enb.js   = ATLAS_CHUNK("enb",{y0,yN,e,g:{ISO:n}})        índice: anos, corte de estimativa (%) e em que pedaço está cada país
  d/enb_N.js = ATLAS_CHUNK("enb_N",{ISO:{u,a:[...]}})        u = quantos terajoules vale cada unidade; a = um item por ano desde y0:
                                                             0 (sem balanço aproveitável) ou a lista de 50 números de CAMPOS, abaixo.
Decisões:
  - Produtos somados: petróleo = petróleo bruto + derivados; carvão = carvão e turfa + derivados de carvão (coque, gás de alto-forno).
  - "Oferta" de cada fonte = oferta interna (Total energy supply): produção + importação − exportação − bunkers internacionais ± estoques.
  - Vai para usinas = entrada em usinas de eletricidade, de calor e de cogeração (linha "Electricity, Heat and CHP plants").
  - Perdas e setor de energia de cada combustível = consumo próprio do setor de energia + perdas de distribuição + perda líquida na
    transformação que fica dentro do mesmo grupo: refinarias (petróleo), coquerias, briquetagem e altos-fornos (carvão), carvoarias e
    outras transformações (biomassa). Da eletricidade e do calor = o que entra nas usinas menos o que sai, mais consumo próprio e
    perdas na rede. Tudo lido do balanço; nada é rateado.
  - Conversão de um grupo em outro (gás ou carvão que vira combustível líquido, gás usado em refinaria) não é desenhada: nesses
    países (Catar, África do Sul, Estônia…) o nó do combustível de origem recebe mais do que entrega, e o de destino entrega mais do que recebe.
  - Setores de uso final: indústria; transportes; residências; comércio e serviços públicos; agricultura + "outros não especificados";
    uso não energético (matéria-prima). Bunkers internacionais (navios e aviões em rota internacional) ficam fora, como no balanço.
  - A ONU marca parte das células como estimativa dela (ESTIMATE=Y), quando o país não informa. Cada país-ano guarda a parcela estimada
    (em energia, sobre as células usadas) e o site escreve a parcela. Desde 29/12/2026 não há corte (MAX_EST = 1): todo país-ano entra.
  - Diferenças estatísticas e transferências entre produtos não entram: o que entra e o que sai de cada nó pode não fechar exatamente.
Precisa de: pip install pycountry.   Se a fonte falhar, nada é gravado e os arquivos antigos ficam."""
import csv, gzip, io, json, os, sys, time, urllib.request
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAV = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36'
MAP = {'XKX': 'KOS', 'PSE': 'PSX', 'SSD': 'SDS', 'ESH': 'SAH'}
# áreas estatísticas da UNSD que não são o código M49 do país: França (com Mônaco), Itália (com San Marino), Noruega (com Svalbard), Suíça (com Liechtenstein), Kosovo
AREA = {'251': 'FRA', '382': 'ITA', '579': 'NOR', '757': 'CHE', '412': 'KOS'}
s = open(os.path.join(R, 'data.js'), encoding='utf-8').read(); i = s.index('"names":{'); NAMES = json.loads(s[i + 8:s.index('}', i) + 1])
Y0 = 1990
MAX_EST = 1.0           # sem corte (decisão do Vítor, 29/12/2026): oficial onde o país informa, estimativa da ONU onde não informa; o site escreve a parcela
POR_PEDACO = 16         # países por arquivo d/enb_N.js
BASE = 'https://data.un.org/ws/rest/data/UNSD,'
COMB = (('B02_PO', 'B03_OP'), ('B04_NG',), ('B00_CL', 'B01_CP'), ('B05_BW',))      # petróleo, gás, carvão, biomassa e resíduos
SETOR = (('B26_121',), ('B40_122',), ('B50_1231',), ('B49_1235',), ('B48_1232', 'B51_1234'))   # indústria, transportes, residências, comércio e serviços, agricultura e outros
NEN = 'B52_11'
# transformação que fica dentro do grupo (a perda líquida conta como perda do grupo): refinarias; coquerias, briquetagem e altos-fornos; carvoarias e outras
TRANSF = {'B02_PO': ('B20_086',), 'B04_NG': (), 'B00_CL': ('B14_081', 'B15_083', 'B18_084'), 'B05_BW': ('B21_089',)}
CAMPOS = ['est'] + [p + '_' + f for p in ('pet', 'gas', 'car', 'bio') for f in ('oferta', 'usinas', 'perdas', 'ind', 'tra', 'res', 'com', 'agr', 'nen')] + \
         ['nuclear', 'hidro', 'eolsol', 'el_imp', 'el_exp', 'calor', 'el_perdas', 'el_ind', 'el_tra', 'el_res', 'el_com', 'el_agr', 'calor_uso']
# el_* = eletricidade + calor distribuído, somados; calor_uso = quanto desse uso final é calor (para o rótulo do nó)

def sdmx(caminho, tries=6):
    """linhas (dict) de uma consulta SDMX em CSV"""
    u = BASE + caminho + '/?startPeriod=%d' % Y0
    for t in range(tries):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': NAV, 'Accept': 'application/vnd.sdmx.data+csv;version=1.0.0', 'Accept-Encoding': 'gzip'}), timeout=600)
            b = r.read()
            if r.headers.get('Content-Encoding') == 'gzip': b = gzip.decompress(b)
            rows = list(csv.DictReader(io.StringIO(b.decode('utf-8'))))
            if len(rows) < 500: raise IOError('resposta curta (%d linhas)' % len(rows))
            return rows
        except Exception as e:
            print('  tentativa', t, type(e).__name__, e, flush=True); time.sleep(15 * (t + 1))
    raise RuntimeError('sem resposta: ' + u)

def iso(area):
    import pycountry
    c = AREA.get(area)
    if not c:
        p = pycountry.countries.get(numeric=area); c = p and p.alpha_3
    c = MAP.get(c, c)
    return c if c in NAMES else None

def main():
    coms = 'B00_CL+B01_CP+B02_PO+B03_OP+B04_NG+B05_BW+B06_NU+B07_EL+B08_HT+B09_TE'
    T = {}          # T[iso][ano][(produto, transação)] = (valor, estimado)
    for grupo in ('B01_01+B02_03+B03_04+B07_GA', 'B11_088+B22_09+B23_101', 'B14_081+B15_083+B18_084+B20_086+B21_089', 'B26_121+B40_122+B50_1231', 'B49_1235+B48_1232+B51_1234+B52_11'):
        rows = sdmx('DF_UNData_EnergyBalance,1.0/.%s.%s.' % (coms, grupo)); print('balanço', grupo, len(rows), flush=True)
        for x in rows:
            if x['UNIT'] != 'HSO' or x.get('UNIT_MULT', '0') != '0': raise RuntimeError('unidade inesperada: %s %s' % (x['UNIT'], x.get('UNIT_MULT')))
            c = iso(x['REF_AREA'])
            if c: T.setdefault(c, {}).setdefault(int(x['TIME_PERIOD']), {})[(x['COMMODITY'], x['TRANSACTION'])] = (float(x['OBS_VALUE']), x['ESTIMATE'] == 'Y')
    E = {}          # E[iso][ano] = eólica + solar fotovoltaica + marés, em TJ
    for caminho in ('DF_UNDATA_ENERGY,1.2/A..7000W+7000O.01', 'DF_UNDATA_ENERGY,1.2/A..7000.015SP+016SP'):
        rows = sdmx(caminho); print('eletricidade', caminho[-18:], len(rows), flush=True)
        for x in rows:
            if x['UNIT_MEASURE'] != 'GWHR' or x.get('UNIT_MULT', '0') != '0': raise RuntimeError('unidade inesperada: ' + x['UNIT_MEASURE'])
            c = iso(x['REF_AREA'])
            if c: d = E.setdefault(c, {}); y = int(x['TIME_PERIOD']); d[y] = d.get(y, 0) + float(x['OBS_VALUE']) * 3.6
    if len(T) < 150: raise RuntimeError('balanço: poucos países (%d)' % len(T))
    yN = max(y for c in T for y in T[c])
    out = {}; fora_est = 0; dentro = 0
    for c in sorted(T):
        anos = []
        for y in range(Y0, yN + 1):
            d = T[c].get(y)
            if not d: anos.append(0); continue
            tot = [0.0, 0.0]            # soma em módulo das células usadas; parte estimada
            def g(com, tr):
                v = d.get((com, tr))
                if not v: return 0.0
                tot[0] += abs(v[0]); tot[1] += abs(v[0]) if v[1] else 0
                return v[0]
            def q(com, tr):             # igual, sem entrar na conta da parcela estimada
                v = d.get((com, tr)); return v[0] if v else 0.0
            L = []
            for grp in COMB:
                oferta = max(0.0, sum(g(k, 'B07_GA') for k in grp)); usinas = max(0.0, -sum(g(k, 'B11_088') for k in grp))
                perdas = max(0.0, -sum(q(k, 'B22_09') + q(k, 'B23_101') for k in grp)) + max(0.0, -sum(q(k, t) for k in grp for t in TRANSF[grp[0]]))
                L += [oferta, usinas, perdas] + [max(0.0, sum(g(k, t) for k in grp for t in ts)) for ts in SETOR] + [max(0.0, sum(g(k, NEN) for k in grp))]
            nuclear = max(0.0, g('B06_NU', 'B07_GA'))
            prim = max(0.0, g('B07_EL', 'B01_01')); eolsol = min(prim, max(0.0, E.get(c, {}).get(y, 0.0)))
            imp = max(0.0, g('B07_EL', 'B02_03')); exp_ = max(0.0, -g('B07_EL', 'B03_04'))
            calor = max(0.0, g('B08_HT', 'B07_GA'))
            el_perdas = max(0.0, -q('B09_TE', 'B11_088') - sum(q(k, 'B22_09') + q(k, 'B23_101') for k in ('B07_EL', 'B08_HT')))
            el_fin = [max(0.0, sum(g(k, t) for k in ('B07_EL', 'B08_HT') for t in ts)) for ts in SETOR]
            L += [nuclear, prim - eolsol, eolsol, imp, exp_, calor, el_perdas] + el_fin + [max(0.0, sum(q('B08_HT', t) for ts in SETOR for t in ts))]
            oferta_total = sum(L[i] for i in (0, 9, 18, 27)) + nuclear + prim + imp + calor
            if oferta_total <= 0 or tot[0] <= 0: anos.append(0); continue
            est = tot[1] / tot[0]
            if est > MAX_EST: anos.append(0); fora_est += 1; continue
            anos.append([est] + L); dentro += 1
        if not any(anos): continue
        mx = max(v for a in anos if a for v in a[1:]); u = 1
        while mx / u >= 100000: u *= 10
        out[c] = {'u': u, 'a': [0 if not a else [int(round(a[0] * 100))] + [int(round(v / u)) for v in a[1:]] for a in anos]}
    print('países:', len(out), '| país-anos dentro:', dentro, '| fora por estimativa acima de %d%%:' % (MAX_EST * 100), fora_est, '| último ano:', yN, flush=True)
    if len(out) < 120: raise RuntimeError('poucos países com balanço aproveitável (%d)' % len(out))
    assert len(CAMPOS) == 50 and all(len(a) == 50 for v in out.values() for a in v['a'] if a)
    isos = sorted(out); g_ix = {c: i // POR_PEDACO for i, c in enumerate(isos)}; n = max(g_ix.values()) + 1
    D = os.path.join(R, 'd')
    for f in os.listdir(D):            # pedaços antigos que deixaram de existir
        if f.startswith('enb_') and f.endswith('.js') and int(f[4:-3]) >= n: os.remove(os.path.join(D, f))
    def save(name, obj):
        txt = 'ATLAS_CHUNK("%s",' % name + json.dumps(obj, separators=(',', ':')) + ');'
        open(os.path.join(D, name + '.js'), 'w', encoding='utf-8').write(txt); return len(txt)
    tam = [save('enb_%d' % k, {c: out[c] for c in isos if g_ix[c] == k}) for k in range(n)]
    save('enb', {'y0': Y0, 'yN': yN, 'e': int(MAX_EST * 100), 'g': g_ix})
    print('ok: enb.js +', n, 'pedaços;', sum(tam), 'bytes no total; maior', max(tam), flush=True)

if __name__ == '__main__':
    main()
