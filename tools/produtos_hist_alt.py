"""F2, contorno: série dos produtos (e etapas) que não passam na regra dos 10% em HS92.
Mesma regra do tools/produtos_hist.py, mas tentando as versões mais novas da BACI (HS07, HS12, HS17), da mais antiga para a mais nova:
a primeira em que o total mundial do ano da foto fica a até 10% do total em HS22 dá a série, que começa no primeiro ano dessa versão.
Grava dentro do d/pxh_<produto>.js já existente: no próprio produto (se ele não tem série) ou na etapa, com 'a' (primeiro ano) e 'hv' (versão).
Rodar depois do produtos_hist.py. BACI_ZIP_HS07=..., BACI_ZIP_HS12=..., BACI_ZIP_HS17=... usam arquivos já baixados."""
import json, os, sys, tempfile
sys.path.insert(0, os.path.dirname(__file__))
import produtos_hist as PH
R = PH.R
# códigos nas versões 2007, 2012 e 2017 (iguais nas três)
ALT = {
    'maqchips': {'': ['8486']},
    'celulares': {'': ['851712']},
    'computadores': {'': ['8471']},
    'solar': {'': ['854140']},
    'tabaco': {'*': None, 'outros': ['2403', '240290']},
    'ouro': {'semi': ['710811', '710813']},
}
SUB = {'tabaco': {'folha': ['2401'], 'charutos': ['240210'], 'cigarros': ['240220'], 'outros': ['2403', '240290']}}
VERS = [('HS07', 2007), ('HS12', 2012), ('HS17', 2017)]
URL = 'https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_%s_V%s.zip'

def main():
    F = PH.foto(); yf = F['y']; ver = os.environ.get('BACI_V', '202601')
    feito, ruins = {}, []
    falta = {(k, s) for k, d in ALT.items() for s in d}
    for hv, y0 in VERS:
        if not falta: break
        zp = os.environ.get('BACI_ZIP_' + hv) or PH.baixa(URL % (hv, ver), os.path.join(tempfile.gettempdir(), 'baci_%s_%s.zip' % (hv, ver)), 5e8)
        os.environ['BACI_ZIP'] = zp
        P = {}
        for k, s in falta:
            if s == '*': P.setdefault(k, {'s': {}})['s'].update(SUB[k])
            elif s == '': P[k] = {'hs92': ALT[k]['']}
            else: P.setdefault(k, {'s': {}})['s'][s] = ALT[k][s]
        C, _, anos = PH.comercio(P, F)
        y1 = yf - 1
        for k, s in sorted(falta):
            fp = F['p'][k]
            if s == '*':
                tot = {'x': {}, 'm': {}, 'w': {}}
                for e in SUB[k]:
                    c = C.get((k, e))
                    if not c: continue
                    for y, v in c['w'].items(): tot['w'][y] = tot['w'].get(y, 0) + v
                    for side in ('x', 'm'):
                        for i, dd in c[side].items():
                            for y, v in dd.items(): tot[side].setdefault(i, {})[y] = tot[side].get(i, {}).get(y, 0) + v
                c, ref = tot, fp['w']
            else:
                c, ref = C.get((k, s)), (fp['w'] if s == '' else fp['s'][s].get('w'))
            if not c or not c['w'].get(yf) or not ref: continue
            r = c['w'][yf] / ref
            print('  %s %s.%s r=%.3f' % (hv, k, s or '-', r), flush=True)
            if abs(r - 1) > PH.TOL: continue
            b = {'a': y0, 'hv': hv, 'r': round(r, 3), 'w': [round(c['w'].get(y, 0)) for y in range(y0, y1 + 1)]}
            for side in ('x', 'm'):
                b[side] = {i: q for i, dd in c[side].items() if (q := PH.serie(dd, y0, y1))}
            feito[(k, s)] = b
        falta -= set(feito)
    for (k, s), b in feito.items():
        p = os.path.join(R, 'd', 'pxh_%s.js' % k); t = open(p, encoding='utf-8').read()
        o = json.loads(t[t.index(',') + 1:t.rindex(')')])
        o.setdefault('y1', yf - 1); o.setdefault('y0', b['a'])
        if s in ('', '*'):
            for q in ('x', 'm', 'w'): o[q] = b[q]
            o['a'], o['hv'], o['r'] = b['a'], b['hv'], b['r']
        else:
            o.setdefault('s', {})[s] = {q: b[q] for q in ('a', 'hv', 'w', 'x', 'm')}
        open(p, 'w', encoding='utf-8').write('ATLAS_CHUNK("pxh_%s",%s);' % (k, json.dumps(o, ensure_ascii=False, separators=(',', ':'))))
        print('  gravado', k, s or '-', b['hv'], flush=True)
    print('continuam sem série:', sorted(falta))

if __name__ == '__main__':
    main()
