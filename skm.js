/* Atlas do Mundo: Sankey das marcas de carros (SK1). Na ficha do mapa "Marcas de carros":
   1) país da marca → marcas, no país e no ano escolhidos; 2) país da marca → país onde vende, nos países com dado aberto, no último ano completo.
   Usa d/marcas.js (window.MRC), os grupos de tech.js (window.ATLAS_MRC) e o desenhador sk.js. Corre depois de tech.js, fx.js e sk.js. */
(function(){
  if(typeof MODES==='undefined' || !window.ATLAS_SK || !window.ATLAS_MRC || !window.ATLAS_FXU || window.ATLAS_SKM) return; window.ATLAS_SKM=1;
  const SK=window.ATLAS_SK, M=window.ATLAS_MRC, U=window.ATLAS_FXU, LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const T={
   h1:['De que país são as marcas','Where the brands come from','De qué país son las marcas','D’où viennent les marques','Woher die Marken kommen','Da dove vengono le marche'],
   h2:['Os {n} países com dado, juntos','The {n} countries with data, together','Los {n} países con dato, juntos','Les {n} pays avec données, ensemble','Die {n} Länder mit Daten zusammen','I {n} paesi con dati, insieme'],
   hg:['Marcas','Brands','Marcas','Marques','Marken','Marche'], hb:['Marca','Brand','Marca','Marque','Marke','Marca'], hc:['Onde vende','Where it sells','Dónde vende','Où elle vend','Wo sie verkauft','Dove vende'],
   un:['carros novos registrados','new cars registered','coches nuevos matriculados','voitures neuves immatriculées','neu zugelassene Pkw','auto nuove immatricolate'],
   to:['até','to','hasta','jusqu’à','bis','fino a'],
   hint:['Toque numa faixa ou num nome para ver o número.','Tap a band or a name to see the figure.','Toca una franja o un nombre para ver la cifra.','Touchez une bande ou un nom pour voir le chiffre.','Band oder Namen antippen, um die Zahl zu sehen.','Tocca una fascia o un nome per vedere il numero.'],
   nod:['Este país não publica o registro de carros por marca em dado aberto. {n} países publicam:','This country does not publish car registrations by brand as open data. {n} countries do:','Este país no publica las matriculaciones por marca en datos abiertos. {n} países sí:','Ce pays ne publie pas les immatriculations par marque en données ouvertes. {n} pays le font :','Dieses Land veröffentlicht die Zulassungen nach Marke nicht als offene Daten. {n} Länder tun es:','Questo paese non pubblica le immatricolazioni per marca come dati aperti. {n} paesi lo fanno:'],
   src:['Fonte: registros oficiais de cada país (os mesmos do mapa).','Source: each country’s official registrations (the same as the map).','Fuente: registros oficiales de cada país (los mismos del mapa).','Source : immatriculations officielles de chaque pays (les mêmes que la carte).','Quelle: amtliche Zulassungen der Länder (dieselben wie in der Karte).','Fonte: immatricolazioni ufficiali di ciascun paese (le stesse della mappa).']
  }, t=k=>T[k][LI].replace('{n}',(()=>{ try{ return Object.keys(window.MRC.c).length; }catch(e){ return ''; } })()), cap=s=>s.charAt(0).toUpperCase()+s.slice(1), MD=()=>window.MRC||null;
  const gcol=k=>(M.GR.find(g=>g[0]===k)||M.GR[M.GR.length-1])[1];
  const full=(d,y)=>{ const ys=Object.keys(d.y).sort(), last=ys[ys.length-1]; return y!==last || !d.u || d.u.length<7 || +d.u.slice(5,7)>=12; };   // o ano está completo neste país?
  // 1) país da marca → marcas, num país e num ano
  const one=(iso,y)=>{ const D=MD(), d=D.c[iso], v=d&&d.y[y]; if(!v) return ''; const e=Object.entries(v).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]), tot=e.reduce((q,x)=>q+x[1],0); if(!tot) return '';
      const gs={}; e.forEach(([b,n])=>{ const g=M.gOf(b,D.b); gs[g]=(gs[g]||0)+n; });
      const topB=e.slice(0,12), rest={}; e.slice(12).forEach(([b,n])=>{ const g=M.gOf(b,D.b); rest[g]=(rest[g]||0)+n; });
      const left=M.GR.filter(g=>gs[g[0]]>0).sort((a,b)=>gs[b[0]]-gs[a[0]]).map(g=>({k:'g'+g[0], l:cap(g[2][LI]), c:g[1]}));
      const rank={}; left.forEach((g,i)=>{ rank[g.k]=i; });   // marcas na ordem do país delas: as faixas não se cruzam
      const right=topB.slice().sort((a,b)=>rank['g'+M.gOf(a[0],D.b)]-rank['g'+M.gOf(b[0],D.b)] || b[1]-a[1]).map(([b])=>({k:'b'+b, l:M.bn(b), c:gcol(M.gOf(b,D.b))})), links=topB.map(([b,n])=>({s:'g'+M.gOf(b,D.b), t:'b'+b, v:n}));
      const ro=Object.values(rest).reduce((q,x)=>q+x,0); if(ro>0){ right.push({k:'b_o', l:cap(M.GN('OT')), c:'#5c6370'}); for(const g in rest) links.push({s:'g'+g, t:'b_o', v:rest[g]}); }
      return SK.flow({cols:[left,right], links, heads:[t('hg'),t('hb')], f:v=>U.big(v), pct:true, hint:t('hint'), x:[122,214]}); };
  // 2) país da marca → país onde vende, nos países com dado, no último ano completo em todos
  const all=()=>{ const D=MD(), cs=Object.keys(D.c); let y=null; for(let yy=2100; yy>=2000 && y==null; yy--){ const s=String(yy); if(cs.every(c=>D.c[c].y[s] && full(D.c[c],s))) y=s; } if(!y) return null;
      const gs={}, mk={}, lk=[]; cs.forEach(c=>{ const per={}; for(const b in D.c[c].y[y]){ const n=D.c[c].y[y][b]; if(!(n>0)) continue; const g=M.gOf(b,D.b); per[g]=(per[g]||0)+n; gs[g]=(gs[g]||0)+n; mk[c]=(mk[c]||0)+n; } for(const g in per) lk.push({s:'g'+g, t:'m'+c, v:per[g]}); });
      const left=M.GR.filter(g=>gs[g[0]]>0).sort((a,b)=>gs[b[0]]-gs[a[0]]).map(g=>({k:'g'+g[0], l:cap(g[2][LI]), c:g[1]}));
      const right=cs.slice().sort((a,b)=>mk[b]-mk[a]).map(c=>({k:'m'+c, l:DATA.names[c]||c, c:'#8a96a8', iso:c}));
      return {y, svg:SK.flow({cols:[left,right], links:lk, heads:[t('hg'),t('hc')], f:v=>U.big(v), pct:true, hint:t('hint'), x:[122,214]})}; };
  const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{
      if(st.mode!=='marcas' || !MD()) return r; const el=document.getElementById('region'), q=st.sel&&R[st.sel]; if(!el||!q||st.tp||st.city||el.querySelector('.skmc')) return r;
      const d=MD().c[q.iso], b=document.createElement('div'); b.className='evc fxc skmc'; const A=all(); let h='';
      if(d){ const ys=Object.keys(d.y).sort(), y= ys.includes(st.mrcY)? st.mrcY : ys[ys.length-1], part= full(d,y)? '' : ` · ${t('to')} ${d.u.slice(5,7)}/${d.u.slice(0,4)}`, s1=one(q.iso,y);
        if(s1) h+=`<h4>${t('h1')} · ${y}${part}</h4><p>${cap(t('un'))}.</p>${s1}`;
        if(A) h+=`<details class="fxd"><summary>${t('h2')} · ${A.y}</summary>${A.svg}</details>`; }
      else if(A) h+=`<h4>${t('h1')} · ${A.y}</h4><p>${t('nod')}</p>${A.svg}`;
      if(!h) return r; b.innerHTML=h+`<p class="evs">${t('src')}</p>`;
      const prev=el.querySelector('.mrcc'); if(prev) prev.insertAdjacentElement('afterend',b); else U.place(el,b); SK.bind(b);
    }catch(e){ console.warn('skm',e); } return r; };
})();
