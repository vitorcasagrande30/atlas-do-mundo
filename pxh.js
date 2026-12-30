/* Atlas do Mundo: F2 — histórico dos mapas de Produtos (Quem exporta, Quem importa, Quem produz).
   Dados em d/pxh_<produto>.js (tools/produtos_hist.py, rotina produtos_hist.yml), pedidos só quando o produto é aberto.
   Comércio: CEPII BACI em HS92 de 1995 até o ano anterior ao da foto; o ano da foto continua sendo o de d/prodp.js (BACI HS22).
   Produção: FAO, todos os anos publicados; o último ano continua sendo o da foto. Produto (ou etapa) sem série comparável fica só com a foto.
   Corre depois de pc.js e antes de nav.js. */
(function(){
  if(typeof MODES==='undefined' || typeof HSER==='undefined' || typeof TLR==='undefined' || typeof PXSIDE==='undefined' || !MODE('pxexp') || window.ATLAS_PXH) return; window.ATLAS_PXH=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const T={
    hx:['Quanto vende ao exterior, ano a ano','Exports, year by year','Cuánto vende al exterior, año a año','Exportations, année par année','Exporte, Jahr für Jahr','Quanto vende all’estero, anno per anno'],
    hm:['Quanto compra do exterior, ano a ano','Imports, year by year','Cuánto compra del exterior, año a año','Importations, année par année','Importe, Jahr für Jahr','Quanto compra dall’estero, anno per anno'],
    hq:['Quanto produz, ano a ano','Production, year by year','Cuánto produce, año a año','Production, année par année','Produktion, Jahr für Jahr','Quanto produce, anno per anno'],
    in:['Em','In','En','En','Im Jahr','Nel'],
    wd:['do mundo','of the world','del mundo','du monde','der Welt','del mondo'],
    none:['Sem registro neste ano.','No record in this year.','Sin registro en este año.','Aucun enregistrement cette année.','Kein Eintrag in diesem Jahr.','Nessun dato in quest’anno.'],
    nt:['{a} a {b}: base BACI do CEPII na classificação de 1992 (HS92), para a série ser comparável. {c}: a foto de hoje, na classificação de 2022 (HS22); a passagem de uma para a outra muda o total mundial deste produto em {r}%.',
        '{a} to {b}: CEPII’s BACI database in the 1992 classification (HS92), so the series is comparable. {c}: today’s snapshot, in the 2022 classification (HS22); switching from one to the other changes this product’s world total by {r}%.',
        '{a} a {b}: base BACI del CEPII en la clasificación de 1992 (HS92), para que la serie sea comparable. {c}: la foto de hoy, en la clasificación de 2022 (HS22); pasar de una a otra cambia el total mundial de este producto en {r}%.',
        '{a} à {b} : base BACI du CEPII dans la nomenclature de 1992 (SH92), pour une série comparable. {c} : la photo d’aujourd’hui, dans la nomenclature de 2022 (SH22) ; passer de l’une à l’autre change le total mondial de ce produit de {r} %.',
        '{a} bis {b}: BACI-Datenbank des CEPII in der Klassifikation von 1992 (HS92), damit die Reihe vergleichbar ist. {c}: die heutige Momentaufnahme in der Klassifikation von 2022 (HS22); der Wechsel ändert die Weltsumme dieses Produkts um {r} %.',
        'Dal {a} al {b}: banca dati BACI del CEPII nella classificazione del 1992 (SH92), perché la serie sia confrontabile. {c}: la foto di oggi, nella classificazione del 2022 (SH22); il passaggio dall’una all’altra cambia il totale mondiale di questo prodotto del {r}%.'],
    nq:['FAO, FAOSTAT: todos os anos publicados, de {a} a {b}. Países que já não existem (União Soviética, Iugoslávia, Tchecoslováquia) não entram.',
        'FAO, FAOSTAT: every published year, {a} to {b}. Countries that no longer exist (Soviet Union, Yugoslavia, Czechoslovakia) are not included.',
        'FAO, FAOSTAT: todos los años publicados, de {a} a {b}. Los países que ya no existen (Unión Soviética, Yugoslavia, Checoslovaquia) no entran.',
        'FAO, FAOSTAT : toutes les années publiées, de {a} à {b}. Les pays qui n’existent plus (Union soviétique, Yougoslavie, Tchécoslovaquie) ne sont pas inclus.',
        'FAO, FAOSTAT: alle veröffentlichten Jahre, {a} bis {b}. Nicht mehr bestehende Länder (Sowjetunion, Jugoslawien, Tschechoslowakei) fehlen.',
        'FAO, FAOSTAT: tutti gli anni pubblicati, dal {a} al {b}. I paesi che non esistono più (Unione Sovietica, Jugoslavia, Cecoslovacchia) non sono inclusi.'],
    ns:['Sem série antes de {c} para este produto: a classificação de 1992 e a de hoje medem coisas diferentes demais (mais de 10% de diferença no total mundial de {c}).',
        'No series before {c} for this product: the 1992 classification and today’s measure things that are too different (more than 10% apart in the {c} world total).',
        'Sin serie antes de {c} para este producto: la clasificación de 1992 y la de hoy miden cosas demasiado distintas (más de 10% de diferencia en el total mundial de {c}).',
        'Pas de série avant {c} pour ce produit : la nomenclature de 1992 et celle d’aujourd’hui mesurent des choses trop différentes (plus de 10 % d’écart sur le total mondial de {c}).',
        'Keine Reihe vor {c} für dieses Produkt: Die Klassifikation von 1992 und die heutige messen zu Unterschiedliches (mehr als 10 % Abweichung bei der Weltsumme {c}).',
        'Nessuna serie prima del {c} per questo prodotto: la classificazione del 1992 e quella di oggi misurano cose troppo diverse (oltre il 10% di differenza nel totale mondiale del {c}).'],
    wt:['Comércio mundial deste produto em {y}:','World trade in this product in {y}:','Comercio mundial de este producto en {y}:','Commerce mondial de ce produit en {y} :','Welthandel mit diesem Produkt {y}:','Commercio mondiale di questo prodotto nel {y}:'],
    qd:['Dado de {y}.','Data for {y}.','Dato de {y}.','Donnée de {y}.','Daten von {y}.','Dato del {y}.']
  }, t=k=>T[k][LI];
  const H={}, ASK={}, SD={pxexp:'x',pximp:'m',pxprod:'q'};
  const FY=()=>{ try{ return PXD().y||2024; }catch(e){ return 2024; } };
  const prod=()=>{ try{ return PXD().p[st.pxk]||null; }catch(e){ return null; } };
  const QY=()=>{ const p=prod(); return (p&&p.qy)||FY(); };
  // série do mapa aberto: {a: primeiro ano, b: último ano da série (o seguinte é a foto), o: {iso: [valores]}, w: [mundo] }
  const ser=k=>{ const h=H[st.pxk]; if(!h) return null;
    if(k==='pxprod'){ const p=prod(); return h.q&&p&&p.q? {a:h.q0, b:h.q1, o:h.q} : null; }
    const b= st.pxs? (h.s&&h.s[st.pxs]) : (h.x? h : null); return b&&b[SD[k]]? {a:b.a||h.y0, b:h.y1, o:b[SD[k]], w:b.w, hv:b.hv} : null; };   // b.a/b.hv: série que começa numa versão mais nova da BACI (HS07, HS12, HS17)
  const vAt=(s,iso,y)=>{ const a=s&&s.o[iso]; if(!a) return null; const v=a[Math.round(y)-s.a]; return v==null? null : v; };
  const past=k=>{ const s=ser(k); return !!s && !FIXED.has(k) && st.year!=null && Math.round(st.year)<=s.b; };
  const H0={}; for(const k in SD) H0[k]=HSER[k];
  for(const k in SD) HSER[k]=(rid,y)=>{ const s=ser(k); if(!s || y==null || Math.round(y)>s.b || FIXED.has(k)) return H0[k](rid,y); const q=R[rid]; return q? vAt(s,q.iso,y) : null; };
  // linha do tempo: liga ou desliga conforme o produto (e a etapa) tem série
  const tl=()=>{ for(const k in SD){ const s=ser(k);
      if(s){ const end= k==='pxprod'? QY() : FY(); TLR[k]=[s.a, end, end]; FIXED.delete(k); DCM[k]=['obs', String(end)]; }
      else { delete TLR[k]; FIXED.add(k); } } };
  const redo=()=>{ SIMV++; for(const x in memo) delete memo[x]; if(typeof RKC!=='undefined') for(const x in RKC) delete RKC[x]; try{ UNI._k=null; }catch(e){}
    tl(); if(!SD[st.mode]) return; const tr=TLR[st.mode]; if(tr) st.year=Math.max(tr[0],Math.min(tr[1],st.year==null||st.year===2025? tr[1] : st.year));
    try{ legend(); render(); panel(); if(st.rank) rank(); tlDraw(); }catch(e){ console.warn('pxh',e); } };
  const ask=()=>{ const k=st.pxk; if(!k || H[k] || ASK[k]) return; ASK[k]=1;
    const p=loadChunks(['pxh_'+k]); if(p) p.then(()=>{ if(st.pxk===k && SD[st.mode]) redo(); }).catch(()=>{ ASK[k]=0; }); };
  { const a0=applyChunk; applyChunk=function(n,d){ if(typeof n==='string' && n.slice(0,4)==='pxh_'){ H[n.slice(4)]=d; return; } return a0.apply(this,arguments); }; }
  // ao trocar de mapa, de produto ou de etapa: acerta a faixa antes de desenhar e pede a série se faltar
  { const s0=setMode; setMode=function(k){ if(SD[k]){ tl(); const r=s0.apply(this,arguments); if(!H[st.pxk]) ask(); return r; } return s0.apply(this,arguments); }; }
  // a legenda (ranking dos 10 maiores e total mundial) acompanha o ano da linha do tempo
  { const y0=setYear; setYear=function(){ const r=y0.apply(this,arguments); try{ if(SD[st.mode] && !FIXED.has(st.mode)) legend(); }catch(e){} return r; }; }
  // anos antigos: sem os arcos e sem a tabela de maiores fluxos (as duas são do ano da foto)
  { const l0=layers; layers=function(){ const L=l0.apply(this,arguments); try{ if(SD[st.mode] && past(st.mode)) return L.filter(x=>!(x&&x.id==='pxflows')); }catch(e){} return L; }; }
  const money=v=>{ try{ return usdMi(v); }catch(e){ return String(v); } }, tons=v=>{ try{ return tonK(v); }catch(e){ return String(v); } };
  { const g0=legend; legend=function(){ const r=g0.apply(this,arguments); try{
      if(!SD[st.mode]) return r; const el=document.getElementById('legend'); if(!el) return r; const s=ser(st.mode), y=Math.round(st.year);
      if(!s && st.mode!=='pxprod' && H[st.pxk] && !el.querySelector('.pxhn')){ const w=el.querySelector('.pxw'); if(w) w.insertAdjacentHTML('afterend',`<div class="pxw pxhn" style="opacity:.75">${t('ns').replace(/\{c\}/g,FY())}</div>`); }
      if(!past(st.mode)) return r;
      el.querySelectorAll('.fxt:not(.pxrk), .pxkey').forEach(x=>x.remove());   // os arcos (e a chave deles) são só do ano da foto
      const w=el.querySelector('.pxw'); if(w){ if(st.mode==='pxprod') w.textContent=t('qd').replace('{y}',y); else { const v=s.w&&s.w[y-s.a]; if(v) w.innerHTML=t('wt').replace('{y}',y)+' <b>'+money(v)+'</b>'+(/\.$/.test(money(v))?'':'.'); } }
    }catch(e){ console.warn('pxh legend',e); } return r; }; }
  // ficha: gráfico da série do país, com o ano da linha do tempo marcado
  const css=document.createElement('style'); css.textContent='.pxhc{margin:10px 0;padding:10px 12px;border:1px solid var(--line2);border-radius:12px;background:rgba(0,0,0,.22)}.pxhc h4{margin:0 0 6px}.pxhc p{margin:6px 0 0;font-size:11.5px;color:var(--mute);line-height:1.35}.pxhc svg{width:100%;height:auto;display:block}.pxhc text{fill:var(--mute);font-size:9px}.pxhc .gl{stroke:rgba(255,255,255,.08)}.pxhc .pcr{display:grid;grid-template-columns:1fr auto;gap:2px 10px;font-size:13px;padding:2px 0}.pxhc .pcr span{color:var(--ink2)}.pxhc .pcr b{font-variant-numeric:tabular-nums}'; document.head.appendChild(css);
  { const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{
      const k=st.mode; if(!SD[k] || st.tp || st.city || !st.sel) return r; const q=R[st.sel], s=ser(k); if(!q || !s || FIXED.has(k)) return r;
      const el=document.getElementById('region'); if(!el || el.querySelector('.pxhc')) return r;
      const iso=q.iso, end= k==='pxprod'? QY() : FY(), p=prod(); if(!p) return r;
      const fv= k==='pxprod'? (p.q? p.q[iso] : null) : k==='pxexp'? (p.x[iso]? p.x[iso][0] : null) : (p.m[iso]==null? null : p.m[iso]);
      const ys=[], vs=[]; for(let y=s.a; y<=end; y++){ ys.push(y); vs.push(y<=s.b? vAt(s,iso,y) : (fv==null? null : fv)); }
      if(!vs.some(v=>v!=null && v>0)) return r;
      const fm= k==='pxprod'? tons : money, y=Math.max(s.a,Math.min(end,Math.round(st.year))), vy=vs[y-s.a];
      let wy=null; if(vy!=null){ if(k==='pxprod'){ let tt=0; if(y<=s.b){ for(const c in s.o){ const v=vAt(s,c,y); if(v) tt+=v; } } else tt=Object.values(p.q||{}).reduce((a,b)=>a+b,0); wy=tt; } else wy= y<=s.b? (s.w&&s.w[y-s.a]) : p.w; }
      const W=300,Hh=130,pl=34,pr=8,pt=8,pb=16, mx=Math.max(...vs.filter(v=>v!=null)), n=ys.length;
      const X=i=>pl+i*(W-pl-pr)/Math.max(1,n-1), Y=v=>pt+(Hh-pt-pb)*(1-v/mx);
      const tk=v=> v<=0? '0' : String(fm(v)).replace(/^US\$\s?/,'');   // régua no formato da língua da página
      let svg=`<svg viewBox="0 0 ${W} ${Hh}">`;
      for(let i=0;i<=3;i++){ const v=mx*i/3; svg+=`<line class="gl" x1="${pl}" x2="${W-pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${pl-3}" y="${(Y(v)+3).toFixed(1)}" text-anchor="end">${tk(v)}</text>`; }
      const step= n>40? 10 : n>20? 5 : 2; ys.forEach((yy,i)=>{ if(yy%step===0 || i===n-1) svg+=`<text x="${X(i).toFixed(1)}" y="${Hh-3}" text-anchor="middle">${yy}</text>`; });
      let d='', on=false; vs.forEach((v,i)=>{ if(v==null){ on=false; return; } d+=(on?'L':'M')+X(i).toFixed(1)+','+Y(v).toFixed(1); on=true; });
      const col= k==='pximp'? '#5fd0c5' : k==='pxprod'? '#8fb86a' : '#f6d98f';
      svg+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="1.8"/>`;
      if(s.b<end) svg+=`<line x1="${X(s.b-s.a+.5).toFixed(1)}" x2="${X(s.b-s.a+.5).toFixed(1)}" y1="${pt}" y2="${Hh-pb}" stroke="rgba(255,255,255,.18)" stroke-dasharray="2 2"/>`;
      const iy=y-s.a; svg+=`<line x1="${X(iy).toFixed(1)}" x2="${X(iy).toFixed(1)}" y1="${pt}" y2="${Hh-pb}" stroke="rgba(255,255,255,.35)"/>`; if(vy!=null) svg+=`<circle cx="${X(iy).toFixed(1)}" cy="${Y(vy).toFixed(1)}" r="3" fill="${col}"/>`;
      svg+='</svg>';
      const note= k==='pxprod'? t('nq').replace('{a}',s.a).replace('{b}',end) : t('nt').replace(/1992/g, s.hv? '20'+s.hv.slice(2) : '1992').replace(/HS92/g, s.hv||'HS92').replace('{a}',s.a).replace('{b}',s.b).replace('{c}',end).replace('{r}', (()=>{ const h=H[st.pxk], rr= st.pxs? null : h&&h.r; if(rr==null) return '≤ 10'; const z=Math.abs(rr-1)*100; return (rr<1?'−':'+')+nf(z, z<1? 1 : 0); })());
      const b=document.createElement('div'); b.className='evc pxhc';
      b.innerHTML=`<h4>${k==='pxexp'? t('hx') : k==='pximp'? t('hm') : t('hq')}</h4>`+
        `<div class="pcr"><span>${t('in')} ${y}</span><b>${vy==null? t('none') : fm(vy)+(wy? ' · '+nf(vy/wy*100, vy/wy<0.1? 1 : 0)+'% '+t('wd') : '')}</b></div>`+svg+`<p>${note}</p>`;
      const at=el.querySelector('.bsc')||el.querySelector('#panDet'); if(at) at.insertAdjacentElement('beforebegin',b); else el.appendChild(b);
    }catch(e){ console.warn('pxh panel',e); } return r; }; }
  // abriu direto num mapa de produto (link ou primeira tela)
  if(SD[st.mode]){ tl(); ask(); }
})();
