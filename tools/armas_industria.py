"""Atlas do Mundo: indústria de armas. Receita com armas das empresas do SIPRI Top 100, somada por país da sede.
Entrada: SIPRI-Top-100-2002-AAAA.xlsx (sipri.org/databases/armsindustry). Saída: d/armind.js
ATLAS_CHUNK("armind",{y0,yN,c:{ISO:[US$ milhões correntes por ano | null]},n:{ISO:[nº de empresas por ano]},e:{ISO:[[empresa,receita]...] no último ano},te:[[empresa,receita]] transeuropeias,w:[total do Top 100 por ano]})
Empresas chinesas só entram a partir de 2015. Uso: python3 tools/armas_industria.py planilha.xlsx d/armind.js"""
import openpyxl, sys, json, re, pycountry
FIX={'United States':'USA','United Kingdom':'GBR','Russia':'RUS','South Korea':'KOR','Türkiye':'TUR','Turkey':'TUR','Taiwan':'TWN','Czechia':'CZE','UAE':'ARE','United Arab Emirates':'ARE','USA':'USA','UK':'GBR','Korea, South':'KOR','S. Korea':'KOR'}
def iso(n):
    n=re.sub(r'\s+',' ',str(n)).strip()
    if n in FIX: return FIX[n]
    try: return pycountry.countries.lookup(n).alpha_3
    except LookupError: return None
wb=openpyxl.load_workbook(sys.argv[1],data_only=True); years=sorted(int(s) for s in wb.sheetnames if s.isdigit()); y0,yN=years[0],years[-1]
C={}; N={}; W=[]; E={}; TE=[]; miss={}
for y in years:
    ws=wb[str(y)]; rows=list(ws.iter_rows(values_only=True)); hi=next(i for i,r in enumerate(rows) if r[0] and str(r[0]).startswith('Rank'))
    H=[str(c or '') for c in rows[hi]]; ci=next(i for i,h in enumerate(H) if h.startswith('Company')); ki=next(i for i,h in enumerate(H) if h.startswith('Country')); ai=ki+1   # a receita com armas do ano vem sempre logo depois do país (em 2011 o cabeçalho dessa coluna está errado na planilha)
    tot=0; k=0
    for r in rows[hi+1:]:
        try: rk=int(str(r[0]).strip())
        except (TypeError,ValueError): continue      # subsidiárias e notas não têm posição: ficam de fora para não contar duas vezes
        try: v=float(r[ai])
        except (TypeError,ValueError): continue
        tot+=v; k+=1; name=re.sub(r'\s+',' ',str(r[ci])).strip(); c=iso(r[ki])
        if not c:
            miss[str(r[ki])]=miss.get(str(r[ki]),0)+1
            if y==yN: TE.append([name,round(v)])
            continue
        C.setdefault(c,{})[y]=C.get(c,{}).get(y,0)+v; N.setdefault(c,{})[y]=N.get(c,{}).get(y,0)+1
        if y==yN: E.setdefault(c,[]).append([name,round(v)])
    W.append(round(tot)); print(y,'empresas',k,'total',round(tot),file=sys.stderr)
out={'y0':y0,'yN':yN,'c':{c:[round(d[y]) if y in d else None for y in years] for c,d in sorted(C.items())},'n':{c:[d.get(y,0) for y in years] for c,d in sorted(N.items())},'e':{c:sorted(v,key=lambda x:-x[1]) for c,v in sorted(E.items())},'te':sorted(TE,key=lambda x:-x[1]),'w':W}
open(sys.argv[2],'w').write('ATLAS_CHUNK("armind",'+json.dumps(out,separators=(',',':'),ensure_ascii=False)+');\n')
print('sem país:',miss,file=sys.stderr); print('países',len(out['c']),{c:out['c'][c][-1] for c in out['c'] if out['c'][c][-1]},file=sys.stderr)
