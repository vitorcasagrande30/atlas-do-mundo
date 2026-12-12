"""H5: reextrai do próprio mapa (rodando localmente) o que as páginas fixas mostram, para cada língua.
Uso: python3 tools/extrai.py <lg> [porta]   -> tools/paises_<lg>.json, tools/mapas_<lg>.json (e tools/modos.json em pt/en)
Só grava se o resultado passar na conferência (países e mapas suficientes, poucos erros); senão mantém o anterior e sai com código 1."""
import asyncio,sys,json,os
from playwright.async_api import async_playwright
LG=sys.argv[1]; PORT=sys.argv[2] if len(sys.argv)>2 else '8765'
PAGE={'pt':'mapa','en':'map','es':'mapa-es','fr':'carte','de':'karte','it':'mappa'}[LG]
T=os.path.join(os.path.dirname(os.path.abspath(__file__)))
JS={
'tur':"""(()=>{ const r=document.getElementById('region'); const q=s=>r.querySelector(s);
  const kv=el=>el? [...el.querySelectorAll('.bkr')].map(x=>[(x.querySelector('span')||{}).innerText||'', (x.querySelector('b')||{}).innerText||'', (x.querySelector('em')||{}).innerText||'', x.dataset.m||'']) : [];
  const bs=[...r.querySelectorAll('.bsc')]; const ess=bs.find(b=>b.classList.contains('kfb')&&!b.classList.contains('xvia')), nb=bs.find(b=>!b.classList.contains('kfb')&&b.querySelector('.bkr[data-m]'));
  return {name:(q('.rh')||{}).innerText? q('.rh').innerText.split('\\n')[0] : '', ess:kv(ess), nb:kv(nb), arr:(q('.big')||{}).innerText||'', arry:(q('.dtagrow')||{}).innerText||'',
    dest:[...r.querySelectorAll('.tdgo')].map(x=>x.innerText.split('\\n')), unesco:[...r.querySelectorAll('.sub2')].map(x=>x.innerText).find(t=>/UNESCO/.test(t))||''}; })()""",
'pib':"""(()=>{ const r=document.getElementById('region'); return {resumo:(r.querySelector('.resumo')||{}).innerText||'', pos:(r.querySelector('.pos')||{}).innerText||'', big:(r.querySelector('.big')||{}).innerText||''}; })()""",
'trib':"""(()=>{ const r=document.getElementById('region'); const e=r.querySelector('.estc'); return {est: e? [...e.querySelectorAll('.kpi')].map(k=>[(k.querySelector('small')||{}).innerText||'', (k.querySelector('b')||{}).innerText||'', ((k.querySelector('span')||{}).innerText||'').split('\\n')[0]]) : []}; })()""",
'rel':"""(()=>{ const r=document.getElementById('region'); const a=r.querySelector('.relb'), b=r.querySelector('.pxb'); return {rel:a? a.innerText : '', px:b? b.innerText : ''}; })()""",
}
JSM="""async (k)=>{ try{ const p=needData(k); setMode(k); if(p) await p; if(st.year>2025){ try{ setYear(2025); }catch(e){} } await new Promise(r=>setTimeout(r,400)); const m=MODE(k); if(!m) return null;
  const g=GROUPS.find(G=>G[1].includes(k)); let src=''; try{ src=typeof m.src==='function'? m.src() : m.src; }catch(e){}
  const dc=dclOf(k); let dy=''; try{ dy= typeof dc[2]==='string'? dc[2] : (typeof dc[1]==='string'? dc[1] : ''); }catch(e){}
  let rows=[]; if(m.type!=='cat'){ const y=st.year; const l=rankList(k,'c',st.scen,y); rows=l.map(x=>{ let yr=''; try{ yr=(typeof dc[1]==='function'? dc[1](x.id) : null) || dataYear(x.id,k,y) || ''; }catch(e){} let f=''; try{ f=m.fmt(x.v); }catch(e){ f=String(x.v); } return [x.k, x.name, +(+x.v).toPrecision(6), String(f).replace(/<[^>]+>/g,''), String(yr)]; }); }
  return {k, grp:g?g[0]:'', label:m.label, title:m.title, desc:m.desc, unit:m.unit||'', src:String(src||'').replace(/<[^>]+>/g,''), type:m.type, dcl:dc[0], dy:String(dy), year:st.year, rows}; }catch(e){ return {k, err:String(e).slice(0,200)}; } }"""

MODOS="""GROUPS.map(g=>[g[0], g[1].map(k=>{ const m=MODE(k); if(!m) return null; let src=''; try{ src=typeof m.src==='function'? m.src() : m.src; }catch(e){} return [k, m.label, m.title, m.desc, src]; }).filter(Boolean)])"""
async def opn(b, vw):
    pg = await b.new_page(viewport=vw)
    await pg.goto(f"http://localhost:{PORT}/{PAGE}.html?limpo=0"); await pg.wait_for_timeout(9000)
    return pg
async def main():
    ok=True
    async with async_playwright() as p:
        kw={'args':['--no-sandbox']}
        if os.environ.get('CHROME'): kw['executable_path']=os.environ['CHROME']
        b = await p.chromium.launch(**kw)
        # 1. fichas de país
        pg=await opn(b,{'width':1000,'height':720})
        isos=await pg.evaluate("Object.keys(CREG).filter(i=>DATA.names[i]).sort()")
        out={i:{} for i in isos}; err=0
        for m in ['tur','pib','trib','rel']:
            await pg.evaluate(f"setMode('{m}')"); await pg.wait_for_timeout(2500)
            for i,iso in enumerate(isos):
                try:
                    await pg.evaluate(f"CL.nextC=true; select((CREG['{iso}'].find(r=>r.id!=='crimea')||CREG['{iso}'][0]).id)"); await pg.wait_for_timeout(650 if i else 3000)
                    out[iso][m]=await pg.evaluate(JS[m])
                except Exception as e: out[iso][m]={'err':str(e)[:100]}; err+=1
            print(LG,m,'ok',flush=True)
        vazio=sum(1 for i in isos if not (out[i].get('pib') or {}).get('big'))
        print(LG,'países',len(isos),'erros',err,'sem PIB',vazio,flush=True)
        if len(isos)>=200 and err<=len(isos)*0.04 and vazio<=len(isos)*0.25:
            json.dump(out,open(os.path.join(T,f'paises_{LG}.json'),'w'),ensure_ascii=False)
        else: ok=False; print('FICHAS REPROVADAS: mantém o arquivo anterior',flush=True)
        if LG in ('pt','en'):
            try:
                md=json.load(open(os.path.join(T,'modos.json'),encoding='utf-8'))
                md[LG]=await pg.evaluate(MODOS)
                if sum(len(g[1]) for g in md[LG])>=80: json.dump(md,open(os.path.join(T,'modos.json'),'w'),ensure_ascii=False)
                else: ok=False
            except Exception as e: ok=False; print('modos',e)
        await pg.close()
        # 2. mapas
        pg=await opn(b,{'width':1300,'height':900})
        ks=await pg.evaluate("GROUPS.flatMap(g=>g[1]).filter(k=>MODE(k))")
        res=[]
        for k in ks:
            r=await pg.evaluate(JSM,k); res.append(r)
        bad=sum(1 for r in res if not r or r.get('err'))
        print(LG,'mapas',len(ks),'erros',bad,flush=True)
        if len(ks)>=90 and bad<=5:
            json.dump({'groups':await pg.evaluate("GROUPS.map(g=>[g[0],g[1].filter(k=>MODE(k))])"),'maps':res},open(os.path.join(T,f'mapas_{LG}.json'),'w'),ensure_ascii=False)
        else: ok=False; print('MAPAS REPROVADOS: mantém o arquivo anterior',flush=True)
        await b.close()
    sys.exit(0 if ok else 1)
asyncio.run(main())
