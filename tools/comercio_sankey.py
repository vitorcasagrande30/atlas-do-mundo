"""Atlas do Mundo: base do Sankey de comércio (skc.js). O que cada país vende, por grupo de produto, a cada destino; e o que compra, de cada origem.
Fonte: CEPII BACI, nomenclatura HS22 (a mesma versão dos arquivos d/tr_*.js: os totais e os valores por parceiro batem com os da ficha).
Só bens. Valores em milhões de US$. Entram os três anos mais recentes do arquivo.

Saída: d/skc_<n>.js = ATLAS_CHUNK("skc_<n>",{ISO:{"2024":[[total, [8 maiores destinos], [[16 grupos] por destino..., [16 grupos do resto]]],
                                                        [total, [8 maiores origens],  [[16 grupos] por origem...,  [16 grupos do resto]]]], "2023":..., "2022":...}});
<n> é o mesmo dos d/tr_<n>.js (posição do país na lista ISOS de r.js, de 5 em 5). O "resto" é o total menos os oito: nada some.
Os 16 grupos são os de r.js (por capítulo do Sistema Harmonizado). Países com os códigos do site (Palestina PSX, Sudão do Sul SDS, Taiwan TWN, Saara Ocidental SAH).
A BACI sai uma vez por ano (janeiro/fevereiro): se a versão publicada é a que já está em d/skc_0.js, a rotina não faz nada.
Uso: python3 tools/comercio_sankey.py   (BACI_ZIP=/caminho/arquivo.zip usa um arquivo já baixado; FORCA=1 refaz mesmo com a mesma versão)"""
import json, os, re, sys, tempfile, time, urllib.request, zipfile
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36'}
PAG = 'https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37'
SITE = {'PSE': 'PSX', 'SSD': 'SDS', 'S19': 'TWN', 'ESH': 'SAH', 'XKX': 'KOS'}          # código da BACI -> código do site
FB = [(1, 5), (6, 15), (16, 24), (25, 26), (27, 27), (28, 38), (39, 40), (41, 43), (44, 49), (50, 63), (64, 67), (68, 71), (72, 83), (84, 85), (86, 89), (90, 99)]   # os 16 grupos de r.js
NP = 8                                                                                # parceiros com nome em cada sentido
s = open(os.path.join(R, 'data.js'), encoding='utf-8').read(); i = s.index('"names":{'); NAMES = json.loads(s[i + 8:s.index('}', i) + 1])
ISOS = re.search(r"const ISOS='([A-Z0-9 ]+)'\.split", open(os.path.join(R, 'r.js'), encoding='utf-8').read()).group(1).split(' ')

def baixa(u, dest):
    """para o disco, retomando de onde parou se a ligação cair"""
    for t in range(40):
        tem = os.path.getsize(dest) if os.path.exists(dest) else 0
        h = dict(UA)
        if tem: h['Range'] = 'bytes=%d-' % tem
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=300)
            if tem and r.status != 206: tem = 0
            tot = tem + int(r.headers.get('Content-Length') or 0)
            with open(dest, 'ab' if tem else 'wb') as f:
                while True:
                    k = r.read(1 << 20)
                    if not k: break
                    f.write(k)
            if not tot or os.path.getsize(dest) >= tot: return
        except Exception as e:
            if getattr(e, 'code', 0) == 416: return
            print('  tentativa', t, type(e).__name__, flush=True)
        time.sleep(min(30, 3 * (t + 1)))
    raise RuntimeError('download incompleto: ' + u)

def arred(v):
    """milhões de US$ com precisão que acompanha o tamanho (a BACI vem em milhares)"""
    if v <= 0: return 0
    return int(round(v)) if v >= 100 else round(v, 1) if v >= 10 else round(v, 2) if v >= 1 else round(v, 3)

def main():
    zp = os.environ.get('BACI_ZIP'); ver = None
    if zp: ver = (re.search(r'_V(\d{6})', zp) or [None, 'local'])[1]
    else:
        pg = urllib.request.urlopen(urllib.request.Request(PAG, headers=UA), timeout=120).read().decode('utf-8', 'replace')
        L = sorted(set(re.findall(r'https?://[^"\']*BACI_HS22_V(\d{6})\.zip', pg)))
        if not L: raise RuntimeError('BACI: arquivo HS22 não encontrado na página do CEPII')
        ver = L[-1]
    velho = None
    try: velho = json.loads(re.search(r'"_":(\{[^}]*\})', open(os.path.join(R, 'd', 'skc_0.js'), encoding='utf-8').read()).group(1)).get('v')
    except Exception: pass
    if velho == ver and not os.environ.get('FORCA'): print('BACI', ver, 'já está no site: nada a fazer'); return
    if not zp:
        zp = os.path.join(tempfile.gettempdir(), 'BACI_HS22_V%s.zip' % ver); print('baixando BACI', ver, flush=True)
        baixa('https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS22_V%s.zip' % ver, zp)
    z = zipfile.ZipFile(zp)
    cc = {}
    for ln in z.open([n for n in z.namelist() if n.startswith('country_codes')][0]).read().decode('utf-8').split('\n')[1:]:
        f = ln.rstrip('\r').split(',')
        if len(f) >= 4: cc[f[0]] = SITE.get(f[-1].strip('"'), f[-1].strip('"'))
    anos = sorted(int(re.search(r'_Y(\d{4})_', n).group(1)) for n in z.namelist() if re.search(r'_Y\d{4}_', n))[-3:]
    fam = {}
    def famde(k):
        g = fam.get(k)
        if g is None:
            ch = int(k.zfill(6)[:2]); g = next((i for i, (a, b) in enumerate(FB) if a <= ch <= b), 15); fam[k] = g
        return g
    OUT = {}
    for y in anos:
        t0 = time.time(); E = {}
        with z.open([n for n in z.namelist() if '_Y%d_' % y in n][0]) as f:
            f.readline()
            for ln in f:
                t, i, j, k, v, q = ln.decode('ascii', 'replace').rstrip().split(',')
                try: v = float(v)
                except ValueError: continue
                a = E.get((i, j))
                if a is None: a = E[(i, j)] = [0.0] * 16
                a[famde(k)] += v
        print(y, len(E), 'pares', round(time.time() - t0), 's', flush=True)
        X = {}; M = {}                                   # X[país][parceiro] = 16 grupos vendidos; M[país][parceiro] = 16 grupos comprados
        for (i, j), a in E.items():
            ci = cc.get(i); cj = cc.get(j)
            if not ci or not cj: continue
            X.setdefault(ci, {})[cj] = a; M.setdefault(cj, {})[ci] = a
        def lado(P):
            tot = [0.0] * 16
            for a in P.values():
                for g in range(16): tot[g] += a[g]
            T = sum(tot)
            if T <= 0: return [0, [], []]
            top = sorted((p for p in P if p in NAMES), key=lambda p: -sum(P[p]))[:NP]; top = [p for p in top if sum(P[p]) > 0]
            resto = list(tot)
            for p in top:
                for g in range(16): resto[g] -= P[p][g]
            return [arred(T / 1000), top, [[arred(P[p][g] / 1000) for g in range(16)] for p in top] + [[arred(max(0.0, x) / 1000) for x in resto]]]
        for c in set(X) | set(M):
            if c not in NAMES: continue
            OUT.setdefault(c, {})[str(y)] = [lado(X.get(c, {})), lado(M.get(c, {}))]
    back = {v: k for k, v in SITE.items()}; CH = {}; fora = []
    for c, d in OUT.items():
        r = back.get(c, c)
        if r not in ISOS: fora.append(c); continue
        CH.setdefault(ISOS.index(r) // 5, {})[c] = d
    if len(OUT) < 150 or 0 not in CH: raise RuntimeError('BACI: poucos países (%d)' % len(OUT))
    CH[0] = dict({'_': {'v': ver, 'y': anos[::-1]}}, **CH[0]); tam = 0
    for n, d in sorted(CH.items()):
        p = os.path.join(R, 'd', 'skc_%d.js' % n); txt = 'ATLAS_CHUNK("skc_%d",%s);' % (n, json.dumps(d, separators=(',', ':'), ensure_ascii=False)); tam += len(txt)
        open(p, 'w', encoding='utf-8').write(txt)
    print('gravados', len(CH), 'arquivos d/skc_*.js,', tam, 'bytes,', sum(len(d) for d in CH.values()) - 1, 'países, anos', anos, '| sem lugar na lista ISOS:', sorted(fora))

if __name__ == '__main__':
    main()
