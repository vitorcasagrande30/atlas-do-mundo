"""Atlas do Mundo: valor financeiro declarado das exportações de armas (SIPRI, 'Financial value of the global arms trade', dados oficiais de governos, 1994-2022).
Uso: python3 tools/armas_valor.py planilha.xlsx  -> imprime o objeto FIN para colar em fx.js: {ISO:[tipo, milhões de US$ correntes, ano]}
tipo: x = exportações entregues; l = licenças; a = acordos, contratos ou encomendas. Regra: o dado mais recente; em empate de ano, entregas primeiro."""
import openpyxl, sys, json, pycountry
FIX={'UK':'GBR','USA':'USA','Korea, South':'KOR','The Netherlands':'NLD','Türkiye':'TUR','Czechia':'CZE','Russia':'RUS','Iran':'IRN','Taiwan':'TWN','Bosnia and Herzegovina':'BIH','North Macedonia':'MKD'}
def iso(n):
    n=n.strip()
    if n in FIX: return FIX[n]
    try: return pycountry.countries.lookup(n).alpha_3
    except LookupError: return None
def num(c):
    try: return float(c)
    except (TypeError, ValueError): return None
ws=openpyxl.load_workbook(sys.argv[1],data_only=True)['Current US']; rows=list(ws.iter_rows(values_only=True)); H=rows[8]; yi=[i for i,c in enumerate(H) if isinstance(c,int)]; ei=H.index('Explanation of data')
cur=None; C={}
for r in rows[9:]:
    n=str(r[0]).strip() if r[0] else ''
    ind = n=='Industry'
    if n and not ind: cur=n
    ex=str(r[ei] or '').strip()
    if not ex or ind or not cur: continue
    e=ex.lower(); kind='x' if e.startswith('arms exports') else 'l' if 'licen' in e else 'a' if ('agreement' in e or 'order' in e or 'contract' in e) else None
    if not kind or 'constant' in e or 'revenue' in e: continue
    if cur=='USA' and kind=='x': continue   # as linhas de entregas dos EUA são parciais (só um canal de venda); usa-se o total de acordos
    v=[(H[i],num(r[i])) for i in yi if num(r[i]) is not None]
    if not v: continue
    y,val=v[-1]; k=iso(cur)
    if not k: print('sem ISO',cur,file=sys.stderr); continue
    best=C.get(k)
    if not best or (y,'lax'.index(kind),val) > (best[2],'lax'.index(best[0]),best[1]): C[k]=[kind,round(val),y]
print(json.dumps(dict(sorted(C.items())),separators=(',',':')))
