/* Atlas do Mundo: revisão de produto, fase 2. A ficha responde ao mapa. Corre por último.
   Ordem da ficha: 1) resposta (nome do mapa, número, posição, gráfico); 2) bloco do tema; 3) "No mesmo tema",
   com os outros mapas da aba e o valor do lugar; 4) ficha do país recolhida (foto, capital, números básicos, panorama).
   Nada é movido no DOM: a ordem vem de CSS (flex + order), para não quebrar os módulos que escrevem na ficha. */
(function(){
  if(typeof MODES==='undefined' || typeof panel!=='function' || window.ATLAS_PF) return; window.ATLAS_PF=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const D={
   same:['No mesmo tema','On the same theme','En el mismo tema','Sur le même thème','Zum selben Thema','Sullo stesso tema'],
   prof:['Ficha do país','Country profile','Ficha del país','Fiche du pays','Länderprofil','Scheda del paese'],
   prof2:['Ficha geral','Overview','Ficha general','Fiche générale','Überblick','Scheda generale'],
   hint:['capital, moeda, números básicos, foto','capital, currency, key figures, photo','capital, moneda, cifras básicas, foto','capitale, monnaie, chiffres clés, photo','Hauptstadt, Währung, Eckdaten, Foto','capitale, valuta, dati di base, foto'],
   src:['Fonte','Source','Fuente','Source','Quelle','Fonte'],
   typ:['típico do mês','typical for the month','típico del mes','typique du mois','typisch für den Monat','tipico del mese'],
   cap:['na capital','in the capital','en la capital','dans la capitale','in der Hauptstadt','nella capitale'],
   more:['mais','more','más','de plus','mehr','altri'],
   all:['Mostrar tudo','Show all','Mostrar todo','Tout afficher','Alles zeigen','Mostra tutto']
  }, T=k=>D[k][LI];
  const TITLE=new Set(['religp','vacina','armas','refug','ev','marcas','fluxo','barr']);   // mapas cujo título diz de que é o número
  const LIGHT=new Set(['hist','passado','passado2','tax','rico','trx','aguaq','refug','armas','migd','remes','estud','oda','sx_saude','sx_trabalho','ev','marcas','cor']);   // dados leves: podem ser buscados só para preencher a lista
  const EXPM=new Set(['pib','pibtot','cresc','infl','juros','divida']);
  const SKIP=new Set(['dutos','paises','rel','pxexp','pximp','pxprod','rios','aqb','represas','visto','eg']);
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let open=false, all=false, tried={}, busy=false; const exp={};

  const css=document.createElement('style'); css.textContent=`
#region.pf{display:flex;flex-direction:column}
#region.pf>*{flex-shrink:0;order:30;min-width:0}
#region.pf>.wh{order:0}#region.pf>.rh{order:1}
#region.pf>[data-pf=lab]{order:2;font-size:11.5px !important;letter-spacing:.09em;text-transform:uppercase;margin:6px 0 0 !important}
#region.pf>.big{order:3}#region.pf>.absl,#region.pf>.wsh{order:4}#region.pf>.delta{order:5;align-self:flex-start}#region.pf>.pos{order:6}#region.pf>.dtagrow{order:7}
#region.pf>svg{order:8}#region.pf>.sleg{order:9}#region.pf>.sclip{order:10}#region.pf>.pmn,#region.pf>[data-pf=hint]{order:11}#region.pf>#evbtn{order:12;margin:2px 0 8px}
#region.pf>.pfs{order:60}#region.pf>.natnote:not(.pmn):not([data-pf=hint]){order:62}#region.pf>.pft{order:70}#region.pf>[data-pf=gen]{order:71}#region.pf>.pfsrc{order:90}
#region.pf:not(.pfo)>[data-pf=gen]{display:none !important}
.pfs{margin:12px 0 2px}.pfs h5{margin:0 0 3px;font-family:Cinzel,serif;font-weight:600;font-size:12px;letter-spacing:.13em;text-transform:uppercase;color:var(--gold2)}
.pfr{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:minmax(0,1fr) auto 10px;gap:10px;align-items:center;width:100%;padding:7px 2px;border-top:1px solid rgba(255,255,255,.07);font-size:13px}
.pfr:hover,.pfr:focus-visible{background:rgba(227,183,90,.08)}
.pfr>span{color:var(--ink2);line-height:1.25}.pfr>span small{display:block;color:var(--mute);font-size:11px;margin-top:1px}
.pfr>b{font-variant-numeric:tabular-nums;text-align:right;max-width:150px;line-height:1.2}.pfr>b small{display:block;font-weight:400;color:var(--mute);font-size:10.5px}
.pfr>i{font-style:normal;color:var(--gold2)}
.pfm{all:unset;cursor:pointer;display:block;padding:6px 2px 0;font-size:12px;color:var(--gold2);border-top:1px solid rgba(255,255,255,.07);width:100%}
.pft{all:unset;box-sizing:border-box;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;margin:12px 0 4px;padding:9px 12px;border:1px solid var(--line2,rgba(255,255,255,.12));border-radius:10px;font-size:13px;color:var(--ink)}
.pft:hover,.pft:focus-visible{border-color:rgba(227,183,90,.5)}.pft small{color:var(--mute);font-size:12px}.pft b{color:var(--gold2);font-weight:400;font-size:16px;line-height:1}
.pfc{max-height:300px;overflow:hidden;-webkit-mask-image:linear-gradient(#000 78%,transparent);mask-image:linear-gradient(#000 78%,transparent)}
.pfx{all:unset;cursor:pointer;display:block;text-align:center;width:100%;font-size:12px;color:var(--gold2);padding:2px 0 8px;margin-top:-6px}
.pfsrc{font-size:10.5px;color:var(--mute);margin:8px 0 0;line-height:1.35}`;
  document.head.appendChild(css);

  const clamp=(k,y)=>{ const tl=TLR[k]; return tl && !FIXED.has(k)? Math.max(tl[0],Math.min(tl[1],y)) : y; };
  function rows(){ const g=GROUPS.find(g=>g[1].includes(st.mode)); if(!g) return null; const r=R[st.sel], iso=r.iso;
    const natl= !!(st.selC && st.lvl==='c' && typeof clMulti==='function' && clMulti(iso)), clim=g[1].includes('clt') && window.ATLAS_CLCAP;
    const out=[], want=new Set();
    for(const k of g[1]){ if(k===st.mode || SKIP.has(k)) continue; const m=MODE(k); if(!m) continue; let v=null, y=st.year, note='';
      if(clim){ const c=ATLAS_CLCAP(iso,k); if(!c) continue; v=c.v; note= c.typ? T('typ') : ''; }
      else { const get=yy=>{ try{ let x= natl? clNatv(iso,k,st.scen,yy) : val(st.sel,k,st.scen,yy); if(natl && x==null) x=val(st.sel,k,st.scen,yy); if(x==null && typeof HSER!=='undefined' && HSER[k]) x=HSER[k](st.sel,yy); return x==null || (typeof x==='number' && !isFinite(x))? null : x; }catch(e){ return null; } };
        y=clamp(k,st.year); v=get(y); if(v==null && TLR[k] && !FIXED.has(k) && y!==TLR[k][2]){ y=TLR[k][2]; v=get(y); }
        if(v==null){ const miss=[].concat(NEED[k]||[]).filter(c=>!CHUNK_OK[c]); if(miss.length && miss.every(c=>LIGHT.has(c))) miss.forEach(c=>want.add(c)); continue; }
        if(TLR[k] && !FIXED.has(k) && y!==st.year) note=String(y); }
      let t; try{ t= m.type==='cat'? ((CATS[k]||{})[v]||[])[0] : m.fmt(v); }catch(e){ t=null; } if(t==null || t==='') continue;
      let lab= TITLE.has(k)? m.title : m.label, u= typeof m.unit==='string'? m.unit : ''; if(k==='etnia' || k==='cor'){ out.push([k,lab,m.title,String(t),note]); continue; }
      if(m.type==='cat' || TITLE.has(k) || u.length<=6 || String(t).toLowerCase().includes(u.replace(/^%\s*/,'').toLowerCase())) u='';
      out.push([k,lab,u,String(t),note]); }
    return {g:g[0], out, want:[...want], clim}; }

  function arrange(){ const el=document.getElementById('region'); if(!el) return;
    const r=st.sel&&R[st.sel], on= !!(r && !st.tp && !st.city && !st.esel && st.mode!=='paises' && el.querySelector(':scope > .rh') && el.querySelector(':scope > .big'));
    el.classList.toggle('pf',on); el.classList.toggle('pfo',on && open);
    if(!on){ el.querySelectorAll(':scope > .pfs, :scope > .pft, :scope > .pfsrc, :scope > .pfx').forEach(n=>n.remove()); return; }
    let essen=null, basics=null; const grp=(GROUPS.find(g=>g[1].includes(st.mode))||[0,[]])[1], clim=grp.includes('clt'), econ=grp.includes('pib') || grp.includes('divida');
    // panorama económico solto (tamanho da economia, ligação com o mundo, listas de 2023): vai para a ficha do país
    const pano=new Set(), eg=el.querySelector(':scope > #egOpen2'); if(eg){ pano.add(eg); for(let p=eg.previousElementSibling; p && /^(risk|sub2|hb)$/.test(p.className); p=p.previousElementSibling) pano.add(p); const nx=eg.nextElementSibling; if(nx && nx.className==='sub2') pano.add(nx); }
    for(const c of el.children){ const cl=c.classList; let role='';
      if(c.tagName==='FIGURE' || pano.has(c) || cl.contains('govl') || (cl.contains('expb') && !EXPM.has(st.mode)) || (cl.contains('resumo') && !grp.includes('popt'))) role='gen';
      else if(cl.contains('bsc') && cl.contains('kfb') && cl.length===2 && !essen){ essen=c; role='gen'; }
      else if(cl.contains('bsc') && cl.length===1 && essen && !basics){ basics=c; role='gen'; }
      else if(cl.contains('badges') || cl.contains('warn') || cl.contains('maisp') || c.id==='panDet' || (cl.contains('stbtn') && c.id!=='evbtn')) role='gen';
      else if(c.tagName==='DIV' && !c.className && /--mute/.test(c.getAttribute('style')||'') && c.previousElementSibling && !el.querySelector(':scope > [data-pf=lab]')) role='lab';
      else if(clim && cl.contains('natnote') && !cl.contains('pmn')) role='hint';
      if(role && c.dataset.pf!==role) c.dataset.pf=role; }
    el.querySelectorAll(':scope > div[class]:not(.fxc):not(.xcap):not(.relb):not(.pfs):not(.rh):not(.wh)').forEach(c=>{ const id=st.mode+'|'+c.className.replace(/\s*pfc/,''); if(c.dataset.pfc || exp[id] || c.dataset.pf==='gen' || c.offsetHeight<=460) return;
      c.dataset.pfc=1; c.classList.add('pfc'); const b=document.createElement('button'); b.className='pfx'; b.textContent=T('all')+' ＋'; b.onclick=()=>{ exp[id]=1; c.classList.remove('pfc'); b.remove(); }; c.insertAdjacentElement('afterend',b); });
    const R0=rows(), key=st.sel+'|'+st.mode+'|'+st.year+'|'+st.scen+'|'+(st.clm||'')+'|'+all+'|'+(R0? R0.out.map(x=>x[3]).join('~') : '');
    let s=el.querySelector(':scope > .pfs');
    if(R0 && R0.out.length){ if(!s || s.dataset.key!==key){ if(s) s.remove(); s=document.createElement('div'); s.className='pfs'; s.dataset.key=key;
        const lim= all || R0.out.length<=6? R0.out.length : 5, cap= R0.clim && typeof DATA!=='undefined'? ' · '+T('cap') : '';
        s.innerHTML=`<h5>${T('same')} · ${esc(R0.g)}${cap}</h5>`+R0.out.slice(0,lim).map(x=>`<button class="pfr" data-k="${x[0]}"><span>${esc(x[1])}${x[2]? `<small>${esc(x[2])}</small>` : ''}</span><b>${esc(x[3])}${x[4]? `<small>${esc(x[4])}</small>` : ''}</b><i>›</i></button>`).join('')
          +(lim<R0.out.length? `<button class="pfm">＋ ${R0.out.length-lim} ${T('more')}</button>` : '');
        el.appendChild(s);
        s.querySelectorAll('.pfr').forEach(b=>b.onclick=()=>{ try{ setMode(b.dataset.k); el.scrollTop=0; }catch(e){} });
        const mb=s.querySelector('.pfm'); if(mb) mb.onclick=()=>{ all=true; arrange(); }; } }
    else if(s) s.remove();
    if(R0 && R0.want.length){ const wk=R0.want.sort().join(','); if(!tried[wk]){ tried[wk]=1; setTimeout(()=>{ try{ const p=loadChunks(R0.want); if(p) p.then(()=>{ try{ panel(); }catch(e){} }).catch(()=>{}); }catch(e){} }, 500); } }
    const h2=el.querySelector('.rh h2'), isC= !r.sub || (st.selC && st.lvl==='c') || !!(h2 && DATA.names[r.iso] && h2.textContent.trim().toLowerCase()===String(DATA.names[r.iso]).toLowerCase());
    let t=el.querySelector(':scope > .pft');
    if(!t){ t=document.createElement('button'); t.className='pft'; t.setAttribute('aria-expanded',open); t.innerHTML=`<span>${T(isC? 'prof' : 'prof2')} <small>· ${T('hint')}</small></span><b>${open?'－':'＋'}</b>`;
      t.onclick=()=>{ open=!open; el.classList.toggle('pfo',open); t.setAttribute('aria-expanded',open); t.querySelector('b').textContent=open?'－':'＋'; if(open) setTimeout(()=>{ try{ t.scrollIntoView({block:'start',behavior:'smooth'}); }catch(e){} },30); };
      el.appendChild(t); }
    let f=el.querySelector(':scope > .pfsrc'); const m=MODE(st.mode), src=m && typeof m.src==='string'? m.src.split(/\.\s/)[0].replace(/\.$/,'') : '';
    if(src){ const tx=`${T('src')}: ${src.length>150? src.slice(0,148)+'…' : src}.`; if(!f){ f=document.createElement('div'); f.className='pfsrc'; el.appendChild(f); } if(f.textContent!==tx) f.textContent=tx; } else if(f) f.remove(); }

  const run=()=>{ if(busy) return; busy=true; try{ arrange(); }catch(e){ console.warn('pf',e); } busy=false; };
  const p0=panel; panel=function(){ const r=p0.apply(this,arguments); run(); return r; };
  const el=document.getElementById('region'); if(el){ let q=0; new MutationObserver(()=>{ if(busy || q) return; q=1; Promise.resolve().then(()=>{ q=0; run(); }); }).observe(el,{childList:true}); }
  { const m0=setMode; setMode=function(){ all=false; return m0.apply(this,arguments); }; }
  try{ if(st.sel) panel(); }catch(e){}
})();

/* Ficha do país inteiro (29/12): blocos antigos que falavam do estado principal passam a falar do país.
   Portos e capacidade elétrica do estado saem; religião usa o dado nacional; a nota "dado do país inteiro,
   você tocou em X" some; "Em foco" deixa de repetir na primeira linha o número que a ficha já mostra. */
(function(){
  if(typeof st==='undefined' || window.ATLAS_PN) return; window.ATLAS_PN=1;
  const NATL=r=>!!(r && st.selC && st.lvl==='c' && typeof clMulti==='function' && clMulti(r.iso));
  if(typeof transpReg==='function'){ const f=transpReg; transpReg=function(r){ return NATL(r)? '' : f.apply(this,arguments); }; }
  if(typeof capRegBlock==='function'){ const f=capRegBlock; capRegBlock=function(r){ return NATL(r)? '' : f.apply(this,arguments); }; }
  if(typeof cultBlock==='function' && typeof REL!=='undefined'){ const f=cultBlock; cultBlock=function(r){
    if(!NATL(r) || !REL.r[r.id] || !REL.c[r.iso]) return f.apply(this,arguments);
    const s=REL.r[r.id]; delete REL.r[r.id]; try{ return f.apply(this,arguments); } finally{ REL.r[r.id]=s; } }; }
  if(typeof focusBlock==='function'){ const f=focusBlock; focusBlock=function(r){ const h=f.apply(this,arguments); if(!h || (r && r.sub && !NATL(r))) return h;
    try{ const d=document.createElement('div'); d.innerHTML=h; const rk=d.querySelector('.focus .risk'), rows=rk? rk.children : [], nm=(DATA.names[r.iso]||r.name||'');
      if(rows.length>1 && rows[0].firstElementChild && rows[0].firstElementChild.textContent.startsWith(nm)){ rows[0].remove(); try{ const m=MODE(st.mode), k=m.hist||m.k, rk=HIST.rank&&HIST.rank[k]&&HIST.rank[k][r.iso]; if(rk && rows.length>1 && document.querySelector('#region .pos')) rows[rows.length-1].remove(); }catch(e){} return d.innerHTML; } }catch(e){}
    return h; }; }
  const p0=panel; panel=function(){ const out=p0.apply(this,arguments); try{ const r=st.sel&&R[st.sel]; if(NATL(r)){ const n=document.querySelector('#region .natnote'); if(n) n.remove(); document.querySelectorAll('#region .focus .tagp').forEach(x=>x.remove()); } }catch(e){} return out; };
})();
